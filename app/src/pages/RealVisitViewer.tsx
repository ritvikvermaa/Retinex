import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import AppShell from '../components/layout/AppShell'
import { Spinner, ErrorNote } from '../components/ui/States'
import SeverityBadge from '../components/ui/SeverityBadge'
import RealFundus from '../components/RealFundus'
import { getToken } from '../lib/auth'
import {
  getVisit,
  fetchAllRealVisitAssets,
  type RealVisit,
  type RealAssetBundle,
} from '../api/realApi'
import type { SeverityScore } from '../types'

type EyeKey = 'od' | 'os'

const LESION_LABELS: Record<string, string> = {
  microaneurysms: 'Microaneurysms',
  haemorrhages: 'Haemorrhages',
  hard_exudates: 'Hard exudates',
  soft_exudates: 'Soft exudates',
}

/**
 * Diagnostic viewer for a real two-eye Visit. New, parallel to
 * RealDiagnosticViewer.tsx (untouched) -- reuses the same refresh-safe
 * fetch-on-mount pattern and RealFundus for rendering, but adds an
 * OD/OS toggle (same state+lookup PATTERN as DiagnosticViewer/EyeViewer
 * use for the mock flow, not those components themselves).
 */
export default function RealVisitViewer() {
  const { visitId = '' } = useParams()
  const navigate = useNavigate()
  const token = getToken()

  const [visit, setVisit] = useState<RealVisit | null>(null)
  const [assets, setAssets] = useState<Partial<Record<EyeKey, RealAssetBundle>>>({})
  const [eye, setEye] = useState<EyeKey>('od')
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

    getVisit(visitId, token)
      .then(async (v) => {
        if (!alive) return
        setVisit(v)
        setEye(v.od ? 'od' : 'os')

        const bundles: Partial<Record<EyeKey, RealAssetBundle>> = {}
        await Promise.all(
          (['od', 'os'] as EyeKey[]).map(async (e) => {
            const eyeResult = v[e]
            if (eyeResult && eyeResult.image_quality.quality !== 'reject') {
              bundles[e] = await fetchAllRealVisitAssets(eyeResult, visitId, e, token)
            }
          }),
        )
        if (alive) setAssets(bundles)
      })
      .catch((err) => alive && setError(err instanceof Error ? err.message : String(err)))
      .finally(() => alive && setLoading(false))

    return () => {
      alive = false
    }
  }, [visitId, token, navigate])

  const lead = (
    <Link to="/visits/upload" className="rounded p-1 text-muted hover:bg-surface-2 hover:text-fg" aria-label="Back to visit upload">
      <ArrowLeft className="h-4 w-4" />
    </Link>
  )

  if (loading) return <AppShell title="Diagnostic Viewer" lead={lead}><Spinner label="Loading visit…" /></AppShell>
  if (error) return <AppShell title="Diagnostic Viewer" lead={lead}><ErrorNote message={error} /></AppShell>
  if (!visit) return <AppShell title="Diagnostic Viewer" lead={lead}><ErrorNote message="No visit found." /></AppShell>

  const eyeResult = visit[eye]
  const eyeAssets = assets[eye];

  return (
    <AppShell
      bleed
      lead={lead}
      title="Real visit (OD/OS)"
      actions={<span className="mono-id hidden md:inline">{visitId}</span>}
    >
      <div className="p-4 lg:p-6">
        {/* OD/OS toggle -- same state+lookup pattern as the mock viewer's
            eye toggle, disabling whichever side has no result instead of
            showing an empty/broken state for it. */}
        <div className="mb-4 inline-flex rounded-md border border-border p-0.5 text-xs">
          {(['od', 'os'] as EyeKey[]).map((e) => (
            <button
              key={e}
              type="button"
              disabled={!visit[e]}
              onClick={() => setEye(e)}
              title={visit[e] ? undefined : `No result for ${e.toUpperCase()}`}
              className={`rounded-[5px] px-3 py-1.5 font-medium uppercase transition-colors ${
                e === eye
                  ? 'bg-primary text-primary-fg'
                  : visit[e]
                    ? 'text-muted hover:text-fg'
                    : 'cursor-not-allowed text-muted/40'
              }`}
            >
              {e}
            </button>
          ))}
        </div>

        {!eyeResult ? (
          <div className="panel p-6">
            <p className="text-sm text-muted">No result for this eye on this visit.</p>
          </div>
        ) : eyeResult.image_quality.quality === 'reject' ? (
          <div className="panel border-danger/40 bg-danger/5 p-6">
            <p className="text-sm font-semibold text-danger">
              {eye.toUpperCase()} image rejected by quality check
            </p>
            <p className="mt-2 text-sm text-fg">{eyeResult.image_quality.reject_reason}</p>
            <p className="mt-3 text-xs text-muted">
              AI analysis was skipped for this eye — no classification is available.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 lg:grid-cols-[280px_1fr_320px]">
            <section className="panel flex min-h-[200px] flex-col overflow-hidden">
              <PaneHeader title="Image details" />
              <div className="flex-1 overflow-y-auto p-4 text-sm">
                <dl className="space-y-4">
                  <div>
                    <dt className="stat-label">Eye</dt>
                    <dd className="mt-0.5 uppercase text-fg">{eye}</dd>
                  </div>
                  <div>
                    <dt className="stat-label">Image ID</dt>
                    <dd className="mono-id mt-0.5 break-all">{eyeResult.image_id}</dd>
                  </div>
                  <div>
                    <dt className="stat-label">Quality</dt>
                    <dd className="mt-0.5 capitalize text-fg">{eyeResult.image_quality.quality}</dd>
                  </div>
                  {eyeResult.image_quality.quality === 'borderline' && (
                    <div>
                      <dt className="stat-label">Enhancement</dt>
                      <dd className="mt-0.5 text-fg">Enhanced by MATLAB before AI analysis.</dd>
                    </div>
                  )}
                </dl>
              </div>
            </section>

            <section className="panel flex min-h-[420px] flex-col overflow-hidden">
              <PaneHeader title={`${eye.toUpperCase()} — Fundus + Grad-CAM overlay`} />
              <div className="flex-1 overflow-y-auto p-3">
                <RealFundus result={eyeResult} overlayUrl={eyeAssets?.overlayUrl ?? null} />

                <h2 className="stat-label mt-4">Vessel segmentation</h2>
                {eyeAssets?.vesselUrl ? (
                  <img src={eyeAssets.vesselUrl} alt="Vessel mask" className="mt-2 w-full rounded-sm border border-border bg-black" />
                ) : (
                  <p className="mt-2 text-xs text-muted">Not available.</p>
                )}
              </div>
            </section>

            <section className="panel flex min-h-[360px] flex-col overflow-hidden">
              <PaneHeader title="AI findings" />
              <div className="flex-1 overflow-y-auto p-3">
                {eyeResult.classification ? (
                  <>
                    <div className="rounded-md border border-border bg-surface-2 p-3">
                      <SeverityBadge score={eyeResult.classification.grade as SeverityScore} variant="long" />
                      <p className="mt-2 text-xs text-fg">
                        Referable DR: <strong>{eyeResult.classification.referable.is_referable ? 'Yes' : 'No'}</strong>
                        {' '}({(eyeResult.classification.referable.probability * 100).toFixed(1)}%, threshold{' '}
                        {(eyeResult.classification.referable.threshold * 100).toFixed(1)}%)
                      </p>
                    </div>

                    <div className="mt-3 rounded-sm border border-border p-3 text-xs">
                      <p className="stat-label">Known model performance (validation)</p>
                      <dl className="mt-2 grid grid-cols-2 gap-2">
                        <div>
                          <dt className="text-muted">Sensitivity</dt>
                          <dd className="text-fg">
                            {(eyeResult.classification.referable.known_performance.official_test_sensitivity * 100).toFixed(1)}%
                            {' '}(target {(eyeResult.classification.referable.known_performance.target_sensitivity * 100).toFixed(0)}%)
                          </dd>
                        </div>
                        <div>
                          <dt className="text-muted">Specificity</dt>
                          <dd className="text-fg">
                            {(eyeResult.classification.referable.known_performance.official_test_specificity * 100).toFixed(1)}%
                            {' '}(target {(eyeResult.classification.referable.known_performance.target_specificity * 100).toFixed(0)}%)
                          </dd>
                        </div>
                      </dl>
                      <p className="mt-2 text-[11px] text-danger">
                        {eyeResult.classification.referable.known_performance.meets_target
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
                  {eyeResult.lesion_segmentation &&
                    Object.entries(eyeResult.lesion_segmentation.channels).map(([key, ch]) => {
                      const url = eyeAssets?.lesionUrls[key as keyof RealAssetBundle['lesionUrls']]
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
