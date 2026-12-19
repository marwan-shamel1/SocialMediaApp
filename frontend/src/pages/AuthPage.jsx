import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Eye, EyeOff, Feather, Sparkles } from 'lucide-react'
import { api, jsonBody } from '../lib/api'
import { useApp } from '../context/AppContext'

export default function AuthPage({ mode = 'login' }) {
  const { lang, setLang, t, isAuthenticated, authenticate } = useApp()
  const location = useLocation()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [form, setForm] = useState(() => ({ firstName: '', middleName: '', lastName: '', email: location.state?.email || '', password: '', confirmPassword: '' }))
  const isSignup = mode === 'signup'
  if (isAuthenticated) return <Navigate to="/" replace />

  const update = (event) => setForm((current) => ({ ...current, [event.target.name]: event.target.value }))
  async function submit(event) {
    event.preventDefault(); setError('')
    if (isSignup && form.password !== form.confirmPassword) { setError(t('passwordMismatch')); return }
    setBusy(true)
    try {
      if (isSignup) {
        await api('/auth/signup', { method: 'POST', body: jsonBody({ firstName: form.firstName.trim(), middleName: form.middleName.trim(), lastName: form.lastName.trim(), email: form.email.trim(), password: form.password, confirmpassword: form.confirmPassword }) })
        navigate('/login', { replace: true, state: { message: lang === 'ar' ? 'الحساب اتعمل بنجاح. سجّل الدخول للمتابعة.' : 'Account created. Log in to continue.', email: form.email } })
      } else {
        const result = await api('/auth/login', { method: 'POST', body: jsonBody({ email: form.email.trim(), password: form.password }) })
        authenticate(result.accessToken, result.data)
        navigate(params.get('next') || '/', { replace: true })
      }
    } catch (e) { setError(e.message) }
    finally { setBusy(false) }
  }

  return <div className="auth-page">
    <header className="auth-top"><Link to="/" className="brand"><span className="brand-mark">s</span><span>Social<span className="brand-accent">MediaApp</span></span></Link><div className="auth-top-actions"><span className="auth-lang">{lang === 'ar' ? 'مساحة للأفكار' : 'A space for ideas'}</span><button className="language-toggle" onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}>{lang === 'ar' ? 'EN' : 'عربي'}</button></div></header>
    <main className="auth-layout">
      <section className="auth-promo"><div className="promo-glow" /><span className="promo-kicker"><Sparkles size={15} /> {lang === 'ar' ? 'فكّر. اكتب. تواصل.' : 'Think. Write. Connect.'}</span><h1>{lang === 'ar' ? 'أفكارك تستحق مساحة أهدأ.' : 'Your ideas deserve a quieter space.'}</h1><p>{t('readingSpace')}</p><div className="promo-orbit"><span className="orbit-dot dot-a" /><span className="orbit-dot dot-b" /><span className="orbit-dot dot-c" /><div className="orbit-core"><Feather size={32} /></div></div><div className="promo-note">{lang === 'ar' ? 'منشورات نصية. حوارات حقيقية.' : 'Text-first posts. Real conversations.'}</div></section>
      <section className="auth-card"><div className="auth-accent" /><div className="auth-card-heading"><span className="auth-icon"><Feather size={19} /></span><p className="eyebrow">{isSignup ? t('signUp') : t('signIn')}</p><h2>{isSignup ? t('joinCommunity') : t('welcomeBack')}</h2><p>{isSignup ? t('signupSubtitle') : t('loginSubtitle')}</p></div>
        {(location.state?.message || params.get('created') === '1') && <div className="notice notice--success">{location.state?.message || (lang === 'ar' ? 'تم إنشاء الحساب. يمكنك تسجيل الدخول الآن.' : 'Account created. You can log in now.')}</div>}
        {error && <div className="notice notice--error" role="alert">{error}</div>}
        <form className="form-stack" onSubmit={submit}>
          {isSignup && <div className="field-grid"><Field name="firstName" label={t('firstName')} value={form.firstName} onChange={update} required /><Field name="middleName" label={t('middleName')} value={form.middleName} onChange={update} required /><Field name="lastName" label={t('lastName')} value={form.lastName} onChange={update} required /></div>}
          <Field name="email" label={t('email')} type="email" value={form.email} onChange={update} required dir="ltr" autoComplete="email" />
          <label className="field"><span>{t('password')}</span><span className="password-wrap"><input name="password" type={showPassword ? 'text' : 'password'} value={form.password} onChange={update} required minLength={8} autoComplete={isSignup ? 'new-password' : 'current-password'} /><button type="button" className="password-toggle" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button></span></label>
          {isSignup && <Field name="confirmPassword" label={t('confirmPassword')} type="password" value={form.confirmPassword} onChange={update} required minLength={8} autoComplete="new-password" />}
          <button className="button button--primary auth-submit" type="submit" disabled={busy}>{busy ? t('loading') : isSignup ? t('signUp') : t('signIn')}{!busy && (lang === 'ar' ? <ArrowLeft size={17} /> : <ArrowRight size={17} />)}</button>
        </form>
        <p className="auth-switch">{isSignup ? t('alreadyAccount') : t('newHere')} <Link to={isSignup ? '/login' : '/signup'}>{isSignup ? t('signIn') : t('signUp')}</Link></p>
      </section>
    </main><footer className="auth-footer">SocialMediaApp · {lang === 'ar' ? 'مساحة للأفكار والمحادثات' : 'A space for ideas and conversation'}</footer>
  </div>
}

function Field({ name, label, value, onChange, type = 'text', ...props }) {
  return <label className="field"><span>{label}</span><input name={name} type={type} value={value} onChange={onChange} {...props} /></label>
}
