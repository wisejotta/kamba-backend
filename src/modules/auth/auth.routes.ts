import { Router } from 'express'
import { prisma } from '../../config/prisma.js'
import { hash, verifyHash, randomOtpCode } from '../../utils/crypto.js'
import { signAccessToken, signRefreshToken, verifyRefreshToken } from '../../utils/jwt.js'
import { requireAuth, AuthedRequest } from '../../middleware/auth.js'
import { asyncHandler } from '../../middleware/async-handler.js'
import { z } from 'zod'

const router = Router()

const accessTtl = Number(process.env.ACCESS_TOKEN_TTL_MIN || 15)
const refreshTtlDays = Number(process.env.REFRESH_TOKEN_TTL_DAYS || 30)
const otpTtlMin = Number(process.env.OTP_TTL_MIN || 10)
const otpDevMode = String(process.env.OTP_DEV_MODE || 'true') === 'true'

function parseBody<T>(schema: z.ZodSchema<T>, body: unknown) {
  const parsed = schema.safeParse(body)
  if (!parsed.success) {
    return {
      ok: false as const,
      error: parsed.error.flatten()
    }
  }

  return {
    ok: true as const,
    data: parsed.data
  }
}

/**
 * POST /api/auth/register-email
 * body: { email, password }
 */
router.post('/register-email', asyncHandler(async (req, res) => {
  const schema = z.object({
    email: z.string().email(),
    password: z.string().min(8)
  })
  const parsed = parseBody(schema, req.body)
  if (!parsed.ok) return res.status(400).json({ error: 'Invalid request body', details: parsed.error })
  const { email, password } = parsed.data

  const existing = await prisma.user.findFirst({ where: { email } })
  if (existing) return res.status(409).json({ error: 'Email already in use' })

  const user = await prisma.user.create({
    data: {
      email,
      passwordHash: await hash(password),
      role: 'CLIENT'
    }
  })

  return res.status(201).json({ id: user.id })
}))

/**
 * POST /api/auth/login-email
 * body: { email, password }
 */
router.post('/login-email', asyncHandler(async (req, res) => {
  const schema = z.object({
    email: z.string().email(),
    password: z.string().min(1)
  })
  const parsed = parseBody(schema, req.body)
  if (!parsed.ok) return res.status(400).json({ error: 'Invalid request body', details: parsed.error })
  const { email, password } = parsed.data

  const user = await prisma.user.findFirst({ where: { email } })
  if (!user || !user.passwordHash) return res.status(401).json({ error: 'Invalid credentials' })

  const ok = await verifyHash(password, user.passwordHash)
  if (!ok) return res.status(401).json({ error: 'Invalid credentials' })

  const access = signAccessToken({ role: user.role, sub: user.id }, accessTtl)
  const refresh = signRefreshToken({ role: user.role, sub: user.id }, refreshTtlDays)

  // store refresh token hashed
  await prisma.session.create({
    data: {
      userId: user.id,
      refreshHash: await hash(refresh),
      expiresAt: new Date(Date.now() + refreshTtlDays * 24 * 60 * 60 * 1000)
    }
  })

  return res.json({ access, refresh })
}))

/**
 * POST /api/auth/otp/request
 * body: { phone, purpose } purpose: "LOGIN" | "VERIFY" etc
 */
router.post('/otp/request', asyncHandler(async (req, res) => {
  const schema = z.object({
    phone: z.string().min(8),
    purpose: z.string().min(2)
  })
  const parsed = parseBody(schema, req.body)
  if (!parsed.ok) return res.status(400).json({ error: 'Invalid request body', details: parsed.error })
  const { phone, purpose } = parsed.data

  // Find or create user by phone (role defaults CLIENT)
  let user = await prisma.user.findFirst({ where: { phone } })
  if (!user) {
    user = await prisma.user.create({ data: { phone, role: 'CLIENT' } })
  }

  // Create OTP
  const code = randomOtpCode()
  const expiresAt = new Date(Date.now() + otpTtlMin * 60 * 1000)

  await prisma.otpCode.create({
    data: {
      userId: user.id,
      channel: 'PHONE',
      target: phone,
      codeHash: await hash(code),
      purpose,
      expiresAt
    }
  })

  // DEV MODE: return code so you can test end-to-end
  if (otpDevMode) return res.json({ ok: true, devOtp: code, expiresAt })

  // PROD: integrate SMS provider here
  return res.json({ ok: true, expiresAt })
}))

