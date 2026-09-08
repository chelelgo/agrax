/**
 * Minimal RFC 4180 CSV serialisation and parsing.
 *
 * Written rather than pulled in as a dependency because the needs here are
 * small and fully covered: quoting, embedded delimiters/quotes/newlines, and a
 * header row.
 */

export type CsvValue = string | number | boolean | Date | null | undefined;
export type CsvRow = Record<string, CsvValue>;

/** Quotes a field only when it must be, per RFC 4180. */
function escapeField(value: CsvValue): string {
  if (value === null || value === undefined) return "";

  const raw =
    value instanceof Date
      ? value.toISOString()
      : typeof value === "boolean"
        ? String(value)
        : String(value);

  if (/[",\r\n]/.test(raw)) {
    return `"${raw.replace(/"/g, '""')}"`;
  }
  return raw;
}

/**
 * Serialises rows to CSV. `columns` fixes the column order; when omitted the
 * union of every row's keys is used, so sparse rows still line up.
 */
export function toCsv(rows: CsvRow[], columns?: string[]): string {
  const headers = columns ?? [...new Set(rows.flatMap((r) => Object.keys(r)))];
  const lines = [headers.map(escapeField).join(",")];

  for (const row of rows) {
    lines.push(headers.map((h) => escapeField(row[h])).join(","));
  }

  return lines.join("\r\n");
}

/**
 * Parses CSV into row objects keyed by the header row.
 *
 * Handles quoted fields containing commas, escaped quotes ("") and newlines.
 * Returns an empty array when the input has no data rows.
 */
export function fromCsv(input: string): Record<string, string>[] {
  const records = parseRecords(input);
  if (records.length === 0) return [];

  const [headers, ...dataRows] = records;

  return dataRows
    // A trailing newline yields a final record of one empty field; drop it.
    .filter((cells) => !(cells.length === 1 && cells[0] === ""))
    .map((cells) => {
      const row: Record<string, string> = {};
      headers.forEach((h, i) => {
        row[h] = cells[i] ?? "";
      });
      return row;
    });
}

/** Splits raw CSV text into records of fields, honouring quoted sections. */
function parseRecords(input: string): string[][] {
  const records: string[][] = [];
  let cells: string[] = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < input.length; i += 1) {
    const char = input[i];

    if (inQuotes) {
      if (char === '"') {
        if (input[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += char;
      }
      continue;
    }

    if (char === '"') {
      inQuotes = true;
    } else if (char === ",") {
      cells.push(field);
      field = "";
    } else if (char === "\r") {
      // Swallow the CR of a CRLF pair; the LF that follows ends the record.
      continue;
    } else if (char === "\n") {
      cells.push(field);
      records.push(cells);
      cells = [];
      field = "";
    } else {
      field += char;
    }
  }

  if (field !== "" || cells.length > 0) {
    cells.push(field);
    records.push(cells);
  }

  return records;
}
