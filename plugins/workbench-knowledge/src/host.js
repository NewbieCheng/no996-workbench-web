/**
 * No996 Workbench Knowledge — official DSH Web Host half.
 *
 * Local-first Markdown knowledge library following the boss' 11 top-level
 * directory framework. Markdown files are the source of truth; `.no996/`
 * only stores rebuildable metadata (including the single-writer lock file).
 * The Host watches the library root and increments `revision` on every real
 * add/change/remove so panels refresh without manual reloads.
 *
 * This file is the composition entry bundled by `scripts/build.mjs` into
 * `lib/host.js`; only Node built-ins stay external. Everything else lives in
 * `src/server/` by responsibility:
 *   - config.js       pure plugin/directory constants, limits and templates
 *   - errors.js       KnowledgeError, JSON envelopes and error→response mapping
 *   - util.js         hash/path/text/atomic-write/lock helpers
 *   - root-policy.js  root validation, precedence, settingsDir, safe rel/name/subdir
 *   - library.js      KnowledgeLibrary: state, lock, scan/reconcile, CRUD/search
 *   - bridge.js       optional in-process `no996KnowledgeV1` service
 *   - inspect.js      read-only directory inspection, probe, safe copy-import
 *   - registry.js     libraries.json normalization/records/persistence
 *   - routes.js       admission gate, path/body parsing, document CRUD routes
 *   - controller.js   registry/instances/rebind/session selection/bootstrap jobs
 */
import { readFile, stat } from 'node:fs/promises'
import { API_PREFIX, BRIDGE_SERVICE, IMAGE_MIME, MAX_IMAGE_BYTES } from './server/config.js'
import { createKnowledgeController } from './server/controller.js'
import { KnowledgeError } from './server/errors.js'
import { handleLibraryRoute } from './server/routes.js'
import { looksLikeImage, pathExt, sha256 } from './server/util.js'

export {
  name,
  inject,
  PLUGIN_ID,
  PLUGIN_VERSION,
  API_PREFIX,
  DATA_ROOT_ENV,
  WORKBENCH_DATA_ENV,
  FALLBACK_WORKBENCH_DATA_ENV,
  SETTINGS_DIR_ENV,
  LIBRARY_DIRNAME,
  META_DIR,
  SKILLS_DIR,
  ARCHIVE_DIR,
  LOCK_FILE,
  STATE_FILE,
  MAX_CHANGES,
  MAX_DRAFTS,
  BRIDGE_SERVICE,
  BRIDGE_CONTRACT_VERSION,
  KNOWLEDGE_BRIDGE_SERVICE,
  KNOWLEDGE_BRIDGE_VERSION,
  KNOWLEDGE_DOC_ID_PREFIX,
  KNOWLEDGE_INBOX_PREFIX,
  KNOWLEDGE_COLLECTION_DIR,
  KNOWLEDGE_COLLECTION_DEDUPE_PREFIX,
  BRIDGE_DEFAULT_LIMIT,
  BRIDGE_MAX_LIMIT,
  BRIDGE_MAX_QUERY_CHARS,
  BRIDGE_MAX_TURN_KEY,
  BRIDGE_MAX_SESSION_ID,
  BRIDGE_MAX_COLLECTION_TITLE,
  BRIDGE_MAX_COLLECTION_CONTENT,
  BRIDGE_MAX_COLLECTION_SOURCES,
  TOP_DIRS,
  PROJECT_SUBDIRS,
} from './server/config.js'
export {
  settingsDir,
  validateRoot,
  resolveConfiguredRoot,
  safeRel,
  safeName,
} from './server/root-policy.js'
export { isWithin, parseFrontmatter } from './server/util.js'
export { KnowledgeLibrary, Library } from './server/library.js'
export { createKnowledgeBridge } from './server/bridge.js'

/**
 * Serve `GET /raw?rel=` — the guarded read-only image route.
 *
 * Kept beside the plugin entry (rather than inside the generic route table) so
 * the built Host contract's raw-image guard is visible at the top level: owner
 * admission happens in the controller, then path safety via `resolveSafe`,
 * extension + magic-byte validation, the 8 MiB cap, ETag/304 and the SVG
 * sandbox CSP are all enforced here.
 */
