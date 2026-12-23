import { pick } from './id'
import * as main from './main/rights'
import * as second from './second/rights'

export const LEVELS = pick(main.LEVELS, second.LEVELS)
export { BY_POST } from './main/rights'
