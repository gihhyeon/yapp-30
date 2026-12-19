export const calendarLayout = [
  { day: 1, row: 1, column: 1, width: 2, height: 1, color: "red" },
  { day: 2, row: 1, column: 3, width: 1, height: 1, color: "white" },
  { day: 3, row: 1, column: 4, width: 1, height: 1, color: "white" },
  { day: 4, row: 2, column: 1, width: 1, height: 1, color: "pink" },
  { day: 5, row: 2, column: 2, width: 1, height: 2, color: "green" },
  { day: 6, row: 2, column: 3, width: 2, height: 1, color: "pink" },
  { day: 7, row: 3, column: 1, width: 1, height: 1, color: "green" },
  { day: 8, row: 3, column: 3, width: 1, height: 1, color: "white" },
  { day: 9, row: 3, column: 4, width: 1, height: 1, color: "white" },
  { day: 10, row: 4, column: 1, width: 2, height: 1, color: "pink" },
  { day: 11, row: 4, column: 3, width: 1, height: 1, color: "white" },
  { day: 12, row: 4, column: 4, width: 1, height: 2, color: "red" },
  { day: 13, row: 5, column: 1, width: 1, height: 1, color: "white" },
  { day: 14, row: 5, column: 2, width: 1, height: 1, color: "green" },
  { day: 15, row: 5, column: 3, width: 1, height: 1, color: "pink" },
  { day: 16, row: 6, column: 1, width: 1, height: 1, color: "pink" },
  { day: 17, row: 6, column: 2, width: 2, height: 1, color: "red" },
  { day: 18, row: 6, column: 4, width: 1, height: 1, color: "white" },
  { day: 19, row: 7, column: 1, width: 2, height: 1, color: "white" },
  { day: 20, row: 7, column: 3, width: 1, height: 1, color: "white" },
  { day: 21, row: 7, column: 4, width: 1, height: 1, color: "green" },
  { day: 22, row: 8, column: 1, width: 1, height: 2, color: "white" },
  { day: 23, row: 8, column: 2, width: 1, height: 2, color: "pink" },
  { day: 24, row: 8, column: 3, width: 2, height: 2, color: "red" },
] as const;

const bands = [
  { name: "A", firstRow: 1, lastRow: 1, lastDay: 3 },
  { name: "B", firstRow: 2, lastRow: 3, lastDay: 9 },
  { name: "C", firstRow: 4, lastRow: 5, lastDay: 15 },
  { name: "D", firstRow: 6, lastRow: 6, lastDay: 18 },
  { name: "E", firstRow: 7, lastRow: 7, lastDay: 21 },
  { name: "F", firstRow: 8, lastRow: 9, lastDay: 24 },
] as const;

export function visibleBands(today: number) {
  const match = bands.findIndex(({ lastDay }) => today <= lastDay);
  const start = match < 0 ? bands.length - 2 : Math.min(match, bands.length - 2);
  return [bands[start], bands[start + 1]] as const;
}

export function visibleTiles(today: number, expanded: boolean) {
  const [first, last] = visibleBands(today);
  const firstRow = expanded ? 1 : first.firstRow;
  const lastRow = expanded ? bands[bands.length - 1].lastRow : last.lastRow;

  return calendarLayout
    .filter(({ row }) => row >= firstRow && row <= lastRow)
    .map((tile) => ({ ...tile, row: tile.row - firstRow + 1 }));
}
