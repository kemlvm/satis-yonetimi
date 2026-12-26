import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { CheckCircle2, Info, AlertTriangle, RefreshCw, X, WifiOff, Sparkles, Loader2, Keyboard, ArrowRight, BookOpen } from 'lucide-react'

/* ============ Toast (global) ============ */
export type ToastKind = 'success' | 'info' | 'error' | 'update'
type ToastItem = { id: number; msg: string; kind: ToastKind; action?: { label: string; onClick: () => void }; sticky?: boolean }
let toastSeq = 0
let pushToast: ((t: ToastItem) => void) | null = null
export function toast(msg: string, kind: ToastKind = 'success', action?: { label: string; onClick: () => void }, sticky = false) {
  pushToast?.({ id: ++toastSeq, msg, kind, action, sticky })
}

/* ============ Confirm (global) ============ */
export type ConfirmOpts = { title: string; message?: string; confirmText?: string; cancelText?: string; danger?: boolean }
let confirmHandler: ((o: ConfirmOpts) => Promise<boolean>) | null = null
export function confirmDialog(o: ConfirmOpts): Promise<boolean> {
  if (confirmHandler) return confirmHandler(o)
  return Promise.resolve(window.confirm(`${o.title}\n${o.message ?? ''}`))
}

/* ============ Preparing overlay (global) ============ */
let prepHandler: ((label: string) => () => void) | null = null
export async function withPreparing<T>(label: string, fn: () => T | Promise<T>, minMs = 380): Promise<T> {
  const done = prepHandler?.(label) ?? (() => {})
  const t0 = Date.now()
  try { return await fn() } finally {
    const wait = Math.max(0, minMs - (Date.now() - t0))
    setTimeout(done, wait)
  }
}

/* ============ Modal ============ */
export function Modal({ open, onClose, title, children, footer, wide = false, sheet = false }: {
  open: boolean; onClose: () => void; title?: ReactNode; children: ReactNode; footer?: ReactNode; wide?: boolean; sheet?: boolean
}) {
  const panelRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    function onKey(e: KeyboardEvent) { if (e.key === 'Escape') { e.preventDefault(); onClose() } }
    document.addEventListener('keydown', onKey)
    const t = setTimeout(() => {
      const el = panelRef.current
      if (!el) return
      const focusables = el.querySelectorAll<HTMLElement>('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')
      ;(focusables[0] ?? el).focus()
    }, 30)
    return () => { document.body.style.overflow = prevOverflow; document.removeEventListener('keydown', onKey); clearTimeout(t) }
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center sm:items-center" role="presentation">
      <div className="modal-backdrop absolute inset-0 bg-slate-950/45 backdrop-blur-[3px]" onClick={onClose} />
      <div
        ref={panelRef} role="dialog" aria-modal="true" tabIndex={-1}
        className={`modal-panel relative z-10 max-h-[88vh] w-full overflow-y-auto rounded-t-3xl border border-slate-200 bg-white p-5 shadow-2xl outline-none sm:rounded-3xl sm:p-6 dark:border-slate-700 dark:bg-slate-900 ${wide ? 'sm:max-w-2xl' : 'sm:max-w-md'} ${sheet ? 'sheet-on-mobile' : ''}`}
      >
        <div className="mb-3 flex items-start justify-between gap-3">
          <div className="text-lg font-bold text-slate-900 dark:text-white">{title}</div>
          <button onClick={onClose} aria-label="Kapat" className="btn-ghost !h-8 !w-8 shrink-0 !p-0"><X size={16} /></button>
        </div>
        <div>{children}</div>
        {footer && <div className="mt-5 flex flex-wrap justify-end gap-2">{footer}</div>}
      </div>
    </div>
  )
}

