// Node only. Keep the GitHub session inside gh. No token, remote name or URL from the game.
import { execFile } from 'node:child_process';
import { homedir } from 'node:os';
import { resolve } from 'node:path';
import { readFileSync, realpathSync } from 'node:fs';

export function statsFolder() {
  return resolve(process.env.LOCALAPPDATA || resolve(homedir(), '.local', 'share'), 'Silly-Park');
}
export const configPath = (folder) => resolve(folder, 'github.json');
export function readLink(folder, root) {
  try {
    const link = JSON.parse(readFileSync(configPath(folder), 'utf8'));
    if (link.root === realpathSync(root) && typeof link.id === 'string' && link.id && typeof link.name === 'string')
      return link;
  } catch {
    // No readable link for this installation. Never fall back to another repository.
  }
}

export function graphql(query, variables = {}) {
  return new Promise((resolve, reject) => {
    const fail = () => reject(new Error('GitHub niet beschikbaar'));
    const child = execFile('gh', ['api', '--hostname', 'github.com', 'graphql', '--input', '-'],
      { windowsHide: true, timeout: 20000, maxBuffer: 512 * 1024, env: { ...process.env, GH_PROMPT_DISABLED: '1' } },
      (error, output) => {
        if (error) return fail();
        try {
          const result = JSON.parse(output);
          if (!result.data || result.errors?.length) return fail();
          resolve(result.data);
        } catch { fail(); }
      });
    child.stdin.on('error', fail);
    child.stdin.end(JSON.stringify({ query, variables }));
  });
}

// Read the signed-in owner's repository and current revision in one round trip.
// An absent, public, renamed, archived or replacement repository is never a fallback.
export async function inspectRepo(request = graphql) {
  const { viewer } = await request(`query { viewer { login repository(name:"Silly-Park-Playstats") {
    id nameWithOwner visibility isPrivate viewerPermission isArchived
    defaultBranchRef { id name target { oid } }
    object(expression:"main:speeloverzicht.json") { ... on Blob { text } }
  } } }`);
  const repo = viewer?.repository;
  const branch = repo?.defaultBranchRef;
  if (!repo?.id || repo.nameWithOwner !== viewer.login + '/Silly-Park-Playstats' ||
      repo.visibility !== 'PRIVATE' || repo.isPrivate !== true || repo.isArchived !== false ||
      repo.viewerPermission !== 'ADMIN' || branch?.name !== 'main' || !branch.id || !branch.target?.oid ||
      (repo.object !== null && typeof repo.object?.text !== 'string')) throw Error('Geen eigen privéopslag');
  return { id: repo.id, name: repo.nameWithOwner, branch: branch.id, oid: branch.target.oid, text: repo.object?.text ?? null };
}

export async function publish(link, body, current, request = graphql) {
  const repo = await inspectRepo(request);
  if (repo.id !== link.id || repo.name !== link.name) throw Error('Andere opslag');
  if (!current()) return false;
  if (repo.text === body) return 'unchanged';
  const path = 'speeloverzicht.json';
  const fileChanges = body === null
    ? { deletions: [{ path }] }
    : { additions: [{ path, contents: Buffer.from(body).toString('base64') }] };
  // Bind the write to the verified branch ID and revision. A concurrent change
  // fails the mutation and the next attempt checks ownership and visibility again.
  const result = await request(`mutation($input:CreateCommitOnBranchInput!) {
    createCommitOnBranch(input:$input) { commit { oid } }
  }`, { input: {
    branch: { id: repo.branch },
    expectedHeadOid: repo.oid,
    message: { headline: body === null ? 'Speeloverzicht gewist' : 'Speeloverzicht bijgewerkt' },
    fileChanges
  } });
  if (!result.createCommitOnBranch?.commit?.oid) throw Error('Geen bevestiging');
  return 'written';
}
