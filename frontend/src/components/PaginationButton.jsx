import { useApp } from '../context/AppContext'

export default function PaginationButton({ pagination, loading, onLoad }) {
  const { t, lang } = useApp()
  if (!pagination || pagination.page >= pagination.totalPages) return null
  return <button type="button" className="button button--outline load-more" disabled={loading} onClick={onLoad}>{loading ? t('loading') : t('loadMore')}<span aria-hidden="true">{lang === 'ar' ? '↓' : '↓'}</span></button>
}
