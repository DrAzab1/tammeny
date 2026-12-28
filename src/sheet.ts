// Files a spreadsheet opens. A cell that starts like a formula is written as text, so opening the file never runs anything.
export const plainCell = (x: string) => (/^[=+\-@\t\r]/.test(x) ? `'${x}` : x)
export const csvOf = (rows: string[][]) => `\uFEFF${rows.map((r) => r.map((c) => `"${plainCell(c).replace(/"/g, '""')}"`).join(',')).join('\r\n')}`
const CRC = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0 })
const crc = (b: Uint8Array) => { let c = 0xffffffff; for (const x of b) c = CRC[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0 }
const esc = (x: string) => x.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
/** A small Excel workbook: one sheet, text only, right to left in Arabic. */
export function xlsx(rows: string[][], rtl: boolean): Uint8Array<ArrayBuffer> {
  const X = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', P = 'http://schemas.openxmlformats.org/', at = (c: number) => String.fromCharCode(65 + c)
  const files: [string, string][] = [
    ['[Content_Types].xml', `${X}<Types xmlns="${P}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>`],
    ['_rels/.rels', `${X}<Relationships xmlns="${P}package/2006/relationships"><Relationship Id="r1" Type="${P}officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ['xl/workbook.xml', `${X}<workbook xmlns="${P}spreadsheetml/2006/main" xmlns:r="${P}officeDocument/2006/relationships"><sheets><sheet name="Report" sheetId="1" r:id="r1"/></sheets></workbook>`],
    ['xl/_rels/workbook.xml.rels', `${X}<Relationships xmlns="${P}package/2006/relationships"><Relationship Id="r1" Type="${P}officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>`],
    ['xl/worksheets/sheet1.xml', `${X}<worksheet xmlns="${P}spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"${rtl ? ' rightToLeft="1"' : ''}/></sheetViews><cols><col min="1" max="6" width="34" customWidth="1"/></cols><sheetData>${rows.map((r, i) => `<row r="${i + 1}">${r.map((c, j) => `<c r="${at(j)}${i + 1}" t="inlineStr"><is><t xml:space="preserve">${esc(c)}</t></is></c>`).join('')}</row>`).join('')}</sheetData></worksheet>`],
  ]
  const T = new TextEncoder(), out: number[] = [], dir: number[] = [], n2 = (x: number) => [x & 255, (x >> 8) & 255], n4 = (x: number) => [...n2(x & 0xffff), ...n2(x >>> 16)]
  for (const [name, text] of files) {
    const b = T.encode(text), nm = [...T.encode(name)], head = [...n2(20), ...n2(0x800), ...n2(0), ...n2(0), ...n2(0x5c21), ...n4(crc(b)), ...n4(b.length), ...n4(b.length), ...n2(nm.length), ...n2(0)], from = out.length
    out.push(...n4(0x04034b50), ...head, ...nm); for (const x of b) out.push(x)
    dir.push(...n4(0x02014b50), ...n2(20), ...head, ...n2(0), ...n2(0), ...n2(0), ...n4(0), ...n4(from), ...nm)
  }
  return new Uint8Array([...out, ...dir, ...n4(0x06054b50), ...n2(0), ...n2(0), ...n2(files.length), ...n2(files.length), ...n4(dir.length), ...n4(out.length), ...n2(0)])
}
export function saveFile(name: string, data: string | Uint8Array<ArrayBuffer>, type: string) {
  const url = URL.createObjectURL(new Blob([data], { type })), a = document.createElement('a')
  a.href = url; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000)
}
