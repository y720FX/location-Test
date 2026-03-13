import { Router, Request, Response } from 'express'
import { authMiddleware, adminMiddleware, AuthRequest } from '../middleware/auth'
import { User } from '../models/User'
import { RoomConfig } from '../models/RoomConfig'
import { GameRecord } from '../models/GameRecord'
import { getAllRooms } from '../game/GameRoom'

const router = Router()
router.use(authMiddleware)
router.use(adminMiddleware)

// GET /api/admin/users — 获取所有用户列表
router.get('/users', async (req: Request, res: Response) => {
  const page = parseInt(req.query.page as string) || 1
  const limit = 20
  const keyword = req.query.keyword as string

  const query = keyword ? { username: { $regex: keyword, $options: 'i' } } : {}
  const users = await User.find(query).select('-password').sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit)
  const total = await User.countDocuments(query)
  res.json({ users, total, page, pages: Math.ceil(total / limit) })
})

// POST /api/admin/users — 管理员创建账号
router.post('/users', async (req: Request, res: Response) => {
  const { username, password, initialBalance = 0 } = req.body
  if (!username || !password) {
    res.status(400).json({ message: '用户名和密码不能为空' })
    return
  }
  const exists = await User.findOne({ username })
  if (exists) {
    res.status(409).json({ message: '用户名已存在' })
    return
  }
  const user = new User({ username, password, balance: initialBalance })
  await user.save()
  res.status(201).json({ id: user._id, username: user.username, balance: user.balance })
})

// PUT /api/admin/users/:id — 修改用户（重置密码、禁用、充值）
router.put('/users/:id', async (req: Request, res: Response) => {
  const { password, isActive, balanceDelta } = req.body
  const update: Record<string, unknown> = {}
  if (typeof isActive === 'boolean') update.isActive = isActive

  const user = await User.findById(req.params.id)
  if (!user) {
    res.status(404).json({ message: '用户不存在' })
    return
  }

  if (password) {
    user.password = password  // pre-save 会自动加密
    await user.save()
  }
  if (typeof balanceDelta === 'number' && balanceDelta !== 0) {
    user.balance = Math.max(0, user.balance + balanceDelta)
    await user.save()
  }
  if (Object.keys(update).length > 0) {
    await User.findByIdAndUpdate(req.params.id, update)
  }

  const updated = await User.findById(req.params.id).select('-password')
  res.json(updated)
})

// GET /api/admin/room-configs — 获取所有场次配置
router.get('/room-configs', async (_req: Request, res: Response) => {
  const configs = await RoomConfig.find().sort({ type: 1 })
  res.json(configs)
})

// PUT /api/admin/room-configs/:type — 编辑场次配置
router.put('/room-configs/:type', async (req: Request, res: Response) => {
  const type = parseInt(req.params.type)
  const { label, minBuyIn, maxBuyIn, minBet, maxRaise, maxPlayers, isEnabled } = req.body
  const config = await RoomConfig.findOneAndUpdate(
    { type },
    { label, minBuyIn, maxBuyIn, minBet, maxRaise, maxPlayers, isEnabled },
    { new: true, runValidators: true }
  )
  if (!config) {
    res.status(404).json({ message: '场次配置不存在' })
    return
  }
  res.json(config)
})

// GET /api/admin/records — 所有战绩
router.get('/records', async (req: Request, res: Response) => {
  const page = parseInt(req.query.page as string) || 1
  const limit = 20
  const records = await GameRecord.find().sort({ endAt: -1 }).skip((page - 1) * limit).limit(limit)
  const total = await GameRecord.countDocuments()
  res.json({ records, total, page, pages: Math.ceil(total / limit) })
})

// GET /api/admin/online — 在线房间监控
router.get('/online', (_req: Request, res: Response) => {
  const rooms = getAllRooms().map(r => ({
    roomId: r.roomId,
    type: r.config.type,
    label: r.config.label,
    status: r.status,
    playerCount: r.seats.length,
    pot: r.pot,
  }))
  res.json({ rooms, total: rooms.length })
})

export default router
