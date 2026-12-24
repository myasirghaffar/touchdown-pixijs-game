export const SYMBOLS = ['football','ace','blue-helmet','king','queen','red-helmet','jersey','quarterback','jack','goalpost','ten','stadium','trophy'];
export const INITIAL_GRID = [
  'football','ace','blue-helmet','king','trophy',
  'queen','red-helmet','jersey','quarterback','jack',
  'goalpost','king','football','ten','blue-helmet',
  'jack','stadium','queen','trophy','ace'
];
// Each entry gives the row for the five reels, from left to right.
export const PAYLINES = [
  [0,0,0,0,0],[1,1,1,1,1],[2,2,2,2,2],[3,3,3,3,3],
  [0,1,2,1,0],[3,2,1,2,3],[0,0,1,2,3],[3,3,2,1,0],
  [0,1,1,1,0],[3,2,2,2,3],[1,0,0,0,1],[2,3,3,3,2],
  [1,2,3,2,1],[2,1,0,1,2],[0,1,0,1,0],[3,2,3,2,3],
  [1,2,1,2,1],[2,1,2,1,2],[0,2,2,2,0],[3,1,1,1,3]
];
export function pickSymbol(golden = false, random = Math.random) {
  if (random() < (golden ? .07 : .04)) return 'trophy';
  const pool = ['football','football','ace','ace','king','king','queen','queen','jack','ten',
    'blue-helmet','red-helmet','jersey','goalpost','stadium','quarterback'];
  return pool[Math.floor(random()*pool.length)];
}
export function findWins(grid) {
  return PAYLINES.flatMap((rows, line) => {
    const cells = rows.map((row,col) => row*5+col);
    const first = grid[cells[0]];
    if (first === 'trophy') return [];
    const target = cells.map(i => grid[i]).find(s => s !== 'quarterback') ?? 'quarterback';
    if (target === 'trophy') return [];
    let count = 0;
    while (count < 5 && (grid[cells[count]] === target || grid[cells[count]] === 'quarterback')) count++;
    return count >= 3 ? [{line, cells:cells.slice(0,count), value: count === 5 ? 25 : count === 4 ? 8 : 3}] : [];
  });
}
export function cascade(grid, winningCells, golden = false) {
  const removed = new Set(winningCells);
  const next = Array(20);
  const origins = Array(20);
  for (let col=0; col<5; col++) {
    let dest=3;
    for (let row=3; row>=0; row--) {
      const from=row*5+col;
      if (removed.has(from)) continue;
      const to=dest*5+col;
      next[to]=grid[from]; origins[to]=row-dest; dest--;
    }
    const count=dest+1;
    for (let row=dest;row>=0;row--) {
      const to=row*5+col;
      next[to]=pickSymbol(golden); origins[to]=-count;
    }
  }
  return {grid:next, origins};
}
