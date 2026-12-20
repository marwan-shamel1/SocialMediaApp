import { createContext, useContext, useEffect, useMemo, useState } from 'react'

const AppContext = createContext(null)

const copy = {
  ar: {
    home: 'الرئيسية', search: 'بحث', notifications: 'الإشعارات', profile: 'الملف الشخصي', chat: 'الرسائل',
    createPost: 'إنشاء منشور', signOut: 'تسجيل الخروج', signIn: 'تسجيل الدخول', signUp: 'إنشاء حساب',
    feedTitle: 'خلاصة المتابَعين', feedSub: 'أفكار جديدة من الأشخاص الذين تتابعهم.',
    writePrompt: 'شارك فكرة أو مقالًا نصيًا قصيرًا مع متابعيك...', write: 'اكتب',
    like: 'إعجاب', liked: 'أعجبك', comments: 'تعليقات', loadMore: 'تحميل المزيد',
    noPosts: 'لا توجد منشورات هنا حتى الآن', tryAgain: 'حاول مرة أخرى',
    searchTitle: 'اكتشف أفكارًا وأشخاصًا', searchPlaceholder: 'ابحث في المنشورات أو الأشخاص...',
    posts: 'منشورات', people: 'أشخاص', followers: 'المتابعون', following: 'تتابعهم',
    follow: 'متابعة', unfollow: 'إلغاء المتابعة', editProfile: 'تعديل الملف الشخصي',
    saveChanges: 'حفظ التعديلات', firstName: 'الاسم الأول', dateOfBirth: 'تاريخ الميلاد',
    yourPosts: 'منشوراتك', userPosts: 'منشورات', profileDetails: 'تفاصيل الملف الشخصي',
    age: 'العمر', years: 'سنة', post: 'المنشور', addComment: 'اكتب تعليقًا...',
    postComment: 'نشر التعليق', noComments: 'لا توجد تعليقات بعد. ابدأ الحوار.',
    markAllRead: 'تحديد الكل كمقروء', noNotifications: 'لا توجد إشعارات جديدة',
    createTitle: 'اكتب شيئًا يستحق المشاركة', title: 'العنوان', content: 'المحتوى',
    publish: 'نشر المنشور', cancel: 'إلغاء', email: 'البريد الإلكتروني', password: 'كلمة المرور',
    confirmPassword: 'تأكيد كلمة المرور', middleName: 'الاسم الأوسط', lastName: 'اسم العائلة',
    welcomeBack: 'مرحبًا بعودتك', joinCommunity: 'أنشئ حسابك وابدأ مشاركة أفكارك.',
    newHere: 'جديد هنا؟', alreadyAccount: 'لديك حساب بالفعل؟',
    loginSubtitle: 'سجّل الدخول لقراءة منشورات الأشخاص الذين تتابعهم.',
    signupSubtitle: 'مساحة هادئة للأفكار والمحادثات ذات المعنى.',
    errorRequired: 'من فضلك أكمل الحقول المطلوبة.', passwordMismatch: 'كلمتا المرور غير متطابقتين.',
    emptySearch: 'اكتب كلمة للبحث عن المنشورات أو الأشخاص.',
    loading: 'جارٍ التحميل…', retry: 'إعادة المحاولة', account: 'حسابك',
    readingSpace: 'مساحة للأفكار التي تستحق وقتك.', messages: 'الرسائل', yourConversations: 'محادثاتك',
    chatSubtitle: 'رسائل مباشرة بينك وبين مستخدمين آخرين.', findSomeone: 'ابدأ محادثة جديدة بالبحث عن شخص',
    searchResults: 'نتائج البحث', startConversation: 'بدء محادثة', conversations: 'المحادثات',
    noConversations: 'لسه مفيش محادثات. ابحث عن شخص وابدأ أول رسالة.', chooseConversation: 'اختار محادثة',
    chooseConversationHint: 'أو ابحث عن شخص لبدء محادثة جديدة.', connected: 'متصل', connecting: 'جارٍ الاتصال…', offline: 'غير متصل',
    loadOlderMessages: 'تحميل الرسائل الأقدم', noMessages: 'مفيش رسائل لسه. ابدأ المحادثة!',
    messagePlaceholder: 'اكتب رسالتك… (Enter للإرسال، Shift+Enter لسطر جديد)', send: 'إرسال',
    onlineNow: 'متصل الآن', typing: 'بيكتب…', presenceAfterFirstMessage: 'حالة الاتصال تظهر بعد أول رسالة', socketDisconnected: 'اتصال الشات غير متاح',
  },
  en: {
    home: 'Home', search: 'Search', notifications: 'Notifications', profile: 'Profile', chat: 'Messages',
    createPost: 'Create post', signOut: 'Sign out', signIn: 'Log in', signUp: 'Create account',
    feedTitle: 'Following feed', feedSub: 'Fresh thoughts from people you follow.',
    writePrompt: 'Share a thought or a short text post with your followers…', write: 'Write',
    like: 'Like', liked: 'Liked', comments: 'comments', loadMore: 'Load more',
    noPosts: 'No posts here yet', tryAgain: 'Please try again',
    searchTitle: 'Discover ideas and people', searchPlaceholder: 'Search posts or people…',
    posts: 'Posts', people: 'People', followers: 'Followers', following: 'Following',
    follow: 'Follow', unfollow: 'Unfollow', editProfile: 'Edit profile',
    saveChanges: 'Save changes', firstName: 'First name', dateOfBirth: 'Date of birth',
    yourPosts: 'Your posts', userPosts: 'Posts', profileDetails: 'Profile details',
    age: 'Age', years: 'years', post: 'Post', addComment: 'Write a comment…',
    postComment: 'Post comment', noComments: 'No comments yet. Start the conversation.',
    markAllRead: 'Mark all as read', noNotifications: 'You’re all caught up',
    createTitle: 'Write something worth sharing', title: 'Title', content: 'Content',
    publish: 'Publish post', cancel: 'Cancel', email: 'Email', password: 'Password',
    confirmPassword: 'Confirm password', middleName: 'Middle name', lastName: 'Last name',
    welcomeBack: 'Welcome back', joinCommunity: 'Create an account and start sharing your ideas.',
    newHere: 'New here?', alreadyAccount: 'Already have an account?',
    loginSubtitle: 'Log in to read posts from people you follow.',
    signupSubtitle: 'A quieter place for ideas and meaningful conversations.',
    errorRequired: 'Please complete the required fields.', passwordMismatch: 'Passwords do not match.',
    emptySearch: 'Enter a term to search posts or people.',
    loading: 'Loading…', retry: 'Try again', account: 'Your account',
    readingSpace: 'A space for ideas worth your time.', messages: 'Messages', yourConversations: 'Your conversations',
    chatSubtitle: 'Private direct messages with other people.', findSomeone: 'Find someone to message',
    searchResults: 'Search results', startConversation: 'Start a conversation', conversations: 'Conversations',
    noConversations: 'No conversations yet. Search for someone to start one.', chooseConversation: 'Choose a conversation',
    chooseConversationHint: 'Or search for someone to start a new chat.', connected: 'Connected', connecting: 'Connecting…', offline: 'Offline',
    loadOlderMessages: 'Load older messages', noMessages: 'No messages yet. Say hello!',
    messagePlaceholder: 'Write a message… (Enter to send, Shift+Enter for a new line)', send: 'Send',
    onlineNow: 'Online now', typing: 'Typing…', presenceAfterFirstMessage: 'Presence appears after your first message', socketDisconnected: 'Chat connection unavailable',
  },
}

