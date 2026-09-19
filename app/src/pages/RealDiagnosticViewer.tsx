import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import AppShell from '../components/layout/AppShell'
import { Spinner, ErrorNote } from '../components/ui/States'
import SeverityBadge from '../components/ui/SeverityBadge'
import RealFundus from '../components/RealFundus'
import { getToken } from '../lib/auth'
import { getResult, fetchAllRealAssets, type RealResult, type RealAssetBundle } from '../api/realApi'
import type { SeverityScore } from '../types'

const LESION_LABELS: Record<string, string> = {
  microaneurysms: 'Microaneurysms',
  haemorrhages: 'Haemorrhages',
  hard_exudates: 'Hard exudates',
  soft_exudates: 'Soft exudates',
}

/**
 * Diagnostic viewer for a REAL (non-mock) result — a UUID image_id from
 * the real backend/MATLAB/Python pipeline. Rendered by DiagnosticViewer
 * when the route :id is a real image id; the mock ViewerBody there is
 * completely untouched. Always fetches fresh from the backend, so this
 * page is refresh-safe (nothing depends on state from the upload step).
 */
export default function RealDiagnosticViewer({ imageId }: { imageId: string }) {
  const navigate = useNavigate()
  const token = getToken()

  const [result, setResult] = useState<RealResult | null>(null)
  const [assets, setAssets] = useState<RealAssetBundle | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!token) {
      navigate('/login')
      return
    }

    let alive = true
    setLoading(true)
    setError(null)

    getResult(imageId, token)
      .then(async (res) => {
        if (!alive) return
        setResult(res)
        if (res.image_quality.quality !== 'reject') {
          const bundle = await fetchAllRealAssets(res, token)
          if (alive) setAssets(bundle)
        }
      })
      .catch((err) => alive && setError(err instanceof Error ? err.message : String(err)))
      .finally(() => alive && setLoading(false))

    return () => {
      alive = false
    }
  }, [imageId, token, navigate])

  const lead = (
    <Link to="/real-upload" className="rounded p-1 text-muted hover:bg-surface-2 hover:text-fg" aria-label="Back to upload">
      <ArrowLeft className="h-4 w-4" />
    </Link>
  )

  if (loading) return <AppShell title="Diagnostic Viewer" lead={lead}><Spinner label="Loading result…" /></AppShell>
  if (error) return <AppShell title="Diagnostic Viewer" lead={lead}><ErrorNote message={error} /></AppShell>
  if (!result) return <AppShell title="Diagnostic Viewer" lead={lead}><ErrorNote message="No result found." /></AppShell>

  return (
    <AppShell bleed lead={lead} title="Real result" actions={<span className="mono-id hidden md:inline">{imageId}</span>}>
      <div className="p-4 lg:p-6">
        {result.image_quality.quality === 'reject' ? (
          <div className="panel border-danger/40 bg-danger/5 p-6">
            <p className="text-sm font-semibold text-danger">Image rejected by quality check</p>
            <p className="mt-2 text-sm text-fg">{result.image_quality.reject_reason}</p>
            <p className="mt-3 text-xs text-muted">
              AI analysis was skipped — no classification is available for a rejected image.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 lg:grid-cols-[280px_1fr_320px]">
            {/* pane 1 — image details, replacing patient details (no Patient concept for real results) */}
            <section className="panel flex min-h-[200px] flex-col overflow-hidden">
              <PaneHeader title="Image details" />
              <div className="flex-1 overflow-y-auto p-4 text-sm">
                <dl className="space-y-4">
                  <div>
                    <dt className="stat-label">Image ID</dt>
                    <dd className="mono-id mt-0.5 break-all">{result.image_id}</dd>
                  </div>
                  <div>
                    <dt className="stat-label">Quality</dt>
                    <dd className="mt-0.5 capitalize text-fg">{result.image_quality.quality}</dd>
                  </div>
                  {result.image_quality.quality === 'borderline' && (
                    <div>
                      <dt className="stat-label">Enhancement</dt>
                      <dd className="mt-0.5 text-fg">Enhanced by MATLAB before AI analysis.</dd>
                    </div>
                  )}
                </dl>
              </div>
            </section>

            {/* pane 2 — imaging: real Grad-CAM overlay + real lesion/vessel masks */}
            <section className="panel flex min-h-[420px] flex-col overflow-hidden">
              <PaneHeader title="Fundus + Grad-CAM overlay" />
              <div className="flex-1 overflow-y-auto p-3">
                <RealFundus result={result} overlayUrl={assets?.overlayUrl ?? null} />

                <h2 className="stat-label mt-4">Vessel segmentation</h2>
                {assets?.vesselUrl ? (
                  <img src={assets.vesselUrl} alt="Vessel mask" className="mt-2 w-full rounded-sm border border-border bg-black" />
                ) : (
                  <p className="mt-2 text-xs text-muted">Not available.</p>
                )}
              </div>
            </section>

            {/* pane 3 — findings */}
            <section className="panel flex min-h-[360px] flex-col overflow-hidden">
              <PaneHeader title="AI findings" />
              <div className="flex-1 overflow-y-auto p-3">
                {result.classification ? (
                  <>
                    <div className="rounded-md border border-border bg-surface-2 p-3">
                      <SeverityBadge score={result.classification.grade as SeverityScore} variant="long" />
                      <p className="mt-2 text-xs text-fg">
                        Referable DR: <strong>{result.classification.referable.is_referable ? 'Yes' : 'No'}</strong>
                        {' '}({(result.classification.referable.probability * 100).toFixed(1)}%, threshold{' '}
                        {(result.classification.referable.threshold * 100).toFixed(1)}%)
                      </p>
                    </div>

                    <div className="mt-3 rounded-sm border border-border p-3 text-xs">
                      <p className="stat-label">Known model performance (validation)</p>
                      <dl className="mt-2 grid grid-cols-2 gap-2">
                        <div>
                          <dt className="text-muted">Sensitivity</dt>
                          <dd className="text-fg">
                            {(result.classification.referable.known_performance.official_test_sensitivity * 100).toFixed(1)}%
                            {' '}(target {(result.classification.referable.known_performance.target_sensitivity * 100).toFixed(0)}%)
                          </dd>
                        </div>
                        <div>
                          <dt className="text-muted">Specificity</dt>
                          <dd className="text-fg">
                            {(result.classification.referable.known_performance.official_test_specificity * 100).toFixed(1)}%
                            {' '}(target {(result.classification.referable.known_performance.target_specificity * 100).toFixed(0)}%)
                          </dd>
                        </div>
                      </dl>
                      <p className="mt-2 text-[11px] text-danger">
                        {result.classification.referable.known_performance.meets_target
                          ? 'Meets target sensitivity/specificity.'
                          : 'Does not yet meet target sensitivity/specificity.'}
                      </p>
                    </div>
                  </>
                ) : (
                  <p className="text-xs text-muted">Not available.</p>
                )}

                <p className="mt-4 stat-label">Lesion segmentation</p>
                <div className="mt-1.5 grid grid-cols-2 gap-2">
                  {result.lesion_segmentation &&
                    Object.entries(result.lesion_segmentation.channels).map(([key, ch]) => {
                      const url = assets?.lesionUrls[key as keyof RealAssetBundle['lesionUrls']]
                      return (
                        <div key={key} className="rounded-sm border border-border p-1.5">
                          <p className="flex items-center justify-between text-[11px] font-medium text-fg">
                            {LESION_LABELS[key] ?? key}
                            {ch.dice_unreliable ? (
                              <span className="chip !px-1.5 !py-0 text-[10px] text-danger">low confidence</span>
                            ) : (
                              <span className="chip !px-1.5 !py-0 text-[10px] text-success">reliable</span>
                            )}
                          </p>
                          {url ? (
                            <img
                              src={url}
                              alt={LESION_LABELS[key] ?? key}
                              className="mt-1 w-full rounded-sm bg-black"
                              style={{ opacity: ch.dice_unreliable ? 0.5 : 1 }}
                            />
                          ) : (
                            <p className="mt-1 text-[10px] text-muted">Not available.</p>
                          )}
                        </div>
                      )
                    })}
                </div>
              </div>
            </section>
          </div>
        )}
      </div>
    </AppShell>
  )
}

function PaneHeader({ title }: { title: string }) {
  return (
    <div className="flex items-baseline justify-between border-b border-border px-3 py-2">
      <h2 className="text-[13px] font-semibold">{title}</h2>
    </div>
  )
}
