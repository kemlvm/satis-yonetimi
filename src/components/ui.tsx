import { ReactNode, useMemo } from 'react'
import { marked } from 'marked'
import { TOPIC_NAMES, TOPIC_SHORT, DIFF_NAMES } from '../data/core'

export function Md({ text, className = '' }: { text: string; className?: string }) {
  const html = useMemo(() => {
    const cleaned = text.replace(/\u{1F9E0}/gu, 'HAFIZA: ').replace(/⚠️/gu, 'DİKKAT: ').replace(/🎯/gu, 'SINAV: ')
    const html = marked.parse(cleaned, { gfm: true, breaks: false, async: false }) as string
    let out = html.replace(/==(.+?)==/g, '<mark>$1</mark>')
    // Okuma kolaylığı: HAFIZA / SINAV / DİKKAT paragraflarını callout kutusuna çevir
    out = out.replace(/<p>HAFIZA:\s*([\s\S]*?)<\/p>/g, '<div class="callout callout-memo"><span class="callout-tag">Hafıza</span>$1</div>')
    out = out.replace(/<p>SINAV:\s*([\s\S]*?)<\/p>/g, '<div class="callout callout-exam"><span class="callout-tag">Sınav</span>$1</div>')
    out = out.replace(/<p>DİKKAT:\s*([\s\S]*?)<\/p>/g, '<div class="callout callout-warn"><span class="callout-tag">Dikkat</span>$1</div>')
    out = out.replace(/<h2>SINAV:\s*([\s\S]*?)<\/h2>/g, '<h2 class="exam-note-title">$1</h2>')
    return out
  }, [text])
  return <div className={`notes ${className}`} dangerouslySetInnerHTML={{ __html: html }} />
}

/** Sayfa yüklenirken iskelet (Suspense fallback) */
export function PageSkeleton() {
  return (
    <div className="page-body space-y-4" aria-label="Yükleniyor">
      <div className="skeleton h-8 w-52" />
      <div className="skeleton h-4 w-80 max-w-full" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[0, 1, 2, 3].map(i => <div key={i} className="skeleton h-20" />)}
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2"><div className="skeleton h-36" /><div className="skeleton h-48" /></div>
        <div className="space-y-4"><div className="skeleton h-56" /><div className="skeleton h-36" /></div>
      </div>
    </div>
  )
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
