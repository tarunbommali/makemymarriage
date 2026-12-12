type CsvContact = { name: string; numbers: string[] };

function parseRows(text: string) {
  const rows: string[][] = [];
  let row: string[] = [];
  let value = "";
  let state: "field" | "quoted" | "afterQuote" = "field";

  function endField() {
    row.push(value);
    value = "";
    state = "field";
  }

  function endRow() {
    endField();
    if (row.some((field) => field.trim())) rows.push(row);
    row = [];
  }

  function invalidCsv(): never {
    throw new Error("The CSV has malformed quoting. Export a fresh Google CSV and try again.");
  }

  for (let i = 0; i < text.length; i++) {
    const character = text[i];
    if (state === "quoted") {
      if (character !== '"') {
        value += character;
      } else if (text[i + 1] === '"') {
        value += '"';
        i++;
      } else {
        state = "afterQuote";
      }
      continue;
    }

    if (character === ",") {
      endField();
    } else if (character === "\n" || character === "\r") {
      endRow();
      if (character === "\r" && text[i + 1] === "\n") i++;
    } else if (state === "afterQuote") {
      invalidCsv();
    } else if (character === '"') {
      if (value) invalidCsv();
      state = "quoted";
    } else {
      value += character;
    }
  }

  if (state === "quoted") invalidCsv();
  endRow();
  return rows;
}

export function parseGoogleContactsCsv(text: string, limit: number): CsvContact[] {
  const [header, ...rows] = parseRows(text.replace(/^\uFEFF/, ""));
  if (!header) throw new Error("The CSV file is empty.");

  const headers = header.map((field) => field.trim().toLowerCase().replace(/\s+/g, " ").replace(/[–—]/g, "-"));
  const display = headers.indexOf("name");
  const nameColumns = [
    ["name prefix"], ["first name", "given name"], ["middle name", "additional name"],
    ["last name", "family name"], ["name suffix"],
  ].map((labels) => labels.map((label) => headers.indexOf(label)).find((index) => index >= 0) ?? -1);
  const phoneColumns = headers.flatMap((label, index) => {
    const match = /^phone (\d+)\s*-\s*value$/.exec(label);
    return match ? [{ index, position: Number(match[1]) }] : [];
  }).sort((a, b) => a.position - b.position);

  if ((display < 0 && nameColumns.every((index) => index < 0)) || !phoneColumns.length) {
    throw new Error("Choose a Google Contacts CSV with name and phone columns.");
  }
  if (!rows.length) throw new Error("The CSV doesn’t contain any contacts.");
  if (rows.length > limit) throw new Error(`Choose a CSV with up to ${limit} contacts at a time.`);

  return rows.map((row, index) => {
    if (row.length > header.length) throw new Error(`Contact row ${index + 1} has more fields than the header.`);
    const field = (position: number) => row[position]?.trim() ?? "";
    return {
      name: field(display) || nameColumns.map(field).filter(Boolean).join(" "),
      numbers: phoneColumns.map(({ index }) => field(index)).filter(Boolean),
    };
  });
}
