import { links } from '../lib/site'
import { prefersReducedMotion } from '../lib/scroll'
import { useCopy } from '../lib/i18n'

function lightLink(event: React.PointerEvent<HTMLAnchorElement>) {
  if (prefersReducedMotion || event.pointerType !== 'mouse') return
  const link = event.currentTarget
  const bounds = link.getBoundingClientRect()
  link.style.setProperty('--light-x', (event.clientX - bounds.left) + 'px')
  link.style.setProperty('--light-y', (event.clientY - bounds.top) + 'px')
}

function ChannelIcon({ name }: { name: string }) {
  const paths: Record<string, React.ReactNode> = {
    Instagram: <><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4.2" /><circle cx="17.5" cy="6.6" r="1" fill="currentColor" stroke="none" /></>,
    Threads: <path d="M20 8C19 4 16 2.5 12 2.5 6 2.5 3.8 6.8 3.8 12S6 21.5 12 21.5c5 0 8-2.6 8-6 0-3.6-3.7-5.1-7.7-4.7-5.6.5-5 6.7-.3 6.1 2.6-.3 3.8-2.8 3.4-6.3-.4-4.5-4.9-4.8-6.7-2.2" />,
    Email: <><rect x="2" y="4.5" width="20" height="15" rx="3" /><path d="m3 6 9 7 9-7" /></>,
    GitHub: <path d="M9 21v-3c-3 .9-4.3-.2-5-1.8-.4-.9-1-1.2-1.6-1.4M15 21v-3.7c0-1.2-.3-1.8-.9-2.3 3.7-.4 6.4-1.9 6.4-6 0-1.5-.5-2.6-1.5-3.6.3-1.2.2-2.3-.2-3.4-1.5.1-2.8.8-4 1.5a12 12 0 0 0-5.6 0C8 2.8 6.7 2.1 5.2 2c-.4 1.1-.5 2.2-.2 3.4C4 6.4 3.5 7.5 3.5 9c0 4.1 2.7 5.6 6.4 6-.6.5-.9 1.1-.9 2.3V21" />,
    LinkedIn: <><rect x="3" y="3" width="18" height="18" rx="3" /><path d="M7.5 10v7m4-7v7m0-4a3 3 0 0 1 6 0v4" /><circle cx="7.5" cy="7" r="1" fill="currentColor" stroke="none" /></>,
  }
  return (
    <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {paths[name]}
    </svg>
  )
}

export default function SocialLinks({ signature = false }: { signature?: boolean }) {
  const copy = useCopy()
  return (
    <ul className={signature ? 'signature__social' : 'glass__direct'} aria-label={copy.sideLabel}>
      {links().map(({ label, href, detail }) => {
        const mail = label === 'Email'
        const title = mail ? copy.emailLabel : label
        return (
          <li key={label} className={mail ? 'channel--mail' : undefined}>
            <a className="channel" href={href} onPointerMove={lightLink}
              target={mail ? undefined : '_blank'} rel="noreferrer noopener"
              title={detail} aria-label={title + ' · ' + detail}>
              <ChannelIcon name={label} />
              <span>{mail && !signature ? detail : title}</span>
            </a>
          </li>
        )
      })}
    </ul>
  )
}
