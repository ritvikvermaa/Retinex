import type { ReactNode } from 'react'
import Header from './Header'

interface Props {
  /** page title shown in the secondary header; omitted entirely when not set */
  title?: string
  /** right-aligned toolbar content (actions, filters) */
  actions?: ReactNode
  /** breadcrumb / back-link shown left of the title */
  lead?: ReactNode
  children: ReactNode
  /** remove the default max-width + padding wrapper (used by the viewer) */
  bleed?: boolean
}

export default function AppShell({ title, actions, lead, children, bleed = false }: Props) {
  return (
    <div className="flex h-screen flex-col overflow-hidden bg-bg">
      <Header />

      {title && (
        <header className="flex h-14 shrink-0 items-center gap-3 border-b border-border bg-surface px-4 lg:px-6">
          <div className="flex min-w-0 items-center gap-2">
            {lead}
            <h1 className="truncate text-[15px] font-semibold text-fg">{title}</h1>
          </div>
          <div className="ml-auto flex items-center gap-2">{actions}</div>
        </header>
      )}

      <main className="min-h-0 flex-1 overflow-auto">
        {bleed ? children : <div className="mx-auto max-w-[1180px] px-4 py-6 lg:px-6">{children}</div>}
      </main>
    </div>
  )
}
