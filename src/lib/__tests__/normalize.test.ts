import { describe, expect, it } from 'vitest'
import {
  downgradeHeadings,
  dropTables,
  mergeBrokenParagraphs,
  removeRepeatedHeaders,
} from '../normalize'
import type { ExtractedBlock } from '../types'

describe('mergeBrokenParagraphs', () => {
  it('joins consecutive paragraph lines that wrap mid-sentence', () => {
    const blocks: ExtractedBlock[] = [
      { type: 'paragraph', text: 'The company reported', page: 1 },
      { type: 'paragraph', text: 'strong growth during', page: 1 },
      { type: 'paragraph', text: 'the quarter.', page: 1 },
    ]
    const result = mergeBrokenParagraphs(blocks)
    expect(result).toHaveLength(1)
    expect(result[0].text).toBe('The company reported strong growth during the quarter.')
  })

  it('does not merge across a sentence boundary', () => {
    const blocks: ExtractedBlock[] = [
      { type: 'paragraph', text: 'First sentence ends here.', page: 1 },
      { type: 'paragraph', text: 'Second sentence starts here.', page: 1 },
    ]
    const result = mergeBrokenParagraphs(blocks)
    expect(result).toHaveLength(2)
  })

  it('does not merge a paragraph into a heading', () => {
    const blocks: ExtractedBlock[] = [
      { type: 'heading', text: 'Executive Summary', level: 1, page: 1 },
      { type: 'paragraph', text: 'This is the body text.', page: 1 },
    ]
    const result = mergeBrokenParagraphs(blocks)
    expect(result).toHaveLength(2)
    expect(result[0].type).toBe('heading')
  })

  it('does not merge across a page boundary', () => {
    const blocks: ExtractedBlock[] = [
      { type: 'paragraph', text: 'This line is unfinished', page: 1 },
      { type: 'paragraph', text: 'and this is on the next page', page: 2 },
    ]
    const result = mergeBrokenParagraphs(blocks)
    expect(result).toHaveLength(2)
  })
})

describe('removeRepeatedHeaders', () => {
  const topics = ['Alpha', 'Beta', 'Gamma', 'Delta', 'Epsilon', 'Zeta', 'Eta', 'Theta']

  function makePages(pageCount: number): ExtractedBlock[] {
    const blocks: ExtractedBlock[] = []
    for (let page = 1; page <= pageCount; page += 1) {
      blocks.push({ type: 'paragraph', text: 'Annual Report 2025', page })
      blocks.push({ type: 'paragraph', text: `Body content about topic ${topics[page - 1]}.`, page })
      blocks.push({ type: 'paragraph', text: `Page ${page} of ${pageCount}`, page })
    }
    return blocks
  }

  it('removes lines that repeat across most pages, normalizing digits', () => {
    const blocks = makePages(6)
    const { blocks: result, removedCount } = removeRepeatedHeaders(blocks, 6)
    expect(removedCount).toBe(12) // "Annual Report 2025" x6 + "Page N of 6" x6
    expect(result).toHaveLength(6)
    expect(result.every((b) => b.text.startsWith('Body content'))).toBe(true)
  })

  it('leaves content untouched when there are too few pages to judge repetition', () => {
    const blocks = makePages(2)
    const { blocks: result, removedCount } = removeRepeatedHeaders(blocks, 2)
    expect(removedCount).toBe(0)
    expect(result).toHaveLength(blocks.length)
  })

  it('does not remove unique body content', () => {
    const blocks = makePages(5)
    const { blocks: result } = removeRepeatedHeaders(blocks, 5)
    for (let page = 1; page <= 5; page += 1) {
      expect(result.some((b) => b.text === `Body content about topic ${topics[page - 1]}.`)).toBe(true)
    }
  })
})

describe('downgradeHeadings', () => {
  it('converts all headings to paragraphs and clears the level', () => {
    const blocks: ExtractedBlock[] = [
      { type: 'heading', text: 'Title', level: 1 },
      { type: 'paragraph', text: 'Body' },
    ]
    const result = downgradeHeadings(blocks)
    expect(result[0]).toEqual({ type: 'paragraph', text: 'Title', level: undefined })
    expect(result[1]).toEqual(blocks[1])
  })
})

describe('dropTables', () => {
  it('removes table blocks and reports how many were removed', () => {
    const blocks: ExtractedBlock[] = [
      { type: 'paragraph', text: 'Intro' },
      { type: 'table', text: '| a | b |\n| --- | --- |\n| 1 | 2 |' },
      { type: 'table', text: '| c | d |\n| --- | --- |\n| 3 | 4 |' },
    ]
    const { blocks: result, removedCount } = dropTables(blocks)
    expect(removedCount).toBe(2)
    expect(result).toHaveLength(1)
    expect(result[0].type).toBe('paragraph')
  })
})
