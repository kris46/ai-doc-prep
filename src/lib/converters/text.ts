import type { ExtractedBlock, ExtractionResult } from '../types'

export async function convertText(file: File): Promise<ExtractionResult> {
  const text = await file.text()
  const warnings: string[] = []

  const blocks: ExtractedBlock[] = text
    .split(/\n\s*\n/)
    .map((p) => p.replace(/\s+/g, ' ').trim())
    .filter(Boolean)
    .map((text) => ({ type: 'paragraph' as const, text }))

  if (blocks.length === 0) {
    warnings.push('This text file appears to be empty.')
  }

  return {
    format: 'txt',
    fileName: file.name,
    blocks,
    metadata: {},
    warnings,
  }
}
