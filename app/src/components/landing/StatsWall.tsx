import { useEffect, useRef } from 'react'
import { gsap, prefersReducedMotion } from '../../lib/scroll'

interface Stat {
  value: number
  decimals: number
  suffix?: string
  label: string
  note: string
  badge: string
  colorClass: string
  barColorClass?: string
  badgeColorClass: string
  /** Clinical target, as a percentage — draws a progress bar with a target marker. */
  target?: number
}

// Sourced from the RetinEx SIH 2026 project report, Section 1 (Headline
// results) and Section 7 (Consolidated results) — official, held-out
// test-set figures, reported as-is including where they fall short of target.
const STATS: Stat[] = [
  {
    value: 87.5,
    decimals: 1,
    suffix: '%',
    label: 'Referable-DR sensitivity',
    note: '87.5% of referable cases caught, on the held-out test set.',
    badge: 'Below target',
    colorClass: 'text-moderate',
    barColorClass: 'bg-moderate',
    badgeColorClass: 'bg-moderate/15 text-moderate',
    target: 90,
  },
  {
    value: 76.9,
    decimals: 1,
    suffix: '%',
    label: 'Referable-DR specificity',
    note: '76.9% of non-referable cases correctly cleared.',
    badge: 'Below target',
    colorClass: 'text-severe',
    barColorClass: 'bg-severe',
    badgeColorClass: 'bg-severe/15 text-severe',
    target: 85,
  },
  {
    value: 0.915,
    decimals: 3,
    label: 'Referable-DR ROC-AUC',
    note: 'Strong separation between referable and non-referable cases.',
    badge: 'Strong discrimination',
    colorClass: 'text-white',
    badgeColorClass: 'bg-white/10 text-white/70',
  },
  {
    value: 0.74,
    decimals: 2,
    label: 'Vessel segmentation Dice',
    note: 'The strongest quantitative result of any component in the project.',
    badge: 'Strongest result',
    colorClass: 'text-healthy',
    badgeColorClass: 'bg-healthy/15 text-healthy',
  },
]

export default function StatsWall() {
  const sectionRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const section = sectionRef.current
    if (!section) return

    const ctx = gsap.context(() => {
      const cards = gsap.utils.toArray<HTMLElement>('.stat-card')

      cards.forEach((card, i) => {
        const counter = card.querySelector<HTMLElement>('.stat-value')
        const bar = card.querySelector<HTMLElement>('.stat-bar-fill')
        const stat = STATS[i]
        const state = { val: 0 }

        const render = (val: number) => {
          if (counter) counter.textContent = `${val.toFixed(stat.decimals)}${stat.suffix ?? ''}`
          if (bar && stat.target) bar.style.width = `${Math.min(100, (val / stat.target) * 100)}%`
        }

        if (prefersReducedMotion()) {
          gsap.set(card, { autoAlpha: 1, y: 0 })
          render(stat.value)
          return
        }

        gsap.set(card, { autoAlpha: 0, y: 40 })

        gsap.to(card, {
          autoAlpha: 1,
          y: 0,
          duration: 0.9,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: card,
            start: 'top 85%',
            toggleActions: 'play none none reverse',
          },
          onStart: () => {
            gsap.to(state, {
              val: stat.value,
              duration: 1.4,
              ease: 'power2.out',
              onUpdate: () => render(state.val),
            })
          },
        })
      })
    }, section)

    return () => ctx.revert()
  }, [])

  const marqueeStats = [...STATS, ...STATS]

  return (
    <section ref={sectionRef} className="relative bg-neutral-950 px-6 py-28 sm:py-36">
      <div className="mx-auto mb-12 max-w-5xl sm:mb-16">
        <h2 className="font-instrument-serif text-4xl text-white sm:text-5xl">Results, reported straight</h2>
        <p className="mt-4 text-white/60">
          Measured on the official, held-out IDRiD test set — never used for training or threshold selection.
        </p>
      </div>

      <div
        className="group relative -mx-6 mb-16 overflow-hidden bg-black py-16 sm:mb-20 sm:py-20 [mask-image:linear-gradient(to_right,transparent,black_4%,black_96%,transparent)]"
        aria-hidden="true"
      >
        <div className="flex w-max animate-marquee-scroll gap-16 group-hover:[animation-play-state:paused] sm:gap-24">
          {marqueeStats.map((stat, i) => (
            <div
              key={`${stat.label}-${i}`}
              className="flex shrink-0 -rotate-6 flex-col"
            >
              <span
                className={`font-display text-[5rem] leading-[0.85] tracking-tight sm:text-[7rem] lg:text-[8.5rem] ${stat.colorClass}`}
              >
                {stat.value.toFixed(stat.decimals)}
                {stat.suffix ?? ''}
              </span>
              <span
                className={`-mt-2 max-w-[10ch] font-display text-xl uppercase leading-[0.95] tracking-tight sm:text-2xl lg:text-3xl ${stat.colorClass}`}
              >
                {stat.label}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="mx-auto grid max-w-5xl grid-cols-1 gap-5 sm:grid-cols-2">
        {STATS.map((stat) => (
          <div
            key={stat.label}
            className="stat-card rounded-2xl border border-white/10 bg-white/[0.03] p-8"
          >
            <div className="flex items-start justify-between gap-3">
              <span className="text-xs font-medium uppercase tracking-wide text-white/50">{stat.label}</span>
              <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ${stat.badgeColorClass}`}>
                {stat.badge}
              </span>
            </div>

            <div
              className={`stat-value mt-4 font-instrument-serif text-6xl leading-none tracking-tight sm:text-7xl ${stat.colorClass}`}
            >
              0{stat.suffix ?? ''}
            </div>

            <p className="mt-4 text-sm text-white/50">{stat.note}</p>

            {stat.target && (
              <div className="mt-6">
                <div className="relative h-2 overflow-hidden rounded-full bg-white/10">
                  <div className={`stat-bar-fill absolute inset-y-0 left-0 w-0 rounded-full ${stat.barColorClass}`} />
                  <div
                    className="absolute -top-0.5 h-3 w-0.5 bg-white/80"
                    style={{ left: `${stat.target}%` }}
                  />
                </div>
                <div className="mt-1.5 flex justify-between text-[11px] text-white/35">
                  <span>0%</span>
                  <span>Target {stat.target}%</span>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  )
}
