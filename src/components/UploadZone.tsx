import { useCallback, useId, useRef, useState } from 'react'
import { CheckCircle2, UploadCloud, X } from 'lucide-react'
import { ACCEPT_ATTRIBUTE, detectFormat } from '../lib/format-detect'
import { fileTypeStyle } from '../lib/file-type-style'

interface UploadZoneProps {
  file: File | null
  onSelect: (file: File) => void
  onClear: () => void
  error: string | null
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export function UploadZone({ file, onSelect, onClear, error }: UploadZoneProps) {
  const [isDragActive, setDragActive] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const inputId = useId()

  const handleFiles = useCallback(
    (files: FileList | null) => {
      const picked = files?.[0]
      if (picked) onSelect(picked)
    },
    [onSelect],
  )

  let format: ReturnType<typeof detectFormat> | null = null
  try {
    if (file) format = detectFormat(file)
  } catch {
    format = null
  }
  const { className, Icon } = fileTypeStyle(format)

  return (
    <div>
      <label
        className={`dropzone-v2${isDragActive ? ' is-active' : ''}`}
        htmlFor={inputId}
        onDragOver={(e) => {
          e.preventDefault()
          setDragActive(true)
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={(e) => {
          e.preventDefault()
          setDragActive(false)
          handleFiles(e.dataTransfer.files)
        }}
      >
        <div className="dropzone-cloud-icon">
          <UploadCloud size={26} />
        </div>
        <p className="dropzone-label">Drag &amp; drop your file here</p>
        <p className="dropzone-sub">
          or <span className="browse-link">click to browse</span>
        </p>
        <p className="dropzone-hint">Supports PDF, DOCX, XLSX, CSV, HTML &amp; TXT</p>
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          aria-label="Upload a document"
          accept={ACCEPT_ATTRIBUTE}
          onChange={(e) => handleFiles(e.target.files)}
        />
      </label>

      {file && (
        <div className="file-card">
          <span className={`file-icon-badge ${className}`}>
            <Icon size={17} />
          </span>
          <span className="file-meta">
            <strong title={file.name}>{file.name}</strong>
            <span>{formatSize(file.size)}</span>
          </span>
          <CheckCircle2 className="file-status-check" size={18} aria-hidden="true" />
          <button
            type="button"
            className="file-remove"
            aria-label="Remove selected file"
            onClick={() => {
              onClear()
              if (inputRef.current) inputRef.current.value = ''
            }}
          >
            <X size={16} />
          </button>
        </div>
      )}

      {error && <div className="error-banner">{error}</div>}
    </div>
  )
}
