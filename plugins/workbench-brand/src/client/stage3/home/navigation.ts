import { Boxes, Film, Layers, LayoutDashboard, MessagesSquare, Network, ShieldCheck, Zap, type LucideIcon } from 'lucide-react'
import type { TeamArchitecture } from '../../../../../../shared/team-architectures.ts'
import type { DisplayMode } from './config.ts'

/** Icon-only presentation mapping; ids, labels and descriptions live in config.ts. */
export const ARCH_ICONS: Record<TeamArchitecture, LucideIcon> = {
  quick: Zap,
  parallel: Layers,
  delivery: ShieldCheck,
  multimedia: Film,
}

export const DISPLAY_MODE_ICONS: Record<DisplayMode, LucideIcon> = {
  panorama: LayoutDashboard,
  plane: Network,
  island: Boxes,
  group: MessagesSquare,
}
