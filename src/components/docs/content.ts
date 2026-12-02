// Shared docs content types + pure helpers. Kept free of JSX so component files
// can stay component-only (react-refresh/only-export-components).

// A bullet list's marker. The default check reads as "these are points"; `github` is for a
// list whose every item leads to a repository, where the marker is the signal that clicking
// leaves the documentation.
export type BulletIcon = 'github'

export type Block =
  | { type: 'p'; text: string }
  // `id` makes the subheading a link target: an article merged into another keeps its old
  // anchor as the subheading's id, and the old link redirects to it (see MOVED in docSets.ts).
  | { type: 'subheading'; text: string; id?: string }
  | { type: 'note'; text: string }
  | { type: 'bullets'; items: string[]; icon?: BulletIcon }
  | { type: 'steps'; items: Array<{ title?: string; text: string }> }
  | { type: 'table'; columns: string[]; rows: string[][] }
  | { type: 'image'; src: string; alt: string; width?: number; height?: number }
  | { type: 'code'; text: string; language?: string }

export interface RelatedLink {
  label: string
  to: string
}

export interface DocItem {
  id: string
  title: string
  /**
   * The page's meta description, when the intro would make a poor one or there is no intro.
   * Otherwise it is derived (summaryOf in docSets.ts).
   */
  description?: string
  intro?: string
  blocks?: Block[]
  list?: string[]
  table?: { columns: string[]; rows: string[][] }
  image?: { src: string; alt: string; width?: number; height?: number }
  related?: RelatedLink[]
}

// Inline markup (**bold**, `code`) is display-only — strip it for any text-only
// sink such as JSON-LD, or the raw asterisks end up in structured data.
export function stripInline(text: string): string {
  return text.replace(/\*\*/g, '').replace(/`/g, '')
}

// Extract the first steps block of a doc as plain HowTo steps for structured data.
export function stepsFromDoc(doc: DocItem): Array<{ title: string; description: string }> | null {
  const stepsBlock = doc.blocks?.find((b) => b.type === 'steps') as
    | { type: 'steps'; items: Array<{ title?: string; text: string }> }
    | undefined
  if (!stepsBlock) return null
  return stepsBlock.items.map((s, i) => ({
    title: s.title || `Step ${i + 1}`,
    description: stripInline(s.text),
  }))
}