/**
 * POST /api/auth/otp/verify
 * body: { phone, code, purpose }
 */
router.post('/otp/verify', asyncHandler(async (req, res) => {
  const schema = z.object({
    phone: z.string().min(8),
    code: z.string().min(4),
    purpose: z.string().min(2)
  })
  const parsed = parseBody(schema, req.body)
  if (!parsed.ok) return res.status(400).json({ error: 'Invalid request body', details: parsed.error })
  const { phone, code, purpose } = parsed.data

  const user = await prisma.user.findFirst({ where: { phone } })
  if (!user) return res.status(404).json({ error: 'User not found' })

  const otp = await prisma.otpCode.findFirst({
    where: {
      userId: user.id,
      target: phone,
      purpose,
      usedAt: null,
      expiresAt: { gt: new Date() }
    },
    orderBy: { createdAt: 'desc' }
  })

  if (!otp) return res.status(400).json({ error: 'OTP expired or not found' })

  const ok = await verifyHash(code, otp.codeHash)
  if (!ok) return res.status(400).json({ error: 'Invalid OTP' })

  await prisma.otpCode.update({ where: { id: otp.id }, data: { usedAt: new Date() } })

  // mark phone verified
  if (!user.phoneVerifiedAt) {
    await prisma.user.update({ where: { id: user.id }, data: { phoneVerifiedAt: new Date() } })
  }

  // issue tokens
  const access = signAccessToken({ role: user.role, sub: user.id }, accessTtl)
  const refresh = signRefreshToken({ role: user.role, sub: user.id }, refreshTtlDays)

  await prisma.session.create({
    data: {
      userId: user.id,
      refreshHash: await hash(refresh),
      expiresAt: new Date(Date.now() + refreshTtlDays * 24 * 60 * 60 * 1000)
    }
  })

  return res.json({ access, refresh })
}))

/**
 * POST /api/auth/refresh
 * body: { refresh }
 */
router.post('/refresh', asyncHandler(async (req, res) => {
  const schema = z.object({ refresh: z.string().min(10) })
  const parsed = parseBody(schema, req.body)
  if (!parsed.ok) return res.status(400).json({ error: 'Invalid request body', details: parsed.error })
  const { refresh } = parsed.data

  let decoded: any
  try {
    decoded = verifyRefreshToken(refresh)
  } catch {
    return res.status(401).json({ error: 'Invalid refresh token' })
  }

  const userId = decoded.sub as string
  const user = await prisma.user.findUnique({ where: { id: userId } })
  if (!user) return res.status(401).json({ error: 'Invalid refresh token' })

  // find a non-revoked session whose hash matches this refresh token
  const sessions = await prisma.session.findMany({
    where: { userId, revokedAt: null, expiresAt: { gt: new Date() } },
    orderBy: { createdAt: 'desc' },
    take: 10
  })

  const match = await (async () => {
    for (const s of sessions) {
      if (await verifyHash(refresh, s.refreshHash)) return s
    }
    return null
  })()

  if (!match) return res.status(401).json({ error: 'Refresh token not recognized' })

  const access = signAccessToken({ role: user.role, sub: user.id }, accessTtl)
  return res.json({ access })
}))

/**
 * GET /api/auth/me
 */
router.get('/me', requireAuth, asyncHandler(async (req: AuthedRequest, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.user!.id },
    select: {
      id: true,
      email: true,
      phone: true,
      role: true,
      emailVerifiedAt: true,
      phoneVerifiedAt: true,
      createdAt: true
    }
  })
  res.json({ user })
}))

export default router
