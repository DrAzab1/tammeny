import { l } from '../../rules'
/** Invented lines of a monthly statement, and yearly leave by kind. */
export const PAYLINES = [{ name: l('الأساسي', 'Basic pay'), n: 6200 }, { name: l('حوافز', 'Incentives'), n: 1450 }, { name: l('بدل نوبات', 'Shift allowance'), n: 800 }, { name: l('استقطاعات', 'Deductions'), n: 910 }]
export const LEAVE_DAYS = [{ name: l('اعتيادية', 'Annual'), n: 21 }, { name: l('عارضة', 'Casual'), n: 6 }]
