import { pick } from './id'
import * as main from './main/posts'
import * as second from './second/posts'

export const POSTS = pick(main.POSTS, second.POSTS)
export { TIERS, CLASSES, FAMILIES } from './main/posts'
