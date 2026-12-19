import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, Feather, Sparkles } from 'lucide-react'
import { api, jsonBody } from '../lib/api'
import { useApp } from '../context/AppContext'
import Avatar from '../components/Avatar'

export default function CreatePostPage() {
  const { user, lang, t } = useApp()
  const navigate = useNavigate()
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const name = [user?.u_firstName, user?.u_middleName, user?.u_lastName].filter(Boolean).join(' ')
  async function submit(event) {
    event.preventDefault(); setBusy(true); setError('')
    try {
      const result = await api('/blog/create', { method: 'POST', body: jsonBody({ title: title.trim(), content: content.trim() }) })
      navigate(`/post/${result.data.id}`, { replace: true })
    } catch (e) { setError(e.message) }
    finally { setBusy(false) }
  }
  return <div className="page-stack create-page">
    <header className="page-heading"><Link to="/" className="back-link"><ArrowLeft size={17} />{lang === 'ar' ? 'العودة للخلاصة' : 'Back to feed'}</Link><span className="eyebrow"><Feather size={15} /> {t('createPost')}</span><h1>{t('createTitle')}</h1><p>{lang === 'ar' ? 'فكرة واحدة واضحة كفاية لبدء حوار.' : 'One clear thought is enough to start a conversation.'}</p></header>
    <form className="surface-card create-form" onSubmit={submit}>
      <div className="create-author"><Avatar name={name} /><div><strong>{name || t('account')}</strong><small>{lang === 'ar' ? 'منشور نصي عام' : 'Public text post'}</small></div></div>
      {error && <div className="notice notice--error" role="alert">{error}</div>}
      <label className="field"><span>{t('title')}</span><input className="create-title-input" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={1000} required placeholder={lang === 'ar' ? 'عنوان يشد القارئ…' : 'Give your post a thoughtful title…'} /></label>
      <label className="field"><span>{t('content')}</span><textarea value={content} onChange={(e) => setContent(e.target.value)} maxLength={6000} rows={10} required placeholder={lang === 'ar' ? 'ابدأ بكتابة فكرتك…' : 'Start writing your thought…'} /></label>
      <div className="composer-meta"><span><Sparkles size={14} /> {lang === 'ar' ? 'اكتب بوضوح، واحترم اختلاف الآراء.' : 'Write clearly. Leave room for other perspectives.'}</span><span>{content.length}/6000</span></div>
      <div className="form-actions"><button type="button" className="button button--outline" onClick={() => navigate(-1)}>{t('cancel')}</button><button className="button button--primary" disabled={busy || !title.trim() || !content.trim()}>{busy ? t('loading') : t('publish')}</button></div>
    </form>
  </div>
}
