import { Router, Response } from 'express'
import { authMiddleware, AuthRequest } from '../middleware/auth'
import { User } from '../models/User'
import { GameRecord } from '../models/GameRecord'

const router = Router()
router.use(authMiddleware)

// GET /api/user/me — 获取当前用户信息
router.get('/me', async (req: AuthRequest, res: Response) => {
  const user = await User.findById(req.userId).select('-password')
  if (!user) {
    res.status(404).json({ message: '用户不存在' })
    return
  }
  res.json(user)
})

// PUT /api/user/profile — 修改昵称/头像
router.put('/profile', async (req: AuthRequest, res: Response) => {
  const { avatar } = req.body
  const user = await User.findByIdAndUpdate(req.userId, { avatar }, { new: true }).select('-password')
  res.json(user)
})

// GET /api/user/records — 我的战绩
router.get('/records', async (req: AuthRequest, res: Response) => {
  const page = parseInt(req.query.page as string) || 1
  const limit = 20
  const records = await GameRecord.find({ 'players.userId': req.userId })
    .sort({ endAt: -1 })
    .skip((page - 1) * limit)
    .limit(limit)
  const total = await GameRecord.countDocuments({ 'players.userId': req.userId })
  res.json({ records, total, page, pages: Math.ceil(total / limit) })
})

export default router
