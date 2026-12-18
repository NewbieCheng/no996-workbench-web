import { createReadStream } from 'node:fs'
import { readFile, realpath, stat } from 'node:fs/promises'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { extname, isAbsolute, relative, resolve, sep } from 'node:path'
import { pipeline } from 'node:stream/promises'
import type { Failure } from '../../shared/workbench-contract.ts'

/**
 * JSON/error response helpers shared by the local HTTP API.
 * All API responses are no-store and never carry CORS permission headers.
 */
export const API_CSP = "default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"

export function setApiHeaders(res: ServerResponse): void {
  if (res.headersSent) return
  res.setHeader('Cache-Control', 'no-store')
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('X-Frame-Options', 'DENY')
  res.setHeader('Referrer-Policy', 'no-referrer')
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin')
  res.setHeader('Content-Security-Policy', API_CSP)
}

export function sendJson(
  res: ServerResponse,
  status: number,
  payload: unknown,
  extraHeaders?: Record<string, string>,
): void {
  if (res.writableEnded) return
  setApiHeaders(res)
  for (const [name, value] of Object.entries(extraHeaders ?? {})) res.setHeader(name, value)
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.end(JSON.stringify(payload))
}

export function sendFailure(
  res: ServerResponse,
  status: number,
  failure: Failure,
  extraHeaders?: Record<string, string>,
): void {
  if (res.writableEnded) return
  setApiHeaders(res)
  for (const [name, value] of Object.entries(extraHeaders ?? {})) res.setHeader(name, value)
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.end(JSON.stringify({ error: failure }))
}

/**
 * CSP for the local workbench page. Scripts are same-origin files only (no
 * inline scripts); styles allow inline style attributes because the existing
 * UI uses React `style` props. WebSocket connects only to this exact loopback
 * origin.
 */
export function createPageCsp(origin: string): string {
  const socketOrigin = origin.replace(/^http/i, 'ws')
  return [
    "default-src 'none'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    "media-src 'self' blob:",
    `connect-src 'self' ${socketOrigin}`,
    "worker-src 'self' blob:",
    "manifest-src 'self'",
    "frame-ancestors 'none'",
    "base-uri 'none'",
    "form-action 'none'",
    "object-src 'none'",
  ].join('; ')
}

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.htm': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.cjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.eot': 'application/vnd.ms-fontobject',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
  '.m4a': 'audio/mp4',
  '.aac': 'audio/aac',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.wasm': 'application/wasm',
  '.pdf': 'application/pdf',
}

const LOOPBACK_PREFIX = '/workbench'
const INDEX_FILE = 'index.html'
const MAX_DECODED_PATH_LENGTH = 2048

export interface StaticSiteOptions {
  /** Local workbench build output directory (contains index.html and assets/). */
  staticDir: string
  /** Exact loopback origin, e.g. http://127.0.0.1:43123 */
  origin: string
}

export interface StaticSite {
  readonly root: string
  readonly origin: string
  /** Handles a validated request whose path is not under /local/v1. */
  handle(req: IncomingMessage, res: ServerResponse, url: URL): Promise<void>
}

interface ResolvedFile {
  path: string
  size: number
}

function failure(code: Failure['code'], message: string, action: Failure['action']): Failure {
  return { code, message, action }
}

function applyPageHeaders(res: ServerResponse, csp: string): void {
  res.setHeader('Cache-Control', 'no-store')
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('X-Frame-Options', 'DENY')
  res.setHeader('Referrer-Policy', 'no-referrer')
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin')
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin')
  res.setHeader('Content-Security-Policy', csp)
}

function isWithin(rootReal: string, candidate: string): boolean {
  const rel = relative(rootReal, candidate)
  return rel !== '' && !rel.startsWith(`..${sep}`) && rel !== '..' && !isAbsolute(rel)
}

function hasExtension(lastSegment: string): boolean {
  return /\.[A-Za-z0-9]{1,16}$/.test(lastSegment)
}

