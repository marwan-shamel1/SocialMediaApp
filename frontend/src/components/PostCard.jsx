import { useState } from 'react'
import { Heart, MessageCircle, MoreHorizontal } from 'lucide-react'
import { Link } from 'react-router-dom'
import { api } from '../lib/api'
import { formatDate, fullName } from '../lib/format'
import { useApp } from '../context/AppContext'
import Avatar from './Avatar'

export default function PostCard({ post, onRemoved }) {
  const { lang, t, userId, isAuthenticated } = useApp()
  const id = post.b_id ?? post.id
  const author = fullName(post) || (lang === 'ar' ? 'مستخدم' : 'Member')
  const [liked, setLiked] = useState(Boolean(post.isLiked))
  const [likes, setLikes] = useState(Number(post.likesCount || 0))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function toggleLike() {
    if (!isAuthenticated) { setError(lang === 'ar' ? 'سجّل الدخول للتفاعل مع المنشورات.' : 'Log in to react to posts.'); return }
    if (busy) return
    const before = liked
    setLiked(!before)
    setLikes((count) => Math.max(0, count + (before ? -1 : 1)))
    setBusy(true); setError('')
    try {
      await api(`/blog/${id}/like`, { method: before ? 'DELETE' : 'POST' })
    } catch (e) {
      setLiked(before); setLikes((count) => Math.max(0, count + (before ? 1 : -1))); setError(e.message)
    } finally { setBusy(false) }
  }

  const created = post.b_createdAt || post.createdAt
  const commentsCount = Number(post.commentsCount || 0)
  return <article className="post-card">
    <header className="post-header">
      <Link to={`/profile/${post.authorId}`} className="author-link"><Avatar name={author} tone="violet" /><span className="author-copy"><strong>{author}</strong><small>{formatDate(created, lang)}</small></span></Link>
      <button type="button" className="icon-button post-more" aria-label={lang === 'ar' ? 'خيارات المنشور' : 'Post options'}><MoreHorizontal size={20} /></button>
    </header>
    <Link to={`/post/${id}`} className="post-content-link"><h2>{post.b_title || post.title}</h2><p>{post.b_content || post.content}</p></Link>
    <footer className="post-actions">
      <button type="button" onClick={toggleLike} disabled={busy} className={`action-button ${liked ? 'action-button--liked' : ''}`} aria-pressed={liked}><Heart size={18} fill={liked ? 'currentColor' : 'none'} /><span>{likes}</span><span className="action-label">{liked ? t('liked') : t('like')}</span></button>
      <Link to={`/post/${id}`} className="action-button"><MessageCircle size={18} /><span>{commentsCount}</span><span className="action-label">{t('comments')}</span></Link>
      {Number(userId) === Number(post.authorId) && onRemoved && <button className="action-text danger-link" onClick={onRemoved}>{lang === 'ar' ? 'حذف' : 'Delete'}</button>}
    </footer>
    {error && <p className="inline-error" role="alert">{error}</p>}
  </article>
}
