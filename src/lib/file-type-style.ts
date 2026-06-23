import { FileSpreadsheet, FileText, type LucideIcon, Code2, File } from 'lucide-react'
import type { SourceFormat } from './types'

interface FileTypeStyle {
  className: string
  Icon: LucideIcon
}

const STYLES: Record<SourceFormat, FileTypeStyle> = {
  pdf: { className: 'pdf', Icon: FileText },
  docx: { className: 'docx', Icon: FileText },
  xlsx: { className: 'sheet', Icon: FileSpreadsheet },
  csv: { className: 'sheet', Icon: FileSpreadsheet },
  html: { className: 'html', Icon: Code2 },
  txt: { className: 'txt', Icon: File },
}

export function fileTypeStyle(format: SourceFormat | null): FileTypeStyle {
  return format ? STYLES[format] : { className: 'txt', Icon: File }
}
