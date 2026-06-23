import { useCallback, useEffect, useState } from 'react'
import { FileEdit } from 'lucide-react'
import { AnalysisPanel } from './components/AnalysisPanel'
import { MarkdownPreview } from './components/MarkdownPreview'
import { PipelineRail } from './components/PipelineRail'
import { SettingsPanel } from './components/SettingsPanel'
import { TopBar } from './components/TopBar'
import { UploadZone } from './components/UploadZone'
import { UnsupportedFormatError, detectFormat } from './lib/format-detect'
import { runPipeline, type ProgressStage } from './lib/pipeline'
import { DEFAULT_CHUNKING, DEFAULT_RULES } from './lib/types'
import type { ChunkSettings, OutputProfileId, PipelineResult, RuleSettings } from './lib/types'

type Theme = 'light' | 'dark'

function getInitialTheme(): Theme {
  const stored = localStorage.getItem('doc-prep-theme')
  if (stored === 'light' || stored === 'dark') return stored
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export default function App() {
  const [theme, setTheme] = useState<Theme>(getInitialTheme)

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    localStorage.setItem('doc-prep-theme', theme)
  }, [theme])

  const [file, setFile] = useState<File | null>(null)
  const [fileError, setFileError] = useState<string | null>(null)

  const [profile, setProfile] = useState<OutputProfileId>('standard')
  const [rules, setRules] = useState<RuleSettings>(DEFAULT_RULES)
  const [chunking, setChunking] = useState<ChunkSettings>(DEFAULT_CHUNKING)

  const [stage, setStage] = useState<ProgressStage | null>(null)
  const [result, setResult] = useState<PipelineResult | null>(null)
  const [runError, setRunError] = useState<string | null>(null)

  const isProcessing = stage !== null && stage !== 'done'

  const handleSelect = useCallback((picked: File) => {
    try {
      detectFormat(picked) // throws for unsupported extensions
      setFile(picked)
      setFileError(null)
      setResult(null)
      setRunError(null)
      setStage(null)
    } catch (err) {
      if (err instanceof UnsupportedFormatError) {
        setFileError(err.message)
      } else {
        setFileError('This file could not be read.')
      }
      setFile(null)
    }
  }, [])

  const handleClear = useCallback(() => {
    setFile(null)
    setFileError(null)
    setResult(null)
    setRunError(null)
    setStage(null)
  }, [])

  const handleReset = useCallback(() => {
    handleClear()
    setProfile('standard')
    setRules(DEFAULT_RULES)
    setChunking(DEFAULT_CHUNKING)
  }, [handleClear])

  const handleConvert = useCallback(async () => {
    if (!file) return
    setRunError(null)
    setResult(null)
    setStage('detecting')
    try {
      const pipelineResult = await runPipeline(file, { profile, rules, chunking }, setStage)
      setResult(pipelineResult)
    } catch (err) {
      console.error(err)
      setRunError(
        err instanceof Error
          ? `Conversion failed: ${err.message}`
          : 'Conversion failed for an unknown reason.',
      )
      setStage(null)
    }
  }, [file, profile, rules, chunking])

  return (
    <div className="page">
      <div className="brand-strip">
        <div className="brand-mark">
          <span className="logo-box">
            <FileEdit size={20} />
          </span>
          <span className="brand-name">
            AI Document <span className="accent">Prep Studio</span>
          </span>
        </div>
        <span className="privacy-pill">100% private — runs locally in your browser</span>
      </div>

      <div className="dashboard-card">
        <TopBar
          theme={theme}
          onToggleTheme={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
          onReset={handleReset}
          hasContent={Boolean(file || result)}
        />

        <div className="dashboard-grid">
          <div className="dashboard-col">
            <h2 className="section-label">1. Upload Document</h2>
            <UploadZone file={file} onSelect={handleSelect} onClear={handleClear} error={fileError} />

            <SettingsPanel
              profile={profile}
              onProfileChange={setProfile}
              rules={rules}
              onRulesChange={setRules}
              chunking={chunking}
              onChunkingChange={setChunking}
              onConvert={handleConvert}
              canConvert={Boolean(file)}
              isProcessing={isProcessing}
            />
            {runError && <div className="error-banner" style={{ marginTop: 12 }}>{runError}</div>}
          </div>

          <div className="dashboard-col">
            <h2 className="section-label">Markdown Preview</h2>
            <PipelineRail currentStage={stage} />
            <MarkdownPreview markdown={result?.markdown ?? null} />
          </div>

          <div className="dashboard-col">
            <h2 className="section-label">Document Analysis</h2>
            <AnalysisPanel
              report={result?.report ?? null}
              markdown={result?.markdown ?? null}
              fileName={file?.name ?? null}
            />
          </div>
        </div>
      </div>

      <p className="app-footer-v2">
        Built with pdf.js, Mammoth and SheetJS — all running client-side. No file content is uploaded
        anywhere.
      </p>
    </div>
  )
}
