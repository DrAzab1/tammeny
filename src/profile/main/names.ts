import { l, type L } from '../../rules'

// Invented names of people.
export const M = 'أحمد Ahmed|محمود Mahmoud|كريم Karim|طارق Tarek|هشام Hesham|سامح Sameh|عمرو Amr|وائل Wael|ياسر Yasser|شريف Sherif|أيمن Ayman|حسام Hossam|علاء Alaa|رامي Ramy|خالد Khaled|إيهاب Ehab|باسم Bassem|نادر Nader'.split('|')
export const W = 'منى Mona|هبة Heba|سارة Sara|نهى Noha|أمل Amal|دينا Dina|رانيا Rania|إيمان Eman|شيماء Shaimaa|نجلاء Naglaa|ياسمين Yasmine|سلوى Salwa|هالة Hala|مروة Marwa|داليا Dalia|ريهام Reham'.split('|')
export const F = 'عبد الحميد Abdel Hamid|السيد Elsayed|رشدي Roshdy|فوزي Fawzy|الشناوي El Shennawy|عبد الرازق Abdel Razek|زيدان Zidan|البدري El Badry|حافظ Hafez|رضوان Radwan|شاهين Shahin|عبد العال Abdel Aal|منصور Mansour|الجمال El Gammal|عطية Attia|بدران Badran|الصاوي El Sawy|نصار Nassar|خليفة Khalifa|سليمان Soliman'.split('|')
/** Demo users who already appear in the stories and in the employee files keep the same name everywhere. */
export const KNOWN: Record<string, L> = {
  'visitor@f:tun': l('سعاد محمود', 'Soad Mahmoud'), 'famdoc@f:tun': l('د. منى حسن', 'Dr. Mona Hassan'), 'uhead@f:tun': l('د. سامح فوزي', 'Dr. Sameh Fawzy'), 'nurse@f:mal/obgyn': l('نهى سالم', 'Noha Salem'), 'charge@f:mal/obgyn': l('رامي عادل', 'Ramy Adel'), 'pharm@f:mal': l('د. وائل شريف', 'Dr. Wael Sherif'), 'famdoc@f:del': l('د. دينا رشاد', 'Dr. Dina Rashad'),
  'radtech@f:min': l('تامر حلمي', 'Tamer Helmy'), 'spec@n109': l('منال عبده', 'Manal Abdo'), 'spec@n38': l('حازم بدر', 'Hazem Badr'), 'charge@f:pss': l('لمياء حسن', 'Lamia Hassan'), 'chemist@f:mal': l('أيمن زكي', 'Ayman Zaki'), 'auditor@n28': l('سلوى كامل', 'Salwa Kamel'), 'spec@n100': l('كريم محمد', 'Karim Mohamed'),
}
export const ONLY_WOMEN = ['visitor', 'visits', 'midwife']
export const WOMEN = ['visitor@f:tun', 'famdoc@f:tun', 'nurse@f:mal/obgyn', 'famdoc@f:del', 'spec@n109', 'charge@f:pss', 'auditor@n28']
