import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { CalendarDays, Check, Edit3, ImagePlus, LoaderCircle, MessageCircle, UsersRound } from 'lucide-react'
import { api, jsonBody, getApiBase } from '../lib/api'
import { useApp } from '../context/AppContext'
import Avatar from '../components/Avatar'
import PostCard from '../components/PostCard'
import PaginationButton from '../components/PaginationButton'
import { EmptyState, ErrorState, Loading } from '../components/Feedback'

const imageTypes = ['image/jpeg', 'image/png', 'image/webp']
const imageUrl = (path) => path ? (/^(https?:|blob:|data:)/i.test(path) ? path : `${getApiBase()}${path.startsWith('/') ? '' : '/'}${path}`) : undefined

export default function ProfilePage() {
  const { id } = useParams()
  const { userId, user, lang, t, isAuthenticated } = useApp()
  const own = Number(id) === Number(userId)
  const [profile, setProfile] = useState(null)
  const [posts, setPosts] = useState([])
  const [pagination, setPagination] = useState(null)
  const [loading, setLoading] = useState(true)
  const [moreLoading, setMoreLoading] = useState(false)
  const [error, setError] = useState(null)
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({ firstName: user?.u_firstName || '', DOB: user?.u_DOB ? String(user.u_DOB).slice(0, 10) : '' })
  const [notice, setNotice] = useState('')
  const [uploadMessage, setUploadMessage] = useState('')
  const [uploadError, setUploadError] = useState('')
  const [uploading, setUploading] = useState('')
  const [previews, setPreviews] = useState({})
  const previewsRef = useRef(previews)

  useEffect(() => { previewsRef.current = previews }, [previews])
  useEffect(() => () => Object.values(previewsRef.current).forEach((url) => URL.revokeObjectURL(url)), [])

  const load = useCallback(async (page = 1) => {
    if (page === 1) setLoading(true); else setMoreLoading(true)
    setError(null)
    try {
      const [profileResult, postResult] = await Promise.all([
        api(`/user/${id}/profile`),
        api(`${own ? '/user/me/blogs' : `/user/${id}/blogs`}?page=${page}&limit=10`),
      ])
      setProfile(profileResult.data?.[0] || null)
      setPosts((old) => page === 1 ? postResult.data || [] : [...old, ...(postResult.data || [])])
      setPagination(postResult.pagination || null)
    } catch (e) { setError(e) }
    finally { setLoading(false); setMoreLoading(false) }
  }, [id, own])

  useEffect(() => { load(1) }, [load])

  async function toggleFollow() {
    if (!isAuthenticated) return
    const following = Boolean(profile?.isFollowing)
    setProfile((p) => ({ ...p, isFollowing: !following, followersCount: Number(p?.followersCount || 0) + (following ? -1 : 1) }))
    try { await api(`/user/${id}/follow`, { method: following ? 'DELETE' : 'POST' }) }
    catch (e) { setProfile((p) => ({ ...p, isFollowing: following, followersCount: Number(p?.followersCount || 0) + (following ? 1 : -1) })); setError(e) }
  }

  async function saveProfile(event) {
    event.preventDefault(); setSaving(true); setNotice(''); setError(null)
    const body = {}
    if (form.firstName.trim()) body.firstName = form.firstName.trim()
    if (form.DOB) body.DOB = form.DOB
    try {
      await api(`/user/${id}`, { method: 'PATCH', body: jsonBody(body) })
      setNotice(lang === 'ar' ? 'اتحفظت تعديلاتك بنجاح.' : 'Your changes have been saved.')
      setEditing(false); await load(1)
    } catch (e) { setError(e) }
    finally { setSaving(false) }
  }

  async function uploadImage(kind, file) {
    if (!file) return
    const isAvatar = kind === 'avatar'
    const maxSize = isAvatar ? 2 * 1024 * 1024 : 5 * 1024 * 1024
    const label = isAvatar ? (lang === 'ar' ? 'الصورة الشخصية' : 'Avatar') : (lang === 'ar' ? 'صورة الغلاف' : 'Cover')
    if (!imageTypes.includes(file.type)) {
      setUploadError(lang === 'ar' ? 'الملفات المقبولة هي JPEG أو PNG أو WebP فقط.' : 'Only JPEG, PNG, or WebP images are accepted.')
      setUploadMessage(''); return
    }
    if (file.size > maxSize) {
      setUploadError(lang === 'ar' ? `حجم ${label} يجب ألا يتجاوز ${isAvatar ? '2' : '5'} ميجابايت.` : `${label} must be no larger than ${isAvatar ? '2' : '5'} MB.`)
      setUploadMessage(''); return
    }
    const preview = URL.createObjectURL(file)
    setPreviews((current) => {
      if (current[kind]) URL.revokeObjectURL(current[kind])
      return { ...current, [kind]: preview }
    })
    setUploading(kind); setUploadError(''); setUploadMessage('')
    const body = new FormData()
    body.append('image', file)
    try {
      await api(`/user/me/${kind}`, { method: 'PUT', body })
      setPreviews((current) => {
        if (current[kind]) URL.revokeObjectURL(current[kind])
        const next = { ...current }; delete next[kind]; return next
      })
      setUploadMessage(lang === 'ar' ? `تم رفع ${label} بنجاح.` : `${label} uploaded successfully.`)
      await load(1)
    } catch (e) {
      setUploadError(lang === 'ar' ? `تعذر رفع ${label}. ${e.message || ''}` : `Could not upload ${label}. ${e.message || ''}`)
    } finally { setUploading('') }
  }

  function removePost(postId) {
    if (!window.confirm(lang === 'ar' ? 'متأكد إنك عايز تحذف المنشور؟' : 'Delete this post?')) return
    api(`/blog/${postId}`, { method: 'DELETE' }).then(() => setPosts((items) => items.filter((post) => Number(post.b_id) !== Number(postId)))).catch(setError)
  }

  const name = profile?.fullName || (own ? [user?.u_firstName, user?.u_middleName, user?.u_lastName].filter(Boolean).join(' ') : '')
  const avatarSrc = previews.avatar || imageUrl(profile?.avatarUrl)
  const coverSrc = previews.cover || imageUrl(profile?.coverUrl)
  return <div className="page-stack">
    <header className="page-heading"><span className="eyebrow"><UsersRound size={15} /> {t('profile')}</span><h1>{t('profile')}</h1></header>
    {loading && <Loading />}{error && <ErrorState error={error} onRetry={() => load(1)} />}
    {!loading && profile && <>
      <section className="profile-card"><div className={`profile-cover${coverSrc ? ' profile-cover--image' : ''}`} style={coverSrc ? { backgroundImage: `url("${coverSrc}")` } : undefined} aria-label={coverSrc ? (lang === 'ar' ? 'صورة الغلاف' : 'Cover image') : undefined}>{!coverSrc && <><span className="cover-star star-one">✦</span><span className="cover-star star-two">✧</span><span className="cover-initials">{lang === 'ar' ? 'مساحة أفكارك' : 'Your thought space'}</span></>}</div><div className="profile-main"><Avatar name={name} src={avatarSrc} size="xl" tone="coral" /><div className="profile-identity"><h2>{name}</h2>{profile.age != null && <p><CalendarDays size={14} /> {t('age')} {profile.age} {t('years')}</p>}</div>{own ? <button className="button button--outline profile-edit-toggle" onClick={() => setEditing(!editing)}><Edit3 size={16} />{t('editProfile')}</button> : <div className="profile-actions"><Link className="button button--outline" to={`/chat?with=${id}&name=${encodeURIComponent(name)}`}><MessageCircle size={16} />{lang === 'ar' ? 'رسالة' : 'Message'}</Link>{profile.isFollowing !== undefined && <button className={`button ${profile.isFollowing ? 'button--outline' : 'button--primary'}`} onClick={toggleFollow}>{profile.isFollowing ? t('unfollow') : t('follow')}</button>}</div>}</div>
        <div className="profile-stats"><Link to={`/profile/${id}/connections?tab=followers`}><strong>{profile.followersCount ?? 0}</strong><span>{t('followers')}</span></Link><Link to={`/profile/${id}/connections?tab=following`}><strong>{profile.followingCount ?? 0}</strong><span>{t('following')}</span></Link></div>
      </section>
      {notice && <div className="notice notice--success" role="status"><Check size={17} />{notice}</div>}
      {own && editing && <section className="surface-card edit-profile-card"><h2>{t('editProfile')}</h2><div className="profile-image-fields">
        <label className="field profile-image-field"><span>{lang === 'ar' ? 'الصورة الشخصية (حتى 2 ميجابايت)' : 'Avatar (up to 2 MB)'}</span><span className="image-upload-control"><ImagePlus size={17} /><span>{lang === 'ar' ? 'اختيار صورة' : 'Choose image'}</span><input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => { uploadImage('avatar', e.target.files?.[0]); e.target.value = '' }} disabled={Boolean(uploading)} /></span></label>
        <label className="field profile-image-field"><span>{lang === 'ar' ? 'صورة الغلاف (حتى 5 ميجابايت)' : 'Cover image (up to 5 MB)'}</span><span className="image-upload-control"><ImagePlus size={17} /><span>{lang === 'ar' ? 'اختيار صورة' : 'Choose image'}</span><input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => { uploadImage('cover', e.target.files?.[0]); e.target.value = '' }} disabled={Boolean(uploading)} /></span></label>
        {uploading && <div className="image-upload-status" role="status"><LoaderCircle size={16} className="spin" />{lang === 'ar' ? `جارٍ رفع ${uploading === 'avatar' ? 'الصورة الشخصية' : 'صورة الغلاف'}...` : `Uploading ${uploading}...`}<span className="upload-progress"><i /></span></div>}
        {uploadMessage && <div className="notice notice--success" role="status"><Check size={17} />{uploadMessage}</div>}{uploadError && <div className="notice notice--error" role="alert">{uploadError}</div>}
      </div><form onSubmit={saveProfile} className="form-grid"><label className="field"><span>{t('firstName')}</span><input value={form.firstName} onChange={(e) => setForm((f) => ({ ...f, firstName: e.target.value }))} maxLength={100} /></label><label className="field"><span>{t('dateOfBirth')}</span><input type="date" value={form.DOB} onChange={(e) => setForm((f) => ({ ...f, DOB: e.target.value }))} /></label><div className="form-actions"><button type="button" className="button button--outline" onClick={() => setEditing(false)}>{t('cancel')}</button><button className="button button--primary" disabled={saving}>{saving ? t('loading') : t('saveChanges')}</button></div></form></section>}
      <div className="section-heading"><div><span className="eyebrow">{own ? t('yourPosts') : t('userPosts')}</span><h2>{own ? t('yourPosts') : (lang === 'ar' ? `منشورات ${name}` : `Posts by ${name}`)}</h2></div></div>
      {posts.length === 0 && !loading ? <EmptyState title={t('noPosts')} detail={lang === 'ar' ? 'أول ما ينشر المستخدم منشورًا، هيظهر هنا.' : 'Published posts will show up here.'} /> : <div className="post-list">{posts.map((post) => <PostCard key={post.b_id} post={post} onRemoved={own ? () => removePost(post.b_id) : undefined} />)}</div>}
      <PaginationButton pagination={pagination} loading={moreLoading} onLoad={() => load((pagination?.page || 1) + 1)} />
    </>}
  </div>
}
