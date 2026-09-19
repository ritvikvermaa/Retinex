import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { login } from '../api/realApi'
import { setToken } from '../lib/auth'

export default function Login() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('doctor@retinex.com')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      const res = await login(email, password)
      setToken(res.token)
      navigate('/real-upload')
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="grid min-h-screen place-items-center bg-bg px-4">
      <form onSubmit={onSubmit} className="panel w-full max-w-sm p-6">
        <h1 className="text-lg font-semibold text-fg">RetinEx — Sign in</h1>
        <p className="mt-1 text-xs text-muted">Real backend login (not the mock demo).</p>

        <label htmlFor="email" className="stat-label mt-5 block">
          Email
        </label>
        <input
          id="email"
          type="email"
          className="field mt-1.5"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />

        <label htmlFor="password" className="stat-label mt-4 block">
          Password
        </label>
        <input
          id="password"
          type="password"
          className="field mt-1.5"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />

        {error && (
          <p className="mt-3 rounded-sm border border-danger/40 bg-danger/5 px-3 py-2 text-xs text-danger">
            {error}
          </p>
        )}

        <button type="submit" className="btn-primary mt-5 w-full" disabled={busy}>
          {busy ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
    </div>
  )
}
