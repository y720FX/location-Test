import { useEffect, useState } from 'react'

interface TimerProps {
  seconds: number
  onTimeout?: () => void
  active: boolean
}

export default function Timer({ seconds, onTimeout, active }: TimerProps) {
  const [remaining, setRemaining] = useState(seconds)

  useEffect(() => {
    if (!active) { setRemaining(seconds); return }
    setRemaining(seconds)
    const t = setInterval(() => {
      setRemaining(prev => {
        if (prev <= 1) { clearInterval(t); onTimeout?.(); return 0 }
        return prev - 1
      })
    }, 1000)
    return () => clearInterval(t)
  }, [active, seconds])

  if (!active) return null

  const pct = (remaining / seconds) * 100
  const color = remaining > 15 ? '#22c55e' : remaining > 8 ? '#f59e0b' : '#ef4444'

  return (
    <div className="flex items-center gap-2">
      <div className="relative w-10 h-10">
        <svg className="w-10 h-10 -rotate-90" viewBox="0 0 36 36">
          <circle cx="18" cy="18" r="15" fill="none" stroke="#ffffff20" strokeWidth="3" />
          <circle
            cx="18" cy="18" r="15" fill="none"
            stroke={color} strokeWidth="3"
            strokeDasharray={`${pct * 0.942} 94.2`}
            strokeLinecap="round"
            style={{ transition: 'stroke-dasharray 1s linear' }}
          />
        </svg>
        <span className="absolute inset-0 flex items-center justify-center text-xs font-bold" style={{ color }}>
          {remaining}
        </span>
      </div>
    </div>
  )
}
