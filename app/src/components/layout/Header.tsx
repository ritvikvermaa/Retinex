import { Link } from 'react-router-dom'
import { Moon, Sun } from 'lucide-react'
import { useTheme } from '../../lib/useTheme'
import { currentUser } from '../../data/mockDb'
import retinexLockup from '../../assets/retinex-lockup.png'
import retinexLockupDark from '../../assets/retinex-lockup-dark.png'
import type { Role } from '../../types'

const ROLE_LABEL: Record<Role, string> = {
  DOCTOR: 'Doctor',
  ADMIN: 'Administrator',
  TECHNICIAN: 'Technician',
}

export default function Header() {
  const { theme, toggleTheme } = useTheme()

  return (
    <header className="flex h-24 shrink-0 items-center gap-4 border-b border-border bg-surface px-4 lg:px-6">
      <Link to="/" className="flex items-center">
        <img
          src={theme === 'dark' ? retinexLockupDark : retinexLockup}
          alt="Retinex — AI diabetic retinopathy analysis"
          className="h-16 w-auto"
        />
      </Link>

      <div className="ml-auto flex items-center gap-3">
        <span className="rounded-full border border-border bg-surface-2 px-2.5 py-1 text-xs font-medium text-muted">
          {ROLE_LABEL[currentUser.role]}
        </span>
        <button
          type="button"
          onClick={toggleTheme}
          className="grid h-9 w-9 shrink-0 place-items-center rounded-md text-muted transition-colors hover:bg-surface-2 hover:text-fg"
          aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          {theme === 'dark' ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}
        </button>
      </div>
    </header>
  )
}
