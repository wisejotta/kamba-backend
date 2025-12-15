import jwt from 'jsonwebtoken'

export function signAccessToken(payload: object, ttlMinutes: number) {
  return jwt.sign(payload, process.env.JWT_ACCESS_SECRET!, {
    expiresIn: `${ttlMinutes}m`
  })
}

export function signRefreshToken(payload: object, ttlDays: number) {
  return jwt.sign(payload, process.env.JWT_REFRESH_SECRET!, {
    expiresIn: `${ttlDays}d`
  })
}

export function verifyAccessToken(token: string) {
  return jwt.verify(token, process.env.JWT_ACCESS_SECRET!) as any
}

export function verifyRefreshToken(token: string) {
  return jwt.verify(token, process.env.JWT_REFRESH_SECRET!) as any
}
