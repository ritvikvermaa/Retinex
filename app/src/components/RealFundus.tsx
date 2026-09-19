import { useState } from 'react'
import type { RealResult } from '../api/realApi'

interface Props {
  result: RealResult
  overlayUrl: string | null
}

/**
 * Renders the real Grad-CAM overlay PNG for a real (non-mock) result, with
 * optic-disc/fovea markers positioned correctly on top of it.
 *
 * The overlay is NOT the full original photo: gradcam.py builds it from a
 * center-cropped square of the original (`crop_region.left/top/side`),
 * then resizes that crop down to the model's `img_size` before compositing
 * the heatmap. So a marker at (x, y) in original-photo pixel space must be
 * re-expressed relative to the crop before it can be placed as a
 * percentage over the (possibly much smaller) saved overlay image:
 *
 *   pct = (coord - crop_region.{left,top}) / crop_region.side
 *
 * This is scale-invariant, so it's correct regardless of the overlay's
 * actual saved resolution.
 */
export default function RealFundus({ result, overlayUrl }: Props) {
  const [naturalSize, setNaturalSize] = useState<{ w: number; h: number } | null>(null)
  const crop = result.grad_cam?.crop_region

  const toPct = (x: number, y: number) => {
    if (!crop) return null
    return {
      left: ((x - crop.left) / crop.side) * 100,
      top: ((y - crop.top) / crop.side) * 100,
    }
  }

  const markers: { x: number; y: number; label: string; color: string }[] = []
  if (result.optic_disc?.location) {
    const { x, y } = result.optic_disc.location
    markers.push({ x, y, label: 'Optic disc', color: '#22d3ee' })
  }
  if (result.fovea?.location) {
    const { x, y } = result.fovea.location
    markers.push({ x, y, label: 'Fovea', color: '#facc15' })
  }

  return (
    <div>
      <div className="relative overflow-hidden rounded-sm border border-border bg-black">
        {overlayUrl ? (
          <img
            src={overlayUrl}
            alt="Grad-CAM overlay"
            className="w-full"
            onLoad={(e) =>
              setNaturalSize({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })
            }
          />
        ) : (
          <div className="grid h-64 place-items-center text-sm text-muted">Overlay not available.</div>
        )}
        {naturalSize &&
          crop &&
          markers.map((m) => {
            const pct = toPct(m.x, m.y)
            if (!pct) return null
            return (
              <div
                key={m.label}
                title={`${m.label} (${m.x.toFixed(0)}, ${m.y.toFixed(0)})`}
                className="absolute grid h-4 w-4 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 text-[0px]"
                style={{
                  left: `${pct.left}%`,
                  top: `${pct.top}%`,
                  borderColor: m.color,
                  boxShadow: '0 0 0 2px rgba(0,0,0,0.5)',
                }}
              />
            )
          })}
      </div>
      {markers.length > 0 && (
        <div className="mt-2 flex gap-3 text-[11px] text-muted">
          {markers.map((m) => (
            <span key={m.label} className="flex items-center gap-1">
              <span className="h-2 w-2 rounded-full" style={{ background: m.color }} />
              {m.label}
            </span>
          ))}
        </div>
      )}
    </div>
  )
}
