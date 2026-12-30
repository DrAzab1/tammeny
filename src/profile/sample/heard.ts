// What people type in their own words, spelled as they say it. These are matched and never shown.
export const DANGER = ['بلعت سم', 'بلع سم', 'شرب سم', 'شربت سم', 'سم فار', 'كلور', 'بلع حبوب كتير', 'جرعه زايده', 'ازمه قلبيه', 'جلطه', 'حادثه', 'مش بيرد عليا', 'مش قادر اتنفس', 'بينزف', 'بتنزف', 'بنزف', 'مخنوق ومش قادر اتنفس', 'poison', 'overdose', 'heart attack', 'stroke', 'قادر اتنفس', 'قادره تتنفس', 'لا يتنفس', 'بيتنفس', 'فاقد الوعي', 'فقد الوعي', 'اغمي', 'تشنج', 'نزيف شديد', 'صدري', 'في الصدر', 'انتحر', 'اموت نفسي', 'cannot breathe', "can't breathe", 'can’t breathe', 'not breathing', 'chest pain', 'unconscious', 'passed out', 'seizure', 'heavy bleeding', 'kill myself', 'suicide']
export const HEARD: Record<string, string[]> = {
  fever: ['حراره', 'سخن', 'سخونه', 'حمي', 'fever', 'temperature'],
  tooth: ['سنان', 'ضرس', 'سنه', 'tooth', 'teeth', 'dental'],
  preg: ['حامل', 'حمل', 'pregnan'],
  head: ['صداع', 'headache'],
  belly: ['بطن', 'مغص', 'معده', 'belly', 'stomach', 'abdom'],
  vacc: ['تطعيم', 'vaccin'],
  med: ['دواء', 'الدوا', 'روشته', 'refill', 'medicine', 'prescription'],
  lab: ['تحليل', 'تحاليل', 'lab test', 'blood test'],
  scan: ['اشعه', 'x-ray', 'xray', 'scan'],
}
/** What Hajj Mohamed writes in the first film. */
export const SAID = { ar: 'عايز دكتور يكلمني', en: 'I want a doctor to call me' }
