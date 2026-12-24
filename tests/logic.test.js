import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_GRID, PAYLINES, findWins, cascade, pickSymbol } from '../src/logic.js';

test('initial board and paylines have valid dimensions', () => {
  assert.equal(INITIAL_GRID.length,20);
  assert.equal(PAYLINES.length,20);
  assert.ok(PAYLINES.every(line=>line.length===5 && line.every(row=>row>=0 && row<4)));
  assert.equal(findWins(INITIAL_GRID).length,0);
});
test('matching from the left pays and quarterbacks substitute', () => {
  const grid=[...INITIAL_GRID];
  grid.splice(0,5,'ace','quarterback','ace','ace','ace');
  const win=findWins(grid).find(w=>w.line===0);
  assert.equal(win.value,25);
  assert.deepEqual(win.cells,[0,1,2,3,4]);
});
test('trophies do not count as a regular win', () => {
  const grid=Array(20).fill('trophy');
  assert.equal(findWins(grid).length,0);
});
test('cascade preserves survivors and fills empty positions', () => {
  const result=cascade(INITIAL_GRID,[10,15]);
  assert.equal(result.grid.length,20);
  assert.equal(result.grid[10],INITIAL_GRID[0]);
  assert.equal(result.grid[15],INITIAL_GRID[5]);
  assert.equal(result.origins[10],-2);
  assert.ok(result.grid.every(Boolean));
});
test('symbol selection supports deterministic random input', () => {
  assert.equal(pickSymbol(false,()=>0),'trophy');
  assert.equal(pickSymbol(false,()=>.5),'jack');
});
