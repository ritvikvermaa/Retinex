import { CanvasTexture, SRGBColorSpace } from 'three'
import type { Eye } from '../types'
import { makeFundusCanvas } from './fundusCanvas'

const retinaCache = new Map<string, CanvasTexture>()
const irisCache = new Map<string, CanvasTexture>()

/** Fundus photograph as a texture for the 3D retinal cap (no Grad-CAM wash). */
export function retinaTexture(seed: string, eye: Eye): CanvasTexture {
  const key = `${seed}|${eye}`
  const hit = retinaCache.get(key)
  if (hit) return hit
  const canvas = makeFundusCanvas(seed, { size: 768, eye, gradcam: false })
  const tex = new CanvasTexture(canvas)
  tex.colorSpace = SRGBColorSpace
  tex.anisotropy = 8
  retinaCache.set(key, tex)
  return tex
}

/** Procedural iris — radial fibre striations, crypts and a darker collarette. */
export function irisTexture(seed: string): CanvasTexture {
  const hit = irisCache.get(seed)
  if (hit) return hit

  const size = 256
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')!
  const c = size / 2

  let s = 0
  for (let i = 0; i < seed.length; i++) s = (s * 31 + seed.charCodeAt(i)) | 0
  const rnd = () => {
    s = (s + 0x6d2b79f5) | 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }

  const base = ctx.createRadialGradient(c, c, size * 0.12, c, c, c)
  base.addColorStop(0, '#7c5a3a')
  base.addColorStop(0.5, '#5c3d26')
  base.addColorStop(0.82, '#3f2817')
  base.addColorStop(1, '#241408')
  ctx.fillStyle = base
  ctx.fillRect(0, 0, size, size)

  // radial fibres
  ctx.lineCap = 'round'
  for (let i = 0; i < 220; i++) {
    const a = rnd() * Math.PI * 2
    const r0 = size * (0.14 + rnd() * 0.06)
    const r1 = size * (0.42 + rnd() * 0.08)
    ctx.strokeStyle = `rgba(${rnd() > 0.5 ? 210 : 40}, ${140}, ${90}, ${0.05 + rnd() * 0.14})`
    ctx.lineWidth = 0.6 + rnd() * 1.4
    ctx.beginPath()
    ctx.moveTo(c + Math.cos(a) * r0, c + Math.sin(a) * r0)
    ctx.lineTo(c + Math.cos(a) * r1, c + Math.sin(a) * r1)
    ctx.stroke()
  }

  // collarette
  ctx.strokeStyle = 'rgba(20,10,4,0.55)'
  ctx.lineWidth = size * 0.02
  ctx.beginPath()
  ctx.arc(c, c, size * 0.2, 0, Math.PI * 2)
  ctx.stroke()

  // pupil hole
  ctx.fillStyle = '#050506'
  ctx.beginPath()
  ctx.arc(c, c, size * 0.13, 0, Math.PI * 2)
  ctx.fill()

  const tex = new CanvasTexture(canvas)
  tex.colorSpace = SRGBColorSpace
  irisCache.set(seed, tex)
  return tex
}