export function AppProvider({ children }) {
  const [lang, setLangState] = useState(() => localStorage.getItem('sma_lang') || 'ar')
  const [token, setToken] = useState(() => localStorage.getItem('sma_access_token'))
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('sma_user') || 'null') } catch { return null }
  })

  useEffect(() => {
    document.documentElement.lang = lang
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
  }, [lang])

  const setLang = (next) => {
    localStorage.setItem('sma_lang', next)
    setLangState(next)
  }
  const authenticate = (accessToken, safeUser) => {
    localStorage.setItem('sma_access_token', accessToken)
    localStorage.setItem('sma_user', JSON.stringify(safeUser))
    setToken(accessToken)
    setUser(safeUser)
  }
  const logout = () => {
    localStorage.removeItem('sma_access_token')
    localStorage.removeItem('sma_user')
    setToken(null)
    setUser(null)
  }

  useEffect(() => {
    const handleUnauthorized = () => logout()
    window.addEventListener('sma:unauthorized', handleUnauthorized)
    return () => window.removeEventListener('sma:unauthorized', handleUnauthorized)
  }, [])
  const t = useMemo(() => (key) => copy[lang]?.[key] ?? copy.en[key] ?? key, [lang])
  const value = useMemo(() => ({
    lang, setLang, t, token, user, authenticate, logout,
    userId: user?.u_id ?? user?.id ?? null,
    isAuthenticated: Boolean(token),
  }), [lang, t, token, user])

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export const useApp = () => {
  const value = useContext(AppContext)
  if (!value) throw new Error('useApp must be used inside AppProvider')
  return value
}
