import { useEffect, useRef, useState } from 'react'
import { ChevronDown, Database, FileText, ImageIcon, Sparkles, Users, type LucideIcon } from 'lucide-react'
import { OUTPUT_PROFILES } from '../lib/types'
import type { ChunkSettings, OutputProfileId, RuleSettings } from '../lib/types'

interface SettingsPanelProps {
  profile: OutputProfileId
  onProfileChange: (profile: OutputProfileId) => void
  rules: RuleSettings
  onRulesChange: (rules: RuleSettings) => void
  chunking: ChunkSettings
  onChunkingChange: (chunking: ChunkSettings) => void
  onConvert: () => void
  canConvert: boolean
  isProcessing: boolean
}

const PROFILE_ICON: Record<OutputProfileId, { Icon: LucideIcon; color: string }> = {
  standard: { Icon: FileText, color: 'violet' },
  'ai-friendly': { Icon: Sparkles, color: 'violet' },
  rag: { Icon: Database, color: 'indigo' },
  'meeting-notes': { Icon: Users, color: 'teal' },
}

const RULE_COPY: Record<keyof RuleSettings, { label: string; hint: string }> = {
  generateToc: {
    label: 'Generate Table of Contents',
    hint: 'Adds a linked list of headings at the top of the output.',
  },
  detectHeadings: {
    label: 'Detect headings',
    hint: 'PDF: inferred from relative font size. DOCX/HTML: real heading tags.',
  },
  preserveTables: {
    label: 'Preserve tables',
    hint: 'Keep tables as Markdown tables instead of dropping them.',
  },
  mergeBrokenParagraphs: {
    label: 'Merge broken paragraphs',
    hint: 'Rejoins PDF lines that wrapped mid-sentence.',
  },
  removeRepeatedHeaders: {
    label: 'Remove repeated headers/footers',
    hint: 'Strips lines (e.g. "Page 3 of 12") that repeat across most pages.',
  },
  extractMetadata: {
    label: 'Extract metadata',
    hint: 'Add a YAML front-matter block with title, source, and page count.',
  },
}

const CHUNK_SIZE_OPTIONS = [500, 1000, 2000, 4000]

function ProfileDropdown({
  profile,
  onProfileChange,
}: {
  profile: OutputProfileId
  onProfileChange: (p: OutputProfileId) => void
}) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const current = OUTPUT_PROFILES.find((p) => p.id === profile) ?? OUTPUT_PROFILES[0]
  const CurrentIcon = PROFILE_ICON[current.id].Icon

  useEffect(() => {
    if (!open) return
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onClick)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onClick)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div className="profile-dropdown" ref={ref}>
      <button
        type="button"
        className="profile-select-btn"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <span className={`icon-badge ${PROFILE_ICON[current.id].color}`}>
          <CurrentIcon size={16} />
        </span>
        <span className="profile-text">
          <strong>{current.label}</strong>
          <span>{current.description}</span>
        </span>
        <ChevronDown className="profile-chevron" size={16} />
      </button>

      {open && (
        <div className="profile-options" role="listbox">
          {OUTPUT_PROFILES.map((p) => {
            const { Icon, color } = PROFILE_ICON[p.id]
            return (
              <div
                key={p.id}
                role="option"
                aria-selected={profile === p.id}
                className={`profile-option-row${profile === p.id ? ' is-selected' : ''}`}
                onClick={() => {
                  onProfileChange(p.id)
                  setOpen(false)
                }}
              >
                <span className={`icon-badge ${color}`}>
                  <Icon size={15} />
                </span>
                <span className="profile-text">
                  <strong>{p.label}</strong>
                  <span>{p.description}</span>
                </span>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

export function SettingsPanel({
  profile,
  onProfileChange,
  rules,
  onRulesChange,
  chunking,
  onChunkingChange,
  onConvert,
  canConvert,
  isProcessing,
}: SettingsPanelProps) {
  return (
    <div>
      <h2 className="section-label">2. Output Profile</h2>
      <ProfileDropdown profile={profile} onProfileChange={onProfileChange} />

      <h2 className="section-label">3. Options</h2>
      <div className="option-list">
        {(Object.keys(RULE_COPY) as (keyof RuleSettings)[]).map((key) => (
          <label className="option-row" key={key}>
            <input
              type="checkbox"
              checked={rules[key]}
              onChange={(e) => onRulesChange({ ...rules, [key]: e.target.checked })}
            />
            <span className="option-text">
              <strong>{RULE_COPY[key].label}</strong>
              <span>{RULE_COPY[key].hint}</span>
            </span>
          </label>
        ))}

        <label className="option-row is-disabled">
          <input type="checkbox" checked={false} disabled />
          <span className="option-text">
            <strong>
              <ImageIcon size={12} style={{ display: 'inline', verticalAlign: -1, marginRight: 4 }} />
              OCR images <span className="soon-pill">Coming soon</span>
            </strong>
            <span>Not implemented in this build — see README for adding Tesseract.js.</span>
          </span>
        </label>

        <div className="chunk-row">
          <label className="option-row" style={{ flex: 1 }}>
            <input
              type="checkbox"
              checked={chunking.enabled}
              onChange={(e) => onChunkingChange({ ...chunking, enabled: e.target.checked })}
            />
            <span className="option-text">
              <strong>Chunk output</strong>
              <span>Split into token-budgeted chunks for RAG ingestion.</span>
            </span>
          </label>
          {chunking.enabled && (
            <select
              className="token-select"
              value={chunking.maxTokens}
              onChange={(e) => onChunkingChange({ ...chunking, maxTokens: Number(e.target.value) })}
            >
              {CHUNK_SIZE_OPTIONS.map((size) => (
                <option key={size} value={size}>
                  {size} tokens
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      <button type="button" className="btn-gradient" disabled={!canConvert || isProcessing} onClick={onConvert}>
        <Sparkles size={15} />
        {isProcessing ? 'Converting…' : 'Convert to Markdown'}
      </button>
    </div>
  )
}
