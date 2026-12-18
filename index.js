/**
 * `dsh-100x` Host half.
 *
 * The 100x CLI keeps its builder and review roles in `~/.100x/config.json`.
 * This plugin exposes volatile DSH Config fields so the Plugins page can edit
 * the review role live: the primary judge (`reviewProvider`, `reviewModel`)
 * and an optional backup route (`reviewFallbackProvider`, `reviewFallbackModel`).
 * Accepted values are mirrored into the 100x CLI with `100x config role review`
 * and `100x config role fallback`. Upstream 100x has only `review.fallbackModel`
 * and assumes the primary provider, so a different DSH backup provider rides in
 * the reserved `fallbackOptions.dshProvider` option for the adapter skill to
 * map onto `subagent.provider`. The builder fields are read-only display
 * values: 100x's builder is the main DSH thread, not a child this page starts.
 * The skill-provider row and artwork stay in this bundle; this row is the
 * configuration surface.
 */
import { spawn } from 'node:child_process'
import z from '@deepseek-ai/schemastery'

/** Plugin label used in diagnostics. */
export const name = 'dsh-100x'

/** Roles recorded at setup from the routes DSH exposes to `subagent`. */
export const DEFAULT_BUILDER_PROVIDER = 'commandcode'
export const DEFAULT_BUILDER_MODEL = 'deepseek/deepseek-v4.1-flash'
export const DEFAULT_REVIEW_PROVIDER = 'opendesign'
export const DEFAULT_REVIEW_MODEL = 'deepseek-v4.1-flash-eco'

/** Provider and model IDs accepted from the page. No spaces or shell metacharacters. */
const ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._/@:+-]*$/
/** Same syntax, with the empty string meaning "no backup reviewer". */
const OPTIONAL_ID_PATTERN = /^(?:[A-Za-z0-9][A-Za-z0-9._/@:+-]*)?$/

export const Config = z.object({
  builderProvider: z.string()
    .pattern(ID_PATTERN)
    .default(DEFAULT_BUILDER_PROVIDER)
    .description('只读展示：100x 记录的构建者服务商（当前主线程模型）')
    .volatile(),
  builderModel: z.string()
    .pattern(ID_PATTERN)
    .default(DEFAULT_BUILDER_MODEL)
    .description('只读展示：100x 记录的构建者模型 ID')
    .volatile(),
  reviewProvider: z.string()
    .pattern(ID_PATTERN)
    .default(DEFAULT_REVIEW_PROVIDER)
    .description('评审子代理使用的 DSH 服务商（subagent 的 provider）')
    .volatile(),
  reviewModel: z.string()
    .pattern(ID_PATTERN)
    .default(DEFAULT_REVIEW_MODEL)
    .description('该服务商下用于评审的模型 ID（subagent 的 model）')
    .volatile(),
  reviewFallbackProvider: z.string()
    .pattern(OPTIONAL_ID_PATTERN)
    .default('')
    .description('备用评审的 DSH 服务商；留空跟随主评审服务商')
    .volatile(),
  reviewFallbackModel: z.string()
    .pattern(OPTIONAL_ID_PATTERN)
    .default('')
    .description('备用评审模型 ID；留空表示无备用评审，只在主评审无法启动时启用')
    .volatile(),
})

/** Read a volatile reference or a plain value (older Loader shapes). */
function liveValue(ref, fallback) {
  if (ref !== null && typeof ref === 'object' && typeof ref.get === 'function') {
    const value = ref.get()
    return value === undefined || value === null ? fallback : value
  }
  return ref === undefined || ref === null ? fallback : ref
}

