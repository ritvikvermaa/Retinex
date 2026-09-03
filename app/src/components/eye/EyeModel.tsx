import { useMemo } from 'react'
import { BackSide, DoubleSide, Quaternion, Vector3, type Plane } from 'three'
import type { EyeResult, Lesion, SeverityScore } from '../../types'
import { SEVERITY_HEX } from '../../types'
import { foveaPoint } from '../../lib/retinaMap'
import { makeRetinaCap } from '../../lib/eyeGeometry'
import { irisTexture, retinaTexture } from '../../lib/eyeTextures'
import LesionPin from './LesionPin'

const FWD = new Vector3(0, 0, 1)
const faceCenterQuat = (p: Vector3) =>
  new Quaternion().setFromUnitVectors(FWD, p.clone().negate().normalize())

interface Props {
  result: EyeResult
  activeLesionId: string | null
  hoveredLesionId: string | null
  onHoverLesion: (id: string | null) => void
  onSelectLesion: (id: string | null) => void
}

/**
 * Procedural right/left eyeball. A single clipping plane bites a disc out of
 * the anterior globe, exposing the retinal cup — a radial mesh (`makeRetinaCap`)
 * carrying the same procedural fundus image as the 2D pane. Lesion pins are
 * placed by `retinaMap` from normalized fundus coordinates, so hovering a
 * finding lights the identical spot in both views.
 *
 * This whole component is the swap point for a real glTF eye model.
 */
export default function EyeModel({
  result,
  activeLesionId,
  hoveredLesionId,
  onHoverLesion,
  onSelectLesion,
  clipPlanes,
}: Props & { clipPlanes: Plane[] }) {
  const eye = result.eye
  const sev = result.severity as SeverityScore
  const seed = result.fundus_url.split(':')[1] ?? eye

  const cap = useMemo(() => makeRetinaCap({ radius: 0.9 }), [])
  const fundusTex = useMemo(() => retinaTexture(seed, eye), [seed, eye])
  const irisTex = useMemo(() => irisTexture(seed), [seed])
  const fovea = useMemo(() => foveaPoint(eye, 0.002), [eye])

  const clip = clipPlanes

  return (
    <group>
      {/* severity ambience — warm cast rises with grade */}
      <pointLight position={[0, 0, -0.4]} color={SEVERITY_HEX[sev]} intensity={0.28 + sev * 0.16} distance={2.6} />

      {/* ---------- posterior interior ---------- */}
      {/* peripheral fundus — warm backdrop beyond the photographed 45° field */}
      <mesh>
        <sphereGeometry args={[0.912, 64, 48]} />
        <meshStandardMaterial color="#8f3f28" roughness={0.94} side={BackSide} clippingPlanes={clip} />
      </mesh>

      {/* retinal cup — fundus photograph on a radial cap, sits proud of the periphery */}
      <mesh geometry={cap} renderOrder={2}>
        <meshStandardMaterial
          map={fundusTex}
          side={DoubleSide}
          roughness={0.68}
          metalness={0}
          emissiveMap={fundusTex}
          emissive="#ffffff"
          emissiveIntensity={0.14}
          polygonOffset
          polygonOffsetFactor={-2}
        />
      </mesh>

      {/* foveal reflex — the pinpoint clinical glint at the centre */}
      <mesh position={fovea.toArray()} quaternion={faceCenterQuat(fovea)}>
        <circleGeometry args={[0.016, 16]} />
        <meshBasicMaterial color="#ffdfc4" transparent opacity={0.55} />
      </mesh>

      {/* ---------- globe wall ---------- */}
      {/* sclera — outer white */}
      <mesh>
        <sphereGeometry args={[1, 80, 56]} />
        <meshPhysicalMaterial
          color="#fdfaf5"
          roughness={0.36}
          clearcoat={0.4}
          clearcoatRoughness={0.3}
          clippingPlanes={clip}
        />
      </mesh>
      {/* scleral thickness — a warm cream band visible at the cut edge */}
      <mesh>
        <sphereGeometry args={[0.965, 80, 56]} />
        <meshStandardMaterial color="#e9d3c1" roughness={0.85} side={BackSide} clippingPlanes={clip} />
      </mesh>

      {/* ---------- anterior segment ---------- */}
      {/* lens — biconvex, faint */}
      <mesh position={[0, 0, 0.5]} scale={[0.34, 0.34, 0.14]}>
        <sphereGeometry args={[1, 40, 28]} />
        <meshPhysicalMaterial
          color="#d6e8f0"
          transparent
          opacity={0.4}
          roughness={0.03}
          transmission={0.7}
          clippingPlanes={clip}
        />
      </mesh>

      {/* iris */}
      <mesh position={[0, 0, 0.7]}>
        <circleGeometry args={[0.4, 64]} />
        <meshStandardMaterial map={irisTex} roughness={0.55} side={DoubleSide} clippingPlanes={clip} />
      </mesh>
      {/* pupil recess */}
      <mesh position={[0, 0, 0.66]}>
        <circleGeometry args={[0.15, 40]} />
        <meshBasicMaterial color="#050506" clippingPlanes={clip} />
      </mesh>

      {/* limbus ring */}
      <mesh position={[0, 0, 0.72]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.41, 0.02, 12, 64]} />
        <meshStandardMaterial color="#cdbfb0" roughness={0.7} transparent opacity={0.5} clippingPlanes={clip} />
      </mesh>

      {/* cornea — clear protruding dome with a wet clearcoat */}
      <mesh position={[0, 0, 0.52]}>
        <sphereGeometry args={[0.62, 56, 40]} />
        <meshPhysicalMaterial
          color="#eef6f9"
          transparent
          opacity={0.28}
          roughness={0.015}
          metalness={0}
          transmission={0.92}
          thickness={0.35}
          ior={1.376}
          clearcoat={1}
          clearcoatRoughness={0.02}
          clippingPlanes={clip}
        />
      </mesh>

      {/* ---------- optic nerve ---------- */}
      <group position={[0, 0, -1.02]} rotation={[Math.PI / 2, 0, 0]}>
        <mesh>
          <cylinderGeometry args={[0.15, 0.19, 0.34, 24]} />
          <meshStandardMaterial color="#e7b3a6" roughness={0.8} />
        </mesh>
        <mesh position={[0, -0.14, 0]}>
          <cylinderGeometry args={[0.22, 0.24, 0.1, 24]} />
          <meshStandardMaterial color="#d8c3bd" roughness={0.9} />
        </mesh>
      </group>

      {/* ---------- lesion pins ---------- */}
      {result.lesions.map((l: Lesion) => (
        <LesionPin
          key={l.id}
          lesion={l}
          active={l.id === activeLesionId}
          hovered={l.id === hoveredLesionId}
          dimmed={activeLesionId !== null && l.id !== activeLesionId}
          onHover={onHoverLesion}
          onSelect={onSelectLesion}
        />
      ))}
    </group>
  )
}
