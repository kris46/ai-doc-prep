import mammoth from 'mammoth'
import type { ExtractionResult } from '../types'
import { htmlStringToBlocks } from './html-to-blocks'

export async function convertDocx(file: File): Promise<ExtractionResult> {
  const warnings: string[] = []
  const arrayBuffer = await file.arrayBuffer()

  if (file.name.toLowerCase().endsWith('.doc')) {
    warnings.push(
      'This is a legacy .doc file. Mammoth only reliably reads .docx — conversion may be partial or fail. Re-saving as .docx first is recommended.',
    )
  }

  const { value: html, messages } = await mammoth.convertToHtml({ arrayBuffer })

  for (const message of messages) {
    if (message.type === 'warning') {
      warnings.push(message.message)
    }
  }

  const blocks = htmlStringToBlocks(html, warnings)

  if (blocks.length === 0) {
    warnings.push('No extractable text content was found in this document.')
  }

  return {
    format: 'docx',
    fileName: file.name,
    blocks,
    metadata: {},
    warnings,
  }
}
