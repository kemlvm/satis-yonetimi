import type { MCQ, TF, Blank, MatchSet, OrderSet, Classical, Flashcard, CaseItem, Topic } from './core'
import { q02 } from './q02'
import { q03 } from './q03'
import { q04 } from './q04'
import { q05 } from './q05'
import { q06 } from './q06'
import { q07 } from './q07'
import { q08 } from './q08'
import { q09 } from './q09'
import { q11 } from './q11'
import { qek } from './qek'
import { tf, blanks, matchSets, orderSets } from './other'
import topicsRaw from './topics.json'
import classicalRaw from './classical.json'
import casesRaw from './cases.json'
import flashcardsRaw from './flashcards.json'
import quickRaw from './quick.json'

export const mcqs: MCQ[] = [...q02, ...q03, ...q04, ...q05, ...q06, ...q07, ...q08, ...q09, ...q11, ...qek]
export const tfs: TF[] = tf
export const blankQs: Blank[] = blanks
export const matches: MatchSet[] = matchSets
export const orders: OrderSet[] = orderSets
export const topics = topicsRaw as Topic[]
export const classical = classicalRaw as Classical[]
export const cases = casesRaw as CaseItem[]
export const flashcards = flashcardsRaw as Flashcard[]
export const quick = quickRaw as {
  numbers: string; qa30: { n: number; q: string; a: string; pages: string }[];
  confuse: { pair: string; note: string }[]; qa50: { n: number; q: string; a: string; pages: string }[]
}
export type { MCQ, TF, Blank, MatchSet, OrderSet, Classical, Flashcard, CaseItem, Topic }
export { TOPIC_NAMES, TOPIC_SHORT, DIFF_NAMES } from './core'
