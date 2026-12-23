import { l, type L } from '../../rules'
import * as main from '../main/places'

const NAME: Record<string, L> = { hio: l('صندوق العاملين التوضيحي', 'Sample Workers’ Fund'), gothi: l('مستشفيات التعليم التوضيحية', 'Sample Teaching Hospitals'), cco: l('جمعية الرعاية التوضيحية', 'Sample Care Society'), eha: l('{body.care}', '{body.care}'), univ: l('مجلس الجامعات التوضيحي', 'Sample Universities Board') }
export const BODIES = main.BODIES.map((b) => ({ ...b, name: NAME[b.id] ?? b.name }))
export const SAMPLE_GOVS = [{ id: 'dma', name: l('ولاية الشمال التوضيحية', 'Sample North Province') }, { id: 'dmb', name: l('ولاية الجنوب التوضيحية', 'Sample South Province') }]
