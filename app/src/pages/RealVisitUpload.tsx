import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Loader2, UploadCloud } from 'lucide-react'
import { uploadVisit } from '../api/realApi'
import { clearToken, getToken } from '../lib/auth'
import { addVisitHistoryEntry } from '../lib/history'

/**
 * Two-eye (OD/OS) real upload — new, parallel to RealUpload.tsx (which
 * stays untouched). Same pattern: real backend call, redirect to a
 * viewer page on success. The server processes both eyes sequentially
 * (see backend/index.js), so a real two-eye upload takes roughly twice
 * as long as the single-image path.
 */
export default function RealVisitUpload() {
  const navigate = useNavigate()
  const token = getToken()

  const [odFile, setOdFile] = useState<File | null>(null)
  const [osFile, setOsFile] = useState<File | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!token) navigate('/login')
  }, [token, navigate])

  const ready = !!odFile || !!osFile

  const onSubmit = async () => {
    if (!ready || !token) return
    setBusy(true)
    setError(null)

    try {
      const res = await uploadVisit(odFile, osFile, token)
      addVisitHistoryEntry({
        visit_id: res.visit_id,
        uploaded_at: new Date().toISOString(),
        od_quality: res.od?.image_quality.quality ?? null,
        os_quality: res.os?.image_quality.quality ?? null,
      })
      navigate(`/visits/${res.visit_id}`)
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
          <h1 className="text-lg font-semibold text-fg">RetinEx — Real two-eye visit</h1>
          <button type="button" className="btn-ghost" onClick={logout}>
            Sign out
          </button>
        </div>
        <p className="mt-1 text-xs text-muted">
          Uploads at least one eye through the real backend, MATLAB quality check, and Python AI
          pipeline. Both eyes are processed sequentially server-side, then you'll be taken to the
          visit's diagnostic viewer.
        </p>

        <div className="panel mt-5 p-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="upload-od" className="mb-1 block text-xs font-medium text-muted">
                Right eye (OD) image
              </label>
              <input
                id="upload-od"
                type="file"
                accept="image/jpeg,image/png,image/tiff"
                onChange={(e) => setOdFile(e.target.files?.[0] ?? null)}
                className="field"
              />
            </div>
            <div>
              <label htmlFor="upload-os" className="mb-1 block text-xs font-medium text-muted">
                Left eye (OS) image
              </label>
              <input
                id="upload-os"
                type="file"
                accept="image/jpeg,image/png,image/tiff"
                onChange={(e) => setOsFile(e.target.files?.[0] ?? null)}
                className="field"
              />
            </div>
          </div>

          <button
            type="button"
            className="btn-primary mt-3"
            disabled={!ready || busy}
            onClick={onSubmit}
          >
            {busy ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Processing…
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
            <p className="text-sm text-fg">Running quality check + AI analysis for each eye…</p>
            <p className="text-xs text-muted">
              {odFile && osFile
                ? 'Two eyes are processed one after another on the server, so this takes about 20 seconds — this isn\'t stuck.'
                : 'This takes about 10 seconds for one eye — this isn\'t stuck.'}
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
