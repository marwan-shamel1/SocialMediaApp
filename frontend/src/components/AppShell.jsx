import { useEffect, useState } from 'react'
import { NavLink, Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Bell, Compass, Feather, Globe2, Home, LogOut, MessageCircle, PenLine, Search, UserRound } from 'lucide-react'
import { api } from '../lib/api'
import { useApp } from '../context/AppContext'
import Avatar from './Avatar'

function Brand() {
  return <Link to="/" className="brand"><span className="brand-mark">s</span><span>Social<span className="brand-accent">MediaApp</span></span></Link>
}

function NavItems({ mobile = false, unread = 0 }) {
  const { t, userId } = useApp()
  const items = [
    { to: '/', label: t('home'), icon: Home, end: true },
    { to: '/search', label: t('search'), icon: Search },
    { to: userId ? '/chat' : '/login', label: t('chat'), icon: MessageCircle },
    { to: '/notifications', label: t('notifications'), icon: Bell, badge: unread },
    { to: userId ? `/profile/${userId}` : '/login', label: t('profile'), icon: UserRound },
  ]
  return <nav className={mobile ? 'mobile-nav' : 'side-nav'} aria-label={mobile ? 'Mobile navigation' : 'Main navigation'}>
    {items.map(({ to, label, icon: Icon, badge, end }) => <NavLink key={to} to={to} end={end} className={({ isActive }) => `nav-item ${isActive ? 'nav-item--active' : ''}`}>
      <span className="nav-icon-wrap"><Icon size={20} strokeWidth={1.9} />{badge > 0 && <i className="nav-badge">{badge > 9 ? '9+' : badge}</i>}</span>
      <span>{label}</span>
    </NavLink>)}
  </nav>
}

export default function AppShell() {
  const { t, lang, setLang, user, userId, logout } = useApp()
  const [unread, setUnread] = useState(0)
  const location = useLocation()
  const navigate = useNavigate()

  useEffect(() => {
    if (!userId) { setUnread(0); return }
    let alive = true
    api('/notification/unread-count').then((result) => {
      if (alive) setUnread(Number(result?.data?.unreadCount || 0))
    }).catch(() => { if (alive) setUnread(0) })
    return () => { alive = false }
  }, [userId, location.pathname])

  const displayName = user ? [user.u_firstName, user.u_lastName].filter(Boolean).join(' ') : t('account')
  function handleLogout() {
    logout()
    setUnread(0)
    navigate('/login', { replace: true })
  }

  return <div className="app-shell">
    <aside className="desktop-sidebar">
      <Brand />
      <NavItems unread={unread} />
      <Link to="/create" className="button button--primary compose-cta"><PenLine size={18} />{t('createPost')}</Link>
      <div className="sidebar-bottom">
        <button className="nav-item nav-language" onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}><Globe2 size={19} /><span>{lang === 'ar' ? 'English · LTR' : 'العربية · RTL'}</span><span className="lang-pill">{lang === 'ar' ? 'EN' : 'ع'}</span></button>
        <button className="nav-item" onClick={handleLogout}><LogOut size={19} /><span>{t('signOut')}</span></button>
      </div>
      <div className="sidebar-user"><Avatar name={displayName} size="sm" /><span className="sidebar-user-copy"><strong>{displayName}</strong><small>{user?.u_email || ''}</small></span></div>
    </aside>

    <header className="mobile-topbar"><Brand /><button className="language-toggle" onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')} aria-label="Change language">{lang === 'ar' ? 'EN' : 'عربي'}</button></header>
    <main className="main-column"><Outlet /></main>
    <aside className="context-sidebar">
      <div className="context-card context-hero"><span className="eyebrow"><Compass size={15} /> {t('readingSpace')}</span><div className="orb orb-one" /><div className="orb orb-two" /><div className="context-statement">Ideas deserve<br />a little more space.</div><Link to="/search" className="text-link">{t('search')} <span aria-hidden="true">→</span></Link></div>
      <div className="context-card context-tip"><span className="tip-icon"><Feather size={17} /></span><div><strong>{lang === 'ar' ? 'مساحة بلا ضجيج' : 'A quieter feed'}</strong><p>{lang === 'ar' ? 'منشورات نصية من الأشخاص الذين اخترت متابعتهم.' : 'Thoughtful text posts from people you chose to follow.'}</p></div></div>
      <footer className="context-footer">SocialMediaApp · {new Date().getFullYear()}<br />{lang === 'ar' ? 'مساحة للأفكار والمحادثات' : 'A space for ideas & conversation'}</footer>
    </aside>
    <NavItems mobile unread={unread} />
  </div>
}
