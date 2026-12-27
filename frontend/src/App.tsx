import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Navbar from './components/Navbar'
import EventToast from './components/EventToast'
import Home from './pages/Home'
import Login from './pages/Login'
import Signup from './pages/Signup'
import LiveMatch from './pages/LiveMatch'
import Intelligence from './pages/Intelligence'
import Predict from './pages/Predict'
import Community from './pages/Community'

export default function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-navy-950">
        <Navbar />
        <EventToast />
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
