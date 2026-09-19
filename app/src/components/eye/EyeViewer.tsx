import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { ContactShadows, OrbitControls } from '@react-three/drei'
import { Plane, Spherical, TOUCH, Vector3 } from 'three'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import { RotateCcw, Eye as EyeIcon } from 'lucide-react'
import type { AIResult, Eye, Lesion } from '../../types'
import { LESION_META, SEVERITY_HEX, SEVERITY_SHORT } from '../../types'
import { EYE_SHORT } from '../../lib/format'
import EyeModel from './EyeModel'

interface Props {
  result: AIResult
  eye: Eye
  onEyeChange: (e: Eye) => void
  activeLesionId: string | null
  hoveredLesionId: string | null
  onHoverLesion: (id: string | null) => void
  onSelectLesion: (id: string | null) => void
  /** hide the built-in OD/OS toggle — used when the eye is switched from an outer toolbar instead */
  hideEyeToggle?: boolean
}

/**
 * A single clipping plane set out near the anterior surface — takes a round
 * "bite" out of the front of the globe facing the camera, exposing the retinal
 * cup without slicing the eyeball in half.
 */
const CLIP_PLANES = [new Plane(new Vector3(-1, -0.5, -1).normalize(), 0.62)]

const MIN_DISTANCE = 2.2
const MAX_DISTANCE = 7

