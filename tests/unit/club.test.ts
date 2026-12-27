import { afterEach, expect, it } from 'vitest';
import {
  choosePiece, clearClub, displayTreasure, earnTrophy, movePiece, paintClub, readRoom, useClub, type Room
} from '../../src/game/play/club-rewards';

afterEach(clearClub);

it('keeps eight shared places and only allows earned collectibles from a save', () => {
  const saved = { theme: 78, spots: ['bear', 'weather', 'story1', null], cabinet: ['bear', 'bear', 'story1', 'rescue'] };
  const room = readRoom(saved as Room);
  expect(room.theme).toBe(0);
  expect(room.cabinet).toEqual(['story1', 'bear']);
  expect(room.spots).toEqual(['bear', null, 'story1', null, null, 'sofa', 'table', null]);
  expect(readRoom(null)).toEqual(readRoom());
});

it('remembers discoveries even when the toy has been replaced and resets with the album', () => {
  earnTrophy('silly');
  earnTrophy('silly');
  displayTreasure(2, 'ball');
  displayTreasure(7, 'ball');
  choosePiece(7);
  paintClub();
  const room = readRoom(JSON.parse(JSON.stringify(useClub.getState())));
  expect(room.cabinet).toEqual(['silly', 'ball']);
  expect(room.spots[2]).toBe('ball');
  expect(room.spots[7]).toBeNull();
  expect(room.theme).toBe(1);
  clearClub();
  expect(useClub.getState()).toEqual(readRoom());
});

it('swaps furniture without losing it when two players pick up the same chair', () => {
  expect(movePiece(5, 6, 'sofa')).toBe(true);
  expect(movePiece(5, 7, 'sofa')).toBe(false);
  expect(movePiece(6, -1, 'sofa')).toBe(false);
  expect(useClub.getState().spots.slice(5)).toEqual(['table', 'sofa', null]);
});
