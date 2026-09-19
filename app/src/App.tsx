import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { useEffect } from 'react'
import { createSmoothScroll } from './lib/scroll'
import Landing from './pages/Landing'
import Dashboard from './pages/Dashboard'
import DiagnosticViewer from './pages/DiagnosticViewer'

export default function App() {
  useEffect(() => createSmoothScroll(), [])

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/scans/:id" element={<DiagnosticViewer />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
