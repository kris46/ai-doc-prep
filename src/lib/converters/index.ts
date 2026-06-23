import type { ExtractionResult, SourceFormat } from '../types'
import { convertDocx } from './docx'
import { convertHtml } from './html'
import { convertPdf } from './pdf'
import { convertSheet } from './sheet'
import { convertText } from './text'

export async function extract(file: File, format: SourceFormat): Promise<ExtractionResult> {
  switch (format) {
    case 'pdf':
      return convertPdf(file)
    case 'docx':
      return convertDocx(file)
    case 'xlsx':
    case 'csv':
      return convertSheet(file)
    case 'html':
      return convertHtml(file)
    case 'txt':
      return convertText(file)
    default: {
      const exhaustiveCheck: never = format
      throw new Error(`No converter registered for format: ${exhaustiveCheck}`)
    }
  }
}
