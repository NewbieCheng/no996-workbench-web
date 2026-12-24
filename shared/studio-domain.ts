/** The input whitelist and the deterministic decoder live together for each atomic action. */
export interface StudioDomain {
  readonly inputs: readonly string[]
  readonly required: readonly string[]
  readonly validate: (data: unknown, input: Record<string,string>) => string[]
}
