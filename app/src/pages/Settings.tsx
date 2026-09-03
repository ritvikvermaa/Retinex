import { CheckCircle2, Circle, Database, Server, Palette, Users, ShieldCheck } from 'lucide-react'
import AppShell from '../components/layout/AppShell'
import { USING_MOCKS, API_BASE } from '../api/client'
import { users, patients, scans, aiResults } from '../data/mockDb'

const SERVICES = [
  { name: 'Inference API', detail: 'retinex-cnn v3.2.1 · EfficientNet-B4', up: true },
  { name: 'Image store (S3)', detail: 'procedural — no object storage in prototype', up: true },
  { name: 'PostgreSQL', detail: USING_MOCKS ? 'mocked in-browser' : API_BASE, up: true },
  { name: 'PDF report worker', detail: 'client-side print pipeline', up: true },
]

const ENDPOINTS = [
  'POST   /api/auth/login',
  'GET    /api/patients',
  'GET    /api/patients/:id',
  'POST   /api/scans/upload',
  'POST   /api/scans/:id/analyze',
  'GET    /api/scans/:id/result',
  'GET    /api/scans/queue',
  'POST   /api/reports/generate',
]

export default function Settings() {
  return (
    <AppShell title="Settings">
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="panel p-4">
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            <Server className="h-4 w-4 text-primary" /> Service status
          </h2>
          <ul className="mt-3 space-y-2">
            {SERVICES.map((s) => (
              <li key={s.name} className="flex items-start gap-2 text-sm">
                {s.up ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 text-success" />
                ) : (
                  <Circle className="mt-0.5 h-4 w-4 text-danger" />
                )}
                <div>
                  <p className="font-medium">{s.name}</p>
                  <p className="text-xs text-muted">{s.detail}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="panel p-4">
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            <Database className="h-4 w-4 text-primary" /> Prototype dataset
          </h2>
          <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">
            <Stat k="Users" v={users.length} />
            <Stat k="Patients" v={patients.length} />
            <Stat k="Scans" v={scans.length} />
            <Stat k="AI results" v={aiResults.length} />
          </dl>
          <p className="mt-3 text-xs text-muted">
            All records are synthetic and generated in <code className="rounded bg-surface-2 px-1">src/data/mockDb.ts</code>.
            Set <code className="rounded bg-surface-2 px-1">VITE_API_BASE</code> to point the same UI at a real backend.
          </p>
        </section>

        <section className="panel p-4">
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            <Palette className="h-4 w-4 text-primary" /> Appearance
          </h2>
          <p className="mt-3 text-sm text-muted">
            Clinical Swiss theme · light mode only. Per <code className="rounded bg-surface-2 px-1">DESIGN_SYSTEM.md</code>,
            the workstation ships a single high-contrast light palette (navy <span className="font-mono">#0F3D6E</span>,
            off-white canvas). No dark mode or theme toggle.
          </p>
          <div className="mt-3 flex gap-2">
            {['#0F3D6E', '#2C8C74', '#E68A00', '#C92A2A', '#F8F9FA'].map((c) => (
              <span key={c} className="h-8 w-8 rounded-md border border-border" style={{ background: c }} title={c} />
            ))}
          </div>
        </section>

        <section className="panel p-4">
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            <Users className="h-4 w-4 text-primary" /> Clinic staff
          </h2>
          <ul className="mt-3 divide-y divide-border text-sm">
            {users.map((u) => (
              <li key={u.id} className="flex items-center justify-between py-2">
                <div>
                  <p className="font-medium">{u.name}</p>
                  <p className="text-xs text-muted">{u.email}</p>
                </div>
                <span className="chip">{u.role[0] + u.role.slice(1).toLowerCase()}</span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-muted">Add / remove staff is an admin-only action (not wired in this prototype).</p>
        </section>

        <section className="panel p-4 lg:col-span-2">
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            <ShieldCheck className="h-4 w-4 text-primary" /> API contract
          </h2>
          <p className="mt-2 text-xs text-muted">
            The mock client in <code className="rounded bg-surface-2 px-1">src/api/client.ts</code> implements one
            function per documented route:
          </p>
          <pre className="mt-2 overflow-x-auto rounded-md bg-surface-2 p-3 font-mono text-[11px] leading-relaxed text-muted">
            {ENDPOINTS.join('\n')}
          </pre>
        </section>
      </div>
    </AppShell>
  )
}

function Stat({ k, v }: { k: string; v: number }) {
  return (
    <div className="rounded-md border border-border bg-surface-2 p-2">
      <p className="stat-label">{k}</p>
      <p className="font-mono text-lg font-semibold">{v}</p>
    </div>
  )
}
