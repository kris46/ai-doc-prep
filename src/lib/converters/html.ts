import type { ExtractionResult } from '../types'
import { htmlStringToBlocks } from './html-to-blocks'

export async function convertHtml(file: File): Promise<ExtractionResult> {
  const text = await file.text()
  const warnings: string[] = []
  const blocks = htmlStringToBlocks(text, warnings)

  const parser = new DOMParser()
  const doc = parser.parseFromString(text, 'text/html')
  const title = doc.querySelector('title')?.textContent?.trim()

  if (blocks.length === 0) {
    warnings.push('No extractable text content was found in this HTML file.')
  }

  return {
    format: 'html',
    fileName: file.name,
    blocks,
    metadata: { title },
    warnings,
  }
}
