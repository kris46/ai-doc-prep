import { describe, expect, it } from 'vitest'
import { computeQualityReport } from '../analyze'
import { DEFAULT_CHUNKING, DEFAULT_RULES } from '../types'
import type { ExtractedBlock, ExtractionResult, ProcessingOptions } from '../types'

function makeExtraction(overrides: Partial<ExtractionResult> = {}): ExtractionResult {
  return {
    format: 'pdf',
    fileName: 'report.pdf',
    blocks: [],
    metadata: {},
    warnings: [],
    ...overrides,
  }
}

const baseOptions: ProcessingOptions = {
  profile: 'standard',
  rules: DEFAULT_RULES,
  chunking: DEFAULT_CHUNKING,
}

describe('computeQualityReport', () => {
  it('counts headings and tables from the final block list', async () => {
    const blocks: ExtractedBlock[] = [
      { type: 'heading', text: 'Title', level: 1 },
      { type: 'table', text: '| a |\n| --- |\n| 1 |' },
      { type: 'paragraph', text: 'Some words here in a sentence.' },
    ]
    const report = await computeQualityReport(
      makeExtraction({ blocks }),
      blocks,
      '# Title\n\n| a |\n| --- |\n| 1 |\n\nSome words here in a sentence.',
      baseOptions,
      1,
      [],
      [],
    )
    expect(report.headingCount).toBe(1)
    expect(report.tableCount).toBe(1)
    expect(report.wordCount).toBeGreaterThan(0)
    expect(report.estimatedTokens).toBeGreaterThan(0)
  })

  it('surfaces extraction warnings as issues', async () => {
    const extraction = makeExtraction({ warnings: ['Could not parse page 4.'] })
    const report = await computeQualityReport(extraction, [], '', baseOptions, 1, [], [])
    expect(report.issues).toContainEqual({ level: 'warning', message: 'Could not parse page 4.' })
  })

  it('flags an empty block list', async () => {
    const report = await computeQualityReport(makeExtraction(), [], '', baseOptions, 1, [], [])
    expect(report.issues.some((i) => /no content blocks/i.test(i.message))).toBe(true)
  })

  it('notes when the TOC was skipped due to no headings', async () => {
    const report = await computeQualityReport(
      makeExtraction({ blocks: [{ type: 'paragraph', text: 'hi' }] }),
      [{ type: 'paragraph', text: 'hi' }],
      'hi',
      baseOptions,
      1,
      [],
      [],
    )
    expect(report.issues.some((i) => /table of contents was skipped/i.test(i.message))).toBe(true)
  })
})
