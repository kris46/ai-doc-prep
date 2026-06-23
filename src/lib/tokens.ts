/**
 * Token estimation.
 *
 * This intentionally does NOT bundle a real BPE tokenizer (e.g. tiktoken).
 * The cl100k_base merge-rank table alone is ~2MB gzipped, which is a steep
 * price to pay for a single "estimated tokens" stat in a tool whose whole
 * pitch is staying small and running entirely client-side. Token counts
 * also differ by model family, so "exact for GPT-4, approximate for
 * everything else" isn't actually exact in general.
 *
 * Instead this uses OpenAI's own published rule of thumb (~4 chars/token,
 * cross-checked against a words*1.3 estimate) and labels the result as an
 * estimate everywhere it's shown in the UI.
 *
 * Want exact counts instead? Swap this module for `js-tiktoken`:
 *   npm install js-tiktoken
 *   import { getEncoding } from 'js-tiktoken'
 *   const enc = getEncoding('cl100k_base')
 *   const count = (text: string) => enc.encode(text).length
 */

export function estimateTokensHeuristic(text: string): number {
  if (!text) return 0
  const byChars = text.length / 4
  const wordMatches = text.match(/\S+/g)
  const byWords = (wordMatches?.length ?? 0) * 1.3
  return Math.max(1, Math.round((byChars + byWords) / 2))
}

/**
 * Returns a synchronous counting function. This is async only so that a
 * future swap to a real tokenizer (which does need a dynamic import) is a
 * drop-in change for every caller.
 */
export async function loadTokenCounter(): Promise<(text: string) => number> {
  return estimateTokensHeuristic
}

export async function estimateTokenCount(text: string): Promise<number> {
  return estimateTokensHeuristic(text)
}
