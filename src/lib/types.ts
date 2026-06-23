// Shared types for the conversion pipeline.
// Pipeline: File -> Extraction -> Normalization -> Rules/Profile -> Markdown -> Analysis

export type SourceFormat = 'pdf' | 'docx' | 'xlsx' | 'csv' | 'html' | 'txt'

export type BlockType = 'heading' | 'paragraph' | 'table' | 'list-item' | 'code' | 'raw'

/** One structural unit pulled out of a source document. */
export interface ExtractedBlock {
  type: BlockType
  /** Plain text content (tables are pre-rendered as markdown table text). */
  text: string
  /** Heading level 1-6, only set when type === 'heading'. */
  level?: number
  /** 1-indexed page number, when the source format has pages (PDF). */
  page?: number
}

export interface DocumentMetadata {
  title?: string
  author?: string
  createdAt?: string
  modifiedAt?: string
  sheetNames?: string[]
}

export interface ExtractionResult {
  format: SourceFormat
  fileName: string
  blocks: ExtractedBlock[]
  pageCount?: number
  metadata: DocumentMetadata
  warnings: string[]
}

export type OutputProfileId = 'standard' | 'ai-friendly' | 'rag' | 'meeting-notes'

export interface OutputProfile {
  id: OutputProfileId
  label: string
  description: string
}

export interface RuleSettings {
  generateToc: boolean
  detectHeadings: boolean
  mergeBrokenParagraphs: boolean
  preserveTables: boolean
  extractMetadata: boolean
  removeRepeatedHeaders: boolean
}

export interface ChunkSettings {
  enabled: boolean
  /** Approximate target tokens per chunk. */
  maxTokens: number
}

export interface QualityIssue {
  level: 'info' | 'warning'
  message: string
}

export interface ChunkDetail {
  index: number
  estimatedTokens: number
  text: string
}

export interface QualityReport {
  fileName: string
  format: SourceFormat
  pageCount?: number
  wordCount: number
  charCount: number
  estimatedTokens: number
  headingCount: number
  tableCount: number
  chunkCount: number
  chunkDetails: ChunkDetail[]
  issues: QualityIssue[]
}

export interface PipelineResult {
  markdown: string
  report: QualityReport
  extraction: ExtractionResult
}

export interface ProcessingOptions {
  profile: OutputProfileId
  rules: RuleSettings
  chunking: ChunkSettings
}

export const DEFAULT_RULES: RuleSettings = {
  generateToc: true,
  detectHeadings: true,
  mergeBrokenParagraphs: true,
  preserveTables: true,
  extractMetadata: true,
  removeRepeatedHeaders: true,
}

export const DEFAULT_CHUNKING: ChunkSettings = {
  enabled: false,
  maxTokens: 1000,
}

export const OUTPUT_PROFILES: OutputProfile[] = [
  {
    id: 'standard',
    label: 'Standard Markdown',
    description: 'Clean, readable Markdown that mirrors the source structure.',
  },
  {
    id: 'ai-friendly',
    label: 'AI-Friendly',
    description: 'Adds a metadata header and normalized heading hierarchy for LLM context windows.',
  },
  {
    id: 'rag',
    label: 'RAG-Optimized',
    description: 'Adds chunk front matter (id, source, position) suited to vector-store ingestion.',
  },
  {
    id: 'meeting-notes',
    label: 'Meeting Notes',
    description: 'Restructures content under Attendees / Decisions / Action Items / Follow Up headings.',
  },
]
