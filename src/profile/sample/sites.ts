import { l, type L } from '../../rules'

// Private facilities, all invented and only in the sample governorates.
export type SiteKind = 'clinic' | 'special' | 'center' | 'hospital' | 'rest' | 'lab' | 'rad' | 'pharmacy'
export interface PrivSite { id: string; name: L; kind: SiteKind; gov: string; dist: string; beds: number }
const P = (id: string, kind: SiteKind, gov: string, dist: string, beds: number, ar: string, en: string): PrivSite => ({ id, kind, gov, dist, beds, name: l(ar, en) })
export const PRIV: PrivSite[] = [
  P('pv1', 'hospital', 'dma', 'a1', 40, 'مستشفى الواحة الخاص التوضيحي', 'Al-Waha private hospital (sample)'),
  P('pv2', 'clinic', 'dma', 'a1', 2, 'عيادة السلام التوضيحية', 'Al-Salam clinic (sample)'),
  P('pv3', 'center', 'dma', 'a2', 12, 'مركز الياسمين للجراحة التوضيحي', 'Al-Yasmin surgery centre (sample)'),
  P('pv4', 'lab', 'dma', 'a1', 0, 'معمل النهر التوضيحي', 'Al-Nahr laboratory (sample)'),
  P('pv5', 'rad', 'dma', 'a3', 0, 'مركز الضوء للأشعة التوضيحي', 'Al-Daw imaging centre (sample)'),
  P('pv6', 'pharmacy', 'dma', 'a1', 0, 'صيدلية الربيع التوضيحية', 'Al-Rabie pharmacy (sample)'),
  P('pv7', 'special', 'dmb', 'b1', 4, 'عيادة البحر التخصصية التوضيحية', 'Al-Bahr specialised clinic (sample)'),
  P('pv8', 'rest', 'dmb', 'b2', 30, 'دار الندى للنقاهة التوضيحية', 'Al-Nada recovery home (sample)'),
]
export const privOf = (id: string): PrivSite => PRIV.find((x) => x.id === id) ?? PRIV[0]
