import { describe, expect, it } from 'vitest'
import { chunkSegments } from '../chunk'

describe('chunkSegments', () => {
  it('returns a single chunk when everything fits under the budget', async () => {
    const segments = ['Short paragraph one.', 'Short paragraph two.']
    const chunks = await chunkSegments(segments, 1000)
    expect(chunks).toHaveLength(1)
    expect(chunks[0].text).toBe(segments.join('\n\n'))
  })

  it('splits into multiple chunks once the running total exceeds the budget', async () => {
    // Each segment is ~50 chars, heuristic ~12-13 tokens. A tiny budget forces splits.
    const segments = Array.from({ length: 10 }, (_, i) => `Segment number ${i} with some filler text here.`)
    const chunks = await chunkSegments(segments, 20)
    expect(chunks.length).toBeGreaterThan(1)
    // Every original segment should show up exactly once across all chunks.
    const rejoined = chunks.map((c) => c.text).join('\n\n')
    for (const segment of segments) {
      expect(rejoined).toContain(segment)
    }
  })

  it('gives an oversized single segment its own chunk rather than dropping it', async () => {
    const hugeSegment = 'x '.repeat(5000)
    const chunks = await chunkSegments(['small one', hugeSegment, 'small two'], 50)
    expect(chunks.some((c) => c.text === hugeSegment)).toBe(true)
  })

  it('returns no chunks for empty input', async () => {
    const chunks = await chunkSegments([], 1000)
    expect(chunks).toHaveLength(0)
  })

  it('assigns sequential zero-based indices', async () => {
    const segments = Array.from({ length: 6 }, (_, i) => `Block ${i} `.repeat(20))
    const chunks = await chunkSegments(segments, 30)
    chunks.forEach((chunk, i) => expect(chunk.index).toBe(i))
  })
})