/* ============ FeedbackHost: toast + confirm + preparing + offline + PWA güncelleme + onboarding ============ */
export function FeedbackHost() {
  const [toasts, setToasts] = useState<ToastItem[]>([])
  const [confirmState, setConfirmState] = useState<(ConfirmOpts & { resolve: (v: boolean) => void }) | null>(null)
  const [prep, setPrep] = useState<string | null>(null)
  const [offline, setOffline] = useState(typeof navigator !== 'undefined' ? !navigator.onLine : false)
  const [updateReady, setUpdateReady] = useState(false)

  const dismiss = useCallback((id: number) => setToasts(t => t.map(x => x.id === id ? { ...x, hiding: true } as ToastItem & { hiding?: boolean } : x)), [])
  const remove = useCallback((id: number) => setToasts(t => t.filter(x => x.id !== id)), [])

  useEffect(() => {
    pushToast = (t) => {
      setToasts(prev => [...prev.slice(-3), t])
      const ms = t.sticky ? 9000 : 2800
      setTimeout(() => dismiss(t.id), ms)
      setTimeout(() => remove(t.id), ms + 260)
    }
    confirmHandler = (o) => new Promise<boolean>(resolve => setConfirmState({ ...o, resolve }))
    prepHandler = (label) => {
      setPrep(label)
      let d = false
      return () => { if (!d) { d = true; setTimeout(() => setPrep(p => (p === label ? null : p)), 120) } }
    }
    const on = () => setOffline(false)
    const off = () => setOffline(true)
    window.addEventListener('online', on); window.addEventListener('offline', off)
    const onUpd = () => setUpdateReady(true)
    window.addEventListener('sya:update-ready', onUpd)
    return () => { pushToast = null; confirmHandler = null; prepHandler = null; window.removeEventListener('online', on); window.removeEventListener('offline', off); window.removeEventListener('sya:update-ready', onUpd) }
  }, [dismiss, remove])

  function answer(v: boolean) {
    confirmState?.resolve(v)
    setConfirmState(null)
  }

  const icons: Record<ToastKind, ReactNode> = {
    success: <CheckCircle2 size={17} className="text-emerald-500" />, info: <Info size={17} className="text-sky-500" />,
    error: <AlertTriangle size={17} className="text-rose-500" />, update: <RefreshCw size={17} className="text-blue-500" />,
  }

  return (
    <>
      {/* Toastlar */}
      <div className="no-print pointer-events-none fixed inset-x-0 top-3 z-[90] flex flex-col items-center gap-2 px-3 sm:inset-x-auto sm:right-5 sm:top-5 sm:items-end sm:px-0" aria-live="polite">
        {toasts.map(t => {
          const hiding = (t as ToastItem & { hiding?: boolean }).hiding
          return (
            <div key={t.id} className={`toast-item pointer-events-auto flex w-full max-w-sm items-center gap-2.5 rounded-2xl border border-slate-200 bg-white/95 px-3.5 py-2.5 text-sm text-slate-800 shadow-xl backdrop-blur dark:border-slate-700 dark:bg-slate-900/95 dark:text-slate-100 ${hiding ? 'toast-out' : ''}`}>
              <span className="shrink-0">{icons[t.kind]}</span>
              <span className="min-w-0 flex-1 leading-snug">{t.msg}</span>
              {t.action && (
                <button onClick={() => { t.action!.onClick(); dismiss(t.id) }} className="shrink-0 rounded-lg bg-[#12345f] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#0f2a4d] dark:bg-blue-600">{t.action.label}</button>
              )}
              <button onClick={() => dismiss(t.id)} aria-label="Bildirimi kapat" className="shrink-0 rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"><X size={14} /></button>
            </div>
          )
        })}
      </div>

      {/* Çevrimdışı göstergesi */}
      {offline && (
        <div className="no-print pointer-events-none fixed bottom-24 left-1/2 z-40 -translate-x-1/2 lg:bottom-6">
          <div className="flex items-center gap-1.5 rounded-full bg-slate-900/95 px-3.5 py-1.5 text-xs font-medium text-white shadow-lg dark:bg-slate-100 dark:text-slate-900">
            <WifiOff size={14} /> Çevrimdışısın — kayıtlar yerelde tutuluyor
          </div>
        </div>
      )}

      {/* PWA yeni sürüm bildirimi */}
      {updateReady && (
        <div className="no-print fixed bottom-24 left-1/2 z-[85] w-[92%] max-w-sm -translate-x-1/2 lg:bottom-6">
          <div className="toast-item flex items-center gap-2.5 rounded-2xl border border-blue-200 bg-white px-3.5 py-3 text-sm shadow-2xl dark:border-blue-800 dark:bg-slate-900">
            <RefreshCw size={17} className="shrink-0 text-blue-500" />
            <span className="flex-1 font-medium text-slate-800 dark:text-slate-100">Yeni sürüm hazır</span>
            <button onClick={() => { setUpdateReady(false); window.dispatchEvent(new Event('sya:apply-update')) }} className="rounded-lg bg-[#12345f] px-3 py-1.5 text-xs font-semibold text-white dark:bg-blue-600">Yenile</button>
            <button onClick={() => setUpdateReady(false)} aria-label="Kapat" className="rounded-md p-1 text-slate-400"><X size={14} /></button>
          </div>
        </div>
      )}

      {/* Onay modalı (native confirm yerine) */}
      <Modal
        open={!!confirmState} onClose={() => answer(false)}
        title={<span className="flex items-center gap-2">{confirmState?.danger ? <AlertTriangle size={18} className="text-rose-500" /> : <Info size={18} className="text-[#12345f] dark:text-blue-400" />}{confirmState?.title}</span>}
        footer={confirmState && (
          <>
            <button onClick={() => answer(false)} className="btn-ghost text-sm">{confirmState.cancelText ?? 'Vazgeç'}</button>
            <button onClick={() => answer(true)} className={`btn text-sm text-white ${confirmState.danger ? 'bg-rose-600 hover:bg-rose-500' : 'bg-[#12345f] hover:bg-[#0f2a4d] dark:bg-blue-600 dark:hover:bg-blue-500'}`}>{confirmState.confirmText ?? 'Onayla'}</button>
          </>
        )}
      >
        {confirmState?.message && <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">{confirmState.message}</p>}
      </Modal>

      {/* Hazırlanıyor overlay */}
      {prep && (
        <div className="no-print fixed inset-0 z-[92] flex items-center justify-center bg-slate-950/35 backdrop-blur-[3px]">
          <div className="fade-in modal-panel flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-2xl dark:border-slate-700 dark:bg-slate-900">
            <Loader2 size={20} className="animate-spin text-[#12345f] dark:text-blue-400" />
            <div>
              <div className="text-sm font-semibold text-slate-900 dark:text-white">{prep}</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">Birazdan hazır olacak…</div>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

/* ============ Onboarding (ilk girişte bir kez) ============ */
const ONBOARD_KEY = 'sya-onboarded'
export function Onboarding() {
  const [open, setOpen] = useState(false)
  const [step, setStep] = useState(0)
  useEffect(() => {
    try { if (localStorage.getItem(ONBOARD_KEY) !== '1') { const t = setTimeout(() => setOpen(true), 700); return () => clearTimeout(t) } } catch { /* yok */ }
  }, [])
  function close() { try { localStorage.setItem(ONBOARD_KEY, '1') } catch { /* yok */ } setOpen(false) }
  const steps = [
    { icon: <BookOpen size={26} />, title: 'Satış Yönetimi Akademi\'ye hoş geldin!', text: '10 konu özgün ders notu, 326 çoktan seçmeli soru, 40 klasik soru, 46 kavram kartı ve garantili motivasyon vakası — hepsi tek yerde.' },
    { icon: <Sparkles size={26} />, title: 'Öğrenme Merkezi', text: 'Yanlış yaptığın sorular otomatik hatırlama kuyruğuna girer. Doğru hatırladıkça 1 → 3 → 7 → 14 gün aralıklarla geri gelir; 3 doğruda öğrenildi sayılır. Hata analizi ve öğrenme profilin de burada.' },
    { icon: <Keyboard size={26} />, title: 'Hızlı kullanım', text: 'Testlerde 1–5 veya A–E ile seç, Enter ile ilerle. İlerlemen bu tarayıcıda kalıcıdır; ana sayfadaki "Kaldığın yerden devam et" kartıyla bıraktığın yere dönersin.' },
  ]
  const s = steps[step]
  return (
    <Modal open={open} onClose={close} title={<span className="text-base">{step + 1} / 3</span>}
      footer={<>
        <button onClick={close} className="btn-ghost text-sm">Atla</button>
        {step < steps.length - 1
          ? <button onClick={() => setStep(step + 1)} className="btn-primary text-sm">İleri <ArrowRight size={15} /></button>
          : <button onClick={close} className="btn-primary text-sm">Başlayalım</button>}
      </>}>
      <div className="text-center">
        <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#12345f]/10 text-[#12345f] dark:bg-blue-500/15 dark:text-blue-300">{s.icon}</div>
        <div className="h2 mb-1.5">{s.title}</div>
        <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">{s.text}</p>
        <div className="mt-4 flex justify-center gap-1.5">
          {steps.map((_, i) => <span key={i} className={`h-1.5 rounded-full transition-all ${i === step ? 'w-5 bg-[#12345f] dark:bg-blue-500' : 'w-1.5 bg-slate-300 dark:bg-slate-700'}`} />)}
        </div>
      </div>
    </Modal>
  )
}
