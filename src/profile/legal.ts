import { pick } from './id'
import * as main from './main/legal'
import * as second from './second/legal'

export const LEGAL = pick(main.LEGAL, second.LEGAL)
export { BY_SCREEN, BY_TYPE, BY_STEP, BY_CONTROL, BY_CUT } from './main/legal'
