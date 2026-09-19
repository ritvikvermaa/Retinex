import { useEffect, useMemo, useRef } from 'react'
import { gsap, ScrollTrigger, prefersReducedMotion } from '../../lib/scroll'
import { makeFundusCanvas } from '../../lib/fundusCanvas'

// Validation Dice per segmentation channel, from the RetinEx SIH 2026 report,
// Section 7.2 — reported per channel rather than averaged into one number,
// matching the report's own "dice_unreliable" flag in the shared schema.
const CHANNELS = [
  { label: 'Vessels', dice: 0.74, colorClass: 'bg-healthy' },
  { label: 'Hard Exudates', dice: 0.52, colorClass: 'bg-healthy' },
  { label: 'Microaneurysms', dice: 0.28, colorClass: 'bg-moderate' },
  { label: 'Haemorrhages', dice: 0.26, colorClass: 'bg-moderate' },
  { label: 'Soft Exudates', dice: 0.15, colorClass: 'bg-severe' },
]

function ChannelThumb({ seed, channel, gradcam }: { seed: string; channel: (typeof CHANNELS)[number]; gradcam?: boolean }) {
  const bg = useMemo(() => makeFundusCanvas(seed, { size: 480, gradcam }).toDataURL(), [seed, gradcam])

  return (
    <div className="case-card group relative aspect-square overflow-hidden rounded-xl bg-white/5 ring-1 ring-white/10">
      <img
        src={bg}
        alt=""
        className="h-full w-full object-cover opacity-80 transition-transform duration-500 group-hover:scale-105"
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
      <span
        className={`absolute bottom-3 left-3 rounded-full px-2.5 py-1 text-xs font-semibold text-neutral-900 ${channel.colorClass}`}
      >
        {channel.label} · {channel.dice.toFixed(2)} Dice
      </span>
    </div>
  )
}

export default function CaseGallery() {
  const sectionRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const section = sectionRef.current
    if (!section) return
    const ctx = gsap.context(() => {
      if (prefersReducedMotion()) return
      gsap.set('.case-card', { autoAlpha: 0, y: 30 })
      ScrollTrigger.batch('.case-card', {
        start: 'top 90%',
        onEnter: (batch) =>
          gsap.to(batch, { autoAlpha: 1, y: 0, duration: 0.7, stagger: 0.08, ease: 'power3.out' }),
        once: true,
      })
    }, section)
    return () => ctx.revert()
  }, [])

  return (
    <section ref={sectionRef} className="relative bg-neutral-950 px-6 py-28 sm:py-36">
      <div className="mx-auto mb-12 max-w-3xl sm:mb-16">
        <h2 className="font-instrument-serif text-4xl text-white sm:text-5xl">Every channel, scored honestly</h2>
        <p className="mt-4 text-white/60">
          Validation Dice per segmentation channel — reported the way the shared schema does, not averaged away.
        </p>
      </div>
      <div className="mx-auto grid max-w-6xl grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-6">
        {CHANNELS.map((channel, i) => (
          <ChannelThumb key={channel.label} seed={`landing-gallery-${i}`} channel={channel} gradcam={i > 0} />
        ))}
      </div>
    </section>
  )
}
