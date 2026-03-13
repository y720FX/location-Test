import { CardData } from '../store/gameStore'

export const SUIT_SYMBOL: Record<string, string> = {
  S: '♠', H: '♥', D: '♦', C: '♣',
}

export const SUIT_COLOR: Record<string, string> = {
  S: 'text-gray-900', H: 'text-red-600', D: 'text-red-600', C: 'text-gray-900',
}

export const RANK_DISPLAY: Record<string, string> = {
  T: '10', J: 'J', Q: 'Q', K: 'K', A: 'A',
  '2': '2', '3': '3', '4': '4', '5': '5',
  '6': '6', '7': '7', '8': '8', '9': '9',
}

export function formatCard(card: CardData): { symbol: string; rank: string; color: string } {
  return {
    symbol: SUIT_SYMBOL[card.suit] ?? card.suit,
    rank: RANK_DISPLAY[card.rank] ?? card.rank,
    color: SUIT_COLOR[card.suit] ?? 'text-gray-900',
  }
}

export function formatAmount(n: number): string {
  return n >= 0 ? `+${n.toFixed(2)}` : `${n.toFixed(2)}`
}
