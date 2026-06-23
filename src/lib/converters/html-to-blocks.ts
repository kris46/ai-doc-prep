import type { ExtractedBlock } from '../types'

const HEADING_TAGS: Record<string, number> = {
  H1: 1,
  H2: 2,
  H3: 3,
  H4: 4,
  H5: 5,
  H6: 6,
}

function collapseWhitespace(text: string): string {
  return text.replace(/\s+/g, ' ').trim()
}

/** Render an HTML <table> element into a GitHub-flavored Markdown table string. */
function tableToMarkdown(table: HTMLTableElement): string {
  const rows = Array.from(table.querySelectorAll('tr')).map((tr) =>
    Array.from(tr.querySelectorAll('th,td')).map((cell) =>
      collapseWhitespace(cell.textContent ?? '').replace(/\|/g, '\\|'),
    ),
  )
  const filtered = rows.filter((r) => r.length > 0)
  if (filtered.length === 0) return ''

  const colCount = Math.max(...filtered.map((r) => r.length))
  const pad = (row: string[]) => {
    const copy = [...row]
    while (copy.length < colCount) copy.push('')
    return copy
  }

  const [header, ...body] = filtered.map(pad)
  const lines = [
    `| ${header.join(' | ')} |`,
    `| ${header.map(() => '---').join(' | ')} |`,
    ...body.map((row) => `| ${row.join(' | ')} |`),
  ]
  return lines.join('\n')
}

/**
 * Walk a parsed HTML document/fragment and flatten it into ExtractedBlocks.
 * This is intentionally simple: it captures headings, paragraphs, tables,
 * list items, code blocks and images, and recurses into generic containers.
 * It does not attempt to preserve nested list indentation depth.
 */
export function elementToBlocks(root: Element, warnings: string[]): ExtractedBlock[] {
  const blocks: ExtractedBlock[] = []

  function visit(node: Element) {
    const tag = node.tagName

    if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'NOSCRIPT') return

    if (tag in HEADING_TAGS) {
      const text = collapseWhitespace(node.textContent ?? '')
      if (text) blocks.push({ type: 'heading', text, level: HEADING_TAGS[tag] })
      return
    }

    if (tag === 'TABLE') {
      const md = tableToMarkdown(node as HTMLTableElement)
      if (md) blocks.push({ type: 'table', text: md })
      return
    }

    if (tag === 'PRE' || tag === 'CODE') {
      const text = (node.textContent ?? '').trim()
      if (text) blocks.push({ type: 'code', text })
      return
    }

    if (tag === 'UL' || tag === 'OL') {
      Array.from(node.children).forEach((li) => {
        if (li.tagName !== 'LI') return
        const text = collapseWhitespace(li.textContent ?? '')
        if (text) blocks.push({ type: 'list-item', text })
      })
      return
    }

    if (tag === 'IMG') {
      const alt = node.getAttribute('alt')?.trim()
      const src = node.getAttribute('src')?.split('/').pop()
      blocks.push({ type: 'raw', text: `[Image: ${alt || src || 'untitled'}]` })
      return
    }

    if (tag === 'P' || tag === 'BLOCKQUOTE') {
      const text = collapseWhitespace(node.textContent ?? '')
      if (text) blocks.push({ type: 'paragraph', text })
      return
    }

    if (tag === 'BR' || tag === 'HR') return

    // Generic container (div, section, article, body, span, etc.) — recurse.
    if (node.children.length > 0) {
      Array.from(node.children).forEach((child) => visit(child))
    } else {
      const text = collapseWhitespace(node.textContent ?? '')
      if (text) blocks.push({ type: 'paragraph', text })
    }
  }

  try {
    Array.from(root.children).forEach((child) => visit(child))
  } catch (err) {
    warnings.push(`HTML structure walk hit an unexpected node and stopped early: ${(err as Error).message}`)
  }

  return blocks
}

export function htmlStringToBlocks(html: string, warnings: string[]): ExtractedBlock[] {
  const parser = new DOMParser()
  const doc = parser.parseFromString(html, 'text/html')
  return elementToBlocks(doc.body, warnings)
}
