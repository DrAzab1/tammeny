import { pick } from './id'
import * as main from './main/places'
import * as second from './second/places'

export const BODIES = pick(main.BODIES, second.BODIES)
export const SAMPLE_GOVS = pick(main.SAMPLE_GOVS, second.SAMPLE_GOVS)
export { EN, DISTRICTS, TYPE_EN, MORE_EN, LACKS, ZONED } from './main/places'
