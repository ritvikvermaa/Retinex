import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Menu, X, Search } from 'lucide-react'
import Sidebar from './Sidebar'
import { useLocalState } from '../../lib/hooks'

interface Props {
  title: string
  /** right-aligned toolbar content (actions, filters) */
  actions?: ReactNode
  /** breadcrumb / back-link shown left of the title */
  lead?: ReactNode
  children: ReactNode
  /** remove the default max-width + padding wrapper (used by the viewer) */
  bleed?: boolean
}

export default function AppShell({ title, actions, lead, children, bleed = false }: Props) {
  const [collapsed, setCollapsed] = useLocalState('retinex.sidebar.collapsed', false)
  const [mobileOpen, setMobileOpen] = useState(false)

  return (
    <div className="flex h-screen overflow-hidden bg-bg">
      {/* desktop sidebar */}
      <div className="hidden shrink-0 lg:block">
        <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((v) => !v)} />
      </div>

      {/* mobile sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-fg/40" onClick={() => setMobileOpen(false)} />
          <div className="absolute inset-y-0 left-0 shadow-panel">
            <Sidebar collapsed={false} onToggle={() => {}} onNavigate={() => setMobileOpen(false)} />
          </div>
          <button
            type="button"
            className="absolute right-4 top-4 rounded-md bg-surface p-2 text-fg shadow-panel"
            onClick={() => setMobileOpen(false)}
            aria-label="Close menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 shrink-0 items-center gap-3 border-b border-border bg-surface px-4 lg:px-6">
          <button
            type="button"
            className="rounded-md p-1.5 text-muted hover:bg-surface-2 hover:text-fg lg:hidden"
            onClick={() => setMobileOpen(true)}
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="flex min-w-0 items-center gap-2">
            {lead}
            <h1 className="truncate text-[15px] font-semibold text-fg">{title}</h1>
          </div>
          <div className="ml-auto flex items-center gap-2">
            {actions}
            <Link
              to="/patients"
              className="hidden items-center gap-2 rounded-sm border border-border bg-surface px-2.5 py-1.5 text-xs text-muted hover:text-fg sm:flex"
            >
              <Search className="h-3.5 w-3.5" />
              Search patients
              <kbd className="kbd">/</kbd>
            </Link>
          </div>
        </header>

        <main className="min-h-0 flex-1 overflow-auto">
          {bleed ? children : <div className="mx-auto max-w-[1180px] px-4 py-6 lg:px-6">{children}</div>}
        </main>
      </div>
    </div>
  )
}
