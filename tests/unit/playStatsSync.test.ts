import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { existsSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { playStatsSync } from '../../play-stats-sync';
import { publish, configPath } from '../../scripts/play-stats-github.mjs';

const link = { name: 'owner/Silly-Park-Playstats', id: 'private-id' };
function remote(override = {}) {
  return {
    viewer: {
      login: 'owner',
      repository: {
        id: link.id, nameWithOwner: link.name, isPrivate: true, isArchived: false,
        viewerPermission: 'ADMIN', visibility: 'PRIVATE', object: null,
        defaultBranchRef: { name: 'main', id: 'branch-id', target: { oid: 'head' } },
        ...override
      }
    }
  };
}

describe('private play totals on GitHub', () => {
  it.each([
    { visibility: 'PUBLIC', isPrivate: false }, { isPrivate: false }, { visibility: 'INTERNAL' },
    { isArchived: true }, { nameWithOwner: 'elsewhere/Silly-Park-Playstats' }, { id: 'replacement' },
    { viewerPermission: 'READ' }, { defaultBranchRef: null }, { object: {} }
  ])('refuses an unsafe or unrecognised destination before sending counts (%j)', async (change) => {
    const api = vi.fn().mockResolvedValue(remote(change));
    await expect(publish(link, 'PRIVATE COUNTS', () => true, api)).rejects.toThrow();
    expect(api).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(api.mock.calls)).not.toContain('PRIVATE COUNTS');
  });

  it('pins each write to the verified branch and revision, and replaces one file', async () => {
    const api = vi.fn().mockResolvedValueOnce(remote())
      .mockResolvedValueOnce({ createCommitOnBranch: { commit: { oid: 'updated' } } });
    expect(await publish(link, 'total', () => true, api)).toBe('written');
    const changes = api.mock.calls[1][1].input;
    expect(changes.branch).toEqual({ id: 'branch-id' });
    expect(changes.expectedHeadOid).toBe('head');
    expect(changes.fileChanges).toEqual({ additions: [
      { path: 'speeloverzicht.json', contents: Buffer.from('total').toString('base64') }
    ] });
  });

  it('does not make empty commits, or publish after a pause during the visibility check', async () => {
    const api = vi.fn().mockResolvedValue(remote({ object: { text: 'same' } }));
    expect(await publish(link, 'same', () => true, api)).toBe('unchanged');
    expect(await publish(link, 'changed', () => false, api)).toBe(false);
    expect(api).toHaveBeenCalledTimes(2);
  });

  it('only removes the current file, with an idempotent retry if already gone', async () => {
    const api = vi.fn().mockResolvedValueOnce(remote({ object: { text: 'old' } }))
      .mockResolvedValueOnce({ createCommitOnBranch: { commit: { oid: 'updated' } } })
      .mockResolvedValueOnce(remote());
    expect(await publish(link, null, () => true, api)).toBe('written');
    expect(api.mock.calls[1][1].input.fileChanges).toEqual({ deletions: [{ path: 'speeloverzicht.json' }] });
    expect(await publish(link, null, () => true, api)).toBe('unchanged');
    expect(api).toHaveBeenCalledTimes(3);
  });
});

describe('single-installation upload queue', () => {
  let dir: string;
  const send = vi.fn();
  const advance = (ms = 1) => vi.advanceTimersByTimeAsync(ms);
  beforeEach(() => {
    dir = realpathSync(mkdtempSync(resolve(tmpdir(), 'silly-stats-')));
    writeFileSync(configPath(dir), JSON.stringify({ ...link, root: dir }));
    vi.useFakeTimers();
    send.mockReset().mockResolvedValue('written');
  });
  afterEach(() => {
    vi.useRealTimers();
    rmSync(dir, { recursive: true, force: true });
  });

  it('stays entirely local without opt-in or in another game folder', async () => {
    const other = playStatsSync(dir, tmpdir(), send);
    other.update('unrelated copy');
    expect(other.state()).toBe('local');
    rmSync(configPath(dir));
    const local = playStatsSync(dir, dir, send);
    local.update('local only');
    local.update(null);
    await advance();
    expect(local.state()).toBe('local');
    expect(send).not.toHaveBeenCalled();
  });

  it('coalesces five minutes of changes, without delaying a first change after an unchanged startup', async () => {
    send.mockResolvedValueOnce('unchanged');
    const queue = playStatsSync(dir, dir, send);
    queue.update('prior');
    await advance();
    queue.update('one');
    await advance();
    expect(queue.state()).toBe('synced');
    queue.update('two');
    queue.update('three');
    await advance(299_000);
    expect(queue.state()).toBe('pending');
    expect(send).toHaveBeenCalledTimes(2);
    await advance(1000);
    queue.update('three');
    await advance(400_000);
    expect(send.mock.calls.map((c) => c[1])).toEqual(['prior', 'one', 'three']);
  });

  it('honours the minimum delay even on repeated departures', async () => {
    const queue = playStatsSync(dir, dir, send);
    queue.update('one');
    await advance();
    queue.update('two');
    queue.flush();
    queue.flush();
    await advance(29_000);
    expect(send).toHaveBeenCalledTimes(1);
    await advance(1000);
    expect(send).toHaveBeenCalledTimes(2);
  });

  it('retries the latest offline totals, pauses and accepts a replay on resume', async () => {
    send.mockRejectedValueOnce(Error('offline'));
    const queue = playStatsSync(dir, dir, send);
    queue.update('one');
    await advance();
    expect(queue.state()).toBe('blocked');
    queue.update('two');
    queue.flush();
    await advance(59_000);
    expect(send).toHaveBeenCalledTimes(1);
    await advance(1000);
    expect(queue.state()).toBe('synced');
    queue.update('three');
    queue.pause(true);
    await advance(600_000);
    expect(queue.state()).toBe('paused');
    expect(send).toHaveBeenCalledTimes(2);
    queue.pause(false);
    queue.update('three');
    await advance();
    expect(send.mock.calls.map((c) => c[1])).toEqual(['one', 'two', 'three']);
  });

  it('persists an offline clear across restarts, including while paused', async () => {
    send.mockRejectedValueOnce(Error('offline'));
    const queue = playStatsSync(dir, dir, send);
    queue.update('old');
    queue.pause(true);
    queue.update(null);
    await advance();
    expect(queue.state()).toBe('blocked');
    queue.stop();
    const restarted = playStatsSync(dir, dir, send);
    restarted.pause(true);
    await advance();
    expect(restarted.state()).toBe('cleared');
    expect(send.mock.calls.map((c) => c[1])).toEqual([null, null]);
    expect(existsSync(resolve(dir, 'github-clear.json'))).toBe(false);
  });

  it('does not lose an interrupted clear or let a stale request win', async () => {
    let release!: () => void;
    send.mockImplementationOnce((_link, _body, current) => new Promise((done) => {
      release = () => done(current() ? 'written' : false);
    }));
    const queue = playStatsSync(dir, dir, send);
    queue.update(null);
    await advance();
    queue.stop();
    release();
    await advance();
    expect(existsSync(resolve(dir, 'github-clear.json'))).toBe(true);
    const restarted = playStatsSync(dir, dir, send);
    restarted.update('fresh');
    await advance(10);
    expect(send.mock.calls.map((c) => c[1])).toEqual([null, null, 'fresh']);
    expect(restarted.state()).toBe('synced');
  });
});
