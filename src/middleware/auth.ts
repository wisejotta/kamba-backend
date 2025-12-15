import { Request, Response, NextFunction } from 'express'
import { verifyAccessToken } from '../utils/jwt.js'

export type AuthedRequest = Request & { user?: { id: string; role: string } }

export function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const header = req.header('Authorization')
  if (!header?.startsWith('Bearer ')) return res.status(401).json({ error: 'Missing token' })

  const token = header.slice('Bearer '.length)
  try {
    const decoded = verifyAccessToken(token)
    req.user = { id: decoded.sub, role: decoded.role }
    next()
  } catch {
    return res.status(401).json({ error: 'Invalid token' })
  }
}

export function requireRole(...roles: string[]) {
  return (req: AuthedRequest, res: Response, next: NextFunction) => {
    if (!req.user) return res.status(401).json({ error: 'Missing auth' })
    if (!roles.includes(req.user.role)) return res.status(403).json({ error: 'Forbidden' })
    next()
  }
}
