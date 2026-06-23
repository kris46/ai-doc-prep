import { describe, expect, it } from 'vitest'
import { UnsupportedFormatError, detectFormat } from '../format-detect'

function fileNamed(name: string): File {
  return new File(['content'], name)
}

describe('detectFormat', () => {
  it.each([
    ['report.pdf', 'pdf'],
    ['memo.docx', 'docx'],
    ['data.xlsx', 'xlsx'],
    ['data.xls', 'xlsx'],
    ['rows.csv', 'csv'],
    ['page.html', 'html'],
    ['page.htm', 'html'],
    ['notes.txt', 'txt'],
  ] as const)('maps %s to %s', (name, expected) => {
    expect(detectFormat(fileNamed(name))).toBe(expected)
  })

  it('is case-insensitive on the extension', () => {
    expect(detectFormat(fileNamed('REPORT.PDF'))).toBe('pdf')
  })

  it('throws UnsupportedFormatError for unknown extensions', () => {
    expect(() => detectFormat(fileNamed('archive.zip'))).toThrow(UnsupportedFormatError)
  })

  it('throws UnsupportedFormatError for files with no extension', () => {
    expect(() => detectFormat(fileNamed('README'))).toThrow(UnsupportedFormatError)
  })
})
