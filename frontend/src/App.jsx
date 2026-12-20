import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { AppProvider, useApp } from './context/AppContext'
import AppShell from './components/AppShell'
import AuthPage from './pages/AuthPage'
import FeedPage from './pages/FeedPage'
import SearchPage from './pages/SearchPage'
import ProfilePage from './pages/ProfilePage'
import ConnectionsPage from './pages/ConnectionsPage'
import NotificationsPage from './pages/NotificationsPage'
import PostPage from './pages/PostPage'
import CreatePostPage from './pages/CreatePostPage'
import ChatPage from './pages/ChatPage'
import './App.css'

function RequireAuth({ children }) {
  const { isAuthenticated } = useApp()
  const location = useLocation()
  return isAuthenticated ? children : <Navigate to={`/login?next=${encodeURIComponent(location.pathname + location.search)}`} replace />
}

function RouteTree() {
  const { userId } = useApp()
  return <Routes>
    <Route path="/login" element={<AuthPage mode="login" />} />
    <Route path="/signup" element={<AuthPage mode="signup" />} />
    <Route element={<AppShell />}>
      <Route index element={<FeedPage />} />
      <Route path="search" element={<SearchPage />} />
      <Route path="profile/:id" element={<ProfilePage />} />
      <Route path="profile/:id/connections" element={<ConnectionsPage />} />
      <Route path="chat" element={<RequireAuth><ChatPage /></RequireAuth>} />
      <Route path="post/:id" element={<PostPage />} />
      <Route path="notifications" element={<RequireAuth><NotificationsPage /></RequireAuth>} />
      <Route path="create" element={<RequireAuth><CreatePostPage /></RequireAuth>} />
      <Route path="*" element={<Navigate to={userId ? '/' : '/login'} replace />} />
    </Route>
  </Routes>
}

export default function App() {
  return <AppProvider><BrowserRouter><RouteTree /></BrowserRouter></AppProvider>
}
