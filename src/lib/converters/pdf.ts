import * as pdfjsLib from 'pdfjs-dist'
import type { TextItem } from 'pdfjs-dist/types/src/display/api'
// Vite-specific `?url` import resolves the worker file to a hashed asset URL
// at build time, so it's bundled correctly for both `npm run dev` and the
// production build deployed to GitHub Pages.
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import type { ExtractedBlock, ExtractionResult } from '../types'

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl

interface PdfLine {
  text: string
  fontSize: number
  page: number
}

/** A line is judged tabular if it has 3+ runs of text separated by big gaps. */
const TABULAR_LINE_PATTERN = /\S+(?:\s{2,}\S+){2,}/

function buildLines(items: TextItem[], page: number): PdfLine[] {
  const lines: PdfLine[] = []
  let buffer = ''
  let sizeSum = 0
  let charCount = 0

  const flush = () => {
    const trimmed = buffer.replace(/\s+/g, ' ').trim()
    if (trimmed) {
      lines.push({ text: trimmed, fontSize: charCount ? sizeSum / charCount : 0, page })
    }
    buffer = ''
    sizeSum = 0
    charCount = 0
  }

  for (const item of items) {
    if (typeof item.str !== 'string') continue // TextMarkedContent has no `str`
    const str = item.str
    const height = item.height || Math.hypot(item.transform[2], item.transform[3]) || 0
    const weight = Math.max(str.length, 1)
    buffer += str
    sizeSum += height * weight
    charCount += weight
    if (item.hasEOL) {
      flush()
    } else if (str && !str.endsWith(' ')) {
      buffer += ' '
    }
  }
  flush()
  return lines
}

/** Most common font size, weighted by character count — used as the "body text" baseline. */
function computeBodyFontSize(lines: PdfLine[]): number {
  const buckets = new Map<number, number>()
  for (const line of lines) {
    const rounded = Math.round(line.fontSize * 2) / 2
    buckets.set(rounded, (buckets.get(rounded) ?? 0) + line.text.length)
  }
  let best = 0
  let bestScore = -1
  for (const [size, score] of buckets) {
    if (score > bestScore) {
      bestScore = score
      best = size
    }
  }
  return best || 10
}

function classifyLine(
  line: PdfLine,
  bodySize: number,
): { type: 'heading' | 'paragraph'; level?: number } {
  if (bodySize <= 0) return { type: 'paragraph' }
  const ratio = line.fontSize / bodySize
  const looksLikeHeading = ratio > 1.15 && line.text.length <= 140 && !/[.,;:]$/.test(line.text)
  if (!looksLikeHeading) return { type: 'paragraph' }
  if (ratio > 1.6) return { type: 'heading', level: 1 }
  if (ratio > 1.35) return { type: 'heading', level: 2 }
  return { type: 'heading', level: 3 }
}

export async function convertPdf(file: File): Promise<ExtractionResult> {
  const warnings: string[] = []
  const arrayBuffer = await file.arrayBuffer()
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise

  const allLines: PdfLine[] = []
  for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
    const page = await pdf.getPage(pageNumber)
    const textContent = await page.getTextContent()
    allLines.push(...buildLines(textContent.items as TextItem[], pageNumber))
  }

  if (allLines.length === 0) {
    warnings.push(
      'No extractable text was found in this PDF. It may be a scanned image — OCR is not included in this build (see README for adding Tesseract.js).',
    )
    return {
      format: 'pdf',
      fileName: file.name,
      blocks: [],
      pageCount: pdf.numPages,
      metadata: {},
      warnings,
    }
  }

  const bodySize = computeBodyFontSize(allLines)
  const blocks: ExtractedBlock[] = allLines.map((line) => {
    const classification = classifyLine(line, bodySize)
    return {
      type: classification.type,
      text: line.text,
      level: classification.level,
      page: line.page,
    }
  })

  const headingCount = blocks.filter((b) => b.type === 'heading').length
  if (headingCount === 0) {
    warnings.push(
      'No heading hierarchy could be detected from font sizes — this PDF may use a single font size throughout, or scanned/flattened text.',
    )
  }

  const tabularLineCount = allLines.filter((l) => TABULAR_LINE_PATTERN.test(l.text)).length
  if (tabularLineCount > 5) {
    warnings.push(
      `This PDF looks like it contains tabular data (${tabularLineCount} table-like lines). PDF tables are not reconstructed in this build — for accurate tables, export the source as XLSX/CSV instead.`,
    )
  }

  let metadata: ExtractionResult['metadata'] = {}
  try {
    const meta = await pdf.getMetadata()
    const info = meta.info as Record<string, string> | undefined
    metadata = {
      title: info?.Title || undefined,
      author: info?.Author || undefined,
      createdAt: info?.CreationDate || undefined,
      modifiedAt: info?.ModDate || undefined,
    }
  } catch {
    // Metadata is optional — ignore failures.
  }

  return {
    format: 'pdf',
    fileName: file.name,
    blocks,
    pageCount: pdf.numPages,
    metadata,
    warnings,
  }
}
