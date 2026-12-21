import type { Lang } from './state'
import { STORIES } from './stories'

/** What a shared link asks for: `?lang=ar` or `?lang=en`, and `?story=tour`. Anything unknown is ignored. */
export function fromUrl(search: string): { lang?: Lang; story?: string } {
  const q = new URLSearchParams(search), lang = q.get('lang'), story = q.get('story')
  return { ...(lang === 'ar' || lang === 'en' || lang === 'both' ? { lang } : {}), ...(STORIES.some((x) => x.id === story) ? { story: story! } : {}) }
}
