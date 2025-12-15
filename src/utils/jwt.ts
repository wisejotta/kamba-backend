import jwt from 'jsonwebtoken'

const accessSecret = process.env.JWT_ACCESS_SECRET!
const refreshSecret = process.env.JWT_REFRESH_SECRET!

export function signAccessToken(payload: object, ttlMinutes: number) {
  return jwt.sign(payload, accessSecret, { expiresIn: `${ttlMinutes}m` })
}

export function signRefreshToken(payload: object, ttlDays: number) {
  return jwt.sign(payload, refreshSecret, { expiresIn: `${ttlDays}d` })
}

export function verifyAccessToken(token: string) {
  return jwt.verify(token, accessSecret) as any
}

export function verifyRefreshToken(token: string) {
  return jwt.verify(token, refreshSecret) as any
}
