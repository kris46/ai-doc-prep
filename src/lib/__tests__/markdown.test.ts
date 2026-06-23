import { describe, expect, it } from 'vitest'
import { generateMarkdown } from '../markdown'
import { DEFAULT_CHUNKING, DEFAULT_RULES } from '../types'
import type { ExtractedBlock, ExtractionResult, ProcessingOptions } from '../types'

function makeExtraction(blocks: ExtractedBlock[], overrides: Partial<ExtractionResult> = {}): ExtractionResult {
  return {
    format: 'pdf',
    fileName: 'report.pdf',
    blocks,
    metadata: {},
    warnings: [],
    ...overrides,
  }
}

function makeOptions(overrides: Partial<ProcessingOptions> = {}): ProcessingOptions {
  return {
    profile: 'standard',
    rules: DEFAULT_RULES,
    chunking: DEFAULT_CHUNKING,
    ...overrides,
  }
}

describe('generateMarkdown — standard profile', () => {
  it('renders headings, paragraphs and tables in order', async () => {
    const blocks: ExtractedBlock[] = [
      { type: 'heading', text: 'Executive Summary', level: 1 },
      { type: 'paragraph', text: 'Revenue grew 12% year over year.' },
      { type: 'table', text: '| Q1 | 100 |\n| --- | --- |\n| Q2 | 120 |' },
    ]
    const { markdown } = await generateMarkdown(makeExtraction(blocks), makeOptions())
    expect(markdown).toContain('# Executive Summary')
    expect(markdown).toContain('Revenue grew 12% year over year.')
    expect(markdown).toContain('| Q1 | 100 |')
  })

  it('shifts heading levels so the shallowest heading becomes H1', async () => {
    const blocks: ExtractedBlock[] = [
      { type: 'heading', text: 'Top', level: 3 },
      { type: 'heading', text: 'Sub', level: 4 },
    ]
    const { markdown } = await generateMarkdown(makeExtraction(blocks), makeOptions())
    expect(markdown).toContain('# Top')
    expect(markdown).toContain('## Sub')
  })

  it('omits front matter when extractMetadata is off', async () => {
    const blocks: ExtractedBlock[] = [{ type: 'paragraph', text: 'Hello' }]
    const options = makeOptions({ rules: { ...DEFAULT_RULES, extractMetadata: false } })
    const { markdown } = await generateMarkdown(makeExtraction(blocks), options)
    expect(markdown.startsWith('---')).toBe(false)
  })

  it('includes a YAML front matter block when extractMetadata is on', async () => {
    const blocks: ExtractedBlock[] = [{ type: 'paragraph', text: 'Hello' }]
    const { markdown } = await generateMarkdown(makeExtraction(blocks), makeOptions())
    expect(markdown).toMatch(/^---\n/)
    expect(markdown).toContain('source: "report.pdf"')
  })

  it('builds a table of contents linking to detected headings', async () => {
    const blocks: ExtractedBlock[] = [
      { type: 'heading', text: 'Intro', level: 1 },
      { type: 'paragraph', text: 'Body' },
      { type: 'heading', text: 'Risks', level: 1 },
    ]
    const { markdown } = await generateMarkdown(makeExtraction(blocks), makeOptions())
    expect(markdown).toContain('## Table of Contents')
    expect(markdown).toContain('[Intro](#intro)')
    expect(markdown).toContain('[Risks](#risks)')
  })

  it('skips the table of contents when there are no headings', async () => {
    const blocks: ExtractedBlock[] = [{ type: 'paragraph', text: 'Just a paragraph.' }]
    const { markdown } = await generateMarkdown(makeExtraction(blocks), makeOptions())
    expect(markdown).not.toContain('Table of Contents')
  })
})

describe('generateMarkdown — rag profile chunking', () => {
  it('wraps each chunk in source/chunk front matter', async () => {
    const blocks: ExtractedBlock[] = Array.from({ length: 20 }, (_, i) => ({
      type: 'paragraph' as const,
      text: `Paragraph number ${i} with enough filler text to add up token count over time.`,
    }))
    const options = makeOptions({ profile: 'rag', chunking: { enabled: true, maxTokens: 40 } })
    const { markdown, chunkCount } = await generateMarkdown(makeExtraction(blocks), options)
    expect(chunkCount).toBeGreaterThan(1)
    expect(markdown).toContain('chunk: 001')
    expect(markdown).toMatch(/total_chunks: \d{3}/)
  })
})

describe('generateMarkdown — meeting-notes profile', () => {
  it('buckets paragraphs into Attendees/Decisions/Action Items/Notes', async () => {
    const blocks: ExtractedBlock[] = [
      { type: 'heading', text: 'Weekly Sync', level: 1 },
      { type: 'paragraph', text: 'Attendees: Alice, Bob, Priya.' },
      { type: 'paragraph', text: 'We decided to ship the v2 API next sprint.' },
      { type: 'paragraph', text: 'Action item: Bob to update the API docs by Friday.' },
      { type: 'paragraph', text: 'The weather was nice outside today.' },
    ]
    const { markdown } = await generateMarkdown(makeExtraction(blocks), makeOptions({ profile: 'meeting-notes' }))
    expect(markdown).toContain('# Attendees')
    expect(markdown).toContain('# Decisions')
    expect(markdown).toContain('# Action Items')
    expect(markdown).toContain('# Notes')
    expect(markdown).toContain('The weather was nice outside today.')
  })
})