export default function EyeViewer({
  result,
  eye,
  onEyeChange,
  activeLesionId,
  hoveredLesionId,
  onHoverLesion,
  onSelectLesion,
  hideEyeToggle = false,
}: Props) {
  const [nonce, setNonce] = useState(0)
  const eyeResult = result.eyes[eye]
  const availableEyes = Object.keys(result.eyes) as Eye[]
  const wrapRef = useRef<HTMLDivElement>(null)
  const controlsRef = useRef<OrbitControlsImpl | null>(null)

  const usedLesionTypes = useMemo(() => {
    if (!eyeResult) return []
    return Array.from(new Set(eyeResult.lesions.map((l: Lesion) => l.type)))
  }, [eyeResult])

  // Trackpads report both pinch and a two-finger swipe as `wheel` events — the
  // only difference is `ctrlKey`, which browsers set for a pinch gesture.
  // OrbitControls' own wheel handler doesn't make that distinction (it
  // dollies on any wheel delta), so a two-finger swipe would zoom instead of
  // orbiting. Intercept it here, at the capture phase on an ancestor of the
  // canvas, so a plain swipe never reaches OrbitControls at all — only a real
  // pinch (ctrlKey) is left to fall through and zoom natively.
  useEffect(() => {
    const el = wrapRef.current
    if (!el) return undefined
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey) return
      const controls = controlsRef.current
      if (!controls) return
      e.preventDefault()
      e.stopPropagation()
      const camera = controls.object
      const target = controls.target
      const offset = camera.position.clone().sub(target)
      const spherical = new Spherical().setFromVector3(offset)
      spherical.theta += e.deltaX * 0.006
      spherical.phi += e.deltaY * 0.006
      spherical.phi = Math.max(0.05, Math.min(Math.PI - 0.05, spherical.phi))
      offset.setFromSpherical(spherical)
      camera.position.copy(target).add(offset)
      camera.lookAt(target)
      controls.update()
    }
    el.addEventListener('wheel', onWheel, { capture: true, passive: false })
    return () => el.removeEventListener('wheel', onWheel, { capture: true })
  }, [])

  if (!eyeResult) {
    return <div className="grid h-full place-items-center text-sm text-muted">No result for this eye.</div>
  }

  return (
    <div ref={wrapRef} className="relative h-full w-full overflow-hidden rounded-md bg-[var(--scene-bg)]">
      <Canvas
        key={nonce}
        dpr={[1, 2]}
        camera={{ position: [3.2, 2.2, 3.4], fov: 32 }}
        onCreated={({ gl }) => {
          gl.localClippingEnabled = true
        }}
      >
        <color attach="background" args={['#eef2f6']} />
        <ambientLight intensity={0.75} />
        <hemisphereLight intensity={0.6} color="#ffffff" groundColor="#d7dee7" />
        <directionalLight position={[4, 6, 5]} intensity={1.15} />
        <directionalLight position={[-5, 3, 2]} intensity={0.4} />
        {/* ophthalmoscope light — illuminates the fundus through the cut-away */}
        <pointLight position={[0.5, 0.6, 1.1]} intensity={1.1} distance={3.6} decay={2} />
        {/* corneal catchlight */}
        <pointLight position={[2.6, 3, 3.4]} intensity={0.5} distance={14} />

        <Suspense fallback={null}>
          <group rotation={[0.12, 0, 0]}>
            <EyeModel
              result={eyeResult}
              clipPlanes={CLIP_PLANES}
              activeLesionId={activeLesionId}
              hoveredLesionId={hoveredLesionId}
              onHoverLesion={onHoverLesion}
              onSelectLesion={onSelectLesion}
            />
          </group>
          <ContactShadows position={[0, -1.12, 0]} scale={5} blur={2.4} opacity={0.3} far={2.5} />
        </Suspense>

        <OrbitControls
          ref={controlsRef}
          makeDefault
          enableDamping
          dampingFactor={0.12}
          minDistance={MIN_DISTANCE}
          maxDistance={MAX_DISTANCE}
          enablePan={false}
          touches={{ ONE: TOUCH.PAN, TWO: TOUCH.DOLLY_ROTATE }}
          target={[0, 0, 0]}
        />
      </Canvas>

      {/* eye toggle */}
      {!hideEyeToggle && availableEyes.length > 1 && (
        <div className="absolute left-2 top-2 flex rounded-md border border-border bg-surface/95 p-0.5 text-xs shadow-card backdrop-blur">
          {availableEyes.map((e) => (
            <button
              key={e}
              type="button"
              onClick={() => onEyeChange(e)}
              className={`rounded-[5px] px-2.5 py-1 font-medium transition-colors ${
                e === eye ? 'bg-primary text-primary-fg' : 'text-muted hover:text-fg'
              }`}
            >
              {EYE_SHORT[e]}
            </button>
          ))}
        </div>
      )}

      {/* severity chip */}
      <div
        className="absolute right-2 top-2 flex items-center gap-1.5 rounded-md border bg-surface/95 px-2 py-1 text-[11px] font-medium shadow-card backdrop-blur"
        style={{ color: SEVERITY_HEX[eyeResult.severity], borderColor: `${SEVERITY_HEX[eyeResult.severity]}55` }}
      >
        <span className="h-1.5 w-1.5 rounded-full" style={{ background: SEVERITY_HEX[eyeResult.severity] }} />
        {SEVERITY_SHORT[eyeResult.severity]} · {eyeResult.lesions.length} lesions
      </div>

      {/* legend */}
      {usedLesionTypes.length > 0 && (
        <div className="absolute bottom-2 left-2 rounded-md border border-border bg-surface/95 px-2.5 py-2 text-[11px] shadow-card backdrop-blur">
          <p className="mb-1 flex items-center gap-1 font-medium text-muted">
            <EyeIcon className="h-3 w-3" /> Lesion types
          </p>
          <ul className="space-y-0.5">
            {usedLesionTypes.map((t) => (
              <li key={t} className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full" style={{ background: LESION_META[t].hex }} />
                {LESION_META[t].label}
              </li>
            ))}
          </ul>
        </div>
      )}

      <button
        type="button"
        onClick={() => setNonce((n) => n + 1)}
        className="btn-ghost absolute bottom-2 right-2 px-2 py-1 text-xs shadow-card"
        title="Reset camera"
      >
        <RotateCcw className="h-3.5 w-3.5" />
      </button>
    </div>
  )
}
