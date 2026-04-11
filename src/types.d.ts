declare module 'cors' {
  import { RequestHandler } from 'express'

  interface CorsOptions {
    origin?: boolean | string | RegExp | (string | RegExp)[] | ((origin: string | undefined, callback: (err: Error | null, allow?: boolean) => void) => void)
    credentials?: boolean
  }

  function cors(options?: CorsOptions): RequestHandler

  export default cors
}

declare module 'compression' {
  import { RequestHandler } from 'express'

  interface CompressionOptions {
    threshold?: number | string
  }

  function compression(options?: CompressionOptions): RequestHandler

  export default compression
}

declare module 'bcrypt' {
  interface Bcrypt {
    hash(data: string, saltOrRounds: string | number): Promise<string>
    compare(data: string, encrypted: string): Promise<boolean>
  }

  const bcrypt: Bcrypt
  export default bcrypt
}

declare module 'jsonwebtoken' {
  export interface JwtPayload {
    [key: string]: unknown
    sub?: string
    exp?: number
    iat?: number
  }

  export interface SignOptions {
    expiresIn?: string | number
  }

  interface JwtModule {
    sign(payload: string | Buffer | object, secretOrPrivateKey: string, options?: SignOptions): string
    verify(token: string, secretOrPublicKey: string): string | JwtPayload
  }

  const jwt: JwtModule
  export default jwt
}
