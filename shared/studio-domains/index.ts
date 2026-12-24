import { editorialDomain } from './editorial.ts'
import { scriptsDomain } from './scripts.ts'
import { socialDomain } from './social.ts'
import { strategyDomain } from './strategy.ts'
import { visualDomain } from './visual.ts'
import type { StudioDomain } from '../studio-domain.ts'

export const studioDomains:Readonly<Record<string,StudioDomain>> = Object.freeze({
  ...editorialDomain, ...scriptsDomain, ...socialDomain, ...strategyDomain, ...visualDomain,
})
