/** Adjacent cells on the builder's pointy hex grid; odd rows shift right. */
export function getAdjacentHexes(row: number, col: number): Array<{ row: number; col: number }> {
  if (!Number.isInteger(row) || !Number.isInteger(col) || row < 0 || row > 3 || col < 0 || col > 6) return [];
  const neighbors = [
    { row, col: col - 1 },
    { row, col: col + 1 },
    { row: row - 1, col: col + (row % 2 === 0 ? -1 : 0) },
    { row: row - 1, col: col + (row % 2 === 0 ? 0 : 1) },
    { row: row + 1, col: col + (row % 2 === 0 ? -1 : 0) },
    { row: row + 1, col: col + (row % 2 === 0 ? 0 : 1) },
  ];
  return neighbors.filter((hex) => hex.row >= 0 && hex.row < 4 && hex.col >= 0 && hex.col < 7);
}