async function serveRawImage({ library, rel, request, response }) {
  const target = await library.resolveSafe(rel)
  const ext = pathExt(target.rel)
  const mime = IMAGE_MIME.get(ext)
  if (!mime) throw new KnowledgeError(415, 'UNSUPPORTED_MEDIA_TYPE', '仅支持读取图片文件')
  let info
  try { info = await stat(target.abs) } catch { throw new KnowledgeError(404, 'ASSET_NOT_FOUND', '图片不存在') }
  if (!info.isFile()) throw new KnowledgeError(404, 'ASSET_NOT_FOUND', '图片不存在')
  if (info.size > MAX_IMAGE_BYTES) throw new KnowledgeError(413, 'OVERSIZED_ASSET', '图片超过大小上限')
  const buf = await readFile(target.abs)
  if (buf.length > MAX_IMAGE_BYTES) throw new KnowledgeError(413, 'OVERSIZED_ASSET', '图片超过大小上限')
  if (!looksLikeImage(ext, buf)) throw new KnowledgeError(415, 'UNSUPPORTED_MEDIA_TYPE', '文件内容不是受支持的图片')
  const etag = `"${sha256(buf)}"`
  const headers = {
    'content-type': mime,
    'cache-control': 'private, max-age=0, must-revalidate',
    'x-content-type-options': 'nosniff',
    etag,
  }
  if (mime === 'image/svg+xml') {
    headers['content-security-policy'] = "default-src 'none'; style-src 'unsafe-inline'; sandbox"
  }
  if (request.headers['if-none-match'] === etag) {
    response.writeHead(304, headers)
    response.end()
    return
  }
  response.writeHead(200, { ...headers, 'content-length': String(buf.length) })
  response.end(buf)
}

/**
 * Library route dispatch: the guarded `GET raw` route is served locally; every
 * other document/project/search/sync/inbox route delegates to `server/routes.js`.
 */
async function dispatchLibraryRoute(context) {
  const { method, sub } = context
  switch (`${method} ${sub}`) {
    case 'GET raw':
      await serveRawImage({
        library: context.library,
        rel: context.url.searchParams.get('rel'),
        request: context.request,
        response: context.response,
      })
      return
    default:
      await handleLibraryRoute(context)
  }
}

/** Unit-test friendly server factory (not used by the official route). */
export function createKnowledgeServer(options = {}) {
  const ownerPeer = { principal: { kind: 'owner' }, signal: new AbortController().signal }
  const config = options.config ?? (options.dataRoot ? { dataRoot: options.dataRoot } : {})
  const env = options.env ?? process.env
  const admit = typeof options.admission === 'function' ? options.admission : () => ({ peer: ownerPeer })
  const controller = createKnowledgeController({
    config,
    env,
    admit,
    settingsFile: options.settingsFile ?? null,
    watchEnabled: options.watch !== false,
    libraryRoute: dispatchLibraryRoute,
  })
  const ready = controller.rebind()
  return {
    handler: controller.handler,
    get library() { return controller.library },
    get service() { return controller.bridge },
    get bridge() { return controller.bridge },
    get meta() { return controller.publicMeta() },
    rebind: controller.rebind,
    ready,
    close: () => controller.dispose(),
    dispose: () => controller.dispose(),
  }
}

/* -------------------------------- plugin ---------------------------------- */

export function apply(ctx, config = {}) {
  const controller = createKnowledgeController({
    config,
    env: process.env,
    admit: (request) => ctx.connection.admit(request),
    libraryRoute: dispatchLibraryRoute,
  })
  if (typeof ctx.provide === 'function') {
    ctx.provide(BRIDGE_SERVICE, controller.bridge)
  }
  ctx.effect(
    () => ctx.webServer.register({
      kind: 'prefix',
      path: API_PREFIX,
      auth: 'required',
      handler: controller.handler,
    }),
    'workbench-knowledge: authenticated API routes',
  )
  ctx.effect(() => () => { try { controller.dispose() } catch { /* ignore */ } }, 'workbench-knowledge: release lock, watchers and waiters')
  void controller.rebind()
  return controller
}
