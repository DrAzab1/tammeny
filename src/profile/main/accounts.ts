import { l, type L } from '../../rules'
import type { Door } from '../../accounts'
import type { Role } from '../../flow'
import { pick } from '../id'

// Demo accounts, and the units that take a step of their own.
/** Departments of the structure that take a step of their own in the requests. */
export const UNIT_ROLE: Record<number, Role> = { 2: 'prevent', 4: 'profs', 6: 'minister', 12: 'quality', 24: 'it', 27: 'hr', 28: 'audit', 29: 'legal', 42: 'license', 57: 'council', 94: 'takleef', 100: 'budget', 101: 'buy', 102: 'fund', 109: 'hr' }
export const UNIT_ORG: Record<number, string> = { 1: 'curative', 2: 'preventive', 3: 'primary', 9: 'smc', 10: 'mental', 24: 'digital', 28: 'audit' }
/** Employee files that belong to a demo user. */
export const FILES: Record<string, string> = { 'uhead@f:tun': 'W-01', 'nurse@f:mal/obgyn': 'W-02', 'charge@f:mal/obgyn': 'W-03', 'pharm@f:mal': 'W-05', 'famdoc@f:del': 'W-06', 'radtech@f:min': 'W-07', 'spec@n109': 'W-08', 'spec@n38': 'W-09', 'charge@f:pss': 'W-10', 'chemist@f:mal': 'W-11', 'auditor@n28': 'W-12' }

/** People with more than one capacity: they choose after sign-in and can switch at any time. */
export const SAME: string[][] = [['hhead@f:mal', 'consult@f:mal'], ['spec@n100', 'pt:g1']]
/** Posts whose departments exist only in the full structure. */
const NEW = pick({
  give: ['resco@f:mal', 'hrepan@f:mal', 'educator@f:tun', 'ivpharm@f:mal', 'oncpharm@f:mal', 'drugpharm@f:mal', 'oncnurse@f:mal', 'anaes@f:mal', 'midwife@f:mal', 'psych@f:mal', 'diet@f:mal', 'physio@f:mal', 'social@f:mal', 'blood@f:mal', 'kitchen@f:mal', 'sterile@f:mal', 'bedco@f:mal', 'coder@f:mal', 'rps@f:mal', 'labdoc@f:mal', 'path@f:mal', 'histo@f:mal', 'raddoc@f:mal', 'rttech@f:mal', 'medphys@f:mal', 'speech@f:mal', 'resp@f:mal', 'occther@f:mal', 'audio@f:mal', 'optic@f:mal', 'prosth@f:mal', 'toxdoc@f:mal', 'porter@f:mal', 'admit@f:mal', 'ptexp@f:mal', 'cashier@f:mal', 'fhr@f:mal', 'fbuy@f:mal', 'flaw@f:mal', 'plant@f:mal', 'hsafe@f:mal', 'clean@f:mal', 'waste@f:mal', 'morgue@f:mal', 'guard@f:mal'],
  work: ['volco@ds:a1', 'schooldoc@ds:a1', 'occdoc@gov:dma', 'vector@gov:dma', 'convoy@n111', 'call@n37', 'offmgr@n31', 'crisis@n41', 'spokes@n34', 'protocol@n33', 'payspec@n109', 'dkeeper@n99', 'accsec@n99', 'biostat@n99', 'repan@n99', 'spec@n97', 'outcheck@n97', 'grepan@gov:dma'],
  body: ['bdriver@b:amb', 'fsinsp@b:fsafe', 'dpreview@b:dpc', 'uresearch@b:univ', 'ethsec@b:ethics'],
  lead: ['meddir@f:mal'],
}, { give: [], work: [], body: [], lead: [] })
/** The short lists on the sign-in page. */
export const DEMO: Record<Door, string[]> = {
  ask: ['pt:p1', 'pt:g1', 'pt:p3', 'pt:f1'],
  give: ['famdoc@f:tun', 'dentist@f:tun', 'unurse@f:tun', 'visitor@f:tun', 'ward@f:mal/obgyn', 'consult@f:mal', 'doctor@f:mal/er', 'nurse@f:mal/obgyn', 'pharm@f:mal', 'cpharm@f:mal', 'hpharm@f:mal', 'chemist@f:mal', 'radtech@f:min', 'desk@f:mal', 'accounts@f:mal', ...NEW.give],
  work: ['spec@n100', 'spec@n109', 'gspec@gov:dma', 'inspector@gov:dma', 'stat@ds:a1', 'auditor@n28', 'structure@n107', 'privacy@f:mal', ...NEW.work],
  lead: ['watch@st:pres', 'watch@st:cab', 'minister@top', 'vice@top', 'assistant@top', 'aide@top', 'advisor@top', 'head@n5', 'head@n1', 'under@gov:dma', 'governor@gov:dma', 'pcare@gov:dma', 'head@n13', 'head@n57', 'head@n36', 'head@n109', 'head@n112', 'dhead@ds:a1', 'hhead@f:mal', ...NEW.lead, 'uhead@f:tun'],
  body: ['reviewer@b:uhia', 'ucontract@b:uhia', 'ejoin@b:eha', 'areg@b:acc', 'ahigh@b:acc', 'dshort@b:drug', 'bodyhead@b:drug', 'pstore@b:proc', 'irefer@b:hio', 'grefer@b:gothi', 'cprice@b:cco', 'vbeds@b:univ', 'hroll@b:council', 'ssites@b:synd', 'lsub@b:liab', 'bcall@b:amb', ...NEW.body, 'owner@p:pv2', 'pvmgr@p:pv1'],
}

