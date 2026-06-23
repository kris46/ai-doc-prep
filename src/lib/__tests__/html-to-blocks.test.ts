import { describe, expect, it } from 'vitest'
import { htmlStringToBlocks } from '../converters/html-to-blocks'

describe('htmlStringToBlocks', () => {
  it('extracts headings with correct levels', () => {
    const blocks = htmlStringToBlocks('<h1>Title</h1><h2>Subtitle</h2>', [])
    expect(blocks).toEqual([
      { type: 'heading', text: 'Title', level: 1 },
      { type: 'heading', text: 'Subtitle', level: 2 },
    ])
  })

  it('extracts paragraphs and collapses internal whitespace', () => {
    const blocks = htmlStringToBlocks('<p>Hello   \n  world</p>', [])
    expect(blocks).toEqual([{ type: 'paragraph', text: 'Hello world' }])
  })

  it('converts a table into a Markdown table block', () => {
    const html = '<table><tr><th>A</th><th>B</th></tr><tr><td>1</td><td>2</td></tr></table>'
    const blocks = htmlStringToBlocks(html, [])
    expect(blocks).toHaveLength(1)
    expect(blocks[0].type).toBe('table')
    expect(blocks[0].text).toContain('| A | B |')
    expect(blocks[0].text).toContain('| 1 | 2 |')
  })

  it('extracts list items individually', () => {
    const blocks = htmlStringToBlocks('<ul><li>First</li><li>Second</li></ul>', [])
    expect(blocks).toEqual([
      { type: 'list-item', text: 'First' },
      { type: 'list-item', text: 'Second' },
    ])
  })

  it('skips script and style tags', () => {
    const blocks = htmlStringToBlocks('<script>alert(1)</script><style>body{}</style><p>Real content</p>', [])
    expect(blocks).toEqual([{ type: 'paragraph', text: 'Real content' }])
  })

  it('recurses into generic containers like div and section', () => {
    const blocks = htmlStringToBlocks('<div><section><p>Nested</p></section></div>', [])
    expect(blocks).toEqual([{ type: 'paragraph', text: 'Nested' }])
  })

  it('emits a placeholder for images instead of dropping them silently', () => {
    const blocks = htmlStringToBlocks('<img src="chart.png" alt="Revenue chart">', [])
    expect(blocks).toEqual([{ type: 'raw', text: '[Image: Revenue chart]' }])
  })
})
