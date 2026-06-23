import * as XLSX from 'xlsx'
import type { ExtractedBlock, ExtractionResult } from '../types'

// Hard caps so a 200k-row spreadsheet can't freeze the browser tab.
// These are deliberately conservative for an in-browser MVP; see README.
const MAX_ROWS_PER_SHEET = 1000
const MAX_COLS_PER_SHEET = 40

function escapeCell(value: unknown): string {
  const text = value === null || value === undefined ? '' : String(value)
  return text.replace(/\|/g, '\\|').replace(/\n/g, ' ')
}

function sheetToMarkdownTable(rows: unknown[][], warnings: string[], sheetName: string): string {
  if (rows.length === 0) return ''

  let truncatedRows = false
  let truncatedCols = false

  let working = rows
  if (working.length > MAX_ROWS_PER_SHEET) {
    working = working.slice(0, MAX_ROWS_PER_SHEET)
    truncatedRows = true
  }

  const colCount = Math.max(...working.map((r) => r.length))
  const cappedColCount = Math.min(colCount, MAX_COLS_PER_SHEET)
  if (colCount > MAX_COLS_PER_SHEET) truncatedCols = true

  const [header, ...body] = working.map((row) => {
    const cells = row.slice(0, cappedColCount).map(escapeCell)
    while (cells.length < cappedColCount) cells.push('')
    return cells
  })

  const lines = [
    `| ${header.join(' | ')} |`,
    `| ${header.map(() => '---').join(' | ')} |`,
    ...body.map((row) => `| ${row.join(' | ')} |`),
  ]

  if (truncatedRows) {
    warnings.push(
      `Sheet "${sheetName}" has more than ${MAX_ROWS_PER_SHEET} rows — output was truncated to the first ${MAX_ROWS_PER_SHEET} to keep the browser responsive.`,
    )
  }
  if (truncatedCols) {
    warnings.push(`Sheet "${sheetName}" has more than ${MAX_COLS_PER_SHEET} columns — extra columns were dropped.`)
  }

  return lines.join('\n')
}

export async function convertSheet(file: File): Promise<ExtractionResult> {
  const warnings: string[] = []
  const isCsv = /\.(csv|tsv)$/i.test(file.name)

  const workbook = isCsv
    ? XLSX.read(await file.text(), { type: 'string' })
    : XLSX.read(await file.arrayBuffer(), { type: 'array' })

  const blocks: ExtractedBlock[] = []
  const sheetNames = workbook.SheetNames

  sheetNames.forEach((sheetName) => {
    const sheet = workbook.Sheets[sheetName]
    const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, raw: false, defval: '' })
    const nonEmptyRows = rows.filter((row) => row.some((cell) => String(cell ?? '').trim() !== ''))

    if (nonEmptyRows.length === 0) return

    // Only show a sheet heading when there's more than one sheet, or it's
    // not the generic single-sheet CSV case.
    if (sheetNames.length > 1) {
      blocks.push({ type: 'heading', text: sheetName, level: 2 })
    }

    const md = sheetToMarkdownTable(nonEmptyRows, warnings, sheetName)
    if (md) blocks.push({ type: 'table', text: md })
  })

  if (blocks.length === 0) {
    warnings.push('No data rows were found in this spreadsheet.')
  }

  return {
    format: isCsv ? 'csv' : 'xlsx',
    fileName: file.name,
    blocks,
    metadata: { sheetNames },
    warnings,
  }
}
