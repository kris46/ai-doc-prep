import { chunkSegments } from './chunk'
import type { ChunkDetail, ExtractedBlock, ExtractionResult, ProcessingOptions } from './types'

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
}

/** Shift heading levels so the shallowest detected heading becomes `baseLevel`. */
function normalizeHeadingLevels(blocks: ExtractedBlock[], baseLevel: number): ExtractedBlock[] {
  const headingLevels = blocks.filter((b) => b.type === 'heading' && b.level).map((b) => b.level as number)
  if (headingLevels.length === 0) return blocks
  const min = Math.min(...headingLevels)
  const shift = baseLevel - min
  if (shift === 0) return blocks
  return blocks.map((b) => {
    if (b.type !== 'heading' || !b.level) return b
    const level = Math.min(6, Math.max(1, b.level + shift))
    return { ...b, level }
  })
}

function renderBlock(block: ExtractedBlock): string {
  switch (block.type) {
    case 'heading':
      return `${'#'.repeat(block.level ?? 2)} ${block.text}`
    case 'table':
      return block.text
    case 'list-item':
      return `- ${block.text}`
    case 'code':
      return `\`\`\`\n${block.text}\n\`\`\``
    case 'paragraph':
    case 'raw':
    default:
      return block.text
  }
}

function buildToc(blocks: ExtractedBlock[]): string | null {
  const headings = blocks.filter((b) => b.type === 'heading' && b.level)
  if (headings.length === 0) return null
  const minLevel = Math.min(...headings.map((h) => h.level as number))
  const lines = headings.map((h) => {
    const indent = '  '.repeat((h.level as number) - minLevel)
    const slug = slugify(h.text)
    return `${indent}- [${h.text}](#${slug})`
  })
  return ['## Table of Contents', '', ...lines].join('\n')
}

function buildFrontMatter(extraction: ExtractionResult, opts: ProcessingOptions): string | null {
  if (!opts.rules.extractMetadata) return null
  const title = extraction.metadata.title || extraction.fileName
  const lines = [
    '---',
    `title: "${title.replace(/"/g, '\\"')}"`,
    `source: "${extraction.fileName}"`,
    `format: ${extraction.format}`,
  ]
  if (extraction.pageCount) lines.push(`pages: ${extraction.pageCount}`)
  if (extraction.metadata.author) lines.push(`author: "${extraction.metadata.author.replace(/"/g, '\\"')}"`)
  lines.push(`generated_at: "${new Date().toISOString()}"`)
  lines.push('---')
  return lines.join('\n')
}

const MEETING_BUCKETS = [
  { heading: 'Attendees', pattern: /\b(attendee|attendees|present|participants?)\b\s*[:-]/i },
  { heading: 'Decisions', pattern: /\b(decision|decided|agreed|resolved)\b/i },
  { heading: 'Action Items', pattern: /\b(action item|to-?do|assigned to|owner:)\b/i },
  { heading: 'Risks', pattern: /\b(risk|blocker|concern|issue)\b/i },
  { heading: 'Follow Up', pattern: /\b(follow[\s-]?up|next step|next meeting)\b/i },
] as const

/**
 * Best-effort keyword bucketing into meeting-note sections. This is a
 * heuristic, not NLP — a paragraph is filed under the first bucket whose
 * keywords appear in it, and anything unmatched falls into "Notes".
 */
function applyMeetingNotesProfile(blocks: ExtractedBlock[]): ExtractedBlock[] {
  const buckets = new Map<string, ExtractedBlock[]>(MEETING_BUCKETS.map((b) => [b.heading, []]))
  const notes: ExtractedBlock[] = []

  for (const block of blocks) {
    if (block.type === 'heading') continue // re-structuring replaces the original hierarchy
    const match = MEETING_BUCKETS.find((b) => b.pattern.test(block.text))
    if (match) {
      buckets.get(match.heading)!.push(block)
    } else {
      notes.push(block)
    }
  }
  if (notes.length) buckets.set('Notes', notes)

  const result: ExtractedBlock[] = []
  for (const [heading, items] of buckets) {
    if (items.length === 0) continue
    result.push({ type: 'heading', text: heading, level: 2 })
    result.push(...items)
  }
  return result
}

export async function generateMarkdown(
  extraction: ExtractionResult,
  options: ProcessingOptions,
): Promise<{ markdown: string; chunkCount: number; chunkDetails: ChunkDetail[]; blocks: ExtractedBlock[] }> {
  let blocks = extraction.blocks

  if (options.profile === 'meeting-notes') {
    blocks = applyMeetingNotesProfile(blocks)
  }

  blocks = normalizeHeadingLevels(blocks, 1)

  const segments = blocks.map(renderBlock).filter(Boolean)
  const frontMatter = buildFrontMatter(extraction, options)
  const toc = options.rules.generateToc ? buildToc(blocks) : null

  let body: string
  let chunkCount = 1
  let chunkDetails: ChunkDetail[] = []
  if (options.chunking.enabled) {
    const chunks = await chunkSegments(segments, options.chunking.maxTokens)
    chunkCount = chunks.length
    const total = chunks.length
    const rendered = chunks.map((chunk) => {
      const id = String(chunk.index + 1).padStart(3, '0')
      if (options.profile === 'rag') {
        return [
          '---',
          `source: "${extraction.fileName}"`,
          `chunk: ${id}`,
          `total_chunks: ${String(total).padStart(3, '0')}`,
          '---',
          '',
          chunk.text,
        ].join('\n')
      }
      return [`# Chunk ${chunk.index + 1} of ${total}`, '', chunk.text].join('\n')
    })
    chunkDetails = chunks.map((chunk, i) => ({
      index: chunk.index,
      estimatedTokens: chunk.estimatedTokens,
      text: rendered[i],
    }))
    body = rendered.join('\n\n---\n\n')
  } else {
    body = segments.join('\n\n')
  }

  const markdown = [frontMatter, toc, body].filter(Boolean).join('\n\n')
  return { markdown, chunkCount, chunkDetails, blocks }
}
