import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Heart, MessageCircle, Send, Trash2 } from 'lucide-react'
import { api, jsonBody } from '../lib/api'
import { formatDate, fullName } from '../lib/format'
import { useApp } from '../context/AppContext'
import Avatar from '../components/Avatar'
import { EmptyState, ErrorState, Loading } from '../components/Feedback'

export default function PostPage() {
  const { id } = useParams()
  const { userId, lang, t, isAuthenticated } = useApp()
  const [post, setPost] = useState(null)
  const [comments, setComments] = useState([])
  const [commentPage, setCommentPage] = useState(null)
  const [loading, setLoading] = useState(true)
  const [commentLoading, setCommentLoading] = useState(false)
  const [busy, setBusy] = useState(false)
  const [content, setContent] = useState('')
  const [error, setError] = useState(null)

  const load = useCallback(async () => {
    setLoading(true); setError(null)
    try {
      const [postResult, commentResult] = await Promise.all([api(`/blog/${id}`), api(`/blog/${id}/comments?page=1&limit=10`),])
      setPost(postResult.data); setComments(commentResult.data || []); setCommentPage(commentResult.pagination || null)
    } catch (e) { setError(e) }
    finally { setLoading(false) }
  }, [id])
  useEffect(() => { load() }, [load])

  async function loadMoreComments() {
    if (!commentPage || commentPage.page >= commentPage.totalPages) return
    setCommentLoading(true)
    try {
      const result = await api(`/blog/${id}/comments?page=${commentPage.page + 1}&limit=10`)
      setComments((old) => [...old, ...(result.data || [])]); setCommentPage(result.pagination)
    } catch (e) { setError(e) } finally { setCommentLoading(false) }
  }
  async function addComment(event) {
    event.preventDefault(); if (!content.trim() || busy) return
    setBusy(true); setError(null)
    try {
      const result = await api(`/blog/${id}/comments`, { method: 'POST', body: jsonBody({ content: content.trim() }) })
      setComments((old) => [result.data, ...old]); setPost((old) => ({ ...old, commentsCount: Number(old.commentsCount || 0) + 1 })); setContent('')
    } catch (e) { setError(e) } finally { setBusy(false) }
  }
  async function toggleLike() {
    if (!isAuthenticated || busy) return
    const before = Boolean(post.isLiked)
    setPost((old) => ({ ...old, isLiked: !before, likesCount: Math.max(0, Number(old.likesCount || 0) + (before ? -1 : 1)) }))
    setBusy(true); setError(null)
    try { await api(`/blog/${id}/like`, { method: before ? 'DELETE' : 'POST' }) }
    catch (e) { setPost((old) => ({ ...old, isLiked: before, likesCount: Math.max(0, Number(old.likesCount || 0) + (before ? 1 : -1)) })); setError(e) }
    finally { setBusy(false) }
  }
  async function deletePost() {
    if (!window.confirm(lang === 'ar' ? 'حذف المنشور نهائيًا؟' : 'Permanently delete this post?')) return
    try { await api(`/blog/${id}`, { method: 'DELETE' }); window.location.assign('/') } catch (e) { setError(e) }
  }
  async function deleteComment(comment) {
    try { await api(`/blog/comments/${comment.c_id}`, { method: 'DELETE' }); setComments((old) => old.filter((x) => x.c_id !== comment.c_id)); setPost((old) => ({ ...old, commentsCount: Math.max(0, Number(old.commentsCount || 0) - 1) })) }
    catch (e) { setError(e) }
  }
  async function editComment(comment) {
    const next = window.prompt(lang === 'ar' ? 'عدّل التعليق:' : 'Edit comment:', comment.c_content)
    if (!next?.trim() || next.trim() === comment.c_content) return
    try { await api(`/blog/comments/${comment.c_id}`, { method: 'PATCH', body: jsonBody({ content: next.trim() }) }); setComments((old) => old.map((x) => x.c_id === comment.c_id ? { ...x, c_content: next.trim() } : x)) }
    catch (e) { setError(e) }
  }

  if (loading) return <div className="page-stack"><Loading /></div>
  if (error && !post) return <div className="page-stack"><ErrorState error={error} onRetry={load} /></div>
  if (!post) return null
  const author = fullName(post)
  const ownPost = Number(userId) === Number(post.authorId)
  return <div className="page-stack post-detail-page">
    <header className="page-heading"><Link to="/" className="back-link"><ArrowLeft size={17} />{lang === 'ar' ? 'العودة للخلاصة' : 'Back to feed'}</Link><span className="eyebrow">{t('post')}</span></header>
    {error && <ErrorState error={error} />}
    <article className="post-detail-card"><div className="post-detail-author"><Link to={`/profile/${post.authorId}`} className="author-link"><Avatar name={author} /><span className="author-copy"><strong>{author}</strong><small>{formatDate(post.b_createdAt, lang)}</small></span></Link>{ownPost && <button className="button button--outline danger-button" onClick={deletePost}><Trash2 size={16} />{lang === 'ar' ? 'حذف المنشور' : 'Delete post'}</button>}</div><h1>{post.b_title}</h1><p className="post-detail-content">{post.b_content}</p><div className="post-detail-actions"><button className={`action-button ${post.isLiked ? 'action-button--liked' : ''}`} onClick={toggleLike} disabled={!isAuthenticated}><Heart size={18} fill={post.isLiked ? 'currentColor' : 'none'} /><span>{post.likesCount || 0}</span><span>{post.isLiked ? t('liked') : t('like')}</span></button><span className="action-button"><MessageCircle size={18} /><span>{post.commentsCount || 0}</span><span>{t('comments')}</span></span></div></article>
    <section className="comments-section"><div className="section-heading"><div><span className="eyebrow">{lang === 'ar' ? 'الحوار' : 'Conversation'}</span><h2>{t('comments')}</h2></div></div>
      {isAuthenticated ? <form className="comment-composer" onSubmit={addComment}><textarea rows={2} value={content} onChange={(e) => setContent(e.target.value)} maxLength={2000} placeholder={t('addComment')} /><button className="button button--primary" disabled={busy || !content.trim()}><Send size={16} />{busy ? t('loading') : t('postComment')}</button></form> : <div className="notice notice--info">{lang === 'ar' ? 'سجّل الدخول عشان تضيف تعليق.' : 'Log in to leave a comment.'} <Link to={`/login?next=${encodeURIComponent(`/post/${id}`)}`}>{t('signIn')}</Link></div>}
      {comments.length === 0 ? <EmptyState title={t('noComments')} /> : <div className="comment-list">{comments.map((comment) => { const name = fullName(comment); const ownComment = Number(userId) === Number(comment.authorId); return <article className="comment-card" key={comment.c_id}><div className="comment-top"><Link to={`/profile/${comment.authorId}`} className="author-link"><Avatar name={name} size="sm" tone="amber" /><span className="author-copy"><strong>{name}</strong><small>{formatDate(comment.c_createdAt, lang)}</small></span></Link>{(ownComment || ownPost) && <div className="comment-actions">{ownComment && <button className="text-button" onClick={() => editComment(comment)}>{lang === 'ar' ? 'تعديل' : 'Edit'}</button>}<button className="icon-button danger-link" aria-label={lang === 'ar' ? 'حذف التعليق' : 'Delete comment'} onClick={() => deleteComment(comment)}><Trash2 size={16} /></button></div>}</div><p>{comment.c_content}</p></article> })}</div>}
      {commentPage && commentPage.page < commentPage.totalPages && <button className="button button--outline load-more" disabled={commentLoading} onClick={loadMoreComments}>{commentLoading ? t('loading') : t('loadMore')}</button>}
    </section>
  </div>
}
