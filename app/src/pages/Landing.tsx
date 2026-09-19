import ResponsiveHeroBanner from '../components/ui/responsive-hero-banner'
import retinexIcon from '../assets/retinex-icon.png'

export default function Landing() {
  return (
    <ResponsiveHeroBanner
      logo={
        <span className="flex items-center gap-2 text-lg font-semibold tracking-tight text-white">
          <img src={retinexIcon} alt="" className="h-8 w-8" />
          Retinex
        </span>
      }
      badgeText="AI-assisted diabetic retinopathy screening"
      title="Retinex"
      titleLine2="Every retina, read in seconds"
      description="Upload a fundus image — Retinex returns an ICDR severity grade, a 3D lesion map, and a draft report."
      primaryButtonText="Open workstation"
      primaryButtonHref="/dashboard"
      secondaryButtonText=""
      ctaButtonText="Open workstation"
      ctaButtonHref="/dashboard"
      navLinks={[]}
      partners={[]}
    />
  )
}
