import { useEffect, useRef } from 'react'
import { gsap, ScrollTrigger, prefersReducedMotion } from '../../lib/scroll'
import idrid070 from '../../assets/fundus/idrid-070.jpg'
import idrid060 from '../../assets/fundus/idrid-060.jpg'
import idrid055 from '../../assets/fundus/idrid-055.jpg'
import fundusExudatesA from '../../assets/fundus/fundus-exudates-a.jpg'
import fundusLesionsA from '../../assets/fundus/fundus-lesions-a.jpg'
import fundusLesionsB from '../../assets/fundus/fundus-lesions-b.jpg'

// Validation Dice per segmentation channel, from the RetinEx SIH 2026 report,
// Section 7.2 — reported per channel rather than averaged into one number,
// matching the report's own "dice_unreliable" flag in the shared schema.
const CHANNELS: { label: string; dice: number; colorClass: string; image: string }[] = [
  { label: 'Vessels', dice: 0.74, colorClass: 'bg-healthy', image: idrid070 },
  { label: 'Hard Exudates', dice: 0.52, colorClass: 'bg-healthy', image: fundusExudatesA },
  { label: 'Microaneurysms', dice: 0.28, colorClass: 'bg-moderate', image: fundusLesionsA },
  { label: 'Haemorrhages', dice: 0.26, colorClass: 'bg-moderate', image: fundusLesionsB },
  { label: 'Soft Exudates', dice: 0.15, colorClass: 'bg-severe', image: idrid060 },
  { label: 'Neovascularization', dice: 0.19, colorClass: 'bg-severe', image: idrid055 },
]

function ChannelThumb({ channel }: { channel: (typeof CHANNELS)[number] }) {
  return (
    <div className="case-card group flex flex-col items-center">
      <div className="relative aspect-square w-full max-w-[15rem] overflow-hidden rounded-full bg-white/5 ring-1 ring-white/10">
        <img
          src={channel.image}
          alt=""
          className="h-full w-full object-cover opacity-90 transition-transform duration-500 group-hover:scale-105"
        />
      </div>
      <span
        className={`relative z-10 -mt-5 rounded-full px-4 py-1.5 text-sm font-semibold text-neutral-900 shadow-md ${channel.colorClass}`}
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
      <div className="mx-auto grid max-w-6xl grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 sm:gap-x-6 sm:gap-y-10">
        {CHANNELS.map((channel) => (
          <ChannelThumb key={channel.label} channel={channel} />
        ))}
      </div>
    </section>
  )
}
