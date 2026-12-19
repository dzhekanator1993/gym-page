interface IconProps {
  name: string
  size?: number
}

const Icon = ({ name, size = 20 }: IconProps) => {
  const paths: Record<string, React.ReactNode> = {
    grid: <><rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/></>,
    leaf: <><path d="M12 22V12"/><path d="M12 12C7 12 5 9 5 5c4 0 7 2 7 7ZM12 12c5 0 7-3 7-7-4 0-7 2-7 7Z"/></>,
    dumbbell: <path d="M6.5 6v12M17.5 6v12M3 9v6M21 9v6M6.5 12h11"/>,
    chevron: <path d="m9 18 6-6-6-6"/>,
    moon: <path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8Z"/>,
    menu: <path d="M4 7h16M4 12h16M4 17h16"/>,
    close: <path d="m6 6 12 12M18 6 6 18"/>,
    check: <path d="m5 12 4 4L19 6"/>,
    clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
    news: <><path d="M4 5h16v14H4z"/><path d="M8 9h8M8 13h5M8 17h8"/></>,
    users: <><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></>,
    calendar: <><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><path d="M3 10h18M8 2v4M16 2v4"/></>,
  }
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>
}

export default Icon
