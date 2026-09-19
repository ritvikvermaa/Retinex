import { useEffect } from 'react'
import ResponsiveHeroBanner from '../components/ui/responsive-hero-banner'
import StatsWall from '../components/landing/StatsWall'
import HowItWorks from '../components/landing/HowItWorks'
import TeamRoles from '../components/landing/TeamRoles'
import WorkflowScrub from '../components/landing/WorkflowScrub'
import CaseGallery from '../components/landing/CaseGallery'
import ClosingCTA from '../components/landing/ClosingCTA'
import retinexIcon from '../assets/retinex-icon.png'
import { createSmoothScroll } from '../lib/scroll'

export default function Landing() {
  useEffect(() => createSmoothScroll(), [])

  return (
    <div className="bg-neutral-950">
      <ResponsiveHeroBanner
        logo={
          <span className="flex items-center gap-2 text-lg font-semibold tracking-tight text-white">
            <img src={retinexIcon} alt="" className="h-8 w-8" />
            Retinex
          </span>
        }
        badgeText=""
        title="Clarity in every scan."
        titleLine2="Confidence in every diagnosis."
        description="RetinEx is a Smart India Hackathon 2026 prototype: a MATLAB + deep-learning pipeline that grades diabetic retinopathy severity, maps lesions in 3D, and reports its own results against held-out clinical data — caveats included."
        primaryButtonText="Open workstation"
        primaryButtonHref="/dashboard"
        secondaryButtonText="Real diagnosis (live pipeline)"
        secondaryButtonHref="/login"
        ctaButtonText="Open workstation"
        ctaButtonHref="/dashboard"
        navLinks={[{ label: 'Two-eye visit (real)', href: '/visits/upload' }]}
        partners={[]}
      />
      <StatsWall />
      <HowItWorks />
      <WorkflowScrub />
      <TeamRoles />
      <CaseGallery />
      <ClosingCTA />
    </div>
  )
}