/** Run the installed 100x CLI and collect a bounded result. */
function run100x(args, { timeoutMs = 20000 } = {}) {
  return new Promise((resolve, reject) => {
    const windows = process.platform === 'win32'
    const child = spawn('100x', args, {
      windowsHide: true,
      shell: windows,
      stdio: ['ignore', 'pipe', 'pipe'],
      env: process.env,
    })
    let stdout = ''
    let stderr = ''
    let settled = false
    const timer = setTimeout(() => {
      if (settled) return
      settled = true
      try { child.kill() } catch {}
      reject(new Error(`100x ${args.join(' ')} timed out after ${timeoutMs}ms`))
    }, timeoutMs)
    child.stdout.on('data', chunk => { if (stdout.length < 8192) stdout += String(chunk) })
    child.stderr.on('data', chunk => { if (stderr.length < 8192) stderr += String(chunk) })
    child.on('error', error => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      reject(error)
    })
    child.on('close', (code, signal) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      resolve({ code: code ?? -1, signal, stdout, stderr })
    })
  })
}

/**
 * Ask the live Subagent policy whether it admits an explicit child route.
 * When the policy service is absent (an older or minimal profile), the 100x
 * CLI remains the only authority. When it is present, a route outside its
 * allowlist would be refused at judge start, so it is not written to 100x.
 */
function subagentPolicyAllows(ctx, provider, model) {
  let setting
  try { setting = ctx.get('subagentModelSelection') } catch { return { allowed: true } }
  if (setting === undefined || typeof setting.allowedRoutes !== 'function') return { allowed: true }
  let routes
  try { routes = setting.allowedRoutes() } catch {
    return { allowed: false, reason: 'the DSH subagent allowlist is enabled but admits no valid route' }
  }
  if (!Array.isArray(routes)) return { allowed: true }
  return routes.some(route => route.provider === provider && route.model === model)
    ? { allowed: true }
    : { allowed: false, reason: `route ${provider}/${model} is not in the DSH subagent allowlist` }
}

/**
 * Mirror the live review role into the 100x CLI's global configuration.
 *
 * Volatile fields change in place without reactivating the plugin, so the
 * listener drives the sync. `lastAttempted` is the latest route already sent
 * (or refused) and prevents repeated writes on unrelated settings events.
 */
