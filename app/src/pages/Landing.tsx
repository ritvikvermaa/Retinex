import { Link } from 'react-router-dom'
import { Eye, ScanEye, Boxes, ShieldCheck, Activity, ArrowRight } from 'lucide-react'

const FEATURES = [
  {
    icon: ScanEye,
    title: 'AI severity grading',
    body: 'Every fundus image is graded 0–4 on the ICDR scale with a calibrated confidence score in under 5 seconds.',
  },
  {
    icon: Boxes,
    title: '3D lesion localization',
    body: 'Grad-CAM findings are projected onto an anatomical 3D eye — see exactly where microaneurysms, hemorrhages and exudates sit on the retina.',
  },
  {
    icon: Activity,
    title: 'Priority triage queue',
    body: 'High-risk scans rise to the top of the review queue automatically so proliferative disease is never waiting behind routine screens.',
  },
  {
    icon: ShieldCheck,
    title: 'Human-in-the-loop',
    body: 'Clinicians agree or override each finding. Every decision is logged and feeds the next model revision.',
  },
]

export default function Landing() {
  return (
    <div className="min-h-screen bg-bg">
      <header className="mx-auto flex max-w-[1180px] items-center justify-between px-6 py-5">
        <div className="flex items-center gap-2">
          <span className="grid h-8 w-8 place-items-center rounded-md bg-primary text-primary-fg">
            <Eye className="h-4 w-4" />
          </span>
          <span className="text-lg font-semibold tracking-tight">Retinex</span>
        </div>
        <Link to="/dashboard" className="btn-primary">
          Open workstation <ArrowRight className="h-4 w-4" />
        </Link>
      </header>

      <section className="mx-auto max-w-[1180px] px-6 pb-16 pt-10 lg:pt-20">
        <p className="chip mb-5 border-primary/20 bg-primary/5 text-primary">Prototype · frontend only</p>
        <h1 className="max-w-3xl text-4xl font-bold leading-[1.1] tracking-tight text-fg lg:text-[52px]">
          AI-assisted diabetic retinopathy screening, from upload to signed report.
        </h1>
        <p className="mt-5 max-w-2xl text-base text-muted lg:text-lg">
          Retinex triages retinal fundus images so ophthalmologists spend their time on the eyes that
          need them. Upload OD/OS pairs, review the model's severity grade and lesion map on a 3D eye,
          and finalize a PDF report — all in one screen.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link to="/dashboard" className="btn-primary">
            Open workstation <ArrowRight className="h-4 w-4" />
          </Link>
          <Link to="/scans/s-1042" className="btn-ghost">
            See a diagnostic review
          </Link>
        </div>
      </section>

      <section className="border-y border-border bg-surface">
        <div className="mx-auto grid max-w-[1180px] gap-px bg-border px-0 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map(({ icon: Icon, title, body }) => (
            <div key={title} className="bg-surface p-6">
              <Icon className="h-5 w-5 text-primary" />
              <h3 className="mt-3 text-[15px] font-semibold">{title}</h3>
              <p className="mt-1.5 text-sm text-muted">{body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-[1180px] px-6 py-14">
        <div className="grid gap-6 lg:grid-cols-3">
          <Stat k="< 5s" v="AI inference per image" />
          <Stat k=">90% / >85%" v="target sensitivity / specificity" />
          <Stat k="ICDR 0–4" v="standard severity scale" />
        </div>
        <p className="mt-10 text-xs text-muted">
          Not a medical device. All patients, scans and predictions on this prototype are synthetic and
          generated locally.
        </p>
      </section>
    </div>
  )
}

function Stat({ k, v }: { k: string; v: string }) {
  return (
    <div className="panel p-5">
      <p className="font-mono text-2xl font-semibold text-primary">{k}</p>
      <p className="mt-1 text-sm text-muted">{v}</p>
    </div>
  )
}
