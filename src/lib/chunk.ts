import { loadTokenCounter } from './tokens'

export interface Chunk {
  index: number
  text: string
  estimatedTokens: number
}

/**
 * Greedily packs rendered Markdown segments (one per block, in document
 * order) into chunks that stay under `maxTokens`. A single segment larger
 * than the budget becomes its own oversized chunk rather than being split
 * mid-sentence — splitting blindly by token offset tends to break tables
 * and code fences, which matters more than hitting the budget exactly.
 */
export async function chunkSegments(segments: string[], maxTokens: number): Promise<Chunk[]> {
  const count = await loadTokenCounter()
  const chunks: Chunk[] = []

  let buffer: string[] = []
  let bufferTokens = 0

  const flush = () => {
    if (buffer.length === 0) return
    chunks.push({ index: chunks.length, text: buffer.join('\n\n'), estimatedTokens: bufferTokens })
    buffer = []
    bufferTokens = 0
  }

  for (const segment of segments) {
    const segmentTokens = count(segment)

    if (bufferTokens > 0 && bufferTokens + segmentTokens > maxTokens) {
      flush()
    }

    buffer.push(segment)
    bufferTokens += segmentTokens
  }

  flush()
  return chunks
}
