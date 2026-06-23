import { extract } from './converters'
import { detectFormat } from './format-detect'
import { generateMarkdown } from './markdown'
import { downgradeHeadings, dropTables, mergeBrokenParagraphs, removeRepeatedHeaders } from './normalize'
import { computeQualityReport } from './analyze'
import type { ExtractionResult, PipelineResult, ProcessingOptions } from './types'

export type ProgressStage =
  | 'detecting'
  | 'extracting'
  | 'normalizing'
  | 'applying-rules'
  | 'generating'
  | 'analyzing'
  | 'done'

export type OnProgress = (stage: ProgressStage) => void

export async function runPipeline(
  file: File,
  options: ProcessingOptions,
  onProgress?: OnProgress,
): Promise<PipelineResult> {
  onProgress?.('detecting')
  const format = detectFormat(file)

  onProgress?.('extracting')
  const extraction = await extract(file, format)

  onProgress?.('normalizing')
  let blocks = extraction.blocks
  const ruleWarnings: string[] = []

  if (!options.rules.detectHeadings) {
    blocks = downgradeHeadings(blocks)
  }
  if (options.rules.mergeBrokenParagraphs) {
    blocks = mergeBrokenParagraphs(blocks)
  }
  if (options.rules.removeRepeatedHeaders) {
    const result = removeRepeatedHeaders(blocks, extraction.pageCount)
    blocks = result.blocks
    if (result.removedCount > 0) {
      ruleWarnings.push(
        `Removed ${result.removedCount} repeated header/footer line(s) that appeared across multiple pages.`,
      )
    }
  }

  onProgress?.('applying-rules')
  if (!options.rules.preserveTables) {
    const result = dropTables(blocks)
    blocks = result.blocks
    if (result.removedCount > 0) {
      ruleWarnings.push(`Removed ${result.removedCount} table(s) because "Preserve Tables" was turned off.`)
    }
  }

  const normalizedExtraction: ExtractionResult = { ...extraction, blocks }

  onProgress?.('generating')
  const {
    markdown,
    chunkCount,
    chunkDetails,
    blocks: finalBlocks,
  } = await generateMarkdown(normalizedExtraction, options)

  onProgress?.('analyzing')
  const report = await computeQualityReport(
    normalizedExtraction,
    finalBlocks,
    markdown,
    options,
    chunkCount,
    chunkDetails,
    ruleWarnings,
  )

  onProgress?.('done')
  return { markdown, report, extraction: normalizedExtraction }
}
