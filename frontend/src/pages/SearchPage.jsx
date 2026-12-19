import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Search, UsersRound } from 'lucide-react'
import { api } from '../lib/api'
import { useApp } from '../context/AppContext'
import { fullName } from '../lib/format'
import Avatar from '../components/Avatar'
import PostCard from '../components/PostCard'
import PaginationButton from '../components/PaginationButton'
import { EmptyState, ErrorState, Loading } from '../components/Feedback'

export default function SearchPage() {
  const { t, lang } = useApp()
  const [params, setParams] = useSearchParams()
  const [term, setTerm] = useState(params.get('q') || '')
  const [tab, setTab] = useState(params.get('tab') || 'posts')
  const [items, setItems] = useState([])
  const [pagination, setPagination] = useState(null)
  const [loading, setLoading] = useState(false)
  const [moreLoading, setMoreLoading] = useState(false)
  const [error, setError] = useState(null)
  const query = params.get('q') || ''
  const activeTab = params.get('tab') || 'posts'

  async function search(page = 1, nextTab = activeTab, nextTerm = query) {
    if (!nextTerm.trim()) { setItems([]); setPagination(null); setError(null); return }
    page === 1 ? setLoading(true) : setMoreLoading(true)
    setError(null)
    try {
      const endpoint = nextTab === 'people' ? '/user/search' : '/blog/search'
      const result = await api(`${endpoint}?${new URLSearchParams({ searchKey: nextTerm.trim(), page: String(page), limit: '10' })}`)
      setItems((old) => page === 1 ? result.data || [] : [...old, ...(result.data || [])])
      setPagination(result.pagination || null)
    } catch (e) { setError(e) }
    finally { setLoading(false); setMoreLoading(false) }
  }
  useEffect(() => { setTerm(query); setTab(activeTab); search(1, activeTab, query) }, [query, activeTab])

  function submit(event) { event.preventDefault(); setParams({ q: term.trim(), tab }) }
  function changeTab(next) { setTab(next); setParams(query ? { q: query, tab: next } : { tab: next }) }

  return <div className="page-stack">
    <header className="page-heading"><span className="eyebrow"><Search size={15} /> {lang === 'ar' ? 'اكتشف' : 'Explore'}</span><h1>{t('searchTitle')}</h1><p>{lang === 'ar' ? 'ابحث عن منشور يلهمك أو شخص تحب تتابعه.' : 'Find a post that inspires you or someone to follow.'}</p></header>
    <form className="search-form" onSubmit={submit}><Search size={19} /><input value={term} onChange={(e) => setTerm(e.target.value)} placeholder={t('searchPlaceholder')} aria-label={t('searchPlaceholder')} /><button className="button button--primary" type="submit">{t('search')}</button></form>
    <div className="segmented-tabs"><button className={tab === 'posts' ? 'is-selected' : ''} onClick={() => changeTab('posts')}>{t('posts')}</button><button className={tab === 'people' ? 'is-selected' : ''} onClick={() => changeTab('people')}>{t('people')}</button></div>
    {loading && <Loading />}{error && <ErrorState error={error} onRetry={() => search(1)} />}
    {!loading && !error && query && items.length === 0 && <EmptyState title={lang === 'ar' ? 'مفيش نتائج مطابقة' : 'No matching results'} detail={lang === 'ar' ? 'جرّب كلمة بحث مختلفة.' : 'Try another search term.'} />}
    {!query && <EmptyState title={t('emptySearch')} detail={lang === 'ar' ? 'ابدأ بكلمة مفتاحية، وسنعرض المنشورات أو الأشخاص المطابقين.' : 'Start with a keyword to find matching posts or people.'} />}
    {activeTab === 'posts' && <div className="post-list">{items.map((post) => <PostCard key={post.b_id} post={post} />)}</div>}
    {activeTab === 'people' && <div className="people-list">{items.map((person) => { const name = fullName(person); const id = person.userId ?? person.u_id; return <Link to={`/profile/${id}`} className="person-row" key={id}><Avatar name={name} /><span className="person-copy"><strong>{name}</strong><small>{lang === 'ar' ? 'عرض الملف الشخصي' : 'View profile'}</small></span><UsersRound size={18} className="person-end-icon" /></Link> })}</div>}
    <PaginationButton pagination={pagination} loading={moreLoading} onLoad={() => search((pagination?.page || 1) + 1)} />
  </div>
}
