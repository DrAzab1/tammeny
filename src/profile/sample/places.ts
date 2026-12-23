import { DAY, FAC_TYPES, govOfDistrict, type Affiliation, type Fac, type Places } from '../../places'
import { BODIES } from '../places'
import { l } from '../../rules'

// Invented facilities.
export function seedPlaces(now: number): Places {
  const start = now - 3000 * DAY, all = ['visit', 'test', 'med', 'family', 'money', 'paper', 'prevent', 'support', 'voice'], office = ['family', 'paper', 'prevent', 'voice']
  const f = (id: string, ar: string, en: string, type: string, district: string, body: string, then?: Affiliation): Fac =>
    ({ id, name: l(ar, en), type, gov: govOfDistrict(district), district, services: type === 'office' ? office : all, aff: [{ body, from: start }, ...(then ? [then] : [])] })
  const joined = { body: 'eha', from: now - 200 * DAY, no: '112/2026 (توضيحي)' }
  return {
    facTypes: FAC_TYPES, bodies: BODIES,
    facs: [
      f('mal', 'مستشفى الأمل التوضيحي', 'Al-Amal Sample Hospital', 'hospital-general', 'a1', 'curative'),
      f('min', 'مستشفى الشفاء التوضيحي', 'Al-Shifa Sample Hospital', 'hospital-general', 'a3', 'curative'),
      f('dei', 'مستشفى الرجاء التوضيحي', 'Al-Ragaa Sample Hospital', 'hospital-central', 'a2', 'curative'),
      f('tun', 'وحدة النور التوضيحية', 'Al-Nour sample unit', 'unit', 'a1', 'primary'),
      f('ash', 'وحدة الزهور التوضيحية', 'Al-Zohour sample unit', 'unit', 'a1', 'primary'),
      f('del', 'وحدة الوادي التوضيحية', 'Al-Wadi sample unit', 'unit', 'a2', 'primary'),
      f('mlo', 'مكتب صحة توضيحي', 'Sample health office', 'office', 'a1', 'preventive'),
      f('pss', 'مستشفى البحر التوضيحي', 'Al-Bahr Sample Hospital', 'hospital-general', 'b1', 'curative', joined),
      f('psu', 'وحدة الشاطئ التوضيحية', 'Al-Shatea sample unit', 'unit', 'b2', 'primary', joined),
      f('a', 'مستشفى (أ) التوضيحي', 'Sample hospital (A)', 'hospital-teaching', 'b1', 'gothi'),
      f('b', 'مستشفى (ب) التوضيحي', 'Sample hospital (B)', 'hospital', 'b1', 'cco'),
      f('c', 'مركز طب أسرة (ج) التوضيحي', 'Sample family medicine centre (C)', 'family-centre', 'b2', 'smc'),
      f('ax1', 'مستشفى الميناء التوضيحي', 'Al-Mina Sample Hospital', 'hospital', 'b2', 'hio'),
      f('ax2', 'مستشفى الهدوء التوضيحي للصحة النفسية', 'Al-Hodoo Sample Mental Health Hospital', 'hospital-mental', 'b2', 'mental'),
    ],
  }
}
