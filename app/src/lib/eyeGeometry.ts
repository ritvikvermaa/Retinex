import { BufferAttribute, BufferGeometry } from 'three'
import { FUNDUS_FIELD_SCALE } from './fundusCanvas'
import { MAX_ECCENTRICITY } from './retinaMap'

/**
 * A radial mesh cap that hugs the inside of a sphere, with **polar UVs** — the
 * centre vertex maps to the centre of the fundus texture (the fovea) and each
 * ring maps outward by `FUNDUS_FIELD_SCALE`, so `fundusCanvas` art lands where
 * `retinaMap` expects it. Normals face the eye centre (concave side).
 */
export function makeRetinaCap({
  radius = 0.9,
  rings = 56,
  segments = 120,
  maxEcc = MAX_ECCENTRICITY,
  uvScale = FUNDUS_FIELD_SCALE / 2,
}: {
  radius?: number
  rings?: number
  segments?: number
  maxEcc?: number
  uvScale?: number
} = {}): BufferGeometry {
  const position: number[] = []
  const normal: number[] = []
  const uv: number[] = []
  const index: number[] = []

  for (let r = 0; r <= rings; r++) {
    const t = r / rings
    const ecc = t * maxEcc
    const sinE = Math.sin(ecc)
    const cosE = Math.cos(ecc)
    for (let s = 0; s <= segments; s++) {
      const a = (s / segments) * Math.PI * 2
      const ca = Math.cos(a)
      const sa = Math.sin(a)
      const x = sinE * ca * radius
      const y = sinE * sa * radius
      const z = -cosE * radius
      position.push(x, y, z)
      const len = Math.hypot(x, y, z) || 1
      normal.push(-x / len, -y / len, -z / len)
      uv.push(0.5 + uvScale * t * ca, 0.5 + uvScale * t * sa)
    }
  }

  const row = segments + 1
  for (let r = 0; r < rings; r++) {
    for (let s = 0; s < segments; s++) {
      const a = r * row + s
      const b = a + row
      index.push(a, a + 1, b, a + 1, b + 1, b)
    }
  }

  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(new Float32Array(position), 3))
  g.setAttribute('normal', new BufferAttribute(new Float32Array(normal), 3))
  g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2))
  g.setIndex(index)
  return g
}
