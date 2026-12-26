import type { MCQ } from './core'
export const Q = (id: string, sub: string, diff: 1 | 2 | 3, q: string, o: string[], a: number, e: string, p: string): MCQ =>
  ({ id, topic: id.split('-')[0], sub, diff, q, o, a, e, p })
