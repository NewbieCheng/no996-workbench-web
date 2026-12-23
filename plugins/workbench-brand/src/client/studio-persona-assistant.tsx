/**
 * Optional collapsible official conversation for 建立人设.
 * Reuses the official `no996.stage3.composer` slot verbatim (transcript + composer),
 * never a second chat implementation or sender.
 */
import { Stage3ComposerHost, type Stage3ComposerHostProps } from './stage3/Stage3ComposerHost.tsx'

export function PersonaAssistantHost(props: Stage3ComposerHostProps) {
  return <Stage3ComposerHost {...props} showTranscript suppressHero />
}
