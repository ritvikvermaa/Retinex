import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard,
  Users,
  ListChecks,
  UploadCloud,
  Settings,
  PanelLeftClose,
  PanelLeftOpen,
  Eye,
} from 'lucide-react'
import { currentUser } from '../../data/mockDb'

const NAV = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/queue', label: 'Review Queue', icon: ListChecks, badge: 8 },
  { to: '/patients', label: 'Patients', icon: Users },
  { to: '/upload', label: 'Upload Scan', icon: UploadCloud },
  { to: '/settings', label: 'Settings', icon: Settings },
]

interface Props {
  collapsed: boolean
  onToggle: () => void
  onNavigate?: () => void
}

export default function Sidebar({ collapsed, onToggle, onNavigate }: Props) {
  return (
    <nav
      className={`flex h-full flex-col border-r border-border bg-surface transition-[width] duration-200 ${
        collapsed ? 'w-[68px]' : 'w-[232px]'
      }`}
      aria-label="Primary"
    >
      <div className={`flex h-14 shrink-0 items-center gap-2 border-b border-border px-4 ${collapsed ? 'justify-center px-0' : ''}`}>
        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-md bg-primary text-primary-fg">
          <Eye className="h-4 w-4" aria-hidden />
        </span>
        {!collapsed && <span className="text-[15px] font-semibold tracking-tight text-fg">Retinex</span>}
      </div>

      <ul className="flex-1 space-y-1 p-3">
        {NAV.map(({ to, label, icon: Icon, badge }) => (
          <li key={to}>
            <NavLink
              to={to}
              onClick={onNavigate}
              className={({ isActive }) =>
                `group flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                  isActive ? 'bg-primary/10 text-primary' : 'text-muted hover:bg-surface-2 hover:text-fg'
                } ${collapsed ? 'justify-center px-0' : ''}`
              }
              title={collapsed ? label : undefined}
            >
              <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden />
              {!collapsed && <span className="flex-1">{label}</span>}
              {!collapsed && badge != null && (
                <span className="rounded-full bg-danger/10 px-1.5 py-0.5 text-[11px] font-semibold text-danger">{badge}</span>
              )}
            </NavLink>
          </li>
        ))}
      </ul>

      <div className="border-t border-border p-3">
        <div className={`flex items-center gap-2.5 rounded-md px-2 py-1.5 ${collapsed ? 'justify-center px-0' : ''}`}>
          <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-surface-2 text-[11px] font-semibold text-muted">
            {currentUser.name.split(' ').map((s) => s[0]).slice(-2).join('')}
          </span>
          {!collapsed && (
            <div className="min-w-0">
              <p className="truncate text-[13px] font-medium text-fg">{currentUser.name}</p>
              <p className="truncate text-[11px] text-muted">{currentUser.role[0] + currentUser.role.slice(1).toLowerCase()}</p>
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={onToggle}
          className="mt-1 hidden w-full items-center gap-3 rounded-md px-3 py-2 text-sm text-muted hover:bg-surface-2 hover:text-fg lg:flex"
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <PanelLeftOpen className="h-[18px] w-[18px]" /> : <PanelLeftClose className="h-[18px] w-[18px]" />}
          {!collapsed && <span>Collapse</span>}
        </button>
      </div>
    </nav>
  )
}
