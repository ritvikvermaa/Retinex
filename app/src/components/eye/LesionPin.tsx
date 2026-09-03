import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import { Quaternion, Vector3, type Mesh } from 'three'
import type { Lesion } from '../../types'
import { LESION_META } from '../../types'
import { pct } from '../../lib/format'
import { fundusDirection, RETINA_RADIUS } from '../../lib/retinaMap'

interface Props {
  lesion: Lesion
  active: boolean
  hovered: boolean
  dimmed: boolean
  onHover: (id: string | null) => void
  onSelect: (id: string | null) => void
}

const UP = new Vector3(0, 1, 0)
const FWD = new Vector3(0, 0, 1)

/** A marker floating just off the retinal surface, with a stem to the wall
 *  and a billboard label when hovered or selected. */
export default function LesionPin({ lesion, active, hovered, dimmed, onHover, onSelect }: Props) {
  const head = useRef<Mesh>(null)
  const meta = LESION_META[lesion.type]
  const baseR = 0.018 + lesion.size * 0.014

  const { surface, headPos, stemMid, stemLen, stemQuat, ringQuat } = useMemo(() => {
    const dir = fundusDirection(lesion.x, lesion.y, lesion.eye).normalize()
    const surface = dir.clone().multiplyScalar(RETINA_RADIUS)
    const headPos = dir.clone().multiplyScalar(RETINA_RADIUS - 0.14)
    const stemMid = surface.clone().lerp(headPos, 0.5)
    const stemQuat = new Quaternion().setFromUnitVectors(UP, dir)
    // ring lies flat against the wall → its +Z faces the eye centre
    const ringQuat = new Quaternion().setFromUnitVectors(FWD, dir.clone().negate())
    return {
      surface,
      headPos,
      stemMid,
      stemLen: surface.distanceTo(headPos),
      stemQuat,
      ringQuat,
    }
  }, [lesion.x, lesion.y, lesion.eye])

  useFrame((state) => {
    if (!head.current) return
    const t = state.clock.elapsedTime
    const s = active ? 1.25 + Math.sin(t * 4) * 0.12 : hovered ? 1.15 : 1
    head.current.scale.setScalar(s)
  })

  return (
    <group>
      <mesh position={stemMid.toArray()} quaternion={stemQuat}>
        <cylinderGeometry args={[0.004, 0.004, stemLen, 6]} />
        <meshBasicMaterial color={meta.hex} transparent opacity={dimmed ? 0.15 : 0.7} />
      </mesh>

      <mesh position={surface.toArray()} quaternion={ringQuat}>
        <ringGeometry args={[baseR * 1.1, baseR * 1.6, 24]} />
        <meshBasicMaterial color={meta.hex} transparent opacity={dimmed ? 0.12 : 0.55} depthWrite={false} />
      </mesh>

      <mesh
        ref={head}
        position={headPos.toArray()}
        onPointerOver={(e) => {
          e.stopPropagation()
          onHover(lesion.id)
        }}
        onPointerOut={(e) => {
          e.stopPropagation()
          onHover(null)
        }}
        onClick={(e) => {
          e.stopPropagation()
          onSelect(active ? null : lesion.id)
        }}
      >
        <sphereGeometry args={[baseR, 20, 20]} />
        <meshStandardMaterial
          color={meta.hex}
          emissive={meta.hex}
          emissiveIntensity={dimmed ? 0.2 : active ? 1.5 : 0.7}
          transparent
          opacity={dimmed ? 0.35 : 1}
          roughness={0.35}
        />
      </mesh>

      {(hovered || active) && !dimmed && (
        <Html position={headPos.toArray()} center distanceFactor={6} zIndexRange={[20, 0]}>
          <div className="pointer-events-none -translate-y-8 whitespace-nowrap rounded-sm border border-border bg-surface/95 px-2 py-1 text-[11px] shadow-panel backdrop-blur">
            <span className="font-medium" style={{ color: meta.hex }}>
              {meta.label}
            </span>
            <span className="ml-1.5 font-mono text-muted">{pct(lesion.confidence)}</span>
          </div>
        </Html>
      )}
    </group>
  )
}
