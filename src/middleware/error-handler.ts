import { NextFunction, Request, Response } from 'express'
import { Prisma } from '@prisma/client'
import { ZodError } from 'zod'

export function notFoundHandler(req: Request, res: Response) {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.originalUrl}` })
}

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof ZodError) {
    return res.status(400).json({ error: 'Invalid request body', details: err.flatten() })
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    return res.status(400).json({ error: 'Database request failed', code: err.code })
  }

  if (err instanceof Prisma.PrismaClientInitializationError) {
    return res.status(503).json({ error: 'Database unavailable' })
  }

  console.error('Unhandled error:', err)
  return res.status(500).json({ error: 'Internal server error' })
}
