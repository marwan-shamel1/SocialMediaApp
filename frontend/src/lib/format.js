export function fullName(value = {}) {
  return [value.firstName ?? value.authorFirstName ?? value.actorFirstName ?? value.u_firstName,
    value.middleName ?? value.authorMiddleName ?? value.actorMiddleName ?? value.u_middleName,
    value.lastName ?? value.authorLastName ?? value.actorLastName ?? value.u_lastName]
    .filter(Boolean).join(' ')
}

export function initials(name = '') {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0] || '').join('') || 'S'
}

export function formatDate(value, lang = 'ar') {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return String(value)
  return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG' : 'en-US', {
    dateStyle: 'medium', timeStyle: 'short',
  }).format(date)
}
