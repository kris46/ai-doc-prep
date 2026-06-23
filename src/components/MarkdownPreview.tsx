import { useMemo, useState } from 'react'
import DOMPurify from 'dompurify'
import { marked } from 'marked'
import { Check, Copy, FileOutput } from 'lucide-react'

interface MarkdownPreviewProps {
  markdown: string | null
}

export function MarkdownPreview({ markdown }: MarkdownPreviewProps) {
  const [mode, setMode] = useState<'rendered' | 'raw'>('rendered')
  const [copied, setCopied] = useState(false)

  const renderedHtml = useMemo(() => {
    if (!markdown) return ''
    const raw = marked.parse(markdown, { async: false }) as string
    return DOMPurify.sanitize(raw)
  }, [markdown])

  if (!markdown) {
    return (
      <div className="empty-state">
        <FileOutput size={34} aria-hidden="true" />
        <p>Upload a file and click Convert to see Markdown here.</p>
      </div>
    )
  }

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(markdown)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      // Clipboard API can be blocked by permissions — the Export panel's
      // download buttons still work as a fallback.
    }
  }

  return (
    <div>
      <div className="panel-header-row">
        <div className="segmented">
          <button type="button" className={mode === 'rendered' ? 'is-active' : ''} onClick={() => setMode('rendered')}>
            Preview
          </button>
          <button type="button" className={mode === 'raw' ? 'is-active' : ''} onClick={() => setMode('raw')}>
            Raw
          </button>
        </div>
        <button type="button" className="btn-outline-brand" onClick={handleCopy}>
          {copied ? <Check size={13} /> : <Copy size={13} />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>

      {mode === 'rendered' ? (
        <div className="markdown-rendered" dangerouslySetInnerHTML={{ __html: renderedHtml }} />
      ) : (
        <pre className="markdown-raw">{markdown}</pre>
      )}
    </div>
  )
}
