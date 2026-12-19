import { useCallback, useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { ArrowLeft, UsersRound } from 'lucide-react'
import { api } from '../lib/api'
import { useApp } from '../context/AppContext'
import { fullName } from '../lib/format'
import Avatar from '../components/Avatar'
import PaginationButton from '../components/PaginationButton'
import { EmptyState, ErrorState, Loading } from '../components/Feedback'

export default function ConnectionsPage() {
  const { id } = useParams()
  const { lang, t } = useApp()
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') === 'following' ? 'following' : 'followers'
  const [items, setItems] = useState([])
  const [pagination, setPagination] = useState(null)
  const [counts, setCounts] = useState({ followers: 0, following: 0 })
  const [loading, setLoading] = useState(true)
  const [moreLoading, setMoreLoading] = useState(false)
  const [error, setError] = useState(null)

  const load = useCallback(async (page = 1, selected = tab) => {
    page === 1 ? setLoading(true) : setMoreLoading(true)
    setError(null)
    try {
      const [listResult, profileResult] = await Promise.all([
        api(`/user/${id}/${selected}?page=${page}&limit=10`), api(`/user/${id}/profile`),
      ])
      setItems((old) => page === 1 ? listResult.data || [] : [...old, ...(listResult.data || [])])
      setPagination(listResult.pagination || null)
      const profile = profileResult.data?.[0] || {}
      setCounts({ followers: Number(profile.followersCount || 0), following: Number(profile.followingCount || 0) })
    } catch (e) { setError(e) }
    finally { setLoading(false); setMoreLoading(false) }
  }, [id, tab])

  useEffect(() => { load(1, tab) }, [load, tab])
  function selectTab(next) { setParams({ tab: next }) }
  const listTitle = tab === 'followers' ? t('followers') : t('following')

  return <div className="page-stack">
    <header className="page-heading compact-heading"><Link to={`/profile/${id}`} className="back-link"><ArrowLeft size={17} />{lang === 'ar' ? 'العودة للملف الشخصي' : 'Back to profile'}</Link><span className="eyebrow"><UsersRound size={15} /> {lang === 'ar' ? 'مجتمعك' : 'Your community'}</span><h1>{lang === 'ar' ? 'المتابعون والمتابَعون' : 'Followers & Following'}</h1></header>
    <div className="segmented-tabs connection-tabs"><button className={tab === 'followers' ? 'is-selected' : ''} onClick={() => selectTab('followers')}>{t('followers')} <span>{counts.followers}</span></button><button className={tab === 'following' ? 'is-selected' : ''} onClick={() => selectTab('following')}>{t('following')} <span>{counts.following}</span></button></div>
    {loading && <Loading />}{error && <ErrorState error={error} onRetry={() => load(1)} />}
    {!loading && !error && items.length === 0 && <EmptyState title={lang === 'ar' ? 'القائمة لسه فاضية' : 'This list is empty'} detail={lang === 'ar' ? 'الأشخاص هيظهروا هنا عند وجود متابعات.' : 'People will show up here as relationships are created.'} />}
    <div className="people-list">{items.map((person) => { const name = fullName(person); const userId = person.userId ?? person.u_id; return <div className="person-row" key={userId}><Link to={`/profile/${userId}`} className="person-link"><Avatar name={name} tone="amber" /><span className="person-copy"><strong>{name}</strong><small>{lang === 'ar' ? 'عرض الملف الشخصي' : 'View profile'}</small></span></Link><Link className="button button--outline person-open" to={`/profile/${userId}`}>{lang === 'ar' ? 'عرض' : 'View'}</Link></div> })}</div>
    <PaginationButton pagination={pagination} loading={moreLoading} onLoad={() => load((pagination?.page || 1) + 1)} />
    {pagination && pagination.totalPages > 0 && <p className="list-caption">{listTitle} · {pagination.totalItems} {lang === 'ar' ? 'حساب' : 'accounts'}</p>}
  </div>
}
