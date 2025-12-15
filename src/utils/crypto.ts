import bcrypt from 'bcrypt'

export async function hash(value: string) {
  return bcrypt.hash(value, 12)
}

export async function verifyHash(value: string, hashed: string) {
  return bcrypt.compare(value, hashed)
}

export function randomOtpCode() {
  // 6-digit numeric OTP
  return String(Math.floor(100000 + Math.random() * 900000))
}
