import { Request, Response, NextFunction } from 'express'
import { verifyAccessToken } from '../utils/jwt.js'

export type AuthedRequest = Request & {
  user?: { id: string; role: string }
}

export function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization
  if (!header?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Missing token' })
  }

  try {
    const decoded = verifyAccessToken(header.slice(7))
    req.user = { id: decoded.sub, role: decoded.role }
    next()
  } catch {
    res.status(401).json({ error: 'Invalid token' })
  }
}
