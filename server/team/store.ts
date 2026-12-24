/**
 * Atomic JSON persistence for work-group notes, user group messages and
 * send idempotency records at `<rootDir>/workbench/team/state.json`.
 *
 * Only local business messages are stored here; native observation state is
 * process-memory only and never persisted.
 */
import { mkdir, open, rename, unlink } from 'node:fs/promises'
import { readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { z } from 'zod'
import {
  ReceiptSchema,
  UuidSchema,
} from '../../shared/workbench-contract.ts'
import {
  TEAM_MAX_MESSAGE_CODE_POINTS,
  TeamPlanSchema,
  RoomIdSchema,
} from '../../shared/team-contract.ts'
import type { TeamMessage, TeamPlan } from '../../shared/team-contract.ts'

export const TEAM_STATE_VERSION = 1
export const TEAM_MAX_ROOMS = 1000
export const TEAM_MAX_REQUESTS = 4000

const TextHashSchema = z.string().regex(/^[0-9a-f]{64}$/)

const StoredMessageSchema = z
  .object({
    messageRef: z.string().min(1).max(80),
    roomId: RoomIdSchema,
    kind: z.enum(['note', 'user']),
    actor: z.literal('user'),
    actorRef: z.string().min(1).max(80),
    text: z
      .string()
      .refine(
        (value) => value.trim().length > 0 && [...value].length <= TEAM_MAX_MESSAGE_CODE_POINTS,
        { message: 'stored group message is blank or too long' },
      ),
    requestId: UuidSchema,
    createdAt: z.number().int().nonnegative(),
  })
  .strict()

const StoredRoomSchema = z
  .object({
    id: RoomIdSchema,
    title: z.string().min(1).max(80),
    createdAt: z.number().int().nonnegative(),
    messages: z.array(StoredMessageSchema).max(1000),
  })
  .strict()

const StoredRequestSchema = z
  .object({
    kind: z.enum(['send', 'note', 'plan_create', 'plan_confirm']),
    requestId: UuidSchema,
    roomId: RoomIdSchema,
    conversationId: UuidSchema.nullable(),
    textHash: TextHashSchema,
    messageRef: z.string().min(1).max(80),
    receipt: ReceiptSchema.optional(),
    createdAt: z.number().int().nonnegative(),
  })
  .strict()

export const PersistedTeamStateSchema = z
  .object({
    version: z.literal(TEAM_STATE_VERSION),
    rooms: z.array(StoredRoomSchema).max(TEAM_MAX_ROOMS),
    requests: z.array(StoredRequestSchema).max(TEAM_MAX_REQUESTS),
    plans: z.array(TeamPlanSchema).max(500).default([]),
  })
  .strict()

export type StoredRoom = z.infer<typeof StoredRoomSchema>
export type StoredRequest = z.infer<typeof StoredRequestSchema>
export type PersistedTeamState = z.infer<typeof PersistedTeamStateSchema>
export type StoredPlan = TeamPlan

export interface TeamStatePaths {
  teamDir: string
  statePath: string
}

export function teamStatePaths(rootDir: string): TeamStatePaths {
  const teamDir = join(resolve(rootDir), 'workbench', 'team')
  return { teamDir, statePath: join(teamDir, 'state.json') }
}

export function emptyTeamState(): PersistedTeamState {
  return { version: TEAM_STATE_VERSION, rooms: [], requests: [], plans: [] }
}

export type TeamStateLoad =
  | { ok: true; state: PersistedTeamState; exists: boolean }
  | { ok: false; state: PersistedTeamState; failure: 'team_state_unreadable' }

/** Load once at service construction. A corrupt document is never overwritten. */
export function loadTeamState(rootDir: string): TeamStateLoad {
  const { statePath } = teamStatePaths(rootDir)
  let raw: string
  try {
    raw = readFileSync(statePath, 'utf8')
  } catch (error) {
    if ((error as NodeJS.ErrnoException | null)?.code === 'ENOENT') {
      return { ok: true, state: emptyTeamState(), exists: false }
    }
    return { ok: false, state: emptyTeamState(), failure: 'team_state_unreadable' }
  }
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return { ok: false, state: emptyTeamState(), failure: 'team_state_unreadable' }
  }
  const result = PersistedTeamStateSchema.safeParse(parsed)
  if (!result.success) {
    return { ok: false, state: emptyTeamState(), failure: 'team_state_unreadable' }
  }
  return { ok: true, state: result.data, exists: true }
}

export class TeamStateWriter {
  private readonly paths: TeamStatePaths
  private tempCounter = 0

  constructor(rootDir: string) {
    this.paths = teamStatePaths(rootDir)
  }

  /** Write the complete state atomically (temp file + fsync + rename). */
  async save(state: PersistedTeamState): Promise<void> {
    const encoded = `${JSON.stringify(state)}\n`
    await mkdir(this.paths.teamDir, { recursive: true })
    const tempPath = join(
      this.paths.teamDir,
      `state.${process.pid}.${this.tempCounter++}.tmp`,
    )
    let handle: Awaited<ReturnType<typeof open>> | undefined
    try {
      handle = await open(tempPath, 'wx')
      await handle.writeFile(encoded, 'utf8')
      await handle.sync()
      await handle.close()
      handle = undefined
      await rename(tempPath, this.paths.statePath)
    } catch (error) {
      if (handle !== undefined) {
        try {
          await handle.close()
        } catch {
          // Best effort cleanup; the original error is reported.
        }
      }
      try {
        await unlink(tempPath)
      } catch {
        // Temp cleanup is best effort.
      }
      throw error
    }
  }
}
