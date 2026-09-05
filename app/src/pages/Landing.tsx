import { Eye } from 'lucide-react'
import ResponsiveHeroBanner from '../components/ui/responsive-hero-banner'

export default function Landing() {
  return (
    <ResponsiveHeroBanner
      logo={
        <span className="flex items-center gap-2 text-lg font-semibold tracking-tight text-white">
          <span className="grid h-8 w-8 place-items-center rounded-md bg-white/10 ring-1 ring-white/20">
            <Eye className="h-4 w-4" />
          </span>
          Retinex
        </span>
      }
      badgeLabel="Prototype"
      badgeText="AI-assisted diabetic retinopathy screening"
      title="Retinex"
      titleLine2="Every retina, read in seconds"
      description="Upload a fundus image — Retinex returns an ICDR severity grade, a 3D lesion map, and a draft report."
      primaryButtonText="Open workstation"
      primaryButtonHref="/dashboard"
      secondaryButtonText="See a diagnostic review"
      secondaryButtonHref="/scans/s-1042"
      ctaButtonText="Open workstation"
      ctaButtonHref="/dashboard"
      navLinks={[]}
      partners={[]}
    />
  )
}
