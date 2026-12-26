import { ReactNode, useMemo } from 'react'
import { marked } from 'marked'
import { TOPIC_NAMES, TOPIC_SHORT, DIFF_NAMES } from '../data/core'

export function Md({ text, className = '' }: { text: string; className?: string }) {
  const html = useMemo(() => {
    const cleaned = text.replace(/\u{1F9E0}/gu, 'HAFIZA: ').replace(/⚠️/gu, 'DİKKAT: ').replace(/🎯/gu, 'SINAV: ')
    const html = marked.parse(cleaned, { gfm: true, breaks: false, async: false }) as string
    return html.replace(/==(.+?)==/g, '<mark>$1</mark>')
  }, [text])
  return <div className={`notes ${className}`} dangerouslySetInnerHTML={{ __html: html }} />
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`card p-4 sm:p-5 ${className}`}>{children}</div>
}

export function Badge({ children, tone = 'slate' }: { children: ReactNode; tone?: 'slate' | 'navy' | 'green' | 'red' | 'amber' | 'blue' }) {
  const tones: Record<string, string> = {
    slate: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
    navy: 'bg-[#12345f]/10 text-[#12345f] dark:bg-blue-500/15 dark:text-blue-300',
    green: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
    red: 'bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300',
    amber: 'bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300',
    blue: 'bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300',
  }
  return <span className={`chip ${tones[tone]}`}>{children}</span>
}

export function TopicBadge({ topic }: { topic: string }) {
  return <Badge tone="navy">{TOPIC_SHORT[topic] ?? topic}</Badge>
}

export function DiffBadge({ diff }: { diff: number }) {
  return <Badge tone={diff === 1 ? 'green' : diff === 2 ? 'amber' : 'red'}>{DIFF_NAMES[diff] ?? diff}</Badge>
}

export function Progress({ value, className = '' }: { value: number; className?: string }) {
  return (
    <div className={`h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800 ${className}`}>
      <div className="h-full rounded-full bg-[#12345f] transition-all duration-500 dark:bg-blue-500" style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </div>
  )
}

export function StatCard({ icon, label, value, sub, tone = 'navy' }: { icon: ReactNode; label: string; value: ReactNode; sub?: string; tone?: 'navy' | 'green' | 'red' | 'amber' | 'slate' }) {
  const bg: Record<string, string> = {
    navy: 'bg-[#12345f]/8 text-[#12345f] dark:bg-blue-500/15 dark:text-blue-300',
    green: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
    red: 'bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300',
    amber: 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
    slate: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
  }
  return (
    <div className="card flex items-center gap-3 p-4">
      <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${bg[tone]}`}>{icon}</div>
      <div className="min-w-0">
        <div className="truncate text-[10px] font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400 sm:text-[11px]">{label}</div>
        <div className="text-xl font-bold leading-tight text-slate-900 dark:text-white">{value}</div>
        {sub && <div className="truncate text-xs text-slate-500 dark:text-slate-400">{sub}</div>}
      </div>
    </div>
  )
}

export function PageHeader({ title, sub, right }: { title: string; sub?: string; right?: ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="h1">{title}</h1>
        {sub && <p className="muted mt-0.5 text-sm">{sub}</p>}
      </div>
      {right && <div className="flex flex-wrap items-center gap-2">{right}</div>}
    </div>
  )
}

export function Empty({ icon, title, text, action }: { icon: ReactNode; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="card flex flex-col items-center justify-center gap-2 p-8 text-center">
      <div className="text-slate-400 dark:text-slate-500">{icon}</div>
      <div className="font-semibold text-slate-800 dark:text-slate-100">{title}</div>
      {text && <p className="muted max-w-md text-sm">{text}</p>}
      {action}
    </div>
  )
}

export function topicName(id: string) { return TOPIC_NAMES[id] ?? id }
