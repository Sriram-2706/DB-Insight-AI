import type { Database } from 'sql.js'
import type { Answer, AnalysisMode } from './query'
import type { QueryData } from './db'

export type AppRoute = '/overview' | '/data' | '/query' | '/results' | '/history'
export type HistoryItem = {
  id: string
  question: string
  answer: Answer
  result: QueryData
  databaseName: string
  mode: AnalysisMode
  createdAt: number
}

export type WorkspaceContext = {
  db: Database | null
  databaseName: string
  sample: boolean
  mode: AnalysisMode
  localModel: string
  onModeChange: (mode: AnalysisMode) => void
  onLocalModelChange: (model: string) => void
  schemaReady: boolean
  onOpenDatabase: () => void
  history: HistoryItem[]
  onRevisit: (item: HistoryItem) => void
  onAsk: (question: string) => Promise<void>
  asking: boolean
  question: string
  onQuestionChange: (question: string) => void
  answer: Answer | null
  result: QueryData | null
  onNavigate: (path: AppRoute) => void
  error: string
}
