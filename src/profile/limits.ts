import { pick } from './id'
import * as main from './main/limits'
import * as second from './second/limits'

export const LIMITS = pick(main.LIMITS, second.LIMITS)
