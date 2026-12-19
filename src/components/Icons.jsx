// Tinglaaa icon set: soft rounded line icons that follow the current text color.
const base = {
  width: 24,
  height: 24,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
  focusable: 'false',
}

function Svg({ size = 24, children, ...rest }) {
  return (
    <svg {...base} width={size} height={size} {...rest}>
      {children}
    </svg>
  )
}

export const Icon = {
  Comment: (p) => (
    <Svg {...p}>
      <path d="M20 11.5c0 4-3.6 7-8 7-1 0-2-.15-2.9-.45L5 19.5l1.2-3.3C4.8 15.1 4 13.4 4 11.5c0-4 3.6-7 8-7s8 3 8 7Z" />
      <path d="M8.5 11.5h.01M12 11.5h.01M15.5 11.5h.01" strokeWidth="2.4" />
    </Svg>
  ),
  Heart: ({ filled, ...p }) => (
    <Svg {...p} fill={filled ? 'currentColor' : 'none'}>
      <path d="M12 20.2s-7.5-4.5-7.5-10.1A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.5c0 5.6-7.5 10.1-7.5 10.1Z" />
    </Svg>
  ),
  Share: (p) => (
    <Svg {...p}>
      <path d="M12 15V4.5" />
      <path d="m8 8.2 4-4 4 4" />
      <path d="M5 12.5v5.2c0 .7.6 1.3 1.3 1.3h11.4c.7 0 1.3-.6 1.3-1.3v-5.2" />
    </Svg>
  ),
  Book: (p) => (
    <Svg {...p}>
      <path d="M12 6.5C10.4 5.3 8 4.8 4.5 5v12.5c3.5-.2 5.9.3 7.5 1.5 1.6-1.2 4-1.7 7.5-1.5V5C16 4.8 13.6 5.3 12 6.5Z" />
      <path d="M12 6.5V19" />
    </Svg>
  ),
  Play: (p) => (
    <Svg {...p}>
      <path d="M8 5.6v12.8a.6.6 0 0 0 .9.5l10-6.4a.6.6 0 0 0 0-1L8.9 5.1a.6.6 0 0 0-.9.5Z" fill="currentColor" />
    </Svg>
  ),
  Pause: (p) => (
    <Svg {...p}>
      <rect x="6.5" y="5" width="3.8" height="14" rx="1.3" fill="currentColor" />
      <rect x="13.7" y="5" width="3.8" height="14" rx="1.3" fill="currentColor" />
    </Svg>
  ),
  Headphones: (p) => (
    <Svg {...p}>
      <path d="M4.5 14v-2a7.5 7.5 0 0 1 15 0v2" />
      <rect x="3.5" y="13.5" width="4" height="6" rx="1.8" />
      <rect x="16.5" y="13.5" width="4" height="6" rx="1.8" />
    </Svg>
  ),
  Up: (p) => (
    <Svg {...p}>
      <path d="m6 14.5 6-6 6 6" />
    </Svg>
  ),
  Down: (p) => (
    <Svg {...p}>
      <path d="m6 9.5 6 6 6-6" />
    </Svg>
  ),
  Left: (p) => (
    <Svg {...p}>
      <path d="m14.5 6-6 6 6 6" />
    </Svg>
  ),
  Right: (p) => (
    <Svg {...p}>
      <path d="m9.5 6 6 6-6 6" />
    </Svg>
  ),
  Home: (p) => (
    <Svg {...p}>
      <path d="M4.5 10.8 12 4.5l7.5 6.3V19a1 1 0 0 1-1 1h-3.7v-5.2H9.2V20H5.5a1 1 0 0 1-1-1v-8.2Z" />
    </Svg>
  ),
  Reels: (p) => (
    <Svg {...p}>
      <rect x="4" y="4" width="16" height="16" rx="5" />
      <path d="M10.2 8.9v6.2a.5.5 0 0 0 .8.4l4.7-3.1a.5.5 0 0 0 0-.8L11 8.5a.5.5 0 0 0-.8.4Z" fill="currentColor" />
    </Svg>
  ),
  User: (p) => (
    <Svg {...p}>
      <circle cx="12" cy="8.5" r="3.6" />
      <path d="M5 19.5c.8-3.4 3.6-5 7-5s6.2 1.6 7 5" />
    </Svg>
  ),
  Admin: (p) => (
    <Svg {...p}>
      <path d="M12 3.8 19 6.5v5.2c0 4.1-2.8 7.2-7 8.5-4.2-1.3-7-4.4-7-8.5V6.5l7-2.7Z" />
      <path d="m9 12.2 2.2 2.2 3.9-4.2" />
    </Svg>
  ),
  Close: (p) => (
    <Svg {...p}>
      <path d="m6.5 6.5 11 11M17.5 6.5l-11 11" />
    </Svg>
  ),
  Copy: (p) => (
    <Svg {...p}>
      <rect x="8.5" y="8.5" width="11" height="11" rx="3" />
      <path d="M15.5 8.5V7a2.5 2.5 0 0 0-2.5-2.5H7A2.5 2.5 0 0 0 4.5 7v6A2.5 2.5 0 0 0 7 15.5h1.5" />
    </Svg>
  ),
  More: (p) => (
    <Svg {...p}>
      <circle cx="6.5" cy="12" r="1.6" fill="currentColor" />
      <circle cx="12" cy="12" r="1.6" fill="currentColor" />
      <circle cx="17.5" cy="12" r="1.6" fill="currentColor" />
    </Svg>
  ),
  Pdf: (p) => (
    <Svg {...p}>
      <path d="M7 3.8h6.4L18.5 9v10a1.2 1.2 0 0 1-1.2 1.2H7A1.2 1.2 0 0 1 5.8 19V5A1.2 1.2 0 0 1 7 3.8Z" />
      <path d="M13.2 3.9V9h5.2" />
      <path d="M8.5 15.8h1.6a1.1 1.1 0 0 0 0-2.2H8.5v3.4M12.7 13.6v3.4h.9a1.7 1.7 0 0 0 0-3.4h-.9ZM16.6 17v-3.4h1.7M16.6 15.3h1.4" strokeWidth="1.3" />
    </Svg>
  ),
  Upload: (p) => (
    <Svg {...p}>
      <path d="M12 16V5" />
      <path d="m7.8 9 4.2-4.2L16.2 9" />
      <path d="M5 15.5v2.2c0 .8.6 1.3 1.3 1.3h11.4c.7 0 1.3-.5 1.3-1.3v-2.2" />
    </Svg>
  ),
  Text: (p) => (
    <Svg {...p}>
      <path d="M5 6.5h14M5 11h14M5 15.5h9" />
    </Svg>
  ),
}
