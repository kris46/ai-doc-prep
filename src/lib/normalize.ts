import type { ExtractedBlock } from './types'

const SENTENCE_END = /[.!?:;"')\]]\s*$/

/**
 * PDF text extraction yields one block per visual line, since pdf.js has no
 * concept of paragraphs. This merges consecutive paragraph lines back
 * together when the first doesn't end a sentence and the next continues
 * one (e.g. starts lowercase) — the "Merge Broken Lines" feature.
 */
export function mergeBrokenParagraphs(blocks: ExtractedBlock[]): ExtractedBlock[] {
  const merged: ExtractedBlock[] = []

  for (const block of blocks) {
    const prev = merged[merged.length - 1]
    const canMerge =
      prev &&
      prev.type === 'paragraph' &&
      block.type === 'paragraph' &&
      prev.page === block.page &&
      !SENTENCE_END.test(prev.text)

    if (canMerge && prev) {
      prev.text = `${prev.text} ${block.text}`.replace(/\s+/g, ' ').trim()
    } else {
      merged.push({ ...block })
    }
  }

  return merged
}

function normalizeForComparison(text: string): string {
  return text.toLowerCase().replace(/\d+/g, '#').replace(/\s+/g, ' ').trim()
}

/**
 * Detects lines that repeat near-verbatim across many pages (running headers,
 * footers, "Page N of M" stamps) and removes them. Page numbers are
 * normalized to "#" before comparison so "Page 3" and "Page 4" still match.
 */
export function removeRepeatedHeaders(
  blocks: ExtractedBlock[],
  pageCount: number | undefined,
): { blocks: ExtractedBlock[]; removedCount: number } {
  if (!pageCount || pageCount < 3) {
    return { blocks, removedCount: 0 }
  }

  const frequency = new Map<string, number>()
  for (const block of blocks) {
    if (block.page === undefined) continue
    const key = normalizeForComparison(block.text)
    if (!key || key.length > 80) continue // long lines are unlikely to be running headers
    frequency.set(key, (frequency.get(key) ?? 0) + 1)
  }

  const threshold = Math.max(3, Math.ceil(pageCount * 0.4))
  const repeatedKeys = new Set(
    [...frequency.entries()].filter(([, count]) => count >= threshold).map(([key]) => key),
  )

  if (repeatedKeys.size === 0) {
    return { blocks, removedCount: 0 }
  }

  let removedCount = 0
  const kept = blocks.filter((block) => {
    const key = normalizeForComparison(block.text)
    if (key && repeatedKeys.has(key)) {
      removedCount += 1
      return false
    }
    return true
  })

  return { blocks: kept, removedCount }
}

/** Strips heading classification from every block (the "Detect Headings" toggle, off). */
export function downgradeHeadings(blocks: ExtractedBlock[]): ExtractedBlock[] {
  return blocks.map((block) =>
    block.type === 'heading' ? { ...block, type: 'paragraph' as const, level: undefined } : block,
  )
}

/** Drops table blocks entirely (the "Preserve Tables" toggle, off). */
export function dropTables(blocks: ExtractedBlock[]): { blocks: ExtractedBlock[]; removedCount: number } {
  let removedCount = 0
  const kept = blocks.filter((block) => {
    if (block.type === 'table') {
      removedCount += 1
      return false
    }
    return true
  })
  return { blocks: kept, removedCount }
}
