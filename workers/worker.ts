/// <reference types="@cloudflare/workers-types" />
import { DurableObject } from 'cloudflare:workers'

interface Env {
  ANALYTICS: DurableObjectNamespace
  ASSETS: Fetcher
}

const ADMIN_KEY = '213900'
const MAX_EVENTS = 6000

type TrackBody = {
  type?: string; path?: string; label?: string; ts?: number; vid?: string; sid?: string
  device?: string; browser?: string; os?: string
}

type Ev = { ts: number; vid: string; sid: string; type: string; path: string; label: string; device: string; browser: string; os: string }

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } })
}
const str = (v: unknown, n: number) => String(v ?? '').replace(/[\u0000-\u001f]/g, ' ').slice(0, n)

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url)

    if (url.pathname === '/api/track' && request.method === 'POST') {
      try {
        const raw = await request.text()
        if (raw.length > 1500) return json({ ok: false }, 413)
        const b = JSON.parse(raw) as TrackBody
        const ev: Ev = {
          ts: Math.min(Date.now() + 60000, Math.max(0, Number(b.ts) || Date.now())),
          vid: str(b.vid, 40),
          sid: str(b.sid, 40),
          type: b.type === 'pageview' ? 'pageview' : 'click',
          path: str(b.path, 120),
          label: str(b.label, 80),
          device: str(b.device, 16),
          browser: str(b.browser, 16),
          os: str(b.os, 16),
        }
        if (!ev.vid) return json({ ok: false }, 400)
        const stub = env.ANALYTICS.get(env.ANALYTICS.idFromName('global'))
        await stub.fetch('https://do/insert', { method: 'POST', body: JSON.stringify(ev) })
        return json({ ok: true })
      } catch {
        return json({ ok: false }, 400)
      }
    }

    if (url.pathname === '/api/stats' && request.method === 'GET') {
      if (url.searchParams.get('key') !== ADMIN_KEY) return json({ ok: false, error: 'Yetkisiz' }, 403)
      const since = Math.max(0, Number(url.searchParams.get('since')) || 0)
      const stub = env.ANALYTICS.get(env.ANALYTICS.idFromName('global'))
      const r = await stub.fetch('https://do/stats?since=' + since)
      return new Response(await r.text(), { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } })
    }

    return env.ASSETS.fetch(request)
  },
}

type Row = Record<string, string | number | null>

export class Analytics extends DurableObject<Env> {
  private sql: SqlStorage

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env)
    this.sql = ctx.storage.sql
    this.sql.exec(`CREATE TABLE IF NOT EXISTS events (
      id INTEGER PRIMARY KEY AUTOINCREMENT, ts INTEGER, vid TEXT, sid TEXT, type TEXT,
      path TEXT, label TEXT, device TEXT, browser TEXT, os TEXT)`)
    this.sql.exec(`CREATE INDEX IF NOT EXISTS idx_events_ts ON events(ts)`)
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url)
    if (url.pathname === '/insert' && request.method === 'POST') {
      const ev = JSON.parse(await request.text()) as Ev
      this.sql.exec('INSERT INTO events (ts, vid, sid, type, path, label, device, browser, os) VALUES (?,?,?,?,?,?,?,?,?)',
        ev.ts, ev.vid, ev.sid, ev.type, ev.path, ev.label, ev.device, ev.browser, ev.os)
      const c = (this.sql.exec('SELECT COUNT(*) AS c FROM events').toArray()[0] as Row).c as number
      if (c > MAX_EVENTS) {
        this.sql.exec('DELETE FROM events WHERE id IN (SELECT id FROM events ORDER BY id ASC LIMIT ?)', c - MAX_EVENTS)
      }
      return json({ ok: true })
    }

    if (url.pathname === '/stats') {
      const since = Math.max(0, Number(url.searchParams.get('since')) || 0)
      const now = Date.now()
      const q = <T = Row>(sql: string, ...args: (string | number)[]) => this.sql.exec(sql, ...args).toArray() as unknown as T[]
      const totalsRow = q('SELECT COUNT(*) AS events, COUNT(DISTINCT vid) AS visitors, COUNT(DISTINCT sid) AS sessions, SUM(CASE WHEN type=? THEN 1 ELSE 0 END) AS pageviews, SUM(CASE WHEN type=? THEN 1 ELSE 0 END) AS clicks FROM events WHERE ts>=?', 'pageview', 'click', since)[0] ?? {}
      const activeSince = now - 5 * 60 * 1000
      const active = q('SELECT COUNT(DISTINCT vid) AS c FROM events WHERE ts>=?', activeSince)[0]?.c ?? 0
      const pages = q('SELECT path, COUNT(*) AS views, COUNT(DISTINCT vid) AS visitors FROM events WHERE type=? AND ts>=? GROUP BY path ORDER BY views DESC LIMIT 25', 'pageview', since)
      const clicks = q('SELECT label, path, COUNT(*) AS n, COUNT(DISTINCT vid) AS visitors FROM events WHERE type=? AND ts>=? GROUP BY label, path ORDER BY n DESC LIMIT 30', 'click', since)
      const browsers = q('SELECT browser, os, device, COUNT(DISTINCT vid) AS visitors, COUNT(*) AS events, MAX(ts) AS last FROM events WHERE ts>=? GROUP BY browser, os, device ORDER BY visitors DESC, last DESC LIMIT 20', since)
      const visitors = q(`SELECT vid, MIN(ts) AS first, MAX(ts) AS last, COUNT(*) AS events,
          SUM(CASE WHEN type='pageview' THEN 1 ELSE 0 END) AS pageviews,
          SUM(CASE WHEN type='click' THEN 1 ELSE 0 END) AS clicks,
          MAX(sid) AS sid, MAX(device) AS device, MAX(browser) AS browser, MAX(os) AS os
        FROM events WHERE ts>=? GROUP BY vid ORDER BY last DESC LIMIT 150`, since)
      const lastPath = q(`SELECT vid, path, MAX(id) AS mid FROM events WHERE type='pageview' AND ts>=? GROUP BY vid`, since)
      const lp = new Map<string, string>()
      for (const r of lastPath) {
        const cur = lp.get(String(r.vid))
        const best = q('SELECT path FROM events WHERE vid=? AND type=? AND ts>=? ORDER BY id DESC LIMIT 1', String(r.vid), 'pageview', since)[0]
        if (best && !cur) lp.set(String(r.vid), String(best.path))
      }
      const forVisitors = visitors.map(v => ({ ...v, lastPath: lp.get(String(v.vid)) ?? '' }))
      const recent = q('SELECT ts, vid, type, path, label, device, browser, os FROM events WHERE ts>=? ORDER BY id DESC LIMIT 60', since)
      return json({ ok: true, now, totals: { ...totalsRow, active }, pages, clicks, browsers, visitors: forVisitors, recent })
    }

    return json({ ok: false }, 404)
  }
}
