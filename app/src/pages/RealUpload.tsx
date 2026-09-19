import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Loader2, UploadCloud } from 'lucide-react'
import { uploadImage } from '../api/realApi'
import { clearToken, getToken } from '../lib/auth'
import { addHistoryEntry, getHistory, type RealHistoryEntry } from '../lib/history'

export default function RealUpload() {
  const navigate = useNavigate()
  const token = getToken()

  const [file, setFile] = useState<File | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // Read once on mount; this page always remounts fresh when navigated back
  // to (e.g. from the diagnostic viewer's back link), so this stays current
  // without needing a setter.
  const [history] = useState<RealHistoryEntry[]>(() => getHistory())

  useEffect(() => {
    if (!token) navigate('/login')
  }, [token, navigate])

  const onSubmit = async () => {
    if (!file || !token) return
    setBusy(true)
    setError(null)

    try {
      const res = await uploadImage(file, token)
      addHistoryEntry({
        image_id: res.image_id,
        uploaded_at: res.uploaded_at,
        quality: res.result.image_quality.quality,
        grade_name: res.result.classification?.grade_name ?? null,
      })
      navigate(`/scans/${res.image_id}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
      setBusy(false)
    }
  }

  const logout = () => {
    clearToken()
    navigate('/login')
  }

  return (
    <div className="min-h-screen bg-bg px-4 py-8">
      <div className="mx-auto max-w-4xl">
        <div className="flex items-center justify-between">
          <h1 className="text-lg font-semibold text-fg">RetinEx — Real pipeline test</h1>
          <button type="button" className="btn-ghost" onClick={logout}>
            Sign out
          </button>
        </div>
        <p className="mt-1 text-xs text-muted">
          Uploads go through the real backend, MATLAB quality check, and Python AI pipeline. On
          success you'll be taken to the diagnostic viewer showing the real result.
        </p>

        <div className="panel mt-5 p-4">
          <input
            type="file"
            accept="image/jpeg,image/png,image/tiff"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            className="field"
          />
          <button
            type="button"
            className="btn-primary mt-3"
            disabled={!file || busy}
            onClick={onSubmit}
          >
            {busy ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Processing (MATLAB + AI pipeline, ~10s)…
              </>
            ) : (
              <>
                <UploadCloud className="h-4 w-4" /> Upload &amp; analyze
              </>
            )}
          </button>
          {error && (
            <p className="mt-3 rounded-sm border border-danger/40 bg-danger/5 px-3 py-2 text-xs text-danger">
              {error}
            </p>
          )}
        </div>

        {busy && (
          <div className="panel mt-5 flex flex-col items-center gap-3 p-8 text-center">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <p className="text-sm text-fg">Running quality check + AI analysis…</p>
            <p className="text-xs text-muted">
              This calls real MATLAB and a real PyTorch pipeline — it genuinely takes several
              seconds, this isn't stuck.
            </p>
          </div>
        )}

        {history.length > 0 && (
          <div className="panel mt-5 p-4">
            <h2 className="stat-label">Recent real scans</h2>
            <ul className="mt-2 divide-y divide-border">
              {history.map((h) => (
                <li key={h.image_id}>
                  <Link
                    to={`/scans/${h.image_id}`}
                    className="flex items-center justify-between gap-3 py-2.5 text-sm hover:bg-surface-2"
                  >
                    <div className="min-w-0">
                      <p className="mono-id truncate">{h.image_id}</p>
                      <p className="text-[11px] text-muted">
                        {new Date(h.uploaded_at).toLocaleString()}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-xs font-medium capitalize text-fg">{h.quality}</p>
                      {h.grade_name && <p className="text-[11px] text-muted">{h.grade_name}</p>}
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  )
}
