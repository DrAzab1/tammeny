import type { Role } from '../../flow'

// Demo data and settings used by accounts.ts.
/** The person who normally plays each part, used when another user is needed to go on. */
export const PLAYS: Record<Role, string> = {
  citizen: 'pt:g1', emp: 'spec@n100', head: 'head@n36', sector: 'head@n1', minister: 'minister@top', budget: 'spec@n100', buy: 'spec@n101', tech: 'engineer@f:mal', store: 'store@f:mal', pay: 'accounts@f:mal', legal: 'spec@n29', hr: 'spec@n109', it: 'spec@n24', gov: 'structure@n107', audit: 'auditor@n28', governor: 'governor@gov:dma', pcare: 'pcare@gov:dma',
  unit: 'famdoc@f:tun', hospital: 'desk@f:mal', pharm: 'pharm@f:mal', insurer: 'reviewer@b:uhia', council: 'spec@n57', fund: 'spec@n102', license: 'spec@n42', prevent: 'spec@n2', quality: 'spec@n12', takleef: 'spec@n94', profs: 'head@n4', master: 'structure@n107',
}
export const DEPT_POST: Record<string, string> = { unit: 'famdoc@f:tun', dental: 'dentist@f:tun', vacc: 'unurse@f:tun/vacc', clinic: 'doctor@f:mal/clinic', lab: 'chemist@f:mal', path: 'chemist@f:mal/path', rad: 'radtech@f:min', blood: 'blood@f:mal', pharm: 'pharm@f:mal', physio: 'physio@f:mal', diet: 'diet@f:mal', infect: 'infect@f:mal', social: 'social@f:mal', desk: 'desk@f:mal', records: 'records@f:mal', finance: 'accounts@f:mal', endo: 'nurse@f:mal/endo', obgyn: 'ward@f:mal/obgyn' }
export const ORG_LEAD: Record<string, string> = { minister: 'head@n6', primary: 'head@n3', curative: 'head@n1', preventive: 'head@n2', audit: 'head@n28', digital: 'head@n24', smc: 'head@n9', mental: 'head@n10', dirA: 'under@gov:dma', dirB: 'under@gov:dmb', disA1: 'dhead@ds:a1', disA2: 'dhead@ds:a2' }
export const ORG_STAFF: Record<string, string> = { minister: 'spec@n6', primary: 'spec@n3', curative: 'spec@n1', preventive: 'spec@n2', audit: 'auditor@n28', digital: 'spec@n24', smc: 'spec@n9', mental: 'spec@n10', dirA: 'gspec@gov:dma', dirB: 'gspec@gov:dmb', disA1: 'stat@ds:a1', disA2: 'stat@ds:a2', uhia: 'reviewer@b:uhia' }
