import { describe, expect, it } from 'vitest'
import * as XLSX from 'xlsx'
import { convertSheet } from '../converters/sheet'

describe('convertSheet — CSV', () => {
  it('renders rows into a single Markdown table', async () => {
    const file = new File(['name,score\nAlice,90\nBob,85\n'], 'scores.csv', { type: 'text/csv' })
    const result = await convertSheet(file)
    expect(result.format).toBe('csv')
    const table = result.blocks.find((b) => b.type === 'table')
    expect(table?.text).toContain('| name | score |')
    expect(table?.text).toContain('| Alice | 90 |')
  })

  it('reports no data found for an empty file', async () => {
    const file = new File([''], 'empty.csv', { type: 'text/csv' })
    const result = await convertSheet(file)
    expect(result.blocks).toHaveLength(0)
    expect(result.warnings.some((w) => /no data/i.test(w))).toBe(true)
  })
})

describe('convertSheet — XLSX', () => {
  it('adds a heading per sheet when there are multiple sheets', async () => {
    const workbook = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet([['x'], [1], [2]]), 'Revenue')
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet([['y'], [3], [4]]), 'Costs')
    const buffer = XLSX.write(workbook, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer
    const file = new File([buffer], 'book.xlsx')

    const result = await convertSheet(file)
    const headings = result.blocks.filter((b) => b.type === 'heading').map((b) => b.text)
    expect(headings).toEqual(['Revenue', 'Costs'])
    expect(result.metadata.sheetNames).toEqual(['Revenue', 'Costs'])
  })

  it('omits the sheet heading when there is only one sheet', async () => {
    const workbook = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet([['x'], [1]]), 'Sheet1')
    const buffer = XLSX.write(workbook, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer
    const file = new File([buffer], 'single.xlsx')

    const result = await convertSheet(file)
    expect(result.blocks.some((b) => b.type === 'heading')).toBe(false)
  })
})
