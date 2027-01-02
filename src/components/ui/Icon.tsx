import type { ReactNode } from 'react'
import type { IconName } from '../../types/store'

function Icon({ name, size = 20, strokeWidth = 1.8 }: { name: IconName; size?: number; strokeWidth?: number }) {
  const paths: Record<IconName, ReactNode> = {
    home: <><path d="m3 10 9-7 9 7" /><path d="M5 9v11h14V9M9 20v-6h6v6" /></>,
    grid: <><rect x="3" y="3" width="7" height="7" rx="2" /><rect x="14" y="3" width="7" height="7" rx="2" /><rect x="3" y="14" width="7" height="7" rx="2" /><rect x="14" y="14" width="7" height="7" rx="2" /></>,
    cart: <><path d="M3 4h2l2.2 10.2a2 2 0 0 0 2 1.6h7.9a2 2 0 0 0 2-1.6L21 7H6" /><circle cx="10" cy="20" r="1" /><circle cx="18" cy="20" r="1" /></>,
    user: <><circle cx="12" cy="8" r="4" /><path d="M4.5 21a7.5 7.5 0 0 1 15 0" /></>,
    search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>,
    pin: <><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></>,
    chevron: <path d="m9 18 6-6-6-6" />,
    arrow: <><path d="M5 12h14" /><path d="m14 7 5 5-5 5" /></>,
    plus: <><path d="M12 5v14M5 12h14" /></>,
    minus: <path d="M5 12h14" />,
    close: <><path d="m6 6 12 12M18 6 6 18" /></>,
    bag: <><path d="M6 8h12l1 13H5L6 8Z" /><path d="M9 9V6a3 3 0 0 1 6 0v3" /></>,
    sparkle: <><path d="m12 3 1.3 4.2L17 9l-3.7 1.8L12 15l-1.3-4.2L7 9l3.7-1.8L12 3Z" /><path d="m19 15 .7 2.3L22 18l-2.3.7L19 21l-.7-2.3L16 18l2.3-.7L19 15Z" /></>,
    leaf: <><path d="M19 4C10 4 5 9 5 17c8 1 13-4 14-13Z" /><path d="M5 20c2-6 6-9 11-12" /></>,
    utensils: <><path d="M7 3v8M4 3v5a3 3 0 0 0 6 0V3M7 11v10" /><path d="M17 3v18M17 3c4 2 4 8 0 10" /></>,
    gift: <><rect x="3" y="9" width="18" height="12" rx="2" /><path d="M12 9v12M3 13h18M7.5 9C5 9 4 5 6.5 4c2.3-.8 5.5 5 5.5 5M16.5 9C19 9 20 5 17.5 4 15.2 3.2 12 9 12 9" /></>,
    flame: <path d="M12 22c4 0 7-2.8 7-7.1 0-3.6-2-6.7-5.1-10.9-.5 3.5-2.5 5.2-4 6.8-.2-1.6-.8-2.8-1.7-4C6 9.6 5 12.1 5 14.9 5 19.2 8 22 12 22Z" />,
    book: <><path d="M4 5a3 3 0 0 1 3-3h5v18H7a3 3 0 0 0-3 2V5Z" /><path d="M20 5a3 3 0 0 0-3-3h-5v18h5a3 3 0 0 1 3 2V5Z" /></>,
    heart: <path d="M20.8 4.7a5.5 5.5 0 0 0-7.8 0L12 5.8l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.5a5.5 5.5 0 0 0 0-7.8Z" />,
    party: <><path d="m4 20 5-14 9 9-14 5Z" /><path d="M13 5c1-2 3-3 5-3M17 9c2-1 4-1 5 0M12 16l-5-5" /></>,
    electronics: <><rect x="5" y="2.5" width="14" height="19" rx="2.5" /><path d="M10 18h4" /></>,
    toys: <><circle cx="7" cy="7" r="2.5" /><circle cx="17" cy="7" r="2.5" /><path d="M5 13a7 7 0 0 1 14 0v2a5 5 0 0 1-5 5h-4a5 5 0 0 1-5-5v-2Z" /><path d="M9 13h.01M15 13h.01M10 16c1.2 1 2.8 1 4 0" /></>,
    whatsapp: <><path d="M21 11.5a8.5 8.5 0 0 1-12.7 7.4L3 20l1.2-5A8.5 8.5 0 1 1 21 11.5Z" /><path d="M9.5 9c.2-.4.5-.5.8-.5h.5c.2 0 .4.1.5.4l.6 1.4c.1.3 0 .5-.2.7l-.4.4c.4.8 1.1 1.5 1.9 1.9l.4-.4c.2-.2.4-.3.7-.2l1.4.6c.3.1.4.3.4.5v.5c0 .3-.1.6-.5.8-.5.3-1.3.4-2.3 0-1.8-.7-3.4-2.3-4.1-4.1-.4-1-.3-1.8.3-2Z" /></>,
    sprout: <><path d="M7 20h10" /><path d="M12 20v-9" /><path d="M12 13c-4.5 0-7-2.5-7-7 4.5 0 7 2.5 7 7Z" /><path d="M12 11c0-4 2.5-6.5 7-6.5 0 4.5-2.5 6.5-7 6.5Z" /></>,
    back: <><path d="M19 12H5" /><path d="m12 19-7-7 7-7" /></>,
    check: <path d="m5 12 5 5L20 7" />,
    shield: <><path d="M12 3 5 6v6c0 5 3.4 8.2 7 9.5 3.6-1.3 7-4.5 7-9.5V6l-7-3Z" /><path d="m9 12 2 2 4-4" /></>,
    edit: <><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5Z" /></>,
  }
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>
}

export { Icon }
