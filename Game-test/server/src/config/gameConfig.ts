export interface RoomTypeConfig {
  type: number       // 底注金额（1 / 2 / 5）
  label: string      // 显示名称
  minBuyIn: number   // 最低带入
  maxBuyIn: number   // 最高带入
  minBet: number     // 每次最小下注
  maxRaise: number   // 最大加注上限
  maxPlayers: number // 最大玩家数
}

// 默认配置，可被数据库中的配置覆盖
export const DEFAULT_ROOM_CONFIGS: RoomTypeConfig[] = [
  {
    type: 1,
    label: '小场',
    minBuyIn: 20,
    maxBuyIn: 200,
    minBet: 1,
    maxRaise: 30,
    maxPlayers: 6,
  },
  {
    type: 2,
    label: '中场',
    minBuyIn: 40,
    maxBuyIn: 400,
    minBet: 2,
    maxRaise: 60,
    maxPlayers: 6,
  },
  {
    type: 5,
    label: '大场',
    minBuyIn: 100,
    maxBuyIn: 1000,
    minBet: 5,
    maxRaise: 150,
    maxPlayers: 6,
  },
]

export const GAME_CONSTANTS = {
  TURN_TIMEOUT: 30,       // 操作超时秒数
  RECONNECT_TIMEOUT: 30,  // 断线重连超时秒数
  SETTLE_DELAY: 4000,     // 结算展示时长（毫秒）
  READY_TIMEOUT: 60,      // 准备超时秒数
}
