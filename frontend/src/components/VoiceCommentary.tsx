import { useEffect, useRef, useState } from 'react'
import { Volume2, VolumeX } from 'lucide-react'
import { useMatchStore } from '../store/matchStore'

export default function VoiceCommentary() {
  const [enabled, setEnabled] = useState(false)
  const [supported, setSupported] = useState(true)
  const lastSeqRef = useRef(0)
  const { balls } = useMatchStore()

  useEffect(() => {
    if (!window.speechSynthesis) {
      setSupported(false)
    }
  }, [])

  useEffect(() => {
    if (!enabled || !supported || balls.length === 0) return
    const latest = balls[0]
    if (!latest || latest.seq <= lastSeqRef.current) return
    lastSeqRef.current = latest.seq

    const text = latest.commentary || buildText(latest)
    const utter = new SpeechSynthesisUtterance(text)
    utter.rate = 1.1
    utter.pitch = 1.0
    utter.volume = 0.9

    // Pick a voice if available
    const voices = window.speechSynthesis.getVoices()
    const preferred = voices.find(v => v.lang === 'en-IN') ||
                      voices.find(v => v.lang.startsWith('en'))
    if (preferred) utter.voice = preferred

    window.speechSynthesis.cancel()
    window.speechSynthesis.speak(utter)
  }, [balls, enabled])

  const buildText = (ball: any) => {
    if (ball.is_wicket) return `Wicket! ${ball.dismissed_batsman} is out!`
    if (ball.is_six) return `Six! Massive hit by ${ball.batsman}!`
    if (ball.is_boundary) return `Four! Beautiful shot!`
    if (ball.extra_type === 'wide') return `Wide ball!`
    if (ball.extra_type === 'noball') return `No ball!`
    return `${ball.total_runs} run${ball.total_runs !== 1 ? 's' : ''}.`
  }

  if (!supported) return null

  return (
    <button
      onClick={() => setEnabled(!enabled)}
      title={enabled ? 'Turn off voice commentary' : 'Turn on voice commentary'}
      className={`flex items-center gap-2 px-4 py-2 rounded-xl border text-sm font-medium transition-all ${
        enabled
          ? 'bg-neon-green/20 border-neon-green text-neon-green'
          : 'bg-white/5 border-white/10 text-white/50 hover:border-white/30'
      }`}
    >
      {enabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
      {enabled ? 'Voice On' : 'Voice Off'}
    </button>
  )
}