export function apply(ctx, config) {
  const logger = ctx.logger ?? console
  const readRole = () => ({
    provider: String(liveValue(config?.reviewProvider, DEFAULT_REVIEW_PROVIDER)).trim(),
    model: String(liveValue(config?.reviewModel, DEFAULT_REVIEW_MODEL)).trim(),
    fallbackProvider: String(liveValue(config?.reviewFallbackProvider, '')).trim(),
    fallback: String(liveValue(config?.reviewFallbackModel, '')).trim(),
  })

  let disposed = false
  let timer
  let running = false
  let rerun = false
  let lastAttempted = ''
  let lastError = ''

  const syncNow = async () => {
    if (disposed) return
    if (running) { rerun = true; return }
    running = true
    try {
      const { provider, model, fallbackProvider: configuredBackupProvider, fallback } = readRole()
      // An empty backup provider follows the primary provider, so settings
      // saved before the provider was configurable keep their native meaning.
      const fallbackProvider = configuredBackupProvider.length > 0 ? configuredBackupProvider : provider
      if (!ID_PATTERN.test(provider) || !ID_PATTERN.test(model) || !OPTIONAL_ID_PATTERN.test(fallback)) {
        const message = `invalid review route provider=${JSON.stringify(provider)} model=${JSON.stringify(model)} fallback=${JSON.stringify(fallback)}`
        if (lastError !== message) {
          lastError = message
          logger.warn?.('100x: %s; the 100x configuration was not changed', message)
        }
        return
      }
      if (fallback.length > 0 && !ID_PATTERN.test(fallbackProvider)) {
        const message = `invalid backup provider ${JSON.stringify(fallbackProvider)}`
        if (lastError !== message) {
          lastError = message
          logger.warn?.('100x: %s; the 100x review roles were not changed', message)
        }
        return
      }
      if (fallback.length > 0 && fallbackProvider === provider && fallback === model) {
        const message = `backup reviewer ${fallbackProvider}/${fallback} is the same as the primary reviewer`
        if (lastError !== message) {
          lastError = message
          logger.warn?.('100x: %s; the 100x review roles were not changed', message)
        }
        return
      }
      const signature = `${provider}\n${model}\n${fallbackProvider}\n${fallback}`
      if (signature === lastAttempted) return
      const policy = subagentPolicyAllows(ctx, provider, model)
      if (!policy.allowed) {
        if (lastError !== policy.reason) {
          lastError = policy.reason
          logger.warn?.('100x: %s; the 100x review role was not changed. Allow the route in Subagent settings first.', policy.reason)
        }
        return
      }
      // The backup route must pass the same DSH policy as the primary one.
      // Refuse the whole edit rather than partially applying it.
      if (fallback.length > 0) {
        const fallbackPolicy = subagentPolicyAllows(ctx, fallbackProvider, fallback)
        if (!fallbackPolicy.allowed) {
          if (lastError !== fallbackPolicy.reason) {
            lastError = fallbackPolicy.reason
            logger.warn?.('100x: backup %s; the 100x review roles were not changed. Allow the route in Subagent settings first.', fallbackPolicy.reason)
          }
          return
        }
      }
      lastAttempted = signature
      try {
        const primary = await run100x(['config', 'role', 'review', '--provider', provider, '--model', model, '--global'])
        if (primary.code !== 0) {
          lastAttempted = ''
          const detail = (primary.stderr || primary.stdout || '').trim().split(/\r?\n/).slice(-2).join(' ')
          const message = primary.code === -1 && primary.signal ? `terminated by ${primary.signal}` : `exit code ${primary.code}`
          if (lastError !== detail) {
            lastError = detail
            logger.warn?.('100x: could not set the primary review role (%s): %s', message, detail)
          }
          return
        }
        // Setting the backup replaces fallbackModel/fallbackOptions; clearing
        // writes fallbackModel back to null. Both are idempotent in 100x.
        // Upstream has no fallback provider field, so the DSH provider travels
        // as the reserved dshProvider option inside fallbackOptions.
        const fallbackArgs = fallback.length > 0
          ? ['config', 'role', 'fallback', '--model', fallback, '--option', `dshProvider=${fallbackProvider}`, '--global']
          : ['config', 'role', 'fallback', '--clear', '--global']
        const backup = await run100x(fallbackArgs)
        if (backup.code === 0) {
          lastError = ''
          logger.info?.('100x: review role set to %s / %s (backup %s)', provider, model, fallback.length > 0 ? `${fallbackProvider} / ${fallback}` : 'none')
        } else {
          lastAttempted = ''
          const detail = (backup.stderr || backup.stdout || '').trim().split(/\r?\n/).slice(-2).join(' ')
          const message = backup.code === -1 && backup.signal ? `terminated by ${backup.signal}` : `exit code ${backup.code}`
          if (lastError !== detail) {
            lastError = detail
            logger.warn?.('100x: primary review role was set, but the backup role update failed (%s): %s', message, detail)
          }
        }
      } catch (error) {
        lastAttempted = ''
        const message = error instanceof Error ? error.message : String(error)
        if (lastError !== message) {
          logger.warn?.('100x: could not run the 100x CLI (%s). Install it from the pinned release and make sure `100x` is on PATH; the page value is saved in DSH and will sync on the next change or restart.', message)
          lastError = message
        }
      }
    } finally {
      running = false
      if (rerun && !disposed) {
        rerun = false
        void syncNow()
      }
    }
  }

  const schedule = () => {
    if (disposed) return
    clearTimeout(timer)
    timer = setTimeout(() => { void syncNow() }, 60)
    timer.unref?.()
  }

  ctx.on('settings/document-updated', schedule)
  ctx.on('loader/volatile-update', schedule)
  ctx.on('app-boot/config-reload', schedule)
  ctx.effect(() => () => {
    disposed = true
    clearTimeout(timer)
  }, 'dsh-100x: review role mirror')

  schedule()
}
