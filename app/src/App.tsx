import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import Landing from './pages/Landing'
import Dashboard from './pages/Dashboard'
import Login from './pages/Login'
import RealVisitViewer from './pages/RealVisitViewer'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/login" element={<Login />} />
        {/* The old standalone two-eye upload page is gone (uploads now
            only happen through Dashboard's own combined patient + image
            form) -- redirect it the same way /real-upload falls through
            to the catch-all below, rather than letting it match
            /visits/:visitId with a literal visitId of "upload" and show
            a "Visit not found" page. Must come before the :visitId
            route in source order since React Router only ranks by
            specificity among routes at the same nesting depth that were
            registered in the same <Routes>; explicit ordering here
            keeps this correct regardless. */}
        <Route path="/visits/upload" element={<Navigate to="/" replace />} />
        {/* Not linked from anywhere except a Review Queue row -- uploads
            now only happen through Dashboard's own combined patient +
            image form. */}
        <Route path="/visits/:visitId" element={<RealVisitViewer />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
