import { useState } from 'react'
import {
  AlertTriangle,
  BarChart3,
  Boxes,
  Check,
  ChevronRight,
  Clipboard,
  Download,
  FileStack,
  Hash,
  Heading2,
  Info,
  ShieldCheck,
  Table2,
  Type,
} from 'lucide-react'
import type { QualityReport } from '../lib/types'

interface AnalysisPanelProps {
  report: QualityReport | null
  markdown: string | null
  fileName: string | null
}

function StatCard({
  icon: Icon,
  color,
  value,
  label,
}: {
  icon: typeof FileStack
  color: string
  value: string | number
  label: string
}) {
  return (
    <div className="stat-card-v2">
      <span className={`icon-badge ${color}`}>
        <Icon size={15} />
      </span>
      <span className="stat-text">
        <span>{label}</span>
        <strong>{value}</strong>
      </span>
    </div>
  )
}

function downloadText(content: string, name: string, mime: string) {
  const blob = new Blob([content], { type: `${mime};charset=utf-8` })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  URL.revokeObjectURL(url)
}

function baseName(fileName: string | null): string {
  if (!fileName) return 'document'
  return fileName.replace(/\.[^./]+$/, '')
}

export function AnalysisPanel({ report, markdown, fileName }: AnalysisPanelProps) {
  const [copiedChunk, setCopiedChunk] = useState<number | null>(null)
  const [copiedAll, setCopiedAll] = useState(false)

  if (!report || !markdown) {
    return (
      <div className="empty-state">
        <BarChart3 size={34} aria-hidden="true" />
        <p>Quality analysis appears here after a conversion.</p>
      </div>
    )
  }

  const warningCount = report.issues.filter((i) => i.level === 'warning').length

  const handleCopyChunk = async (index: number, text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedChunk(index)
      setTimeout(() => setCopiedChunk(null), 1200)
    } catch {
      // ignore — clipboard permission denied
    }
  }

  const handleCopyAll = async () => {
    try {
      await navigator.clipboard.writeText(markdown)
      setCopiedAll(true)
      setTimeout(() => setCopiedAll(false), 1500)
    } catch {
      // ignore — clipboard permission denied
    }
  }

  return (
    <div>
      <div className="stat-grid-v2">
        {report.pageCount !== undefined && (
          <StatCard icon={FileStack} color="green" value={report.pageCount} label="Pages" />
        )}
        <StatCard icon={Type} color="amber" value={report.wordCount.toLocaleString()} label="Words" />
        <StatCard icon={Hash} color="blue" value={report.estimatedTokens.toLocaleString()} label="Est. tokens" />
        <StatCard icon={Table2} color="violet" value={report.tableCount} label="Tables found" />
        <StatCard icon={Heading2} color="indigo" value={report.headingCount} label="Headings" />
        <StatCard icon={Boxes} color="teal" value={report.chunkCount} label="Chunks" />
      </div>

      <div className={`issues-card${warningCount === 0 ? ' is-clean' : ''}`}>
        <span className={`icon-badge ${warningCount === 0 ? 'green' : 'red'}`}>
          {warningCount === 0 ? <ShieldCheck size={16} /> : <AlertTriangle size={16} />}
        </span>
        <span className="issues-card-text">
          <span>{warningCount === 0 ? 'No issues detected' : 'Issues detected'}</span>
          <strong>{warningCount === 0 ? 'All clear' : warningCount}</strong>
        </span>
      </div>

      {report.issues.length > 0 && (
        <ul className="issue-detail-list">
          {report.issues.map((issue, i) => (
            <li className={`issue-row level-${issue.level}`} key={i}>
              {issue.level === 'warning' ? <AlertTriangle size={14} /> : <Info size={14} />}
              <span>{issue.message}</span>
            </li>
          ))}
        </ul>
      )}

      {report.chunkDetails.length > 0 && (
        <>
          <h2 className="section-label">Chunk Preview ({report.chunkDetails.length})</h2>
          <div className="chunk-preview-list">
            {report.chunkDetails.map((chunk) => (
              <button
                key={chunk.index}
                type="button"
                className={`chunk-preview-row${copiedChunk === chunk.index ? ' copied' : ''}`}
                onClick={() => handleCopyChunk(chunk.index, chunk.text)}
                title="Click to copy this chunk"
              >
                <strong>Chunk {chunk.index + 1}</strong>
                <span className="chunk-meta">
                  {copiedChunk === chunk.index ? (
                    <>
                      <Check size={12} /> Copied
                    </>
                  ) : (
                    <>
                      ~{chunk.estimatedTokens.toLocaleString()} tokens
                      <ChevronRight size={13} />
                    </>
                  )}
                </span>
              </button>
            ))}
          </div>
        </>
      )}

      <h2 className="section-label">Export</h2>
      <div className="export-actions">
        <div className="export-row">
          <button
            type="button"
            className="btn-outline-brand"
            onClick={() => downloadText(markdown, `${baseName(fileName)}.md`, 'text/markdown')}
          >
            <Download size={13} /> Download .md
          </button>
          <button
            type="button"
            className="btn-outline-brand"
            onClick={() => downloadText(markdown, `${baseName(fileName)}.txt`, 'text/plain')}
          >
            <Download size={13} /> Download .txt
          </button>
        </div>
        <button type="button" className={`btn-dark${copiedAll ? ' is-copied' : ''}`} onClick={handleCopyAll}>
          {copiedAll ? <Check size={14} /> : <Clipboard size={14} />}
          {copiedAll ? 'Copied' : 'Copy Markdown'}
        </button>
      </div>
    </div>
  )
}
