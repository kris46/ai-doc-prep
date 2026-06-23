import type { ProgressStage } from '../lib/pipeline'

const STAGES: { id: ProgressStage; label: string }[] = [
  { id: 'detecting', label: 'Detect' },
  { id: 'extracting', label: 'Extract' },
  { id: 'normalizing', label: 'Normalize' },
  { id: 'applying-rules', label: 'Rules' },
  { id: 'generating', label: 'Generate' },
  { id: 'analyzing', label: 'Analyze' },
]

interface PipelineRailProps {
  currentStage: ProgressStage | null
}

export function PipelineRail({ currentStage }: PipelineRailProps) {
  const currentIndex = currentStage ? STAGES.findIndex((s) => s.id === currentStage) : -1
  const isDone = currentStage === 'done'

  return (
    <div className="pipeline-rail" role="status" aria-label="Conversion pipeline progress">
      {STAGES.map((stage, index) => {
        const isComplete = isDone || index < currentIndex
        const isActive = !isDone && index === currentIndex
        return (
          <div className="pipeline-stage-group" key={stage.id} style={{ display: 'flex', alignItems: 'center' }}>
            <div
              className={`pipeline-stage${isActive ? ' is-active' : ''}${isComplete ? ' is-complete' : ''}`}
            >
              <span className="pipeline-stage-dot" aria-hidden="true">
                {isComplete ? '✓' : index + 1}
              </span>
              <span className="pipeline-stage-label">{stage.label}</span>
            </div>
            {index < STAGES.length - 1 && (
              <span className={`pipeline-connector${isComplete ? ' is-complete' : ''}`} aria-hidden="true" />
            )}
          </div>
        )
      })}
    </div>
  )
}
