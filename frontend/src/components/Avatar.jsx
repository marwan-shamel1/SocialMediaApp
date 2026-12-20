import { initials } from '../lib/format'

export default function Avatar({ name, src, size = 'md', tone = 'violet' }) {
  return <span className={`avatar avatar--${size} avatar--${tone}`} aria-hidden="true">{src ? <img src={src} alt="" /> : initials(name)}</span>
}
