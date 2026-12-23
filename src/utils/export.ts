function escapeCsvCell(value: unknown): string {
  if (value === null || value === undefined) return '';
  let s = String(value);
  // Mitigate spreadsheet formula injection when exporting arbitrary CSV text
  if (/^[=+\-@\t\r]/.test(s)) {
    s = `'${s}`;
  }
  if (/[",\r\n]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function downloadCsv(
  fileName: string,
  rows: Record<string, unknown>[],
  columns?: { key: string; label: string }[],
): void {
  if (rows.length === 0) return;
  const cols =
    columns ?? Object.keys(rows[0]).map((key) => ({ key, label: key }));
  const headerLine = cols.map((c) => escapeCsvCell(c.label)).join(',');
  const dataLines = rows.map((row) =>
    cols.map((c) => escapeCsvCell(row[c.key])).join(','),
  );
  const csvContent = [headerLine, ...dataLines].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName.endsWith('.csv') ? fileName : `${fileName}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