/** The four people who stand for each entry. The full list is one press away. */
export const FOUR: Record<Door, string[]> = {
  ask: ['pt:p1', 'pt:g1', 'pt:p3', 'pt:f1'],
  give: ['famdoc@f:tun', 'nurse@f:mal/obgyn', 'pharm@f:mal', 'desk@f:mal'],
  work: ['spec@n100', 'spec@n109', 'inspector@gov:dma', 'auditor@n28'],
  lead: ['minister@top', 'under@gov:dma', 'hhead@f:mal', 'uhead@f:tun'],
  body: ['areg@b:acc', 'dshort@b:drug', 'bcall@b:amb', 'ucontract@b:uhia'],
}
/** The words on the sign-in button for them. */
export const AS: Record<string, L> = {
  'pt:p1': l('ادخل كمريض', 'Enter as a patient'), 'pt:g1': l('ادخل كمواطن', 'Enter as a citizen'), 'pt:p3': l('ادخل كولي أمر', 'Enter as a parent'), 'pt:f1': l('ادخل كمريض', 'Enter as a patient'),
  'famdoc@f:tun': l('ادخل كطبيبة أسرة', 'Enter as a family doctor'), 'nurse@f:mal/obgyn': l('ادخل كممرضة', 'Enter as a nurse'), 'pharm@f:mal': l('ادخل كصيدلي', 'Enter as a pharmacist'), 'desk@f:mal': l('ادخل كموظف استقبال', 'Enter as a receptionist'),
  'spec@n100': l('ادخل كأخصائي', 'Enter as a specialist'), 'spec@n109': l('ادخل كأخصائية', 'Enter as a specialist'), 'inspector@gov:dma': l('ادخل كمفتش', 'Enter as an inspector'), 'auditor@n28': l('ادخل كمراجعة داخلية', 'Enter as an internal auditor'),
  'under@gov:dma': l('ادخل كمديرة {directorate}', 'Enter as {directorate} head'), 'hhead@f:mal': l('ادخل كمدير مستشفى', 'Enter as a hospital manager'), 'uhead@f:tun': l('ادخل كمدير وحدة', 'Enter as a unit manager'),
  'areg@b:acc': l('ادخل كمديرة التسجيل', 'Enter as the registration manager'), 'dshort@b:drug': l('ادخل كمدير النواقص', 'Enter as the shortages manager'), 'bcall@b:amb': l('ادخل كمتلقي بلاغ', 'Enter as a call taker'), 'ucontract@b:uhia': l('ادخل كمديرة التعاقدات', 'Enter as the contracts manager'),
}
