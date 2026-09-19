import { useEffect, useMemo, useRef, useState } from 'react'
import { ZoomIn, ZoomOut, RotateCcw, Layers } from 'lucide-react'
import type { EyeResult, Lesion } from '../types'
import { LESION_META } from '../types'
import { makeFundusCanvas } from '../lib/fundusCanvas'

interface Props {
  result: EyeResult
  lesions: Lesion[]
  activeLesionId: string | null
  onHoverLesion: (id: string | null) => void
  onSelectLesion: (id: string | null) => void
  /** compact removes the zoom toolbar (thumbnail use) */
  compact?: boolean
}

/**
 * Fundus image pane — procedural retina + lesion markers + Grad-CAM overlay
 * toggle + zoom/pan. Sits in a dark media well, PACS-style, so lesions read
 * against the light Clinical Swiss chrome.
 */
export default function Fundus({
  result,
  lesions,
  activeLesionId,
  onHoverLesion,
  onSelectLesion,
  compact = false,
}: Props) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const baseCanvasRef = useRef<HTMLCanvasElement>(null)
  const [heatmap, setHeatmap] = useState(false)
  const [zoom, setZoom] = useState(1)
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const dragging = useRef<{ x: number; y: number } | null>(null)
  const pointers = useRef<Map<number, { x: number; y: number }>>(new Map())
  const pinch = useRef<{ dist: number; zoom: number } | null>(null)

  const seed = result.fundus_url.split(':')[1] ?? `${result.eye}`
  const hotspots = useMemo(
    () => lesions.map((l) => ({ x: l.x, y: l.y, size: l.size })),
    [lesions],
  )

  useEffect(() => {
    const target = baseCanvasRef.current
    if (!target) return
    const src = makeFundusCanvas(seed, {
      size: 640,
      eye: result.eye,
      gradcam: heatmap,
      hotspots,
    })
    target.width = src.width
    target.height = src.height
    const ctx = target.getContext('2d')!
    ctx.drawImage(src, 0, 0)
  }, [seed, result.eye, heatmap, hotspots])

  const reset = () => {
    setZoom(1)
    setPan({ x: 0, y: 0 })
  }

  return (
    <div className="flex h-full flex-col">
      <div
        ref={wrapRef}
        className="relative flex-1 touch-none select-none overflow-hidden rounded-md bg-[#0c0705]"
        onWheel={(e) => {
          // Trackpads report pinch as `wheel` with ctrlKey set — that's the only
          // gesture that should zoom. A plain two-finger swipe (no ctrlKey) is
          // left alone rather than treated as zoom.
          if (compact || !e.ctrlKey) return
          e.preventDefault()
          setZoom((z) => Math.max(1, Math.min(4, z - Math.sign(e.deltaY) * 0.2)))
        }}
        onPointerDown={(e) => {
          if (compact) return
          ;(e.target as Element).setPointerCapture?.(e.pointerId)
          pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
          if (pointers.current.size === 2) {
            dragging.current = null
            const [a, b] = [...pointers.current.values()]
            pinch.current = { dist: Math.hypot(a.x - b.x, a.y - b.y), zoom }
          } else if (zoom !== 1) {
            dragging.current = { x: e.clientX - pan.x, y: e.clientY - pan.y }
          }
        }}
        onPointerMove={(e) => {
          if (!pointers.current.has(e.pointerId)) return
          pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
          if (pointers.current.size === 2 && pinch.current) {
            const [a, b] = [...pointers.current.values()]
            const dist = Math.hypot(a.x - b.x, a.y - b.y)
            const scale = dist / pinch.current.dist
            setZoom(Math.max(1, Math.min(4, pinch.current.zoom * scale)))
            return
          }
          if (!dragging.current) return
          setPan({ x: e.clientX - dragging.current.x, y: e.clientY - dragging.current.y })
        }}
        onPointerUp={(e) => {
          pointers.current.delete(e.pointerId)
          if (pointers.current.size < 2) pinch.current = null
          if (pointers.current.size === 0) dragging.current = null
        }}
        onPointerCancel={(e) => {
          pointers.current.delete(e.pointerId)
          if (pointers.current.size < 2) pinch.current = null
          if (pointers.current.size === 0) dragging.current = null
        }}
      >
        <div
          className="absolute left-1/2 top-1/2 aspect-square w-[92%] -translate-x-1/2 -translate-y-1/2"
          style={{ transform: `translate(-50%,-50%) translate(${pan.x}px, ${pan.y}px) scale(${zoom})` }}
        >
          <canvas ref={baseCanvasRef} className="h-full w-full rounded-full" />

          {/* lesion markers */}
          <svg viewBox="-1 -1 2 2" className="absolute inset-0 h-full w-full overflow-visible">
            {lesions.map((l) => {
              const active = l.id === activeLesionId
              const meta = LESION_META[l.type]
              const r = 0.05 + l.size * 0.03
              return (
                <g
                  key={l.id}
                  transform={`translate(${l.x} ${l.y})`}
                  className="cursor-pointer"
                  onMouseEnter={() => onHoverLesion(l.id)}
                  onMouseLeave={() => onHoverLesion(null)}
                  onClick={() => onSelectLesion(active ? null : l.id)}
                >
                  <circle
                    r={r}
                    fill="none"
                    stroke={meta.hex}
                    strokeWidth={active ? 0.02 : 0.012}
                    opacity={active ? 1 : 0.9}
                  />
                  {active && <circle r={r * 1.9} fill="none" stroke={meta.hex} strokeWidth={0.006} opacity={0.5} />}
                  <circle r={0.006} fill={meta.hex} />
                </g>
              )
            })}
          </svg>
        </div>

        {/* heatmap toggle */}
        <button
          type="button"
          onClick={() => setHeatmap((v) => !v)}
          className={`absolute right-2 top-2 inline-flex items-center gap-1.5 rounded-sm border px-2 py-1 text-[11px] font-medium backdrop-blur transition-colors ${
            heatmap
              ? 'border-warning/60 bg-warning/20 text-warning'
              : 'border-white/20 bg-black/40 text-white/80 hover:bg-black/60'
          }`}
        >
          <Layers className="h-3.5 w-3.5" />
          Grad-CAM {heatmap ? 'on' : 'off'}
        </button>

        <span className="pointer-events-none absolute left-2 top-2 rounded-sm bg-black/45 px-1.5 py-0.5 font-mono text-[10px] text-white/70">
          {result.eye} · {compact ? 'thumb' : `${Math.round(zoom * 100)}%`}
        </span>

        {!compact && (
          <div className="absolute bottom-2 left-1/2 flex -translate-x-1/2 items-center gap-1 rounded-md border border-white/15 bg-black/45 p-1 backdrop-blur">
            <button type="button" onClick={() => setZoom((z) => Math.min(4, z + 0.3))} className="rounded p-1 text-white/80 hover:bg-white/15" aria-label="Zoom in">
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
            <button type="button" onClick={() => setZoom((z) => Math.max(1, z - 0.3))} className="rounded p-1 text-white/80 hover:bg-white/15" aria-label="Zoom out">
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <button type="button" onClick={reset} className="rounded p-1 text-white/80 hover:bg-white/15" aria-label="Reset view">
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
