import { l, type L } from '../../rules'
import type { IconName } from '../../Icon'

// Where each service is given. One table: the steps of a request and the badge of its service both come from it.
// It is a proposal. The owner of each service has to approve it.
export type Mode = 'phone' | 'remote' | 'place' | 'home' | 'ward' | 'urgent'
export const MODES: Record<Mode, { i: IconName; name: L }> = {
  phone: { i: 'phone', name: l('من هاتفك الآن', 'On your phone now') }, remote: { i: 'ring', name: l('عن بعد', 'Remote') }, place: { i: 'pin', name: l('في المكان', 'In person') },
  home: { i: 'home', name: l('في منزلك', 'At your home') }, ward: { i: 'hospital', name: l('أثناء إقامتك في المستشفى', 'During your hospital stay') }, urgent: { i: 'sos', name: l('طارئ', 'Urgent') },
}
/** Service numbers of the five doors, under the ways they are given, in order. */
export const GIVEN: [Mode[], string][] = [
  [['phone'], '1 2 3 4 6 10 14 26 28 29 33 34 35 38 40 58 59 62 63 66 67 69 166'],
  [['remote'], '9 30 31 39 46 49 60 64 65 70 71 72 75 79 80 82 83 84 92 105 112 117 131 135 136 137 138 142 143 148 150 151 152 153 155 156 158 160 161 163'],
  [['remote', 'place'], '8 16 22 25 85 93 96 100 102 113 132 146 149 24 32 47 50 53 76 106 118 121 139 147 157 159 68 134'],
  [['place'], '5 7 12 15 17 19 20 23 37 41 89 90 95 101 110 130 140 141 144 145 162 164 11 13 21 27 42 51 56 81 86 87 91 97 98 99 103 104 107 108 165 54 55 77 78 133'],
  [['home'], '36 61 111 127 128 129 154'], [['remote', 'home'], '57'], [['home', 'place'], '18 52'],
  [['ward'], '43 44 45 48 119 120 122 123 124 125 126'], [['urgent'], '73 74 88 94 109 114 115 116'],
]
/** Requests of the first catalogue that are not one of the numbered services. */
export const GIVEN_MORE: Record<string, Mode[]> = {
  explain: ['remote'], homevisit: ['home'], transport: ['home'], approval: ['remote'], estimate: ['remote'], refund: ['remote'], copy: ['remote'], fix: ['remote'], delegate: ['remote'], praise: ['remote'], sideeffect: ['remote'],
  mental: ['remote', 'place'], addiction: ['remote', 'place'], palliative: ['remote', 'home'], m75: ['remote'], m157: ['remote'],
}
/** Remote services where someone calls, and those that answer a question. The rest are applications answered in writing. */
export const CALLS = 'tele second m9 m49 m75 mental addiction'.split(' ')
export const QUESTIONS = 'm39 m159 m100 explain'.split(' ')
/** Places that are not a facility on the list. */
export const ELSEWHERE: Record<string, L> = { m5: l('القافلة', 'The convoy'), travel: l('مكتب صحة السفر', 'The travel health office'), m21: l('المدرسة', 'The school') }
/** Their name is never shown in an alert, a list of requests or to anyone who acts for the person. */
export const QUIET = ['m104', 'm89']
/** First aid that already exists on the platform, for each urgent service. Nothing else is advised before a medical committee approves it. */
export const AID_FOR: Record<string, string[]> = { sos: ['aid3', 'aid2'], bed: ['aid3'], m111: ['aid1', 'aid2'], m83: [], m109: [], m110: [], m104: [], m89: [] }
