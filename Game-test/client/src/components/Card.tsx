import { CardData } from '../store/gameStore'
import { formatCard } from '../utils/cardUtils'

interface CardProps {
  card?: CardData
  faceDown?: boolean
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

const SIZE_CLASS = {
  sm: 'w-8 h-12 text-xs',
  md: 'w-12 h-18 text-sm',
  lg: 'w-16 h-24 text-base',
}

export default function Card({ card, faceDown = false, size = 'md', className = '' }: CardProps) {
  if (faceDown || !card) {
    return (
      <div className={`${SIZE_CLASS[size]} rounded-lg border-2 border-card-border bg-blue-900
                       flex items-center justify-center shadow-card ${className}`}
        style={{ background: 'repeating-linear-gradient(45deg, #1a2f6b, #1a2f6b 3px, #1e3580 3px, #1e3580 8px)' }}
      >
        <span className="text-white/20 text-lg">🂠</span>
      </div>
    )
  }

  const { symbol, rank, color } = formatCard(card)

  return (
    <div className={`${SIZE_CLASS[size]} card-face rounded-lg flex flex-col p-0.5 ${className}`}>
      <div className={`text-left leading-none font-bold ${color}`}>
        <div>{rank}</div>
        <div className="text-xs">{symbol}</div>
      </div>
      <div className={`flex-1 flex items-center justify-center text-xl ${color}`}>
        {symbol}
      </div>
      <div className={`text-right leading-none font-bold rotate-180 ${color}`}>
        <div>{rank}</div>
        <div className="text-xs">{symbol}</div>
      </div>
    </div>
  )
}
