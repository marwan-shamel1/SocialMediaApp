import { initials } from '../lib/format'

export default function Avatar({ name, size = 'md', tone = 'violet' }) {
  return <span className={`avatar avatar--${size} avatar--${tone}`} aria-hidden="true">{initials(name)}</span>
}
