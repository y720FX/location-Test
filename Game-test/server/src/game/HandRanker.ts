import { Card, Rank } from './CardEngine'

// 牌型等级（越大越强）
export enum HandRank {
  HIGH_CARD = 1,   // 高牌
  PAIR = 2,        // 对子
  STRAIGHT = 3,    // 顺子
  FLUSH = 4,       // 同花
  STRAIGHT_FLUSH = 5, // 同花顺
  LEOPARD = 6,     // 豹子（三条）
}

export const HAND_NAMES: Record<HandRank, string> = {
  [HandRank.HIGH_CARD]: '高牌',
  [HandRank.PAIR]: '对子',
  [HandRank.STRAIGHT]: '顺子',
  [HandRank.FLUSH]: '同花',
  [HandRank.STRAIGHT_FLUSH]: '同花顺',
  [HandRank.LEOPARD]: '豹子',
}

// 点数数值映射（A最大）
const RANK_VALUE: Record<Rank, number> = {
  '2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '7': 7, '8': 8,
  '9': 9, 'T': 10, 'J': 11, 'Q': 12, 'K': 13, 'A': 14,
}

export interface HandResult {
  rank: HandRank
  name: string
  // 比较用的数值数组，从高到低排列
  values: number[]
}

function rankValues(cards: Card[]): number[] {
  return cards.map(c => RANK_VALUE[c.rank]).sort((a, b) => b - a)
}

function isFlush(cards: Card[]): boolean {
  return cards.every(c => c.suit === cards[0].suit)
}

function isStraight(cards: Card[]): boolean {
  const vals = [...new Set(cards.map(c => RANK_VALUE[c.rank]))].sort((a, b) => a - b)
  if (vals.length !== 3) return false
  // 普通顺子
  if (vals[2] - vals[0] === 2) return true
  // A-2-3 特殊最小顺子
  if (vals[0] === 2 && vals[1] === 3 && vals[2] === 14) return true
  return false
}

// A-2-3 顺子比较时最高牌视为3（即最小顺子）
function straightHighValue(cards: Card[]): number[] {
  const vals = cards.map(c => RANK_VALUE[c.rank]).sort((a, b) => a - b)
  // A-2-3 情况：返回 [3, 2, 1] 表示最小
  if (vals[0] === 2 && vals[1] === 3 && vals[2] === 14) return [3, 2, 1]
  return vals.sort((a, b) => b - a)
}

function isPair(cards: Card[]): boolean {
  const counts = countRanks(cards)
  return Object.values(counts).includes(2)
}

function isLeopard(cards: Card[]): boolean {
  return cards[0].rank === cards[1].rank && cards[1].rank === cards[2].rank
}

function countRanks(cards: Card[]): Record<string, number> {
  const counts: Record<string, number> = {}
  for (const c of cards) {
    counts[c.rank] = (counts[c.rank] || 0) + 1
  }
  return counts
}

export function evaluateHand(cards: Card[]): HandResult {
  const flush = isFlush(cards)
  const straight = isStraight(cards)

  if (isLeopard(cards)) {
    return { rank: HandRank.LEOPARD, name: HAND_NAMES[HandRank.LEOPARD], values: rankValues(cards) }
  }
  if (flush && straight) {
    return { rank: HandRank.STRAIGHT_FLUSH, name: HAND_NAMES[HandRank.STRAIGHT_FLUSH], values: straightHighValue(cards) }
  }
  if (flush) {
    return { rank: HandRank.FLUSH, name: HAND_NAMES[HandRank.FLUSH], values: rankValues(cards) }
  }
  if (straight) {
    return { rank: HandRank.STRAIGHT, name: HAND_NAMES[HandRank.STRAIGHT], values: straightHighValue(cards) }
  }
  if (isPair(cards)) {
    const counts = countRanks(cards)
    // 对子牌放前面，单张放后
    const pairRank = Object.entries(counts).find(([, v]) => v === 2)![0] as Rank
    const kickerRank = Object.entries(counts).find(([, v]) => v === 1)![0] as Rank
    return {
      rank: HandRank.PAIR,
      name: HAND_NAMES[HandRank.PAIR],
      values: [RANK_VALUE[pairRank], RANK_VALUE[kickerRank]],
    }
  }
  // 高牌
  return { rank: HandRank.HIGH_CARD, name: HAND_NAMES[HandRank.HIGH_CARD], values: rankValues(cards) }
}

// 比较两手牌，返回正数=a赢，负数=b赢，0=平局
export function compareHands(a: HandResult, b: HandResult): number {
  if (a.rank !== b.rank) return a.rank - b.rank
  // 同牌型逐位比较
  for (let i = 0; i < Math.max(a.values.length, b.values.length); i++) {
    const av = a.values[i] ?? 0
    const bv = b.values[i] ?? 0
    if (av !== bv) return av - bv
  }
  return 0
}
