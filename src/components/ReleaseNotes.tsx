import { RichText } from './docs/blocks'
import type { Release } from '../lib/changelog'

const HEADING_STYLES: Record<string, string> = {
  Added: 'bg-primary-container/60 text-on-primary-container',
  Changed: 'bg-secondary-fixed text-on-secondary-fixed-variant',
  Fixed: 'bg-tertiary-fixed text-on-tertiary-fixed-variant',
}

/** A release's Added / Changed / Fixed lists, as on the changelog and on the release's own page. */
export default function ReleaseNotes({ sections }: { sections: Release['sections'] }) {
  return (
    <div className="space-y-6">
      {sections.map((section, si) => (
        <div key={si}>
          <h3 className="mb-3">
            <span
              className={`inline-block text-xs font-bold uppercase tracking-[0.08em] rounded-full px-2.5 py-1 ${
                HEADING_STYLES[section.heading] || 'bg-surface-container text-on-surface-variant'
              }`}
            >
              {section.heading}
            </span>
          </h3>
          <ul className="space-y-2.5 pl-1">
            {section.items.map((item, ii) => (
              <li key={ii} className="flex items-start gap-3">
                <span className="mt-2 h-1.5 w-1.5 rounded-full bg-outline shrink-0" aria-hidden="true" />
                <RichText text={item} className="text-on-surface-variant leading-relaxed" />
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  )
}
