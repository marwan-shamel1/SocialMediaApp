import { useCallback, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ArrowUp, LoaderCircle, MessageCircle, Search, Send } from 'lucide-react'
import { io } from 'socket.io-client'
import { api, getApiBase } from '../lib/api'
import { useApp } from '../context/AppContext'
import Avatar from '../components/Avatar'
import { Loading } from '../components/Feedback'

const CHAT_PAGE_SIZE = 50
const personId = (person) => Number(person?.userId ?? person?.u_id)
const personName = (person, fallback = '') => person?.fullName || [person?.u_firstName, person?.u_middleName, person?.u_lastName].filter(Boolean).join(' ') || fallback
const appendUnique = (items, message) => items.some((item) => Number(item.messageId) === Number(message.messageId)) ? items : [...items, message]

export default function ChatPage() {
  const { userId, token, lang, t } = useApp()
  const [params, setParams] = useSearchParams()
  const targetId = Number(params.get('with'))
  const targetName = params.get('name') || ''
  const [conversations, setConversations] = useState([])
  const [selected, setSelected] = useState(null)
  const selectedRef = useRef(selected)
  const socketRef = useRef(null)
  const messagesEndRef = useRef(null)
  const loadingOlderRef = useRef(false)
  const localTypingRef = useRef(false)
  const typingTimerRef = useRef(null)
  const remoteTypingTimerRef = useRef(null)
  const [messages, setMessages] = useState([])
  const [hasMore, setHasMore] = useState(false)
  const [nextBefore, setNextBefore] = useState(null)
  const [loadingConversations, setLoadingConversations] = useState(true)
  const [loadingMessages, setLoadingMessages] = useState(false)
  const [loadingOlder, setLoadingOlder] = useState(false)
  const [sending, setSending] = useState(false)
  const [socketStatus, setSocketStatus] = useState('connecting')
  const [otherOnline, setOtherOnline] = useState(null)
  const [otherTyping, setOtherTyping] = useState(false)
  const [error, setError] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  const [searchResults, setSearchResults] = useState([])
  const [searching, setSearching] = useState(false)
  const [draft, setDraft] = useState('')
  const selectedUserId = selected?.userId

  useEffect(() => { selectedRef.current = selected }, [selected])

  const loadConversations = useCallback(async () => {
    try {
      const result = await api('/chat/conversations')
      setConversations(result.data || [])
    } catch (e) {
      setError(e.message)
    } finally {
      setLoadingConversations(false)
    }
  }, [])

  useEffect(() => { loadConversations() }, [loadConversations])

  useEffect(() => {
    if (!targetId || targetId <= 0 || Number(targetId) === Number(userId) || selectedRef.current?.userId === targetId) return
    const existing = conversations.find((conversation) => personId(conversation) === targetId)
    setSelected(existing || { userId: targetId, fullName: targetName || (lang === 'ar' ? `مستخدم ${targetId}` : `User ${targetId}`) })
  }, [targetId, targetName, conversations, lang, userId])

  useEffect(() => {
    if (!selectedUserId) return
    let cancelled = false
    setMessages([])
    setNextBefore(null)
    setHasMore(false)
    setError('')
    setLoadingMessages(true)
    api(`/chat/${selectedUserId}/messages?limit=${CHAT_PAGE_SIZE}`)
      .then((result) => {
        if (cancelled) return
        setMessages(result.data || [])
        setHasMore(Boolean(result.pagination?.hasMore))
        setNextBefore(result.pagination?.nextBefore || null)
      })
      .catch((e) => { if (!cancelled) setError(e.message) })
      .finally(() => { if (!cancelled) setLoadingMessages(false) })
    return () => { cancelled = true }
  }, [selectedUserId])

  useEffect(() => {
    if (!token) return
    const socket = io(getApiBase(), { auth: { token }, reconnection: true, timeout: 10000 })
    socketRef.current = socket
    socket.on('connect', () => setSocketStatus('connected'))
    socket.on('disconnect', () => {
      setSocketStatus('disconnected')
      setOtherOnline(null)
      setOtherTyping(false)
      localTypingRef.current = false
      clearTimeout(typingTimerRef.current)
      clearTimeout(remoteTypingTimerRef.current)
    })
    socket.on('connect_error', (e) => {
      setSocketStatus('disconnected')
      setError(e.message || (lang === 'ar' ? 'تعذر الاتصال بالشات.' : 'Could not connect to chat.'))
    })
    socket.on('new_message', (message) => {
      const me = Number(userId)
      const senderId = Number(message.senderId)
      const recipientId = Number(message.recipientId)
      const otherUserId = senderId === me ? recipientId : senderId
      const otherName = senderId === me ? message.recipientName : message.senderName
      setConversations((current) => {
        const old = current.find((item) => personId(item) === otherUserId)
        const entry = { ...(old || {}), userId: otherUserId, fullName: otherName || personName(old), lastMessage: message.content, lastMessageAt: message.createdAt, lastMessageIsMine: senderId === me }
        return [entry, ...current.filter((item) => personId(item) !== otherUserId)]
      })
      if (selectedRef.current?.userId === otherUserId) {
        setOtherTyping(false)
        clearTimeout(remoteTypingTimerRef.current)
        setMessages((current) => appendUnique(current, message))
      }
    })
    socket.on('presence_update', (update) => {
      if (selectedRef.current?.userId === Number(update.userId)) setOtherOnline(Boolean(update.isOnline))
    })
    socket.on('typing_update', (update) => {
      if (selectedRef.current?.userId !== Number(update.userId)) return
      const typing = Boolean(update.isTyping)
      setOtherTyping(typing)
      clearTimeout(remoteTypingTimerRef.current)
      if (typing) remoteTypingTimerRef.current = setTimeout(() => setOtherTyping(false), 4000)
    })
    return () => {
      clearTimeout(typingTimerRef.current)
      clearTimeout(remoteTypingTimerRef.current)
      socket.disconnect()
      if (socketRef.current === socket) socketRef.current = null
    }
  }, [token, userId, lang])

  useEffect(() => {
    if (!selectedUserId) return
    let active = true
    const socket = socketRef.current
    setOtherOnline(null)
    setOtherTyping(false)
    clearTimeout(remoteTypingTimerRef.current)
    if (socketStatus === 'connected' && socket?.connected) {
      socket.emit('watch_presence', { userId: selectedUserId }, (result) => {
        if (!active || selectedRef.current?.userId !== selectedUserId) return
        if (result?.ok && result.data?.available) setOtherOnline(Boolean(result.data.isOnline))
      })
    }
    return () => {
      active = false
      if (socket?.connected) socket.emit('unwatch_presence', { userId: selectedUserId })
      stopLocalTyping(selectedUserId)
      clearTimeout(remoteTypingTimerRef.current)
    }
  }, [selectedUserId, socketStatus])

  useEffect(() => {
    if (loadingOlderRef.current) {
      loadingOlderRef.current = false
      return
    }
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages])

  function stopLocalTyping(recipientId = selectedRef.current?.userId) {
    clearTimeout(typingTimerRef.current)
    if (!localTypingRef.current) return
    localTypingRef.current = false
    const socket = socketRef.current
    if (recipientId && socket?.connected) socket.emit('typing_status', { recipientId, isTyping: false })
  }

  function updateDraft(value) {
    setDraft(value)
    const recipientId = selectedRef.current?.userId
    const socket = socketRef.current
    if (!value.trim() || !recipientId || !socket?.connected) {
      stopLocalTyping(recipientId)
      return
    }
    if (!localTypingRef.current) {
      localTypingRef.current = true
      socket.emit('typing_status', { recipientId, isTyping: true })
    }
    clearTimeout(typingTimerRef.current)
    typingTimerRef.current = setTimeout(() => stopLocalTyping(recipientId), 900)
  }

  function chooseConversation(person) {
    const id = personId(person)
    if (!Number.isSafeInteger(id) || id <= 0 || id === Number(userId)) return
    stopLocalTyping(selectedRef.current?.userId)
    setOtherOnline(null)
    setOtherTyping(false)
    setSelected({ ...person, userId: id, fullName: personName(person, `User ${id}`) })
    setError('')
    if (params.has('with')) {
      const next = new URLSearchParams(params)
      next.delete('with')
      next.delete('name')
      setParams(next, { replace: true })
    }
  }

  async function searchPeople(event) {
    event.preventDefault()
    const term = searchTerm.trim()
    if (!term) { setSearchResults([]); return }
    setSearching(true)
    setError('')
    try {
      const query = new URLSearchParams({ searchKey: term, page: '1', limit: '20' })
      const result = await api(`/user/search?${query}`)
      setSearchResults((result.data || []).filter((person) => personId(person) !== Number(userId)))
    } catch (e) { setError(e.message) }
    finally { setSearching(false) }
  }

  async function loadOlderMessages() {
    if (!selected || !hasMore || !nextBefore || loadingOlder) return
    setLoadingOlder(true)
    loadingOlderRef.current = true
    try {
      const result = await api(`/chat/${selected.userId}/messages?limit=${CHAT_PAGE_SIZE}&before=${nextBefore}`)
      setMessages((current) => [...(result.data || []), ...current])
      setHasMore(Boolean(result.pagination?.hasMore))
      setNextBefore(result.pagination?.nextBefore || null)
    } catch (e) {
      loadingOlderRef.current = false
      setError(e.message)
    } finally { setLoadingOlder(false) }
  }

  function sendMessage(event) {
    event.preventDefault()
    const content = draft.trim()
    if (!content || !selected || sending) return
    const socket = socketRef.current
    if (!socket?.connected) {
      setError(lang === 'ar' ? 'الاتصال بالشات غير متاح حاليًا. جرّب تاني بعد ما الاتصال يرجع.' : 'Chat is offline. Try again when the connection returns.')
      return
    }
    setSending(true)
    setError('')
    stopLocalTyping(selected.userId)
    socket.timeout(10000).emit('send_message', { recipientId: selected.userId, content }, (timeoutError, result) => {
      setSending(false)
      if (timeoutError) {
        setError(lang === 'ar' ? 'انتهت مهلة إرسال الرسالة. راجع الاتصال وحاول تاني.' : 'Message timed out. Check the connection and try again.')
        return
      }
      if (!result?.ok) {
        setError(result?.error?.message || (lang === 'ar' ? 'تعذر إرسال الرسالة.' : 'Could not send the message.'))
        return
      }
      setMessages((current) => appendUnique(current, result.data))
      setDraft('')
      loadConversations()
    })
  }

  const statusText = otherTyping ? t('typing')
    : otherOnline === true ? t('onlineNow')
      : otherOnline === false ? t('offline')
        : socketStatus === 'connected' ? t('presenceAfterFirstMessage') : t('socketDisconnected')
  const statusClass = otherTyping ? 'typing'
    : otherOnline === true ? 'online'
      : otherOnline === false ? 'offline'
        : socketStatus === 'connected' ? 'connected' : 'disconnected'

  return <div className="page-stack chat-page">
    <header className="page-heading"><span className="eyebrow"><MessageCircle size={15} /> {lang === 'ar' ? 'الرسائل' : 'Messages'}</span><h1>{lang === 'ar' ? 'محادثاتك' : 'Your conversations'}</h1><p>{lang === 'ar' ? 'رسائل مباشرة بينك وبين مستخدمين آخرين.' : 'Private direct messages with other people.'}</p></header>
    {error && <div className="chat-error" role="alert">{error}<button type="button" onClick={() => setError('')} aria-label={lang === 'ar' ? 'إغلاق' : 'Dismiss'}>×</button></div>}
    <div className="chat-layout">
      <aside className="chat-sidebar surface-card">
        <form className="chat-search" onSubmit={searchPeople}><Search size={17} /><input value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} placeholder={lang === 'ar' ? 'ابدأ محادثة جديدة بالبحث عن شخص' : 'Find someone to message'} aria-label={lang === 'ar' ? 'البحث عن مستخدم' : 'Search people'} /><button type="submit" disabled={searching} aria-label={lang === 'ar' ? 'بحث' : 'Search'}>{searching ? <LoaderCircle size={17} className="spin" /> : <Search size={17} />}</button></form>
        {searchResults.length > 0 && <div className="chat-search-results"><p>{lang === 'ar' ? 'نتائج البحث' : 'Search results'}</p>{searchResults.map((person) => { const id = personId(person); const name = personName(person); return <button className="chat-person" type="button" key={id} onClick={() => { chooseConversation(person); setSearchResults([]); setSearchTerm('') }}><Avatar name={name} size="sm" /><span><strong>{name}</strong><small>{lang === 'ar' ? 'بدء محادثة' : 'Start a conversation'}</small></span></button> })}</div>}
        <div className="chat-sidebar-heading"><h2>{lang === 'ar' ? 'المحادثات' : 'Conversations'}</h2><span>{conversations.length}</span></div>
        {loadingConversations ? <Loading /> : conversations.length === 0 ? <p className="chat-sidebar-empty">{lang === 'ar' ? 'لسه مفيش محادثات. ابحث عن شخص وابدأ أول رسالة.' : 'No conversations yet. Search for someone to start one.'}</p> : <div className="chat-conversation-list">{conversations.map((conversation) => { const id = personId(conversation); const name = personName(conversation); return <button type="button" key={id} className={`chat-person${selected?.userId === id ? ' is-selected' : ''}`} onClick={() => chooseConversation(conversation)}><Avatar name={name} size="sm" /><span><strong>{name}</strong><small>{conversation.lastMessageIsMine ? (lang === 'ar' ? 'أنت: ' : 'You: ') : ''}{conversation.lastMessage}</small></span></button> })}</div>}
      </aside>
      <section className="chat-thread surface-card" aria-label={lang === 'ar' ? 'محتوى المحادثة' : 'Chat conversation'}>
        {!selected ? <div className="chat-empty"><MessageCircle size={31} /><strong>{lang === 'ar' ? 'اختار محادثة' : 'Choose a conversation'}</strong><span>{lang === 'ar' ? 'أو ابحث عن شخص لبدء محادثة جديدة.' : 'Or search for someone to start a new chat.'}</span></div> : <>
          <header className="chat-thread-header"><Avatar name={personName(selected)} size="sm" /><div><strong>{personName(selected, `User ${selected.userId}`)}</strong><small className={`chat-connection chat-connection--${statusClass}`}>{statusText}</small></div></header>
          <div className="chat-messages" aria-live="polite">
            {hasMore && <button className="button button--outline chat-load-older" type="button" onClick={loadOlderMessages} disabled={loadingOlder}>{loadingOlder ? <LoaderCircle size={15} className="spin" /> : <ArrowUp size={15} />}{lang === 'ar' ? 'تحميل الرسائل الأقدم' : 'Load older messages'}</button>}
            {loadingMessages ? <Loading /> : messages.length === 0 ? <p className="chat-no-messages">{lang === 'ar' ? 'مفيش رسائل لسه. ابدأ المحادثة!' : 'No messages yet. Say hello!'}</p> : messages.map((message) => { const mine = Number(message.senderId) === Number(userId); return <article key={message.messageId} className={`chat-bubble${mine ? ' chat-bubble--mine' : ''}`}><p>{message.content}</p><time>{new Date(message.createdAt).toLocaleTimeString(lang === 'ar' ? 'ar-EG' : 'en-US', { hour: 'numeric', minute: '2-digit' })}</time></article> })}
            <div ref={messagesEndRef} />
          </div>
          <form className="chat-composer" onSubmit={sendMessage}><textarea value={draft} onChange={(e) => updateDraft(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(e) } }} maxLength={5000} placeholder={lang === 'ar' ? 'اكتب رسالتك… (Enter للإرسال، Shift+Enter لسطر جديد)' : 'Write a message… (Enter to send, Shift+Enter for a new line)'} aria-label={lang === 'ar' ? 'نص الرسالة' : 'Message text'} /><button className="button button--primary" type="submit" disabled={sending || !draft.trim() || socketStatus !== 'connected'}>{sending ? <LoaderCircle size={17} className="spin" /> : <Send size={17} />}{lang === 'ar' ? 'إرسال' : 'Send'}</button></form>
        </>}
      </section>
    </div>
  </div>
}
