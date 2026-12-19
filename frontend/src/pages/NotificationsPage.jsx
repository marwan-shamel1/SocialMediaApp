import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Bell, CheckCheck, Heart, MessageCircle, UserRound } from 'lucide-react'
import { api } from '../lib/api'
import { useApp } from '../context/AppContext'
import { formatDate, fullName } from '../lib/format'
import Avatar from '../components/Avatar'
import PaginationButton from '../components/PaginationButton'
import { EmptyState, ErrorState, Loading } from '../components/Feedback'

const icons = { like: Heart, comment: MessageCircle, follow: UserRound }
export default function NotificationsPage() {
  const { lang, t } = useApp()
  const [items, setItems] = useState([])
  const [pagination, setPagination] = useState(null)
  const [loading, setLoading] = useState(true)
  const [moreLoading, setMoreLoading] = useState(false)
  const [error, setError] = useState(null)

  const load = useCallback(async (page = 1) => {
    page === 1 ? setLoading(true) : setMoreLoading(true)
    setError(null)
    try {
      const result = await api(`/notification/list?page=${page}&limit=10`)
      setItems((old) => page === 1 ? result.data || [] : [...old, ...(result.data || [])])
      setPagination(result.pagination || null)
    } catch (e) { setError(e) }
    finally { setLoading(false); setMoreLoading(false) }
  }, [])
  useEffect(() => { load(1) }, [load])

  async function markOne(item) {
    if (item.isRead) return
    setItems((old) => old.map((x) => x.notificationId === item.notificationId ? { ...x, isRead: 1 } : x))
    try { await api(`/notification/${item.notificationId}/read`, { method: 'PATCH' }) }
    catch (e) { setError(e); await load(1) }
  }
  async function markAll() {
    setItems((old) => old.map((x) => ({ ...x, isRead: 1 })))
    try { await api('/notification/read-all', { method: 'PATCH' }) }
    catch (e) { setError(e); await load(1) }
  }

  const messageFor = (item) => {
    const name = fullName(item) || (lang === 'ar' ? 'مستخدم' : 'Someone')
    if (lang === 'ar') return item.type === 'like' ? `أعجب ${name} بمنشورك` : item.type === 'comment' ? `علّق ${name} على منشورك` : `بدأ ${name} بمتابعتك`
    return item.type === 'like' ? `${name} liked your post` : item.type === 'comment' ? `${name} commented on your post` : `${name} started following you`
  }
  return <div className="page-stack">
    <header className="page-heading notification-heading"><div><span className="eyebrow"><Bell size={15} /> {lang === 'ar' ? 'ابقَ على تواصل' : 'Stay in the loop'}</span><h1>{t('notifications')}</h1><p>{lang === 'ar' ? 'آخر التفاعلات على منشوراتك وحسابك.' : 'Recent activity on your posts and profile.'}</p></div><button className="button button--outline mark-all" onClick={markAll}><CheckCheck size={17} />{t('markAllRead')}</button></header>
    {loading && <Loading />}{error && <ErrorState error={error} onRetry={() => load(1)} />}
    {!loading && !error && items.length === 0 && <EmptyState title={t('noNotifications')} detail={lang === 'ar' ? 'لما حد يتفاعل معاك هتلاقي إشعاره هنا.' : 'When someone interacts with you, you’ll see it here.'} />}
    <div className="notification-list">{items.map((item) => { const Icon = icons[item.type] || Bell; const link = item.blogId ? `/post/${item.blogId}` : `/profile/${item.actorId}`; return <Link key={item.notificationId} to={link} className={`notification-row ${Number(item.isRead) ? '' : 'notification-row--unread'}`} onClick={() => markOne(item)}><span className={`notification-icon notification-icon--${item.type}`}><Icon size={19} /></span><Avatar name={fullName(item)} size="sm" tone="coral" /><span className="notification-copy"><strong>{messageFor(item)}</strong>{item.blogTitle && <small>{item.blogTitle}</small>}<time>{formatDate(item.createdAt, lang)}</time></span>{!Number(item.isRead) && <i className="unread-dot" />}</Link> })}</div>
    <PaginationButton pagination={pagination} loading={moreLoading} onLoad={() => load((pagination?.page || 1) + 1)} />
  </div>
}
