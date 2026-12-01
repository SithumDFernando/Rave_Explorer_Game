// config.js — Maze layout, cell dimensions, and landmarks for The Labyrinth

export const CELL_SIZE = 3.2;
export const WALL_HEIGHT = 2.6;
export const GRID_ROWS = 7;
export const GRID_COLS = 7;

export const LABYRINTH_TEAL = 0x14b8a6;
export const TOKEN_GOLD = 0xfacc15;

// Legend:
// '#' = solid wall
// '.' = open corridor
// 'S' = player spawn (3, 3)
// '1' = Access Token 1 (0, 0)
// '2' = Access Token 2 (0, 6)
// 'E' = Exit Gate (0, 3)
// 'a' = Shortcut Gate A (3, 1) — toggled by Switch A
// 'b' = Shortcut Gate B (3, 5) — toggled by Switch B
// 'A' = Switch A (5, 4)
// 'B' = Switch B (5, 2)
// 'H' = Hint Beacon (6, 3)
export const MAZE_GRID = [
  ['1', '.', '#', 'E', '#', '.', '2'],
  ['.', '#', '.', '.', '.', '#', '.'],
  ['.', '.', '.', '#', '.', '.', '.'],
  ['.', 'a', '#', 'S', '#', 'b', '.'],
  ['.', '.', '.', '.', '.', '.', '.'],
  ['.', '#', 'B', '#', 'A', '#', '.'],
  ['.', '.', '.', 'H', '.', '.', '.'],
];

export function cellToWorld(row, col) {
  const halfCols = (GRID_COLS - 1) * 0.5;
  const halfRows = (GRID_ROWS - 1) * 0.5;
  return {
    x: (col - halfCols) * CELL_SIZE,
    z: (row - halfRows) * CELL_SIZE,
  };
}
