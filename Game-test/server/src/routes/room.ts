import { Router, Request, Response } from 'express'
import { authMiddleware, AuthRequest } from '../middleware/auth'
import { RoomConfig } from '../models/RoomConfig'
import { getRoomsByType, createRoom, getRoomPublicState } from '../game/GameRoom'

const router = Router()
router.use(authMiddleware)

// GET /api/rooms?type=1  — 获取某场次的房间列表
router.get('/', async (req: Request, res: Response) => {
  const type = parseInt(req.query.type as string)
  if (![1, 2, 5].includes(type)) {
    res.status(400).json({ message: '无效的场次类型' })
    return
  }
  const config = await RoomConfig.findOne({ type, isEnabled: true })
  if (!config) {
    res.status(404).json({ message: '该场次已关闭' })
    return
  }
  const rooms = getRoomsByType(type).map(getRoomPublicState)
  res.json({ rooms, config })
})

// POST /api/rooms — 创建房间
router.post('/', async (req: AuthRequest, res: Response) => {
  const { type } = req.body
  if (![1, 2, 5].includes(type)) {
    res.status(400).json({ message: '无效的场次类型' })
    return
  }
  const config = await RoomConfig.findOne({ type, isEnabled: true })
  if (!config) {
    res.status(404).json({ message: '该场次已关闭' })
    return
  }
  const room = createRoom({
    type: config.type,
    label: config.label,
    minBuyIn: config.minBuyIn,
    maxBuyIn: config.maxBuyIn,
    minBet: config.minBet,
    maxRaise: config.maxRaise,
    maxPlayers: config.maxPlayers,
  })
  res.status(201).json(getRoomPublicState(room))
})

export default router
