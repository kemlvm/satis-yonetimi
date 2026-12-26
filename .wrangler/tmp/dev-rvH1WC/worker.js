var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

// workers/worker.ts
import { DurableObject } from "cloudflare:workers";
var ADMIN_KEY = "213900";
var MAX_EVENTS = 6e3;
function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
}
__name(json, "json");
var str = /* @__PURE__ */ __name((v, n) => String(v ?? "").replace(/[\u0000-\u001f]/g, " ").slice(0, n), "str");
var worker_default = {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/track" && request.method === "POST") {
      try {
        const raw = await request.text();
        if (raw.length > 1500) return json({ ok: false }, 413);
        const b = JSON.parse(raw);
        const ev = {
          ts: Math.min(Date.now() + 6e4, Math.max(0, Number(b.ts) || Date.now())),
          vid: str(b.vid, 40),
          sid: str(b.sid, 40),
          type: b.type === "pageview" ? "pageview" : "click",
          path: str(b.path, 120),
          label: str(b.label, 80),
          device: str(b.device, 16),
          browser: str(b.browser, 16),
          os: str(b.os, 16)
        };
        if (!ev.vid) return json({ ok: false }, 400);
        const stub = env.ANALYTICS.get(env.ANALYTICS.idFromName("global"));
        await stub.fetch("https://do/insert", { method: "POST", body: JSON.stringify(ev) });
        return json({ ok: true });
      } catch {
        return json({ ok: false }, 400);
      }
    }
    if (url.pathname === "/api/stats" && request.method === "GET") {
      if (url.searchParams.get("key") !== ADMIN_KEY) return json({ ok: false, error: "Yetkisiz" }, 403);
      const since = Math.max(0, Number(url.searchParams.get("since")) || 0);
      const stub = env.ANALYTICS.get(env.ANALYTICS.idFromName("global"));
      const r = await stub.fetch("https://do/stats?since=" + since);
      return new Response(await r.text(), { headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
    }
    return env.ASSETS.fetch(request);
  }
};
var Analytics = class extends DurableObject {
  static {
    __name(this, "Analytics");
  }
  sql;
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS events (
      id INTEGER PRIMARY KEY AUTOINCREMENT, ts INTEGER, vid TEXT, sid TEXT, type TEXT,
      path TEXT, label TEXT, device TEXT, browser TEXT, os TEXT)`);
    this.sql.exec(`CREATE INDEX IF NOT EXISTS idx_events_ts ON events(ts)`);
  }
  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === "/insert" && request.method === "POST") {
      const ev = JSON.parse(await request.text());
      this.sql.exec(
        "INSERT INTO events (ts, vid, sid, type, path, label, device, browser, os) VALUES (?,?,?,?,?,?,?,?,?)",
        ev.ts,
        ev.vid,
        ev.sid,
        ev.type,
        ev.path,
        ev.label,
        ev.device,
        ev.browser,
        ev.os
      );
      const c = this.sql.exec("SELECT COUNT(*) AS c FROM events").toArray()[0].c;
      if (c > MAX_EVENTS) {
        this.sql.exec("DELETE FROM events WHERE id IN (SELECT id FROM events ORDER BY id ASC LIMIT ?)", c - MAX_EVENTS);
      }
      return json({ ok: true });
    }
    if (url.pathname === "/stats") {
      const since = Math.max(0, Number(url.searchParams.get("since")) || 0);
      const now = Date.now();
      const q = /* @__PURE__ */ __name((sql, ...args) => this.sql.exec(sql, ...args).toArray(), "q");
      const totalsRow = q("SELECT COUNT(*) AS events, COUNT(DISTINCT vid) AS visitors, COUNT(DISTINCT sid) AS sessions, SUM(CASE WHEN type=? THEN 1 ELSE 0 END) AS pageviews, SUM(CASE WHEN type=? THEN 1 ELSE 0 END) AS clicks FROM events WHERE ts>=?", "pageview", "click", since)[0] ?? {};
      const activeSince = now - 5 * 60 * 1e3;
      const active = q("SELECT COUNT(DISTINCT vid) AS c FROM events WHERE ts>=?", activeSince)[0]?.c ?? 0;
      const pages = q("SELECT path, COUNT(*) AS views, COUNT(DISTINCT vid) AS visitors FROM events WHERE type=? AND ts>=? GROUP BY path ORDER BY views DESC LIMIT 25", "pageview", since);
      const clicks = q("SELECT label, path, COUNT(*) AS n, COUNT(DISTINCT vid) AS visitors FROM events WHERE type=? AND ts>=? GROUP BY label, path ORDER BY n DESC LIMIT 30", "click", since);
      const browsers = q("SELECT browser, os, device, COUNT(DISTINCT vid) AS visitors, COUNT(*) AS events, MAX(ts) AS last FROM events WHERE ts>=? GROUP BY browser, os, device ORDER BY visitors DESC, last DESC LIMIT 20", since);
      const visitors = q(`SELECT vid, MIN(ts) AS first, MAX(ts) AS last, COUNT(*) AS events,
          SUM(CASE WHEN type='pageview' THEN 1 ELSE 0 END) AS pageviews,
          SUM(CASE WHEN type='click' THEN 1 ELSE 0 END) AS clicks,
          MAX(sid) AS sid, MAX(device) AS device, MAX(browser) AS browser, MAX(os) AS os
        FROM events WHERE ts>=? GROUP BY vid ORDER BY last DESC LIMIT 150`, since);
      const lastPath = q(`SELECT vid, path, MAX(id) AS mid FROM events WHERE type='pageview' AND ts>=? GROUP BY vid`, since);
      const lp = /* @__PURE__ */ new Map();
      for (const r of lastPath) {
        const cur = lp.get(String(r.vid));
        const best = q("SELECT path FROM events WHERE vid=? AND type=? AND ts>=? ORDER BY id DESC LIMIT 1", String(r.vid), "pageview", since)[0];
        if (best && !cur) lp.set(String(r.vid), String(best.path));
      }
      const forVisitors = visitors.map((v) => ({ ...v, lastPath: lp.get(String(v.vid)) ?? "" }));
      const recent = q("SELECT ts, vid, type, path, label, device, browser, os FROM events WHERE ts>=? ORDER BY id DESC LIMIT 60", since);
      return json({ ok: true, now, totals: { ...totalsRow, active }, pages, clicks, browsers, visitors: forVisitors, recent });
    }
    return json({ ok: false }, 404);
  }
};

// node_modules/wrangler/templates/middleware/middleware-ensure-req-body-drained.ts
var drainBody = /* @__PURE__ */ __name(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } finally {
    try {
      if (request.body !== null && !request.bodyUsed) {
        const reader = request.body.getReader();
        while (!(await reader.read()).done) {
        }
      }
    } catch (e) {
      console.error("Failed to drain the unused request body.", e);
    }
  }
}, "drainBody");
var middleware_ensure_req_body_drained_default = drainBody;

// node_modules/wrangler/templates/middleware/middleware-miniflare3-json-error.ts
function reduceError(e) {
  return {
    name: e?.name,
    message: e?.message ?? String(e),
    stack: e?.stack,
    cause: e?.cause === void 0 ? void 0 : reduceError(e.cause)
  };
}
__name(reduceError, "reduceError");
var jsonError = /* @__PURE__ */ __name(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } catch (e) {
    const error = reduceError(e);
    const body = JSON.stringify(error);
    const headers = {
      "Content-Type": "application/json",
      "MF-Experimental-Error-Stack": "true"
    };
    const encoded = encodeURIComponent(body);
    if (encoded.length <= 8192) {
      headers["MF-Experimental-Error-Stack-Payload"] = encoded;
    }
    return new Response(body, { status: 500, headers });
  }
}, "jsonError");
var middleware_miniflare3_json_error_default = jsonError;

// .wrangler/tmp/bundle-Ve7AMm/middleware-insertion-facade.js
var __INTERNAL_WRANGLER_MIDDLEWARE__ = [
  middleware_ensure_req_body_drained_default,
  middleware_miniflare3_json_error_default
];
var middleware_insertion_facade_default = worker_default;

// node_modules/wrangler/templates/middleware/common.ts
var __facade_middleware__ = [];
function __facade_register__(...args) {
  __facade_middleware__.push(...args.flat());
}
__name(__facade_register__, "__facade_register__");
function __facade_invokeChain__(request, env, ctx, dispatch, middlewareChain) {
  const [head, ...tail] = middlewareChain;
  const middlewareCtx = {
    dispatch,
    next(newRequest, newEnv) {
      return __facade_invokeChain__(newRequest, newEnv, ctx, dispatch, tail);
    }
  };
  return head(request, env, ctx, middlewareCtx);
}
__name(__facade_invokeChain__, "__facade_invokeChain__");
function __facade_invoke__(request, env, ctx, dispatch, finalMiddleware) {
  return __facade_invokeChain__(request, env, ctx, dispatch, [
    ...__facade_middleware__,
    finalMiddleware
  ]);
}
__name(__facade_invoke__, "__facade_invoke__");

// .wrangler/tmp/bundle-Ve7AMm/middleware-loader.entry.ts
var __Facade_ScheduledController__ = class ___Facade_ScheduledController__ {
  constructor(scheduledTime, cron, noRetry) {
    this.scheduledTime = scheduledTime;
    this.cron = cron;
    this.#noRetry = noRetry;
  }
  scheduledTime;
  cron;
  static {
    __name(this, "__Facade_ScheduledController__");
  }
  #noRetry;
  noRetry() {
    if (!(this instanceof ___Facade_ScheduledController__)) {
      throw new TypeError("Illegal invocation");
    }
    this.#noRetry();
  }
};
function wrapExportedHandler(worker) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__ === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__.length === 0) {
    return worker;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__) {
    __facade_register__(middleware);
  }
  const fetchDispatcher = /* @__PURE__ */ __name(function(request, env, ctx) {
    if (worker.fetch === void 0) {
      throw new Error("Handler does not export a fetch() function.");
    }
    return worker.fetch(request, env, ctx);
  }, "fetchDispatcher");
  return {
    ...worker,
    fetch(request, env, ctx) {
      const dispatcher = /* @__PURE__ */ __name(function(type, init) {
        if (type === "scheduled" && worker.scheduled !== void 0) {
          const controller = new __Facade_ScheduledController__(
            Date.now(),
            init.cron ?? "",
            () => {
            }
          );
          return worker.scheduled(controller, env, ctx);
        }
      }, "dispatcher");
      return __facade_invoke__(request, env, ctx, dispatcher, fetchDispatcher);
    }
  };
}
__name(wrapExportedHandler, "wrapExportedHandler");
function wrapWorkerEntrypoint(klass) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__ === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__.length === 0) {
    return klass;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__) {
    __facade_register__(middleware);
  }
  return class extends klass {
    #fetchDispatcher = /* @__PURE__ */ __name((request, env, ctx) => {
      this.env = env;
      this.ctx = ctx;
      if (super.fetch === void 0) {
        throw new Error("Entrypoint class does not define a fetch() function.");
      }
      return super.fetch(request);
    }, "#fetchDispatcher");
    #dispatcher = /* @__PURE__ */ __name((type, init) => {
      if (type === "scheduled" && super.scheduled !== void 0) {
        const controller = new __Facade_ScheduledController__(
          Date.now(),
          init.cron ?? "",
          () => {
          }
        );
        return super.scheduled(controller);
      }
    }, "#dispatcher");
    fetch(request) {
      return __facade_invoke__(
        request,
        this.env,
        this.ctx,
        this.#dispatcher,
        this.#fetchDispatcher
      );
    }
  };
}
__name(wrapWorkerEntrypoint, "wrapWorkerEntrypoint");
var WRAPPED_ENTRY;
if (typeof middleware_insertion_facade_default === "object") {
  WRAPPED_ENTRY = wrapExportedHandler(middleware_insertion_facade_default);
} else if (typeof middleware_insertion_facade_default === "function") {
  WRAPPED_ENTRY = wrapWorkerEntrypoint(middleware_insertion_facade_default);
}
var middleware_loader_entry_default = WRAPPED_ENTRY;
export {
  Analytics,
  __INTERNAL_WRANGLER_MIDDLEWARE__,
  middleware_loader_entry_default as default
};
//# sourceMappingURL=worker.js.map
