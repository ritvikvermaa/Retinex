import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import Landing from './pages/Landing'
import Dashboard from './pages/Dashboard'
import DiagnosticViewer from './pages/DiagnosticViewer'
import Login from './pages/Login'
import RealUpload from './pages/RealUpload'
import RealVisitUpload from './pages/RealVisitUpload'
import RealVisitViewer from './pages/RealVisitViewer'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/scans/:id" element={<DiagnosticViewer />} />
        <Route path="/login" element={<Login />} />
        <Route path="/real-upload" element={<RealUpload />} />
        <Route path="/visits/upload" element={<RealVisitUpload />} />
        <Route path="/visits/:visitId" element={<RealVisitViewer />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
