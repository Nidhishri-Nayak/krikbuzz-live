import { useEffect, useRef, useState } from 'react'
import { Volume2, VolumeX } from 'lucide-react'
import { useMatchStore } from '../store/matchStore'

export default function VoiceCommentary() {
  const [enabled, setEnabled] = useState(false)
  const initializedRef = useRef(false)
  const lastSeqRef = useRef(0)
  const { balls } = useMatchStore()

  useEffect(() => {
    if (balls.length === 0) return

    // Skip all historical balls on first load
    if (!initializedRef.current) {
      initializedRef.current = true
      lastSeqRef.current = balls[0]?.seq ?? 0
      return
    }

    if (!enabled) return
    const ball = balls[0]
    if (!ball || ball.seq <= lastSeqRef.current) return
    lastSeqRef.current = ball.seq

    // Use actual commentary if available, otherwise build from data
    let text = ball.commentary
    if (!text || text.trim() === '') {
      if (ball.is_wicket) text = `Wicket! ${ball.dismissed_batsman || 'Batsman'} is ${ball.wicket_type || 'out'}!`
      else if (ball.is_six) text = `Six! What a shot from ${ball.batsman || 'the batsman'}!`
      else if (ball.is_boundary) text = `Four! Beautiful shot to the boundary!`
      else if (ball.extra_type === 'wd' || ball.extra_type === 'wide') text = `Wide ball!`
      else if (ball.extra_type === 'nb' || ball.extra_type === 'noball') text = `No ball!`
      else if (ball.total_runs === 0) text = `Dot ball.`
      else text = `${ball.total_runs} run${ball.total_runs !== 1 ? 's' : ''}.`
    }

    if (!window.speechSynthesis) return
    window.speechSynthesis.cancel()
    const utter = new SpeechSynthesisUtterance(text)
    utter.rate = 1.1
    utter.pitch = 1.0
    utter.volume = 1.0
    const voices = window.speechSynthesis.getVoices()
    const pref = voices.find(v => v.lang === 'en-IN') || voices.find(v => v.lang.startsWith('en'))
    if (pref) utter.voice = pref
    window.speechSynthesis.speak(utter)
  }, [balls[0]?.seq, enabled])

  if (!window.speechSynthesis) return null

  return (
    <button onClick={() => setEnabled(!enabled)}
      className={`flex items-center gap-2 px-4 py-2 rounded-xl border text-sm font-medium transition-all ${
        enabled
          ? 'bg-neon-green/20 border-neon-green text-neon-green'
          : 'bg-white/5 border-white/10 text-white/50 hover:border-white/30'
      }`}>
      {enabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
      {enabled ? 'Voice On' : 'Voice Off'}
    </button>
  )
}
