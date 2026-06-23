import { estimateTokenCount } from './tokens'
import type { ChunkDetail, ExtractedBlock, ExtractionResult, ProcessingOptions, QualityReport } from './types'

function countWords(markdown: string): number {
  const stripped = markdown
    .replace(/```[\s\S]*?```/g, ' ') // code fences
    .replace(/[#>*_~`|-]/g, ' ') // common markdown syntax characters
    .replace(/\[(.*?)\]\(.*?\)/g, '$1') // links: keep the label text
  const matches = stripped.trim().match(/\S+/g)
  return matches ? matches.length : 0
}

export async function computeQualityReport(
  extraction: ExtractionResult,
  blocks: ExtractedBlock[],
  markdown: string,
  options: ProcessingOptions,
  chunkCount: number,
  chunkDetails: ChunkDetail[],
  extraWarnings: string[],
): Promise<QualityReport> {
  const headingCount = blocks.filter((b) => b.type === 'heading').length
  const tableCount = blocks.filter((b) => b.type === 'table').length
  const wordCount = countWords(markdown)
  const estimatedTokens = await estimateTokenCount(markdown)

  const issues: QualityReport['issues'] = [
    ...extraction.warnings.map((message) => ({ level: 'warning' as const, message })),
    ...extraWarnings.map((message) => ({ level: 'warning' as const, message })),
  ]

  if (headingCount === 0 && options.rules.generateToc) {
    issues.push({
      level: 'info',
      message: 'Table of Contents was skipped because no headings were detected.',
    })
  }
  if (blocks.length === 0) {
    issues.push({ level: 'warning', message: 'No content blocks were extracted from this file.' })
  }

  return {
    fileName: extraction.fileName,
    format: extraction.format,
    pageCount: extraction.pageCount,
    wordCount,
    charCount: markdown.length,
    estimatedTokens,
    headingCount,
    tableCount,
    chunkCount,
    chunkDetails,
    issues,
  }
}
