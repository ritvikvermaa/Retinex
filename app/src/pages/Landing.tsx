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
      badgeText=""
      title="Clarity in every scan."
      titleLine2="Confidence in every diagnosis."
      description="Retinex is an advanced clinical tool that analyzes fundus images in seconds. It delivers an immediate ICDR severity grade, an interactive 3D lesion map, and comprehensive diagnostic reports to streamline your clinical workflow."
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
