import { Request, Response, NextFunction } from 'express'
import jwt from 'jsonwebtoken'

export interface AuthRequest extends Request {
  userId?: string
  role?: string
}

export const authMiddleware = (req: AuthRequest, res: Response, next: NextFunction) => {
  const token = req.headers.authorization?.split(' ')[1]
  if (!token) {
    res.status(401).json({ message: '未登录，请先登录' })
    return
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET!) as { userId: string; role: string }
    req.userId = payload.userId
    req.role = payload.role
    next()
  } catch {
    res.status(401).json({ message: 'Token 无效或已过期' })
  }
}

export const adminMiddleware = (req: AuthRequest, res: Response, next: NextFunction) => {
  if (req.role !== 'admin') {
    res.status(403).json({ message: '权限不足，需要管理员身份' })
    return
  }
  next()
}
