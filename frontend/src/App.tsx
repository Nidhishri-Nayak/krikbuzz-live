import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Navbar from './components/Navbar'
import LiveTicker from './components/LiveTicker'
import EventToast from './components/EventToast'
import Home from './pages/Home'
import Login from './pages/Login'
import Signup from './pages/Signup'
import LiveMatch from './pages/LiveMatch'
import Intelligence from './pages/Intelligence'
import Predict from './pages/Predict'
import Community from './pages/Community'
import { useMatchStore } from './store/matchStore'
import { useWebSocket } from './hooks/useWebSocket'

// Global WebSocket for the ticker (always connected to demo match)
function GlobalWS() {
  useWebSocket({ matchId: 'demo' })
  return null
}

export default function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-navy-950">
        <Navbar />
        <LiveTicker />
        <EventToast />
        <GlobalWS />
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
      </div>
    </BrowserRouter>
  )
}
