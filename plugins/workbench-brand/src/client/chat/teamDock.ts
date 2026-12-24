// Stage3Home owns the space binding and Team readiness check. The dock never
// guesses a lead from the session list or creates a parallel team.
type TeamDockResolver = () => Promise<string>
let activeResolver: TeamDockResolver | undefined

export function registerTeamDockResolver(resolve: TeamDockResolver): () => void {
  activeResolver = resolve
  return () => {
    if (activeResolver === resolve) activeResolver = undefined
  }
}

export async function resolveTeamDockSession(): Promise<{ sessionId?: string; error?: string }> {
  const resolve = activeResolver
  if (!resolve) return { error: '总控台尚未就绪，请稍后重试' }
  try {
    const sessionId = await resolve()
    if (!sessionId) return { error: '未能确认团队主管会话，请重试' }
    return { sessionId }
  } catch (error) {
    return { error: error instanceof Error ? error.message : '团队连接失败，请重试' }
  }
}
