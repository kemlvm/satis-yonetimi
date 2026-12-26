// Ortak veri tipleri
export type MCQ = { id: string; topic: string; sub: string; diff: 1 | 2 | 3; q: string; o: string[]; a: number; e: string; p: string }
export type TF = { id: string; topic: string; q: string; a: boolean; e: string; p: string }
export type Blank = { id: string; topic: string; q: string; a: string; alt: string[]; e: string; p: string }
export type MatchSet = { id: string; topic: string; title: string; pairs: { l: string; r: string }[] }
export type OrderSet = { id: string; topic: string; title: string; items: string[]; e: string; p: string }
export type Classical = { id: string; src: string; diff: string; topic: string; pages: string; q: string; a: string }
export type Flashcard = { id: string; front: string; back: string; pages: string; topic: string }
export type CaseItem = { id: string; title: string; md: string }
export type Topic = { id: string; title: string; pages: string; md: string }

export const TOPIC_NAMES: Record<string, string> = {
  b02: 'Bölüm 2 — Satış ve Satışçılık Mesleği',
  b03: 'Bölüm 3 — Tüketim Psikolojisi',
  b04: 'Bölüm 4 — Satışta İletişim',
  b05: 'Bölüm 5 — Satış Süreci',
  b06: 'Bölüm 6 — Satışta Sunum',
  b07: 'Bölüm 7 — İtiraz ve Kapama',
  b08: 'Bölüm 8 — Satış Yönetimi',
  b09: 'Bölüm 9 — Planlama ve Bütçeleme',
  b11: 'Bölüm 11 — Motivasyon',
  ek: 'Ek — Tahta Konuları',
}
export const TOPIC_SHORT: Record<string, string> = {
  b02: 'B2', b03: 'B3', b04: 'B4', b05: 'B5', b06: 'B6', b07: 'B7', b08: 'B8', b09: 'B9', b11: 'B11', ek: 'Ek',
}
export const DIFF_NAMES: Record<number, string> = { 1: 'Kolay', 2: 'Orta', 3: 'Zor' }
