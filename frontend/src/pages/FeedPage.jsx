import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, Sparkles } from 'lucide-react'
import { api } from '../lib/api'
import { useApp } from '../context/AppContext'
import PostCard from '../components/PostCard'
import Avatar from '../components/Avatar'
import PaginationButton from '../components/PaginationButton'
import { EmptyState, ErrorState, Loading } from '../components/Feedback'

export default function FeedPage() {
  const { t, lang, user, isAuthenticated } = useApp()
  const [posts, setPosts] = useState([])
  const [pagination, setPagination] = useState(null)
  const [loading, setLoading] = useState(true)
  const [moreLoading, setMoreLoading] = useState(false)
  const [error, setError] = useState(null)

  const load = useCallback(async (page = 1) => {
    if (page === 1) setLoading(true); else setMoreLoading(true)
    setError(null)
    try {
      const result = await api(`/blog/feed?page=${page}&limit=10`)
      setPosts((old) => page === 1 ? result.data || [] : [...old, ...(result.data || [])])
      setPagination(result.pagination || null)
    } catch (e) { setError(e) }
    finally { setLoading(false); setMoreLoading(false) }
  }, [])

  useEffect(() => { if (isAuthenticated) load(1); else setLoading(false) }, [isAuthenticated, load])

  async function removePost(id) {
    if (!window.confirm(lang === 'ar' ? 'متأكد إنك عايز تحذف المنشور؟' : 'Delete this post?')) return
    try { await api(`/blog/${id}`, { method: 'DELETE' }); setPosts((items) => items.filter((post) => Number(post.b_id) !== Number(id))) }
    catch (e) { setError(e) }
  }

  const name = [user?.u_firstName, user?.u_lastName].filter(Boolean).join(' ')
  return <div className="page-stack">
    <header className="page-heading feed-heading"><div><span className="eyebrow"><Sparkles size={15} /> {lang === 'ar' ? 'مساحتك اليوم' : 'Your space today'}</span><h1>{t('feedTitle')}</h1><p>{t('feedSub')}</p></div><span className="feed-date">{new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG' : 'en-US', { weekday: 'long', month: 'short', day: 'numeric' }).format(new Date())}</span></header>
    <Link className="composer-prompt" to="/create"><Avatar name={name} size="sm" /><span>{t('writePrompt')}</span><span className="composer-action">{t('write')} <ArrowUpRight size={15} /></span></Link>
    {!isAuthenticated && <div className="notice notice--info"><span>{lang === 'ar' ? 'سجّل الدخول لعرض المنشورات ومتابعة الكتّاب.' : 'Log in to read posts and follow writers.'}</span><Link to="/login">{t('signIn')}</Link></div>}
    {loading && <Loading />}{error && <ErrorState error={error} onRetry={() => load(1)} />}
    {!loading && !error && posts.length === 0 && <EmptyState title={lang === 'ar' ? 'لسه مفيش منشورات في خلاصتك' : 'Your feed is quiet for now'} detail={lang === 'ar' ? 'تابع أشخاصًا من البحث، وهتظهر منشوراتهم هنا.' : 'Follow people from search and their posts will appear here.'} />}
    <div className="post-list">{posts.map((post) => <PostCard key={post.b_id ?? post.id} post={post} onRemoved={() => removePost(post.b_id ?? post.id)} />)}</div>
    <PaginationButton pagination={pagination} loading={moreLoading} onLoad={() => load((pagination?.page || 1) + 1)} />
  </div>
}
