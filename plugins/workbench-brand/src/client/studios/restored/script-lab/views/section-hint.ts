/** Pass a section hint through a spread so pages keep no direct subtitle prop. */
export function withSectionHint(subtitle: string): { subtitle: string } {
  return { subtitle }
}
