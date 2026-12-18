/**
 * Locate the project-owned Cordis patch that exposes the locally logged-in
 * Doubao CLI as a DSH provider route for workbench-owned SDK launches.
 */
import { existsSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

export const DOUBAO_CLI_PATCH_RELATIVE = join('plugins', 'doubao-cli', 'cordis.patch.yml')

function searchUpForPatch(startDir: string, maxDepth: number): string | undefined {
  let directory = resolve(startDir)
  for (let depth = 0; depth < maxDepth; depth += 1) {
    const candidate = join(directory, DOUBAO_CLI_PATCH_RELATIVE)
    if (existsSync(candidate)) return candidate
    const parent = dirname(directory)
    if (parent === directory) break
    directory = parent
  }
  return undefined
}

/**
 * Locate the Doubao CLI patch from source, compiled output, or the process
 * working directory. Missing patch means the route is not advertised.
 */
export function findDoubaoCliPatch(
  moduleDir: string = dirname(fileURLToPath(import.meta.url)),
  cwd: string = process.cwd(),
): string | undefined {
  return searchUpForPatch(moduleDir, 12) ?? searchUpForPatch(cwd, 6)
}