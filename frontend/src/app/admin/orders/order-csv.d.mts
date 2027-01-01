export type CsvColumn<T> = {
  label: string;
  value: (row: T) => unknown;
};

export function escapeCsvCell(value: unknown): string;
export function serializeCsv<T>(columns: readonly CsvColumn<T>[], rows: readonly T[]): string;
