import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import ErrorBoundary from './components/ErrorBoundary'
import Navbar from './components/Navbar'
import EventToast from './components/EventToast'
import Home from './pages/Home'
import Login from './pages/Login'
import Signup from './pages/Signup'
import LiveMatch from './pages/LiveMatch'
import Intelligence from './pages/Intelligence'
import Predict from './pages/Predict'
import Community from './pages/Community'

// Keyed by path, so a crashed page resets when you click to another one
function Pages() {
  const { pathname } = useLocation()
  return (
    <ErrorBoundary key={pathname}>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/match/:matchId" element={<LiveMatch />} />
        <Route path="/match/:matchId/intelligence" element={<Intelligence />} />
        <Route path="/match/:matchId/predict" element={<Predict />} />
        <Route path="/match/:matchId/community" element={<Community />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </ErrorBoundary>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-navy-950">
        <Navbar />
        <EventToast />
        <Pages />
      </div>
    </BrowserRouter>
  )
}