export function createStaticSite(options: StaticSiteOptions): StaticSite {
  const root = resolve(options.staticDir)
  const origin = options.origin
  const csp = createPageCsp(origin)
  let rootRealPromise: Promise<string> | null = null
  const rootReal = (): Promise<string> => {
    rootRealPromise ??= realpath(root)
    return rootRealPromise
  }

  async function resolveFile(candidate: string): Promise<ResolvedFile | null> {
    let real: string
    try {
      real = await realpath(candidate)
    } catch {
      return null
    }
    if (!isWithin(await rootReal(), real)) return null
    try {
      const info = await stat(real)
      if (!info.isFile()) return null
      return { path: real, size: info.size }
    } catch {
      return null
    }
  }

  async function serveFile(
    req: IncomingMessage,
    res: ServerResponse,
    file: ResolvedFile,
    contentType: string,
  ): Promise<void> {
    applyPageHeaders(res, csp)
    res.statusCode = 200
    res.setHeader('Content-Type', contentType)
    res.setHeader('Content-Length', String(file.size))
    if ((req.method ?? 'GET') === 'HEAD') {
      res.end()
      return
    }
    try {
      await pipeline(createReadStream(file.path), res)
    } catch {
      // Headers are already sent; the only safe action is to drop the response.
      res.destroy()
    }
  }

  async function serveIndex(req: IncomingMessage, res: ServerResponse): Promise<void> {
    const index = await resolveFile(resolve(root, INDEX_FILE))
    if (!index) {
      sendFailure(res, 404, failure('NOT_FOUND', '本地页面尚未构建', 'none'))
      return
    }
    const html = await readFile(index.path, 'utf8')
    applyPageHeaders(res, csp)
    res.statusCode = 200
    res.setHeader('Content-Type', 'text/html; charset=utf-8')
    res.setHeader('Content-Length', String(Buffer.byteLength(html)))
    if ((req.method ?? 'GET') === 'HEAD') {
      res.end()
      return
    }
    res.end(html)
  }

  function redirect(res: ServerResponse, status: number, location: string): void {
    applyPageHeaders(res, csp)
    res.statusCode = status
    res.setHeader('Location', location)
    res.setHeader('Content-Length', '0')
    res.end()
  }

  async function handle(req: IncomingMessage, res: ServerResponse, url: URL): Promise<void> {
    const method = req.method ?? 'GET'
    if (method !== 'GET' && method !== 'HEAD') {
      sendFailure(res, 405, failure('INVALID_INPUT', '不支持的请求方法', 'review'), { Allow: 'GET, HEAD' })
      return
    }

    const { pathname, search } = url
    if (pathname === '/') {
      redirect(res, 302, `${LOOPBACK_PREFIX}/${search}`)
      return
    }
    if (pathname === LOOPBACK_PREFIX) {
      redirect(res, 308, `${LOOPBACK_PREFIX}/${search}`)
      return
    }

    const underWorkbench = pathname.startsWith(`${LOOPBACK_PREFIX}/`)
    const encoded = underWorkbench ? pathname.slice(LOOPBACK_PREFIX.length) : pathname
    if (encoded.length > MAX_DECODED_PATH_LENGTH * 3) {
      sendFailure(res, 404, failure('NOT_FOUND', '未找到请求的本地资源', 'none'))
      return
    }

    let decoded: string
    try {
      decoded = decodeURIComponent(encoded)
    } catch {
      sendFailure(res, 400, failure('INVALID_INPUT', '请求路径无效', 'review'))
      return
    }
    if (decoded.includes('\0') || decoded.includes('\\')) {
      sendFailure(res, 404, failure('NOT_FOUND', '未找到请求的本地资源', 'none'))
      return
    }

    const segments = decoded.split('/').filter((segment) => segment !== '' && segment !== '.')
    if (segments.some((segment) => segment === '..' || segment.includes(':'))) {
      sendFailure(res, 404, failure('NOT_FOUND', '未找到请求的本地资源', 'none'))
      return
    }
    const relPath = segments.join('/')
    const lastSegment = segments.at(-1) ?? ''
    const assetLike = hasExtension(lastSegment)

    if (relPath !== '') {
      const candidate = resolve(root, ...segments)
      // Even before realpath, never look outside the build directory.
      if (!isWithin(root, candidate)) {
        sendFailure(res, 404, failure('NOT_FOUND', '未找到请求的本地资源', 'none'))
        return
      }
      const file = await resolveFile(candidate)
      if (file) {
        const contentType = MIME_TYPES[extname(file.path).toLowerCase()] ?? 'application/octet-stream'
        await serveFile(req, res, file, contentType)
        return
      }
      if (underWorkbench && !assetLike) {
        await serveIndex(req, res)
        return
      }
      sendFailure(res, 404, failure('NOT_FOUND', '未找到请求的本地资源', 'none'))
      return
    }

    if (underWorkbench) {
      await serveIndex(req, res)
      return
    }
    sendFailure(res, 404, failure('NOT_FOUND', '未找到请求的本地资源', 'none'))
  }

  return { root, origin, handle }
}
