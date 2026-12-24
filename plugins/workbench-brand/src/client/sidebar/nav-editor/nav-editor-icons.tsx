/**
 * Static icon mappings for NavEditor groups and entries.
 */
import {
  Blocks,
  Briefcase,
  Clapperboard,
  FolderKanban,
  LayoutDashboard,
  Layers,
  ListTodo,
  PanelsTopLeft,
  PenLine,
  ShieldCheck,
  UsersRound,
} from 'lucide-react'
import type { NavEntryDef } from '../nav.ts'

type GlyphComponent = typeof LayoutDashboard

export const GROUP_GLYPHS: Readonly<Record<string, GlyphComponent>> = {
  core: LayoutDashboard,
  panels: PanelsTopLeft,
  content: PenLine,
  'audio-video': Clapperboard,
  'biz-review': ShieldCheck,
  extensions: Blocks,
}

export const ENTRY_GLYPHS: Readonly<Record<NavEntryDef['icon'], GlyphComponent>> = {
  control: LayoutDashboard,
  tasks: ListTodo,
  team: UsersRound,
  projects: FolderKanban,
  panels: PanelsTopLeft,
  studio: PenLine,
  legal: ShieldCheck,
  business: Briefcase,
}

export function GroupGlyph({ id, size = 15 }: { id: string; size?: number }) {
  const Icon = GROUP_GLYPHS[id] ?? Layers
  return <Icon size={size} strokeWidth={1.8} aria-hidden="true" />
}

export function EntryGlyph({ entry, size = 15 }: { entry: NavEntryDef; size?: number }) {
  const Icon = ENTRY_GLYPHS[entry.icon] ?? Layers
  return <Icon size={size} strokeWidth={1.8} aria-hidden="true" />
}
