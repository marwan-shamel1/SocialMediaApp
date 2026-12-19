import { AlertCircle, LoaderCircle, RefreshCw } from 'lucide-react'
import { useApp } from '../context/AppContext'

export function Loading({ compact = false }) {
  const { t } = useApp()
  return <div className={`feedback ${compact ? 'feedback--compact' : ''}`} role="status"><LoaderCircle className="spin" size={22} /><span>{t('loading')}</span></div>
}

export function ErrorState({ error, onRetry }) {
  const { t } = useApp()
  return <div className="feedback feedback--error" role="alert"><AlertCircle size={20} /><span>{error?.message || t('tryAgain')}</span>{onRetry && <button className="icon-button" onClick={onRetry} aria-label={t('retry')}><RefreshCw size={17} /></button>}</div>
}

export function EmptyState({ title, detail }) {
  return <div className="empty-state"><div className="empty-orbit"><span>✦</span></div><h3>{title}</h3>{detail && <p>{detail}</p>}</div>
}
