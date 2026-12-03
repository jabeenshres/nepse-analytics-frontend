"use client";

/** Download a CSV from an array of objects, using the given columns. */
export function downloadCsv(filename, columns, rows) {
  if (!rows?.length) return;

  const escape = (value) => `"${String(value ?? "").replace(/"/g, '""')}"`;
  const header = columns.map((column) => escape(column.label)).join(",");
  const body = rows
    .map((row) =>
      columns
        .map((column) => escape(column.value ? column.value(row) : row[column.key]))
        .join(",")
    )
    .join("\n");

  const blob = new Blob([`${header}\n${body}`], {
    type: "text/csv;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename.endsWith(".csv") ? filename : `${filename}.csv`;
  anchor.click();
  URL.revokeObjectURL(url);
}
