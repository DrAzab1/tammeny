import { pick } from './id'
import * as main from './main/structure'
import * as second from './second/structure'

export const TREE = pick(main.TREE, second.TREE)
export const OWNS = pick(main.OWNS, second.OWNS)
export const LEVELS = pick(main.LEVELS, second.LEVELS)
export const SELF_NAMED = pick(main.SELF_NAMED, second.SELF_NAMED)
export const PLAIN = pick(main.PLAIN, second.PLAIN)
export const LEVEL_LIMITS = pick(main.LEVEL_LIMITS, second.LEVEL_LIMITS)
export const BIG = pick(main.BIG, second.BIG)
export const UNIT_NAMES = pick(main.UNIT_NAMES, second.UNIT_NAMES)
export const HEADS = pick(main.HEADS, second.HEADS)
export const RUNG_NAMES = pick(main.RUNG_NAMES, second.RUNG_NAMES)
export { SEAT, SHIFT } from './main/structure'
