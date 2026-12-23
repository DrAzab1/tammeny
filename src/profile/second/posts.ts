import * as main from '../main/posts'

// The same posts, with lower limits.
export const POSTS = main.POSTS.map((p) => ({ ...p, limit: p.limit * 0.4 }))
