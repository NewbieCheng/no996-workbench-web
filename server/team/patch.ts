/**
 * Locate the project-owned Cordis patch that enables the native DSH
 * Agent Teams service for workbench-owned SDK launches.
 */
import { existsSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

export const TEAM_MODE_PATCH_RELATIVE = join('plugins', 'team-mode', 'cordis.patch.yml')

function searchUpForPatch(startDir: string, maxDepth: number): string | undefined {
  let directory = resolve(startDir)
  for (let depth = 0; depth < maxDepth; depth += 1) {
    const candidate = join(directory, TEAM_MODE_PATCH_RELATIVE)
    if (existsSync(candidate)) return candidate
    const parent = dirname(directory)
    if (parent === directory) break
    directory = parent
  }
  return undefined
}

/**
 * Locate the team-mode patch from source, compiled output, or the process
 * working directory. Missing patch means the runtime leaves native defaults.
 */
export function findTeamModePatch(
  moduleDir: string = dirname(fileURLToPath(import.meta.url)),
  cwd: string = process.cwd(),
): string | undefined {
  return searchUpForPatch(moduleDir, 12) ?? searchUpForPatch(cwd, 6)
}
