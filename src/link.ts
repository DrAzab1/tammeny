import { filmOf } from './profile/sample/films'
import type { Lang, Screen } from './state'
import { STORIES } from './profile/sample/stories'

/** Public pages that a link may open directly. */
const PAGES: Screen[] = ['rollout', 'published', 'about', 'legal', 'reports']
/** What a shared link asks for: `?lang=ar` or `?lang=en`, `?story=tour` and `?page=rollout`. Anything unknown is ignored. */
export function fromUrl(search: string): { lang?: Lang; story?: string; page?: Screen } {
  const q = new URLSearchParams(search), lang = q.get('lang'), story = q.get('story')
  return { ...(lang === 'ar' || lang === 'en' || lang === 'both' ? { lang } : {}), ...((STORIES.some((x) => x.id === story) || filmOf(story)) ? { story: story! } : {}), ...(PAGES.includes(q.get('page') as Screen) ? { page: q.get('page') as Screen } : {}) }
}
