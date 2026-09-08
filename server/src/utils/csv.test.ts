import { toCsv, fromCsv } from "./csv.js";

describe("toCsv", () => {
  it("writes a header row and values in column order", () => {
    const csv = toCsv([{ name: "Maize", qty: 100 }], ["name", "qty"]);
    expect(csv).toBe("name,qty\r\nMaize,100");
  });

  it("quotes fields containing a delimiter, quote or newline", () => {
    const csv = toCsv(
      [{ a: "x,y", b: 'say "hi"', c: "line1\nline2" }],
      ["a", "b", "c"],
    );
    expect(csv).toBe('a,b,c\r\n"x,y","say ""hi""","line1\nline2"');
  });

  it("renders null and undefined as empty fields", () => {
    expect(toCsv([{ a: null, b: undefined, c: 0 }], ["a", "b", "c"])).toBe("a,b,c\r\n,,0");
  });

  it("serialises dates as ISO strings", () => {
    const csv = toCsv([{ d: new Date("2026-09-04T10:00:00.000Z") }], ["d"]);
    expect(csv).toBe("d\r\n2026-09-04T10:00:00.000Z");
  });

  it("unions keys across sparse rows when no columns are given", () => {
    const csv = toCsv([{ a: 1 }, { b: 2 }]);
    expect(csv).toBe("a,b\r\n1,\r\n,2");
  });

  it("emits only a header for no rows", () => {
    expect(toCsv([], ["a", "b"])).toBe("a,b");
  });
});

describe("fromCsv", () => {
  it("parses a header row into keyed objects", () => {
    expect(fromCsv("name,qty\r\nMaize,100")).toEqual([{ name: "Maize", qty: "100" }]);
  });

  it("parses quoted fields with delimiters, quotes and newlines", () => {
    const rows = fromCsv('a,b,c\r\n"x,y","say ""hi""","line1\nline2"');
    expect(rows).toEqual([{ a: "x,y", b: 'say "hi"', c: "line1\nline2" }]);
  });

  it("accepts LF-only line endings", () => {
    expect(fromCsv("a,b\n1,2")).toEqual([{ a: "1", b: "2" }]);
  });

  it("ignores a trailing newline", () => {
    expect(fromCsv("a,b\r\n1,2\r\n")).toEqual([{ a: "1", b: "2" }]);
  });

  it("returns an empty array for a header-only or empty input", () => {
    expect(fromCsv("a,b")).toEqual([]);
    expect(fromCsv("")).toEqual([]);
  });

  it("fills missing trailing cells with empty strings", () => {
    expect(fromCsv("a,b,c\r\n1,2")).toEqual([{ a: "1", b: "2", c: "" }]);
  });

  it("round-trips through toCsv", () => {
    const original = [
      { name: 'Odd "name", with comma', qty: "12", note: "multi\nline" },
      { name: "Simple", qty: "3", note: "" },
    ];
    expect(fromCsv(toCsv(original, ["name", "qty", "note"]))).toEqual(original);
  });
});
