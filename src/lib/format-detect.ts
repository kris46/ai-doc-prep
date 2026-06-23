import type { SourceFormat } from './types'

const EXTENSION_MAP: Record<string, SourceFormat> = {
  pdf: 'pdf',
  docx: 'docx',
  doc: 'docx', // best-effort: mammoth only truly understands .docx, we warn for .doc
  xlsx: 'xlsx',
  xls: 'xlsx',
  csv: 'csv',
  tsv: 'csv',
  html: 'html',
  htm: 'html',
  txt: 'txt',
  md: 'txt',
}

export class UnsupportedFormatError extends Error {
  extension: string
  constructor(extension: string) {
    super(`"${extension || 'unknown'}" files aren't supported yet.`)
    this.name = 'UnsupportedFormatError'
    this.extension = extension
  }
}

export function detectFormat(file: File): SourceFormat {
  const extension = file.name.split('.').pop()?.toLowerCase() ?? ''
  const format = EXTENSION_MAP[extension]
  if (!format) {
    throw new UnsupportedFormatError(extension)
  }
  return format
}

export const SUPPORTED_EXTENSIONS = Object.keys(EXTENSION_MAP)
export const ACCEPT_ATTRIBUTE = SUPPORTED_EXTENSIONS.map((ext) => `.${ext}`).join(',')
