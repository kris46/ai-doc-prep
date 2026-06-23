import { useEffect, useRef, useState } from 'react'
import { FileEdit, HelpCircle, Moon, RotateCcw, Sun } from 'lucide-react'

interface TopBarProps {
  theme: 'light' | 'dark'
  onToggleTheme: () => void
  onReset: () => void
  hasContent: boolean
}

export function TopBar({ theme, onToggleTheme, onReset, hasContent }: TopBarProps) {
  const [helpOpen, setHelpOpen] = useState(false)
  const popoverRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!helpOpen) return
    const onClick = (e: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setHelpOpen(false)
      }
    }
    document.addEventListener('mousedown', onClick)
    return () => document.removeEventListener('mousedown', onClick)
  }, [helpOpen])

  return (
    <div className="dashboard-topbar">
      <div className="traffic-lights" aria-hidden="true">
        <span className="traffic-dot red" />
        <span className="traffic-dot amber" />
        <span className="traffic-dot green" />
      </div>
      <div className="topbar-app">
        <FileEdit size={15} />
        <span>AI Document Prep Studio</span>
      </div>
      <div className="topbar-spacer" />
      <div className="topbar-actions">
        <button
          type="button"
          className="icon-btn-round"
          onClick={onToggleTheme}
          aria-label={theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme'}
          title={theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme'}
        >
          {theme === 'light' ? <Sun size={15} /> : <Moon size={15} />}
        </button>
        <div style={{ position: 'relative' }} ref={popoverRef}>
          <button
            type="button"
            className="icon-btn-round"
            onClick={() => setHelpOpen((v) => !v)}
            aria-label="Help"
            aria-expanded={helpOpen}
            title="Help"
          >
            <HelpCircle size={15} />
          </button>
          {helpOpen && (
            <div className="help-popover" role="dialog" aria-label="Help">
              <h3>How this works</h3>
              <ul>
                <li>Everything runs in your browser — files are never uploaded anywhere.</li>
                <li>Upload a file, pick a profile and options, then hit Convert.</li>
                <li>Switch to Raw Markdown to copy exact text, or use the Export panel.</li>
              </ul>
            </div>
          )}
        </div>
        <button
          type="button"
          className="icon-btn-round"
          onClick={onReset}
          aria-label="Reset"
          title="Reset file and settings"
          disabled={!hasContent}
          style={hasContent ? undefined : { opacity: 0.4, cursor: 'default' }}
        >
          <RotateCcw size={15} />
        </button>
      </div>
    </div>
  )
}
