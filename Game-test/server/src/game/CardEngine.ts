import crypto from 'crypto'

// 花色：S=黑桃 H=红心 D=方块 C=梅花
export type Suit = 'S' | 'H' | 'D' | 'C'
// 点数：2-9, T=10, J=J, Q=Q, K=K, A=A
export type Rank = '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | 'T' | 'J' | 'Q' | 'K' | 'A'

export interface Card {
  suit: Suit
  rank: Rank
  code: string  // 如 'SA' = 黑桃A
}

const SUITS: Suit[] = ['S', 'H', 'D', 'C']
const RANKS: Rank[] = ['2', '3', '4', '5', '6', '7', '8', '9', 'T', 'J', 'Q', 'K', 'A']

// 生成完整52张牌的牌堆
function buildDeck(): Card[] {
  const deck: Card[] = []
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      deck.push({ suit, rank, code: suit + rank })
    }
  }
  return deck
}

// 使用加密随机数洗牌（Fisher-Yates）
export function shuffleDeck(): Card[] {
  const deck = buildDeck()
  for (let i = deck.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1)
    ;[deck[i], deck[j]] = [deck[j], deck[i]]
  }
  return deck
}

// 从牌堆顶部发 n 张牌
export function dealCards(deck: Card[], n: number): { cards: Card[]; remaining: Card[] } {
  return {
    cards: deck.slice(0, n),
    remaining: deck.slice(n),
  }
}
