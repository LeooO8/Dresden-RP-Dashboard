import React, { useState, useMemo, useEffect, useRef, useId, createContext, useContext } from "react";
import { createPortal } from "react-dom";
import {
  LayoutDashboard, Landmark, ShoppingBag, ShieldHalf, Gift, ScrollText,
  Settings, Users, BarChart3, Lock, Circle, ArrowUpRight, ArrowDownRight,
  Search, Plus, Pencil, Trash2, Power, Clock, Coins, Wallet,
  KeyRound, LogIn, ChevronRight, Activity, WifiOff, Wifi, Moon,
  Users2, ListChecks, Ticket, Bot as BotIcon, LayoutGrid, RefreshCw, Megaphone,
  CalendarDays, Building2, MapPin, MessageSquare, Bell, Sparkles, Contact,
  User, Headphones, Shield, Crown, ArrowRight, Info, Database, ExternalLink, Check, ChevronDown, Folder
} from "lucide-react";

/* ---------------------------------------------------------
   API-VERBINDUNG
   Trage hier die Adresse deines Backends ein (siehe README).
   Solange die API nicht erreichbar ist, bleiben alle Bereiche
   mit den Beispieldaten unten voll funktionsfähig ("Demo-Modus").
--------------------------------------------------------- */
const API_BASE = import.meta.env.VITE_API_BASE || "https://zbkmaxjvcg.apps.bot-hosting.cloud";

// Mehrserver-Unterstützung: welcher Discord-Server gerade im Dashboard
// ausgewählt ist. Wird von allen API-Aufrufen automatisch mitgeschickt.
const GuildState = { id: (typeof localStorage !== "undefined" && localStorage.getItem("guildId")) || null };

function withGuild(path) {
  if (!GuildState.id) return path;
  const sep = path.includes("?") ? "&" : "?";
  return `${path}${sep}guild_id=${encodeURIComponent(GuildState.id)}`;
}

async function apiGet(path) {
  const res = await fetch(`${API_BASE}${withGuild(path)}`, { credentials: "include" });
  if (!res.ok) throw new Error(`API ${path} -> ${res.status}`);
  return res.json();
}

async function apiPost(path, body) {
  const res = await fetch(`${API_BASE}${withGuild(path)}`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body || {}),
  });
  if (!res.ok) throw new Error(`API ${path} -> ${res.status}`);
  return res.json();
}

async function apiPostQuery(path, params) {
  const merged = { ...(params || {}) };
  if (GuildState.id) merged.guild_id = GuildState.id;
  const qs = new URLSearchParams(merged).toString();
  const res = await fetch(`${API_BASE}${path}${qs ? `?${qs}` : ""}`, {
    method: "POST",
    credentials: "include",
  });
  if (!res.ok) {
    let detail = `API ${path} -> ${res.status}`;
    try { const body = await res.json(); if (body.detail) detail = body.detail; } catch (_) {}
    throw new Error(detail);
  }
  return res.json();
}

async function apiDelete(path) {
  const res = await fetch(`${API_BASE}${withGuild(path)}`, {
    method: "DELETE",
    credentials: "include",
  });
  if (!res.ok) throw new Error(`API ${path} -> ${res.status}`);
  return res.json();
}

function selectGuild(id) {
  GuildState.id = id;
  try { localStorage.setItem("guildId", id); } catch (_) {}
  window.location.reload();
}

const LiveContext = createContext({ live: false, user: null });
const useLive = () => useContext(LiveContext);

/* ---------------------------------------------------------
   DIALOG SYSTEM — ersetzt native alert()/confirm()/prompt() durch
   eigene, zum Design passende Overlays. confirm/prompt sind
   Promise-basiert, damit bestehender "await"-Code minimal umgebaut
   werden muss.
--------------------------------------------------------- */
const DialogContext = createContext(null);
const useDialog = () => useContext(DialogContext);

function DialogProvider({ children }) {
  const [modal, setModal] = useState(null); // { kind: 'confirm'|'prompt', message, defaultValue, danger }
  const [toasts, setToasts] = useState([]);
  const resolverRef = useRef(null);

  const confirmFn = (message, opts = {}) =>
    new Promise((resolve) => {
      resolverRef.current = resolve;
      setModal({ kind: "confirm", message, danger: !!opts.danger, confirmLabel: opts.confirmLabel || "Bestätigen" });
    });

  const promptFn = (message, defaultValue = "") =>
    new Promise((resolve) => {
      resolverRef.current = resolve;
      setModal({ kind: "prompt", message, defaultValue });
    });

  const toast = (message, kind = "info") => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, message, kind }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4000);
  };

  const closeModal = (result) => {
    resolverRef.current?.(result);
    resolverRef.current = null;
    setModal(null);
  };

  return (
    <DialogContext.Provider value={{ confirm: confirmFn, prompt: promptFn, toast }}>
      {children}
      {modal && <DialogModal modal={modal} onClose={closeModal} />}
      <ToastStack toasts={toasts} />
    </DialogContext.Provider>
  );
}

function DialogModal({ modal, onClose }) {
  const [value, setValue] = useState(modal.defaultValue || "");
  const isPrompt = modal.kind === "prompt";

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onClose(isPrompt ? null : false);
      if (e.key === "Enter" && isPrompt) onClose(value);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [value]);

  return (
    <div
      onClick={() => onClose(isPrompt ? null : false)}
      style={{
        position: "fixed", inset: 0, background: "rgba(8,10,14,0.6)", backdropFilter: "blur(2px)",
        display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, padding: 20,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: C.panel, border: `1px solid ${C.border}`, borderRadius: 12, padding: 22,
          width: "100%", maxWidth: 380, boxShadow: "0 20px 60px rgba(0,0,0,0.5)",
        }}
      >
        <div style={{ fontSize: 14, color: C.text, lineHeight: 1.5, marginBottom: 16, whiteSpace: "pre-wrap" }}>{modal.message}</div>
        {isPrompt && (
          <input
            autoFocus value={value} onChange={(e) => setValue(e.target.value)}
            style={{ width: "100%", background: C.panelAlt, border: `1px solid ${C.border}`, borderRadius: 7, padding: "9px 11px", color: C.text, fontSize: 13.5, marginBottom: 16 }}
          />
        )}
        <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
          <button
            onClick={() => onClose(isPrompt ? null : false)}
            style={{ background: "transparent", border: `1px solid ${C.border}`, color: C.muted, borderRadius: 7, padding: "8px 14px", fontSize: 13, cursor: "pointer" }}
          >
            Abbrechen
          </button>
          <button
            autoFocus={!isPrompt}
            onClick={() => onClose(isPrompt ? value : true)}
            style={{
              background: modal.danger ? C.red : C.gold, border: "none", color: modal.danger ? "#fff" : "#1A1400",
              fontWeight: 700, borderRadius: 7, padding: "8px 14px", fontSize: 13, cursor: "pointer", fontFamily: "'Fraunces', serif",
            }}
          >
            {isPrompt ? "OK" : modal.confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

function ToastStack({ toasts }) {
  const colors = { info: C.cyan, success: C.green, error: C.red };
  return (
    <div style={{ position: "fixed", bottom: 20, right: 20, display: "flex", flexDirection: "column", gap: 8, zIndex: 1100, maxWidth: 340 }}>
      {toasts.map((t) => (
        <div
          key={t.id}
          style={{
            background: C.panel, border: `1px solid ${colors[t.kind] || C.border}`, borderLeft: `3px solid ${colors[t.kind] || C.cyan}`,
            borderRadius: 8, padding: "11px 14px", fontSize: 13, color: C.text, boxShadow: "0 8px 24px rgba(0,0,0,0.4)",
            animation: "toastIn 0.18s ease-out",
          }}
        >
          {t.message}
        </div>
      ))}
      <style>{`@keyframes toastIn { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: translateY(0); } }`}</style>
    </div>
  );
}


/* ---------------------------------------------------------
   THEME TOKENS
   bg #0A0E13 · panel #12181F · panelAlt #171F2A · border #232D3B
   text #E7ECF2 · muted #7C8798
   gold #F2B705 (Ökonomie) · cyan #38BDF8 (Status) · green #4ADE80 (on)
   red #FB5B5B (off/danger)
--------------------------------------------------------- */
const C = {
  bg: "#121017",       // tiefes, violett-getöntes Schwarz
  panel: "#1B1826",
  panelAlt: "#23202F",
  border: "#332E42",
  text: "#EDEBF2",
  muted: "#948FA3",
  gold: "#8B5CF6",     // primärer Akzent: Violett statt Gold (Name bleibt aus Kompatibilitätsgründen "gold")
  cyan: "#5B9BD8",      // sekundäres Blau (z.B. "Nachrichten")
  green: "#4ADE80",
  red: "#F0555A",
  pink: "#EC5A94",      // Tickets-Akzent
  orange: "#F2A950",    // Giveaways-Akzent
};

const fmtMoney = (n) =>
  n.toLocaleString("de-DE", { minimumFractionDigits: 0 }) + " ₡";

/* ---------------------------------------------------------
   MOCK DATA
--------------------------------------------------------- */
const USERS = [];

const TRANSACTIONS = [];

const SHOP_ITEMS = [];

const DUTY = [];

const GIVEAWAYS = [];

const LOGS = [];

const LOG_META = {
  bank: { label: "Bank", color: C.gold },
  shop: { label: "Shop", color: C.cyan },
  dienst: { label: "Dienst", color: C.green },
  login: { label: "Login", color: "#B79CFF" },
  system: { label: "System", color: C.muted },
  afk: { label: "AFK", color: C.orange },
};

const NAV = [
  { key: "dashboard", label: "Übersicht", icon: LayoutDashboard },
  { key: "teamconsole", label: "Team-Konsole", icon: Headphones },
  { key: "moderation", label: "Moderation", icon: Shield },
  { key: "kennzahlen", label: "Kennzahlen", icon: BarChart3 },
  { key: "bank", label: "Bank-System", icon: Landmark },
  { key: "shop", label: "Shop-System", icon: ShoppingBag },
  { key: "dienst", label: "Dienstsystem", icon: ShieldHalf },
  { key: "afk", label: "AFK-System", icon: Moon },
  { key: "team", label: "Team", icon: Users2 },
  { key: "meetings", label: "Meetings", icon: CalendarDays },
  { key: "giveaway", label: "Giveaways", icon: Gift },
  { key: "todo", label: "To-Do-Liste", icon: ListChecks },
  { key: "tickets", label: "Tickets", icon: Ticket },
  { key: "ki", label: "KI-Support", icon: Sparkles },
  { key: "serverstat", label: "Serverstatistik", icon: Activity },
  { key: "stats", label: "Statistiken", icon: BarChart3 },
  { key: "users", label: "Benutzer", icon: Users },
  { key: "ausweise", label: "Ausweise", icon: Contact },
  { key: "logs", label: "Audit Logs", icon: ScrollText },
  { key: "security", label: "Sicherheit", icon: Lock },
  { key: "bot", label: "Bot", icon: BotIcon },
  { key: "module", label: "Module", icon: LayoutGrid },
  { key: "settings", label: "Einstellungen", icon: Settings },
];

// Bewohner sehen nur ihre eigenen Bereiche, das Team (Support/Moderator) die Team-Werkzeuge, Admin/Owner alles.
const NAV_BEWOHNER = [
  { key: "resident", label: "Übersicht", icon: LayoutDashboard },
  { key: "mybank", label: "Bank-System", icon: Landmark },
  { key: "myshop", label: "Shop-System", icon: ShoppingBag },
  { key: "mygiveaways", label: "Giveaways", icon: Gift },
  { key: "afk", label: "AFK-System", icon: Moon },
  { key: "mytickets", label: "Meine Tickets", icon: Ticket },
  { key: "myausweis", label: "Mein Ausweis", icon: Contact },
];
const NAV_TEAM = [
  { key: "teamconsole", label: "Team-Übersicht", icon: LayoutDashboard },
  { key: "tickets", label: "Support-Tickets", icon: Ticket },
  { key: "members", label: "Mitglieder", icon: Users },
  { key: "moderation", label: "Moderation", icon: Shield },
  { key: "ausweise", label: "Ausweise", icon: Contact },
  { key: "todo", label: "To-Do-Liste", icon: ListChecks },
  { key: "logs", label: "Audit Logs", icon: ScrollText },
  { key: "afk", label: "AFK-System", icon: Moon },
  { key: "mybank", label: "Meine Bank", icon: Landmark },
  { key: "myshop", label: "Shop", icon: ShoppingBag },
  { key: "mygiveaways", label: "Giveaways", icon: Gift },
  { key: "myausweis", label: "Mein Ausweis", icon: Contact },
];
const navForRole = (role) => (roleRank(role) >= 3 ? NAV : roleRank(role) >= 1 ? NAV_TEAM : NAV_BEWOHNER);

/* ---------------------------------------------------------
   PRIMITIVES
--------------------------------------------------------- */
/* ---------------------------------------------------------
   DISCORD-ÄHNLICHES DROPDOWN (wiederverwendbar)
   options: [{ id, name, group?, color? }] · value: ID als Text · onChange(id) liefert die ID (leer = "Keine Auswahl")
   - group:  Überschrift (z. B. Discord-Kategorie). Überschriften sind nur Orientierung: blass, nicht anklickbar, nicht per Tastatur anwählbar.
   - color:  Farbe der Markierung (z. B. Rollenfarbe).
   - variant: "channel" (#), "role" (@ in Rollenfarbe) oder "category" (Ordner).
   Wird von ChannelSelect, RoleSelect und CategorySelect verwendet. Für weitere Auswahlen einfach direkt einsetzen:
   <DiscordSelect options={...} value={...} onChange={...} variant="channel" placeholder="Kanal wählen…" />
   Eigenschaften: Suche (bei vielen Einträgen automatisch), Tastatur (Pfeile, Enter, Esc), Animation, Scrollliste.
--------------------------------------------------------- */
function highlightMatch(name, query) {
  if (!query) return name;
  const lower = name.toLowerCase();
  if (lower.length !== name.length) return name;           // seltene Sonderzeichen: ohne Hervorhebung
  const i = lower.indexOf(query);
  if (i < 0) return name;
  return <>{name.slice(0, i)}<mark className="ds-mark">{name.slice(i, i + query.length)}</mark>{name.slice(i + query.length)}</>;
}

const DS_MAX_ROWS = 300;   // so viele Treffer werden höchstens gezeichnet (die Suche grenzt weiter ein)

function DiscordSelect({ options = [], value, onChange, placeholder = "Auswählen…", searchPlaceholder = "Suchen…", noneLabel = "Keine Auswahl",
  prefix = "#", variant = "channel", search = "auto", loading = false, disabled = false, style }) {
  const uid = useId();
  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const searchRef = useRef(null);
  const listRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [pos, setPos] = useState(null);

  const isCat = variant === "category";
  const isRole = variant === "role";
  const showSearch = search === true || (search === "auto" && options.length > 7);
  const q = query.trim().toLowerCase();
  const matches = useMemo(() => (q ? options.filter((o) => String(o.name).toLowerCase().includes(q)) : options), [options, q]);

  // Zeilen: Überschriften (Kategorien) sind reine Orientierung, nur "Keine Auswahl" und die Einträge sind wählbar
  const items = useMemo(() => {
    const out = [];
    if (!q) out.push({ kind: "none" });
    let last;                    // Gruppe des vorherigen Eintrags (undefined = noch keiner)
    let sawHeader = false;
    for (const o of matches.slice(0, DS_MAX_ROWS)) {
      const g = o.group ?? null;
      if (g !== last) {
        if (g !== null) { out.push({ kind: "header", name: g }); sawHeader = true; }
        else if (sawHeader) out.push({ kind: "header", name: "Ohne Kategorie" });
        last = g;
      }
      out.push({ kind: "opt", o });
    }
    return out;
  }, [matches, q]);
  const selectable = useMemo(() => items.filter((i) => i.kind !== "header"), [items]);
  const idOf = (it) => (it.kind === "none" ? "" : String(it.o.id));

  const selected = options.find((o) => String(o.id) === String(value));
  const unknown = value && !selected && !loading;

  // Menü öffnen/schließen (mit kurzer Ausblend-Animation)
  useEffect(() => {
    if (open) { setMounted(true); return undefined; }
    if (!mounted) return undefined;
    const t = setTimeout(() => setMounted(false), 130);
    return () => clearTimeout(t);
  }, [open]);

  const place = () => {
    const el = triggerRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const vw = window.innerWidth, vh = window.innerHeight;
    const width = Math.min(Math.max(r.width, 260), vw - 16);
    const left = Math.min(Math.max(8, r.left), Math.max(8, vw - width - 8));
    const below = vh - r.bottom - 12, above = r.top - 12;
    const up = below < 240 && above > below;
    setPos({ left, width, up, top: up ? undefined : r.bottom + 6, bottom: up ? vh - r.top + 6 : undefined, maxH: Math.max(170, Math.min(380, up ? above : below)) });
  };

  useEffect(() => {
    if (!open) return undefined;
    place();
    const onMove = () => place();
    const onDown = (e) => {
      if (triggerRef.current?.contains(e.target) || menuRef.current?.contains(e.target)) return;
      setOpen(false);
    };
    window.addEventListener("resize", onMove);
    window.addEventListener("scroll", onMove, true);
    document.addEventListener("pointerdown", onDown);
    return () => { window.removeEventListener("resize", onMove); window.removeEventListener("scroll", onMove, true); document.removeEventListener("pointerdown", onDown); };
  }, [open]);

  // beim Öffnen: Suche leeren, ausgewählten Eintrag markieren, Fokus setzen
  useEffect(() => {
    if (!open) return;
    setQuery("");
    const at = options.findIndex((o) => String(o.id) === String(value));
    setActive(at >= 0 && at < DS_MAX_ROWS ? 1 + at : 0);     // 0 = "Keine Auswahl", danach die Einträge ohne Überschriften
    const t = setTimeout(() => { (searchRef.current || menuRef.current)?.focus({ preventScroll: true }); }, 30);
    return () => clearTimeout(t);
  }, [open]);

  useEffect(() => { if (q) setActive(0); }, [q]);   // nur beim Tippen zum ersten Treffer springen (nicht beim Öffnen)
  const act = Math.min(active, selectable.length - 1);
  useEffect(() => {
    if (!open) return;
    listRef.current?.querySelector(`[data-idx="${act}"]`)?.scrollIntoView({ block: "nearest" });
  }, [act, open, mounted]);

  const close = (refocus = true) => { setOpen(false); if (refocus) triggerRef.current?.focus({ preventScroll: true }); };
  const choose = (id) => { onChange(id); close(); };

  const onMenuKey = (e) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(a + 1, selectable.length - 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
    else if (e.key === "Home") { e.preventDefault(); setActive(0); }
    else if (e.key === "End") { e.preventDefault(); setActive(selectable.length - 1); }
    else if (e.key === "Enter") { e.preventDefault(); if (selectable[act]) choose(idOf(selectable[act])); }
    else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(); }
    else if (e.key === "Tab") setOpen(false);
  };
  const onTriggerKey = (e) => {
    if (disabled) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp" || e.key === "Enter" || e.key === " ") { e.preventDefault(); setOpen(true); }
  };

  const markFor = (o) => (isCat ? <Folder size={14} /> : isRole
    ? <span className="ds-hash" style={o?.color ? { color: o.color } : undefined}>@</span>
    : <span className="ds-hash">{prefix}</span>);
  const listId = `${uid}-list`;
  let idx = -1;

  return (
    <div style={{ position: "relative", display: "inline-block", minWidth: 190, verticalAlign: "middle", ...style }}>
      <button
        ref={triggerRef} type="button" className={`ds-trigger${open ? " open" : ""}`} disabled={disabled}
        role="combobox" aria-haspopup="listbox" aria-expanded={open} aria-controls={listId}
        onClick={() => !disabled && setOpen((o) => !o)} onKeyDown={onTriggerKey}
      >
        {selected ? (
          <span className="ds-value">{markFor(selected)}<span className={`ds-name${isCat ? " cat" : ""}`}>{selected.name}</span></span>
        ) : unknown ? (
          <span className="ds-value ds-muted" title={`ID ${value}`}>{markFor(null)}<span className="ds-name">Unbekannt (ID {String(value).slice(0, 8)}…)</span></span>
        ) : (
          <span className="ds-value ds-muted">{loading ? "Lade…" : placeholder}</span>
        )}
        <ChevronDown size={16} className="ds-chevron" />
      </button>

      {mounted && pos && createPortal(
        <div
          ref={menuRef} tabIndex={-1} className={`ds-menu${open ? "" : " closing"}${pos.up ? " up" : ""}`} onKeyDown={onMenuKey}
          style={{ left: pos.left, width: pos.width, top: pos.top, bottom: pos.bottom, maxHeight: pos.maxH }}
        >
          {showSearch && (
            <div className="ds-search">
              <Search size={14} />
              <input
                ref={searchRef} value={query} onChange={(e) => setQuery(e.target.value)} placeholder={searchPlaceholder}
                aria-label={searchPlaceholder} aria-controls={listId} autoComplete="off" spellCheck={false}
              />
              {query && <button type="button" className="ds-clear" aria-label="Suche leeren" onClick={() => { setQuery(""); searchRef.current?.focus(); }}>×</button>}
            </div>
          )}
          <div ref={listRef} id={listId} role="listbox" className="ds-list">
            {loading && options.length === 0 && <div className="ds-empty">Lade…</div>}
            {!loading && options.length === 0 && <div className="ds-empty">Keine Einträge vorhanden.</div>}
            {items.map((it, n) => {
              if (it.kind === "header") {
                return <div key={`h${n}`} className="ds-group" role="presentation" aria-hidden="true"><ChevronDown size={11} /><span>{it.name}</span></div>;
              }
              idx += 1;
              const i = idx;
              if (it.kind === "none") {
                return (
                  <div key="__none" data-idx={i} role="option" aria-selected={!value} className={`ds-opt none${!value ? " sel" : ""}${act === i ? " act" : ""}`}
                    onMouseEnter={() => setActive(i)} onClick={() => choose("")}>
                    <span className="ds-name">{noneLabel}</span>{!value && <Check size={15} className="ds-check" />}
                  </div>
                );
              }
              const o = it.o;
              const sel = String(o.id) === String(value);
              return (
                <div key={o.id} data-idx={i} role="option" aria-selected={sel} aria-label={o.group ? `${o.name}, Kategorie ${o.group}` : String(o.name)}
                  className={`ds-opt${sel ? " sel" : ""}${act === i ? " act" : ""}`} onMouseEnter={() => setActive(i)} onClick={() => choose(String(o.id))}>
                  {markFor(o)}
                  <span className={`ds-name${isCat ? " cat" : ""}`}>{highlightMatch(String(o.name), q)}</span>
                  {sel && <Check size={15} className="ds-check" />}
                </div>
              );
            })}
            {q && matches.length === 0 && <div className="ds-empty">Keine Treffer für „{query.trim()}“.</div>}
            {matches.length > DS_MAX_ROWS && <div className="ds-empty">{matches.length - DS_MAX_ROWS} weitere Treffer: Suche weiter eingrenzen.</div>}
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
}

function ChannelSelect({ value, onChange, placeholder, style, disabled }) {
  const { live } = useLive();
  const [channels, setChannels] = useState(null);   // null = wird noch geladen
  useEffect(() => {
    if (!live) return;
    apiGet("/api/guild-channels").then(setChannels).catch(() => setChannels([]));
  }, [live]);
  // Die Kategorie (falls vorhanden) wird als blasse Überschrift über ihren Kanälen gezeigt; ausgewählt werden nur Kanäle.
  const options = useMemo(() => (channels || []).map((c) => ({ id: c.id, name: c.name, group: c.category ?? null })), [channels]);
  return (
    <DiscordSelect
      options={options} loading={live && channels === null} value={value} onChange={onChange} disabled={disabled} style={style}
      placeholder={placeholder || "Kanal wählen…"} searchPlaceholder="Kanal suchen…" noneLabel="Kein Kanal" prefix="#"
    />
  );
}

function RoleSelect({ value, onChange, placeholder, style, disabled }) {
  const { live } = useLive();
  const [roles, setRoles] = useState(null);   // null = wird noch geladen
  useEffect(() => {
    if (!live) return;
    apiGet("/api/guild-roles").then(setRoles).catch(() => setRoles([]));
  }, [live]);
  const options = useMemo(() => (roles || []).map((r) => ({ id: r.id, name: r.name, color: r.color || null })), [roles]);
  return (
    <DiscordSelect
      options={options} loading={live && roles === null} value={value} onChange={onChange} disabled={disabled} style={style}
      placeholder={placeholder || "Rolle wählen…"} searchPlaceholder="Rolle suchen…" noneLabel="Keine Rolle" variant="role"
    />
  );
}

function CategorySelect({ value, onChange, placeholder, style, disabled }) {
  const { live } = useLive();
  const [categories, setCategories] = useState(null);   // null = wird noch geladen
  useEffect(() => {
    if (!live) return;
    apiGet("/api/guild-categories").then(setCategories).catch(() => setCategories([]));
  }, [live]);
  return (
    <DiscordSelect
      options={categories || []} loading={live && categories === null} value={value} onChange={onChange} disabled={disabled} style={style}
      placeholder={placeholder || "Kategorie wählen…"} searchPlaceholder="Kategorie suchen…" noneLabel="Keine Kategorie" variant="category"
    />
  );
}

function Panel({ children, style, hover, ...rest }) {
  const [isHover, setIsHover] = useState(false);
  return (
    <div
      onMouseEnter={hover ? () => setIsHover(true) : undefined}
      onMouseLeave={hover ? () => setIsHover(false) : undefined}
      style={{
        background: C.panel, border: `1px solid ${isHover ? C.gold + "55" : C.border}`, borderRadius: 10,
        boxShadow: isHover ? "0 10px 28px rgba(0,0,0,0.35)" : "0 2px 10px rgba(0,0,0,0.18)",
        transform: isHover ? "translateY(-1px)" : "none",
        transition: "border-color 0.2s ease, box-shadow 0.2s ease, transform 0.2s ease",
        ...style,
      }}
      {...rest}
    >
      {children}
    </div>
  );
}

function Badge({ children, color = C.muted, bg }) {
  return (
    <span
      style={{
        display: "inline-flex", alignItems: "center", gap: 6,
        fontFamily: "'JetBrains Mono', monospace", fontSize: 11, fontWeight: 500,
        color, background: bg || "transparent", border: `1px solid ${C.border}`,
        padding: "3px 9px", borderRadius: 3, letterSpacing: 0.3,
      }}
    >
      {children}
    </span>
  );
}

function StatusDot({ status }) {
  const col = status === "online" ? C.green : status === "idle" ? C.gold : C.muted;
  return <Circle size={8} style={{ fill: col, color: col }} />;
}

function SectionTitle({ eyebrow, title, action }) {
  return (
    <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", marginBottom: 20 }}>
      <div>
        <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11, color: C.gold, letterSpacing: 1.5, marginBottom: 4, textTransform: "uppercase" }}>
          {eyebrow}
        </div>
        <h1 style={{ fontFamily: "'Fraunces', serif", fontSize: 28, fontWeight: 700, color: C.text, margin: 0, letterSpacing: 0.3 }}>
          {title}
        </h1>
      </div>
      {action}
    </div>
  );
}

function StatCard({ icon: Icon, label, value, delta, deltaUp, accent = C.gold }) {
  return (
    <Panel hover style={{ padding: 18, flex: 1, minWidth: 160 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
        <div style={{ width: 34, height: 34, borderRadius: 8, background: `${accent}1A`, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Icon size={17} color={accent} />
        </div>
        {delta && (
          <span style={{ display: "flex", alignItems: "center", gap: 2, fontSize: 12, fontFamily: "'JetBrains Mono', monospace", color: deltaUp ? C.green : C.red }}>
            {deltaUp ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}{delta}
          </span>
        )}
      </div>
      <div style={{ fontFamily: "'Fraunces', serif", fontSize: 26, fontWeight: 700, color: C.text, lineHeight: 1 }}>{value}</div>
      <div style={{ fontSize: 12.5, color: C.muted, marginTop: 6 }}>{label}</div>
    </Panel>
  );
}

function Th({ children, align }) {
  return (
    <th style={{
      textAlign: align || "left", fontFamily: "'JetBrains Mono', monospace", fontSize: 10.5,
      color: C.muted, textTransform: "uppercase", letterSpacing: 1, padding: "0 14px 10px",
      fontWeight: 500, borderBottom: `1px solid ${C.border}`,
    }}>
      {children}
    </th>
  );
}
function Td({ children, align, style }) {
  return (
    <td style={{ padding: "13px 14px", fontSize: 13.5, color: C.text, textAlign: align || "left", borderBottom: `1px solid ${C.border}`, ...style }}>
      {children}
    </td>
  );
}

function IconBtn({ icon: Icon, danger, ...rest }) {
  const [hover, setHover] = useState(false);
  return (
    <button
      {...rest}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        width: 28, height: 28, borderRadius: 6, border: `1px solid ${hover ? (danger ? C.red : C.gold) : C.border}`,
        background: hover ? (danger ? `${C.red}14` : `${C.gold}14`) : "transparent",
        display: "inline-flex", alignItems: "center", justifyContent: "center",
        color: danger ? C.red : (hover ? C.gold : C.muted), cursor: "pointer",
        transition: "border-color 0.15s, background 0.15s, color 0.15s",
        ...rest.style,
      }}>
      <Icon size={13} />
    </button>
  );
}

function PrimaryBtn({ children, icon: Icon, ...rest }) {
  const [hover, setHover] = useState(false);
  return (
    <button
      {...rest}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        display: "flex", alignItems: "center", gap: 7, background: C.gold, color: "#1A1400",
        border: "none", borderRadius: 7, padding: "9px 15px", fontWeight: 700, fontSize: 13,
        fontFamily: "'Fraunces', serif", letterSpacing: 0.3, cursor: "pointer",
        boxShadow: hover ? "0 3px 10px rgba(0,0,0,0.3)" : "0 0 0 transparent",
        filter: hover ? "brightness(1.06)" : "none",
        transform: hover ? "translateY(-1px)" : "none",
        transition: "box-shadow 0.18s, transform 0.18s",
        ...rest.style,
      }}>
      {Icon && <Icon size={15} />} {children}
    </button>
  );
}

function Toggle({ checked, onChange, label }) {
  return (
    <button
      onClick={() => onChange(!checked)}
      style={{
        display: "flex", alignItems: "center", gap: 9, background: "transparent",
        border: "none", cursor: "pointer", padding: 0,
      }}
    >
      <span style={{
        width: 38, height: 21, borderRadius: 99, position: "relative", flexShrink: 0,
        background: checked ? C.green : C.border, transition: "background 0.15s",
      }}>
        <span style={{
          position: "absolute", top: 2, left: checked ? 19 : 2, width: 17, height: 17,
          borderRadius: 99, background: "#0A0E13", transition: "left 0.15s",
        }} />
      </span>
      {label && <span style={{ fontSize: 13, color: C.text }}>{label}</span>}
    </button>
  );
}

/* ---------------------------------------------------------
   HUD TICKER (signature element)
--------------------------------------------------------- */
function Ticker({ overview }) {
  const { live, user, myGuilds, role } = useLive();
  const [pub, setPub] = useState(null);
  useEffect(() => { if (!overview) apiGet("/api/public-status").then(setPub).catch(() => {}); }, [overview]);
  const connected = live || !!user;   // angemeldet = Backend erreichbar, auch wenn noch kein Server gewählt ist
  const botStatus = (overview?.bot_status || pub?.bot_status || "").toUpperCase();
  const uptime = overview ? overview.uptime_seconds : pub?.uptime_seconds;
  const items = [
    { label: "BOT-STATUS", value: botStatus || "—", color: botStatus === "ONLINE" ? C.green : C.muted },
    { label: "MITGLIEDER", value: overview ? overview.member_count.toLocaleString("de-DE") : "—", color: C.text },
    { label: "IM DIENST", value: overview ? overview.on_duty : "—", color: C.cyan },
    { label: "GESAMTGUTHABEN", value: overview ? fmtMoney(overview.total_balance) : "—", color: C.gold },
    { label: "UPTIME", value: uptime != null ? formatUptime(uptime) : "—", color: C.text },
  ];
  return (
    <div style={{
      display: "flex", alignItems: "center", justifyContent: "space-between", gap: 20,
      background: C.panelAlt, borderBottom: `1px solid ${C.border}`,
      padding: "9px 24px", fontFamily: "'JetBrains Mono', monospace", flexWrap: "wrap",
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: 28, overflowX: "auto", flex: 1, minWidth: 0 }}>
        {items.map((it, i) => (
          <div key={i} style={{ display: "flex", alignItems: "center", gap: 8, whiteSpace: "nowrap" }}>
            <span style={{ width: 6, height: 6, borderRadius: 99, background: it.color, boxShadow: `0 0 6px ${it.color}` }} />
            <span style={{ fontSize: 10, color: C.muted, letterSpacing: 1 }}>{it.label}</span>
            <span style={{ fontSize: 12, color: it.color, fontWeight: 700 }}>{it.value}</span>
          </div>
        ))}
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 12, flexShrink: 0 }}>
        <span style={{
          display: "flex", alignItems: "center", gap: 6, fontSize: 10.5, letterSpacing: 0.5,
          color: connected ? C.green : C.muted, border: `1px solid ${connected ? C.green : C.border}`,
          borderRadius: 5, padding: "3px 8px",
        }}>
          {connected ? <Wifi size={11} style={{ animation: "livePulse 2s ease-in-out infinite" }} /> : <WifiOff size={11} />}
          {connected ? "LIVE VERBUNDEN" : "DEMO-DATEN"}
        </span>
        <style>{`@keyframes livePulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.45; } }`}</style>
        {user ? (
          <>
            <span style={{ fontSize: 11.5, color: C.text }}>{user.username}</span>
            {role && <span style={{ fontSize: 10.5, color: C.gold, border: `1px solid ${C.gold}66`, borderRadius: 5, padding: "2px 7px" }}>{ROLE_LABEL[role] || role}</span>}
            <button
              onClick={() => {
                apiPost("/auth/logout", {}).finally(() => window.location.reload());
              }}
              style={{
                display: "flex", alignItems: "center", gap: 5, fontSize: 11, color: C.muted,
                background: "transparent", border: `1px solid ${C.border}`, borderRadius: 5, padding: "5px 10px",
                cursor: "pointer", fontFamily: "'Inter', sans-serif",
              }}
            >
              Abmelden
            </button>
            {myGuilds && myGuilds.length > 1 && (
              <button
                onClick={() => { GuildState.id = null; try { localStorage.removeItem("guildId"); } catch (_) {} window.location.reload(); }}
                style={{
                  display: "flex", alignItems: "center", gap: 5, fontSize: 11, color: C.muted,
                  background: "transparent", border: `1px solid ${C.border}`, borderRadius: 5, padding: "5px 10px",
                  cursor: "pointer", fontFamily: "'Inter', sans-serif",
                }}
              >
                Server wechseln
              </button>
            )}
          </>
        ) : (
          <a href={`${API_BASE}/auth/login`} style={{
            display: "flex", alignItems: "center", gap: 5, fontSize: 11.5, color: "#1A1400",
            background: C.gold, borderRadius: 5, padding: "5px 10px", fontWeight: 700,
            textDecoration: "none", fontFamily: "'Fraunces', serif",
          }}>
            <LogIn size={12} /> Mit Discord anmelden
          </a>
        )}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------
   SECTIONS
--------------------------------------------------------- */
function formatUptime(seconds) {
  if (!seconds || seconds < 0) return "0M";
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  return `${days}T ${hours}H ${minutes}M`;
}

function Sparkline({ data, color }) {
  if (!data || data.length < 2) {
    return <div style={{ height: 28, display: "flex", alignItems: "center", fontSize: 10, color: C.muted }}>noch keine Verlaufsdaten</div>;
  }
  const w = 100, h = 28;
  const min = Math.min(...data), max = Math.max(...data);
  const range = max - min || 1;
  const pts = data.map((v, i) => {
    const x = (i / (data.length - 1)) * w;
    const y = h - ((v - min) / range) * h;
    return `${x},${y}`;
  }).join(" ");
  return (
    <svg viewBox={`0 0 ${w} ${h}`} width="100%" height={28} preserveAspectRatio="none">
      <polyline points={pts} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function StatCardTrend({ icon: Icon, label, value, delta, accent, sparkline, sparklineColor }) {
  const deltaUp = typeof delta === "number" && delta > 0;
  const deltaDown = typeof delta === "number" && delta < 0;
  return (
    <Panel hover style={{ padding: 18, flex: "1 1 200px", minWidth: 200 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
        <div style={{ width: 38, height: 38, borderRadius: 9, background: `${accent}22`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
          <Icon size={18} color={accent} />
        </div>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: 12, color: C.muted }}>{label}</div>
          <div style={{ fontFamily: "'Fraunces', serif", fontSize: 21, fontWeight: 700, color: C.text, lineHeight: 1.15 }}>{value}</div>
        </div>
      </div>
      <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 8 }}>
        {typeof delta === "number" ? (
          <span style={{ fontSize: 11.5, color: deltaUp ? C.green : deltaDown ? C.red : C.muted, display: "flex", alignItems: "center", gap: 2, whiteSpace: "nowrap" }}>
            {deltaUp && <ArrowUpRight size={12} />}{deltaDown && <ArrowDownRight size={12} />}
            {delta > 0 ? "+" : ""}{delta} diese Woche
          </span>
        ) : <span />}
        <div style={{ width: 90 }}><Sparkline data={sparkline} color={sparklineColor || accent} /></div>
      </div>
    </Panel>
  );
}

function DonutChart({ segments, size = 150, thickness = 22 }) {
  const total = segments.reduce((s, x) => s + x.value, 0) || 1;
  const r = (size - thickness) / 2;
  const circumference = 2 * Math.PI * r;
  let offset = 0;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      {segments.every((s) => s.value === 0) ? (
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={C.border} strokeWidth={thickness} />
      ) : segments.map((s, i) => {
        const frac = s.value / total;
        const dash = frac * circumference;
        const el = (
          <circle
            key={i} cx={size / 2} cy={size / 2} r={r} fill="none" stroke={s.color} strokeWidth={thickness}
            strokeDasharray={`${dash} ${circumference - dash}`} strokeDashoffset={-offset}
            transform={`rotate(-90 ${size / 2} ${size / 2})`} strokeLinecap="butt"
          />
        );
        offset += dash;
        return el;
      })}
    </svg>
  );
}

function DashboardSection() {
  const { live, user } = useLive();
  const [overview, setOverview] = useState(null);

  useEffect(() => {
    if (!live) return;
    apiGet("/api/overview").then(setOverview).catch(() => {});
  }, [live]);

  const logs = overview?.recent_logs || [];
  const trends = overview?.trends || {};
  const breakdown = overview?.balance_breakdown || { bank: 0, shop: 0, dienst: 0, sonstiges: 0 };
  const info = overview?.server_info || {};

  const donutSegments = [
    { label: "Bank-System", value: breakdown.bank || 0, color: C.gold },
    { label: "Shop-System", value: breakdown.shop || 0, color: C.cyan },
    { label: "Dienstlohn", value: breakdown.dienst || 0, color: C.green },
    { label: "Sonstiges", value: breakdown.sonstiges || 0, color: C.orange },
  ];
  const donutTotal = donutSegments.reduce((s, x) => s + x.value, 0);

  const quickAccess = [
    { key: "bank", label: "Bank-System", icon: Landmark, color: C.green },
    { key: "shop", label: "Shop-System", icon: ShoppingBag, color: C.cyan },
    { key: "dienst", label: "Dienstsystem", icon: ShieldHalf, color: C.orange },
    { key: "tickets", label: "Tickets", icon: Ticket, color: C.pink },
    { key: "giveaway", label: "Giveaways", icon: Gift, color: C.gold },
    { key: "stats", label: "Statistiken", icon: BarChart3, color: C.cyan },
  ];

  return (
    <>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 22, flexWrap: "wrap", gap: 10 }}>
        <div>
          <div style={{ fontSize: 13, color: C.muted }}>Willkommen zurück,</div>
          <div style={{ fontFamily: "'Fraunces', serif", fontSize: 26, fontWeight: 700, color: C.text }}>
            {user?.username || "Admin"}! 👋
          </div>
          <div style={{ fontSize: 12.5, color: C.muted, marginTop: 2 }}>Hier ist die Übersicht deines Servers.</div>
        </div>
      </div>

      <div style={{ display: "flex", gap: 14, flexWrap: "wrap", marginBottom: 16 }}>
        <StatCardTrend icon={Users} label="Mitglieder" value={overview ? overview.member_count : "0"} delta={overview?.member_delta_7d} accent={C.gold} sparkline={trends.mitglieder} />
        <StatCardTrend icon={MessageSquare} label="Nachrichten" value={overview ? overview.message_total : "0"} delta={overview?.message_delta_7d} accent={C.cyan} sparkline={trends.nachrichten} />
        <StatCardTrend icon={Ticket} label="Offene Tickets" value={overview ? overview.open_tickets : "0"} delta={overview?.open_tickets_delta_7d} accent={C.pink} sparkline={trends.tickets} />
        <StatCardTrend icon={Gift} label="Giveaways" value={overview ? overview.active_giveaways : "0"} delta={overview?.active_giveaways_delta_7d} accent={C.orange} sparkline={trends.giveaways} />
        <StatCardTrend icon={Coins} label="Guthaben Gesamt" value={fmtMoney(overview ? overview.total_balance : 0)} delta={overview?.balance_delta_7d} accent={C.green} sparkline={trends.guthaben} />
      </div>

      <div style={{ display: "flex", gap: 14, flexWrap: "wrap", marginBottom: 16, alignItems: "stretch" }}>
        <Panel style={{ padding: 20, flex: "2 1 380px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 18 }}>
            <Coins size={16} color={C.gold} />
            <div style={{ fontFamily: "'Fraunces', serif", fontWeight: 700, fontSize: 16, color: C.text }}>Guthaben Überblick</div>
          </div>
          <div style={{ display: "flex", gap: 24, alignItems: "center", flexWrap: "wrap" }}>
            <div style={{ position: "relative", flexShrink: 0 }}>
              <DonutChart segments={donutSegments} />
              <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
                <div style={{ fontFamily: "'Fraunces', serif", fontSize: 17, fontWeight: 700, color: C.text }}>{fmtMoney(donutTotal)}</div>
                <div style={{ fontSize: 10, color: C.muted }}>Bewegtes Volumen</div>
              </div>
            </div>
            <div style={{ flex: 1, minWidth: 160, display: "flex", flexDirection: "column", gap: 10 }}>
              {donutSegments.map((s) => (
                <div key={s.label} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <span style={{ width: 9, height: 9, borderRadius: 3, background: s.color }} />
                    <span style={{ fontSize: 12.5, color: C.text }}>{s.label}</span>
                  </div>
                  <span style={{ fontSize: 12.5, color: C.muted, fontFamily: "'JetBrains Mono', monospace" }}>{fmtMoney(s.value)}</span>
                </div>
              ))}
            </div>
          </div>
        </Panel>

        <Panel style={{ padding: 20, flex: "1 1 260px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16 }}>
            <Building2 size={16} color={C.gold} />
            <div style={{ fontFamily: "'Fraunces', serif", fontWeight: 700, fontSize: 16, color: C.text }}>Server Informationen</div>
          </div>
          {[
            ["Servername", info.name || "—"],
            ["Server-ID", info.id || "—"],
            ["Erstellt am", info.created_at ? new Date(info.created_at).toLocaleDateString("de-DE") : "—"],
            ["Mitglieder", info.member_count ?? "—"],
            ["Rollen", info.role_count ?? "—"],
          ].map(([k, v], i, arr) => (
            <div key={k} style={{ display: "flex", justifyContent: "space-between", padding: "9px 0", borderBottom: i < arr.length - 1 ? `1px solid ${C.border}` : "none" }}>
              <span style={{ fontSize: 12.5, color: C.muted }}>{k}</span>
              <span style={{ fontSize: 12.5, color: C.text, fontFamily: "'JetBrains Mono', monospace", textAlign: "right" }}>{v}</span>
            </div>
          ))}
        </Panel>
      </div>

      <Panel style={{ padding: 20, marginBottom: 16 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16 }}>
          <Activity size={16} color={C.gold} />
          <div style={{ fontFamily: "'Fraunces', serif", fontWeight: 700, fontSize: 16, color: C.text }}>Neueste Aktivitäten</div>
        </div>
        {logs.length === 0 ? (
          <div style={{ fontSize: 12.5, color: C.muted }}>Noch keine Aktionen.</div>
        ) : logs.map((l, i) => (
          <div key={l.id} style={{ display: "flex", gap: 12, alignItems: "flex-start", padding: "10px 0", borderBottom: i < logs.length - 1 ? `1px solid ${C.border}` : "none" }}>
            <div style={{
              width: 30, height: 30, borderRadius: 8, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center",
              background: `${LOG_META[l.type]?.color || C.muted}22`,
            }}>
              <span style={{ width: 7, height: 7, borderRadius: 99, background: LOG_META[l.type]?.color || C.muted }} />
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 13, color: C.text, lineHeight: 1.4 }}>{l.text}</div>
              <div style={{ fontSize: 10.5, color: C.muted, marginTop: 2, fontFamily: "'JetBrains Mono', monospace" }}>
                {new Date(l.time).toLocaleString("de-DE")}
              </div>
            </div>
          </div>
        ))}
      </Panel>

      <Panel style={{ padding: 20 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16 }}>
          <RefreshCw size={16} color={C.gold} />
          <div style={{ fontFamily: "'Fraunces', serif", fontWeight: 700, fontSize: 16, color: C.text }}>Schnellzugriff</div>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(150px,1fr))", gap: 12 }}>
          {quickAccess.map((q) => (
            <button
              key={q.key} onClick={() => window.dispatchEvent(new CustomEvent("dashboard-nav", { detail: q.key }))}
              style={{
                display: "flex", flexDirection: "column", gap: 10, alignItems: "flex-start", textAlign: "left",
                background: C.panelAlt, border: `1px solid ${C.border}`, borderRadius: 9, padding: 14, cursor: "pointer",
              }}
            >
              <div style={{ width: 32, height: 32, borderRadius: 8, background: `${q.color}22`, display: "flex", alignItems: "center", justifyContent: "center" }}>
                <q.icon size={16} color={q.color} />
              </div>
              <div>
                <div style={{ fontSize: 13, color: C.text, fontWeight: 500 }}>{q.label}</div>
                <div style={{ fontSize: 11, color: C.muted }}>Verwalten →</div>
              </div>
            </button>
          ))}
        </div>
      </Panel>
    </>
  );
}

function BankSection() {
  const { live } = useLive();
  const { toast, prompt } = useDialog();
  const [startBalance, setStartBalance] = useState(500);
  const [saved, setSaved] = useState(false);
  const [accounts, setAccounts] = useState(USERS);
  const [txns, setTxns] = useState(TRANSACTIONS);
  const [toId, setToId] = useState("");
  const [amount, setAmount] = useState("");
  const [depositAmount, setDepositAmount] = useState("");
  const [withdrawAmount, setWithdrawAmount] = useState("");

  const refresh = () => {
    apiGet("/api/bank/accounts").then(setAccounts).catch(() => {});
    apiGet("/api/bank/transactions").then(setTxns).catch(() => {});
  };

  useEffect(() => {
    if (!live) return;
    refresh();
    apiGet("/api/settings").then((s) => {
      if (s.startguthaben) setStartBalance(Number(s.startguthaben));
    }).catch(() => {});
  }, [live]);

  const saveStartBalance = () => {
    apiPost("/api/settings", { startguthaben: startBalance })
      .then(() => { setSaved(true); setTimeout(() => setSaved(false), 2000); })
      .catch((err) => toast(err.message || "Speichern fehlgeschlagen — bist du mit Discord angemeldet?", "error"));
  };

  const doTransfer = () => {
    if (!toId || !amount) return;
    if (!live) { toast("Überweisungen sind nur im Live-Modus möglich."); return; }
    apiPostQuery("/api/bank/transfer", { empfaenger_id: toId, betrag: amount })
      .then(() => { setToId(""); setAmount(""); refresh(); toast("Überweisung gesendet.", "success"); })
      .catch((err) => toast(err.message || "Überweisung fehlgeschlagen — bist du mit Discord angemeldet?", "error"));
  };

  const doDeposit = () => {
    if (!depositAmount) return;
    if (!live) { toast("Nur im Live-Modus möglich."); return; }
    apiPostQuery("/api/bank/deposit", { betrag: depositAmount })
      .then(() => { setDepositAmount(""); refresh(); toast("Eingezahlt.", "success"); })
      .catch((err) => toast(err.message || "Fehlgeschlagen — bist du mit Discord angemeldet?", "error"));
  };

  const doWithdraw = () => {
    if (!withdrawAmount) return;
    if (!live) { toast("Nur im Live-Modus möglich."); return; }
    apiPostQuery("/api/bank/withdraw", { betrag: withdrawAmount })
      .then(() => { setWithdrawAmount(""); refresh(); toast("Ausgezahlt.", "success"); })
      .catch((err) => toast(err.message || "Fehlgeschlagen — bist du mit Discord angemeldet?", "error"));
  };

  const adjustBalance = async (u) => {
    const input = await prompt(`Guthaben von ${u.name} anpassen — Betrag eingeben (z.B. 500 oder -200):`);
    if (input === null || input.trim() === "") return;
    const delta = Number(input);
    if (Number.isNaN(delta)) return toast("Bitte eine Zahl eingeben.", "error");
    if (!live) {
      setAccounts(accounts.map((x) => x.id === u.id ? { ...x, balance: x.balance + delta } : x));
      return;
    }
    apiPostQuery(`/api/users/${u.id}/balance`, { delta }).then(refresh)
      .catch((err) => toast(err.message || "Fehlgeschlagen — bist du mit Discord angemeldet?", "error"));
  };

  return (
    <>
      <SectionTitle eyebrow="Wirtschaft" title="Bank-System" />
      <div style={{ display: "flex", gap: 14, flexWrap: "wrap", marginBottom: 20 }}>
        <StatCard icon={Wallet} label="Gesamtguthaben aller Nutzer"
          value={fmtMoney(accounts.reduce((sum, a) => sum + (a.balance || 0), 0))} accent={C.gold} />
        <Panel style={{ padding: 18, flex: 1, minWidth: 220 }}>
          <div style={{ fontSize: 12.5, color: C.muted, marginBottom: 10 }}>Startguthaben (frei einstellbar)</div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <input
              type="number" value={startBalance} onChange={(e) => setStartBalance(e.target.value)}
              style={{ flex: 1, minWidth: 0, background: C.panelAlt, border: `1px solid ${C.border}`, borderRadius: 6, padding: "8px 10px", color: C.text, fontFamily: "'JetBrains Mono', monospace", fontSize: 13 }}
            />
            <PrimaryBtn onClick={saveStartBalance}>{saved ? "Gespeichert ✓" : "Speichern"}</PrimaryBtn>
          </div>
        </Panel>
        <Panel style={{ padding: 18, flex: 1, minWidth: 260 }}>
          <div style={{ fontSize: 12.5, color: C.muted, marginBottom: 10 }}>Überweisen</div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <select
              value={toId} onChange={(e) => setToId(e.target.value)}
              style={{ flex: 1.4, minWidth: 120, background: C.panelAlt, border: `1px solid ${C.border}`, borderRadius: 6, padding: "8px 10px", color: C.text, fontSize: 13 }}
            >
              <option value="">Empfänger wählen…</option>
              {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
            <input
              type="number" placeholder="Betrag" value={amount} onChange={(e) => setAmount(e.target.value)}
              style={{ flex: 1, minWidth: 80, background: C.panelAlt, border: `1px solid ${C.border}`, borderRadius: 6, padding: "8px 10px", color: C.text, fontFamily: "'JetBrains Mono', monospace", fontSize: 13 }}
            />
            <PrimaryBtn onClick={doTransfer}>Senden</PrimaryBtn>
          </div>
        </Panel>
      </div>

      {live && (
        <div style={{ display: "flex", gap: 14, flexWrap: "wrap", marginBottom: 20 }}>
          <Panel style={{ padding: 18, flex: 1, minWidth: 220 }}>
            <div style={{ fontSize: 12.5, color: C.muted, marginBottom: 10 }}>Einzahlen (Bargeld → Bank)</div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <input
                type="number" placeholder="Betrag" value={depositAmount} onChange={(e) => setDepositAmount(e.target.value)}
                style={{ flex: 1, minWidth: 0, background: C.panelAlt, border: `1px solid ${C.border}`, borderRadius: 6, padding: "8px 10px", color: C.text, fontFamily: "'JetBrains Mono', monospace", fontSize: 13 }}
              />
              <PrimaryBtn onClick={doDeposit}>Einzahlen</PrimaryBtn>
            </div>
          </Panel>
          <Panel style={{ padding: 18, flex: 1, minWidth: 220 }}>
            <div style={{ fontSize: 12.5, color: C.muted, marginBottom: 10 }}>Auszahlen (Bank → Bargeld)</div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <input
                type="number" placeholder="Betrag" value={withdrawAmount} onChange={(e) => setWithdrawAmount(e.target.value)}
                style={{ flex: 1, minWidth: 0, background: C.panelAlt, border: `1px solid ${C.border}`, borderRadius: 6, padding: "8px 10px", color: C.text, fontFamily: "'JetBrains Mono', monospace", fontSize: 13 }}
              />
              <PrimaryBtn onClick={doWithdraw}>Auszahlen</PrimaryBtn>
            </div>
          </Panel>
        </div>
      )}

      <div style={{ fontFamily: "'Fraunces', serif", fontWeight: 700, fontSize: 16, color: C.text, marginBottom: 10 }}>Konten</div>
      <Panel style={{ overflowX: "auto", marginBottom: 20 }}>
        <table style={{ width: "100%", minWidth: 560, borderCollapse: "collapse" }}>
          <thead><tr><Th>Benutzer</Th><Th>Bankguthaben</Th><Th>Bargeld</Th><Th>Rolle</Th><Th align="right">Aktion</Th></tr></thead>
          <tbody>
            {accounts.map((u) => (
              <tr key={u.id}>
                <Td>{u.name}</Td>
                <Td style={{ fontFamily: "'JetBrains Mono', monospace", color: C.gold }}>{fmtMoney(u.balance)}</Td>
                <Td style={{ fontFamily: "'JetBrains Mono', monospace", color: C.cyan }}>{fmtMoney(u.cash || 0)}</Td>
                <Td><span style={{ color: C.muted }}>{u.role}</span></Td>
                <Td align="right"><IconBtn icon={Pencil} onClick={() => adjustBalance(u)} /></Td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>

      <div style={{ fontFamily: "'Fraunces', serif", fontWeight: 700, fontSize: 16, color: C.text, marginBottom: 10 }}>Transaktionsverlauf</div>
      <Panel style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", minWidth: 560, borderCollapse: "collapse" }}>
          <thead><tr><Th>Von</Th><Th>An</Th><Th>Typ</Th><Th align="right">Betrag</Th><Th align="right">Zeit</Th></tr></thead>
          <tbody>
            {txns.map((t) => (
              <tr key={t.id}>
                <Td>{t.from}</Td><Td>{t.to}</Td>
                <Td><Badge color={C.cyan}>{t.type}</Badge></Td>
                <Td align="right" style={{ fontFamily: "'JetBrains Mono', monospace", color: C.gold }}>{fmtMoney(t.amount)}</Td>
                <Td align="right" style={{ color: C.muted, fontSize: 12 }}>{t.time}</Td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>
    </>
  );
}

function ShopSection() {
  const { live } = useLive();
  const { toast, confirm, prompt } = useDialog();
  const [items, setItems] = useState(SHOP_ITEMS);
  const [newName, setNewName] = useState("");
  const [newCategory, setNewCategory] = useState("");
  const [newPrice, setNewPrice] = useState("");
  const [newRoleId, setNewRoleId] = useState("");

  const refresh = () => apiGet("/api/shop/items").then(setItems).catch(() => {});

  useEffect(() => {
    if (!live) return;
    refresh();
  }, [live]);

  const cats = [...new Set(items.map((i) => i.category).filter(Boolean))];

  const createItem = () => {
    if (!newName.trim() || !newCategory.trim() || !newPrice) return;
    if (!live) {
      setItems([...items, { id: Date.now(), name: newName, category: newCategory, price: Number(newPrice), sold: 0, roleId: newRoleId }]);
      setNewName(""); setNewCategory(""); setNewPrice(""); setNewRoleId("");
      return;
    }
    apiPostQuery("/api/shop/items", { name: newName, category: newCategory, price: newPrice, role_id: newRoleId || "" })
      .then(() => { setNewName(""); setNewCategory(""); setNewPrice(""); setNewRoleId(""); refresh(); toast("Artikel erstellt.", "success"); })
      .catch((err) => toast(err.message || "Fehlgeschlagen — bist du mit Discord angemeldet?", "error"));
  };

  const editItem = async (it) => {
    const name = await prompt("Name des Artikels:", it.name);
    if (name === null) return;
    const category = await prompt("Kategorie:", it.category);
    if (category === null) return;
    const priceStr = await prompt("Preis (₡):", it.price);
    if (priceStr === null) return;
    const price = Number(priceStr);
    if (Number.isNaN(price)) return toast("Bitte einen gültigen Preis eingeben.", "error");
    const roleInput = await prompt("Rollen-ID, die beim Kauf vergeben wird (leer lassen für keine):", it.roleId || "");
    if (roleInput === null) return;
    if (!live) {
      setItems(items.map((x) => x.id === it.id ? { ...x, name, category, price, roleId: roleInput } : x));
      return;
    }
    apiPostQuery(`/api/shop/items/${it.id}`, { name, category, price, role_id: roleInput || "" }).then(refresh)
      .catch((err) => toast(err.message || "Fehlgeschlagen — bist du mit Discord angemeldet?", "error"));
  };

  const removeItem = async (it) => {
    if (!(await confirm(`"${it.name}" wirklich löschen?`, { danger: true, confirmLabel: "Löschen" }))) return;
    if (!live) { setItems(items.filter((x) => x.id !== it.id)); return; }
    apiDelete(`/api/shop/items/${it.id}`).then(refresh)
      .catch((err) => toast(err.message || "Fehlgeschlagen — bist du mit Discord angemeldet?", "error"));
  };

  return (
    <>
      <SectionTitle eyebrow="Wirtschaft" title="Shop-System" />
      <Panel style={{ padding: 16, marginBottom: 8, display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
        <input
          value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Artikelname"
          style={{ flex: 1.4, minWidth: 160, background: C.panelAlt, border: `1px solid ${C.border}`, borderRadius: 6, padding: "8px 10px", color: C.text, fontSize: 13 }}
        />
        <input
          value={newCategory} onChange={(e) => setNewCategory(e.target.value)} placeholder="Kategorie (z.B. Rollen)"
          style={{ flex: 1, minWidth: 140, background: C.panelAlt, border: `1px solid ${C.border}`, borderRadius: 6, padding: "8px 10px", color: C.text, fontSize: 13 }}
        />
        <input
          type="number" value={newPrice} onChange={(e) => setNewPrice(e.target.value)} placeholder="Preis"
          style={{ width: 110, background: C.panelAlt, border: `1px solid ${C.border}`, borderRadius: 6, padding: "8px 10px", color: C.text, fontFamily: "'JetBrains Mono', monospace", fontSize: 13 }}
        />
        <RoleSelect value={newRoleId} onChange={setNewRoleId} placeholder="Rolle vergeben (optional)" style={{ flex: 1, minWidth: 180 }} />
        <PrimaryBtn icon={Plus} onClick={createItem}>Artikel erstellen</PrimaryBtn>
      </Panel>
      <div style={{ fontSize: 11.5, color: C.muted, marginBottom: 18 }}>
        Wenn eine Rolle hinterlegt ist, bekommt der Käufer sie beim Kauf automatisch — der Bot braucht dafür die Berechtigung "Rollen verwalten" und muss über der Rolle stehen.
      </div>
      {cats.length > 0 && (
        <div style={{ display: "flex", gap: 8, marginBottom: 18, flexWrap: "wrap" }}>
          {cats.map((c) => <Badge key={c} color={C.gold}>{c}</Badge>)}
        </div>
      )}
      {items.length === 0 ? (
        <Panel style={{ padding: 18 }}><div style={{ fontSize: 13, color: C.muted }}>Noch keine Artikel im Shop.</div></Panel>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(230px, 1fr))", gap: 14 }}>
          {items.map((it) => (
            <Panel key={it.id} style={{ padding: 16 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
                <Badge color={C.cyan}>{it.category}</Badge>
                <div style={{ display: "flex", gap: 6 }}>
                  <IconBtn icon={Pencil} onClick={() => editItem(it)} />
                  <IconBtn icon={Trash2} danger onClick={() => removeItem(it)} />
                </div>
              </div>
              <div style={{ fontFamily: "'Fraunces', serif", fontWeight: 700, fontSize: 17, color: C.text, marginBottom: 6 }}>{it.name}</div>
              <div style={{ fontFamily: "'JetBrains Mono', monospace", color: C.gold, fontSize: 15, fontWeight: 700 }}>{fmtMoney(it.price)}</div>
              <div style={{ fontSize: 11.5, color: C.muted, marginTop: 4 }}>{it.sold}× verkauft{it.roleId ? " · vergibt Rolle" : ""}</div>
            </Panel>
          ))}
        </div>
      )}
    </>
  );
}

function DienstSection() {
  const { live } = useLive();
  const { toast } = useDialog();
  const [duty, setDuty] = useState(DUTY);
  const [newName, setNewName] = useState("");
  const [newTotal, setNewTotal] = useState(5);
  const [newChannelId, setNewChannelId] = useState("");
  const [myFraction, setMyFraction] = useState(null);

  const refresh = () => {
    apiGet("/api/dienst").then(setDuty).catch(() => {});
    apiGet("/api/dienst/me").then((r) => setMyFraction(r.onDutyFraction)).catch(() => {});
  };

  useEffect(() => {
    if (!live) return;
    refresh();
  }, [live]);

  const toggle = (d) => {
    if (!live) {
      setDuty(duty.map((x) => x.id === d.id ? { ...x, onDuty: x.onDuty > 0 ? 0 : Math.min(1, x.total) } : x));
      return;
    }
    apiPostQuery(`/api/dienst/${d.id}/toggle`, {}).then(refresh)
      .catch((err) => toast(err.message || "Fehlgeschlagen — bist du mit Discord angemeldet?", "error"));
  };

  const createFraction = () => {
    if (!newName.trim()) return;
    if (!live) {
      setDuty([...duty, { id: Date.now(), fraction: newName, onDuty: 0, total: Number(newTotal), hoursToday: 0, channelId: newChannelId }]);
      setNewName(""); setNewTotal(5); setNewChannelId("");
      return;
    }
    apiPostQuery("/api/dienst", { name: newName, total: newTotal, channel_id: newChannelId || "" })
      .then(() => { setNewName(""); setNewTotal(5); setNewChannelId(""); refresh(); toast("Fraktion angelegt.", "success"); })
      .catch((err) => toast(err.message || "Fehlgeschlagen — bist du mit Discord angemeldet?", "error"));
  };

  const removeFraction = (d) => {
    if (!live) { setDuty(duty.filter((x) => x.id !== d.id)); return; }
    apiDelete(`/api/dienst/${d.id}`).then(refresh)
      .catch(() => toast("Fehlgeschlagen — bist du mit Discord angemeldet?", "error"));
  };

  return (
    <>
      <SectionTitle eyebrow="Fraktionen" title="Dienstsystem" />
      {live && myFraction && (
        <div style={{
          display: "flex", alignItems: "center", gap: 8, marginBottom: 16, padding: "10px 14px",
          background: `${C.green}14`, border: `1px solid ${C.green}40`, borderRadius: 8,
          fontSize: 13, color: C.green, fontFamily: "'JetBrains Mono', monospace",
        }}>
          <Power size={14} /> Du bist aktuell im Dienst bei <strong>{myFraction}</strong>
        </div>
      )}
      <Panel style={{ padding: 16, marginBottom: 8, display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
        <input
          value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Name der Fraktion (z.B. Polizei)"
          style={{ flex: 2, minWidth: 180, background: C.panelAlt, border: `1px solid ${C.border}`, borderRadius: 6, padding: "8px 10px", color: C.text, fontSize: 13 }}
        />
        <input
          type="number" value={newTotal} onChange={(e) => setNewTotal(e.target.value)} placeholder="Plätze"
          style={{ width: 90, background: C.panelAlt, border: `1px solid ${C.border}`, borderRadius: 6, padding: "8px 10px", color: C.text, fontSize: 13 }}
        />
        <ChannelSelect
          value={newChannelId} onChange={setNewChannelId} placeholder="Kanal für Dienst-Embeds (optional)"
          style={{ flex: 1, minWidth: 220 }}
        />
        <PrimaryBtn icon={Plus} onClick={createFraction}>Fraktion anlegen</PrimaryBtn>
      </Panel>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px,1fr))", gap: 14 }}>
        {duty.map((d) => (
          <Panel key={d.id || d.fraction} style={{ padding: 18 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
              <div style={{ fontFamily: "'Fraunces', serif", fontWeight: 700, fontSize: 16, color: C.text }}>{d.fraction}</div>
              <div style={{ display: "flex", gap: 6 }}>
                <button
                  onClick={() => toggle(d)}
                  style={{
                    display: "flex", alignItems: "center", gap: 5, border: `1px solid ${d.onDuty > 0 ? C.green : C.border}`,
                    background: d.onDuty > 0 ? `${C.green}1A` : "transparent", color: d.onDuty > 0 ? C.green : C.muted,
                    borderRadius: 6, padding: "5px 9px", fontSize: 11, cursor: "pointer", fontFamily: "'JetBrains Mono', monospace",
                  }}>
                  <Power size={12} /> {d.onDuty > 0 ? "IM DIENST" : "AUSSER DIENST"}
                </button>
                <IconBtn icon={Trash2} danger onClick={() => removeFraction(d)} />
              </div>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5, color: C.muted, marginBottom: 6 }}>
              <span>{d.onDuty} / {d.total} im Dienst</span>
              <span><Clock size={11} style={{ display: "inline", marginRight: 3 }} />{d.hoursToday}h heute</span>
            </div>
            {d.channelId && (
              <div style={{ fontSize: 10.5, color: C.muted, marginBottom: 8, fontFamily: "'JetBrains Mono', monospace" }}>
                📢 Embed-Kanal: {d.channelId}
              </div>
            )}
            <div style={{ height: 6, background: C.panelAlt, borderRadius: 99, overflow: "hidden" }}>
              <div style={{ width: `${(d.onDuty / d.total) * 100}%`, height: "100%", background: C.cyan }} />
            </div>
          </Panel>
        ))}
      </div>
    </>
  );
}


function AfkSection() {
  const { live } = useLive();
  const { toast } = useDialog();
  const [list, setList] = useState([]);
  const [myAfk, setMyAfk] = useState(null);
  const [reason, setReason] = useState("");

  const refresh = () => {
    apiGet("/api/afk").then(setList).catch(() => {});
    apiGet("/api/afk/me").then(setMyAfk).catch(() => {});
  };

  useEffect(() => {
    if (!live) return;
    refresh();
  }, [live]);

  const setAfk = () => {
    if (!live) return toast("Nur im Live-Modus möglich.");
    apiPostQuery("/api/afk/set", { grund: reason || "Kein Grund angegeben" })
      .then(() => { setReason(""); refresh(); })
      .catch((err) => toast(err.message || "Fehlgeschlagen — bist du mit Discord angemeldet?", "error"));
  };

  const clearAfk = () => {
    if (!live) return toast("Nur im Live-Modus möglich.");
    apiPostQuery("/api/afk/clear", {}).then(refresh)
      .catch((err) => toast(err.message || "Fehlgeschlagen — bist du mit Discord angemeldet?", "error"));
  };

  return (
    <>
      <SectionTitle eyebrow="Status" title="AFK-System" />

      {live && myAfk?.reason ? (
        <Panel style={{ padding: 16, marginBottom: 18, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap", background: `${C.gold}0F`, borderColor: `${C.gold}40` }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, color: C.gold, fontSize: 13 }}>
            <Moon size={16} /> Du bist aktuell AFK: <strong>{myAfk.reason}</strong>
          </div>
          <PrimaryBtn onClick={clearAfk}>AFK beenden</PrimaryBtn>
        </Panel>
      ) : (
        <Panel style={{ padding: 16, marginBottom: 18, display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
          <input
            value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Grund (optional)"
            style={{ flex: 1, minWidth: 200, background: C.panelAlt, border: `1px solid ${C.border}`, borderRadius: 6, padding: "8px 10px", color: C.text, fontSize: 13 }}
          />
          <PrimaryBtn icon={Moon} onClick={setAfk}>AFK setzen</PrimaryBtn>
        </Panel>
      )}

      <div style={{ fontFamily: "'Fraunces', serif", fontWeight: 700, fontSize: 16, color: C.text, marginBottom: 10 }}>
        Aktuell AFK ({list.length})
      </div>
      <Panel style={{ overflowX: "auto" }}>
        {list.length === 0 ? (
          <div style={{ padding: 18, fontSize: 13, color: C.muted }}>Niemand ist gerade AFK.</div>
        ) : (
          <table style={{ width: "100%", minWidth: 560, borderCollapse: "collapse" }}>
            <thead><tr><Th>Benutzer</Th><Th>Grund</Th><Th align="right">Seit</Th></tr></thead>
            <tbody>
              {list.map((u) => (
                <tr key={u.id}>
                  <Td>{u.name}</Td>
                  <Td style={{ color: C.muted }}>{u.reason}</Td>
                  <Td align="right" style={{ color: C.muted, fontSize: 12 }}>{u.since ? new Date(u.since).toLocaleString("de-DE") : "—"}</Td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Panel>
    </>
  );
}

function MeetingsSection() {
  const { live } = useLive();
  const [meetings, setMeetings] = useState([]);

  const refresh = () => apiGet("/api/meetings").then(setMeetings).catch(() => {});

  useEffect(() => {
    if (!live) return;
    refresh();
    const interval = setInterval(refresh, 20000);
    return () => clearInterval(interval);
  }, [live]);

  return (
    <>
      <SectionTitle eyebrow="Team" title="Meetings" />
      <div style={{ fontSize: 11.5, color: C.muted, marginBottom: 14 }}>
        Neue Meetings ansetzen geht per <code style={{ color: C.gold }}>/meeting erstellen</code> in Discord — hier siehst du, wer zu-/abgesagt hat.
      </div>
      {meetings.length === 0 ? (
        <Panel style={{ padding: 18 }}><div style={{ fontSize: 13, color: C.muted }}>Noch keine Meetings angesetzt.</div></Panel>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {meetings.map((m) => (
            <Panel key={m.id} style={{ padding: 18 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 8, marginBottom: 10 }}>
                <div style={{ fontFamily: "'Fraunces', serif", fontWeight: 700, fontSize: 16, color: C.text }}>📅 {m.title}</div>
                <span style={{ fontSize: 11, color: C.muted }}>Angesetzt von {m.created_by}</span>
              </div>
              {m.inhalt && <div style={{ fontSize: 13, color: C.text, marginBottom: 10 }}>{m.inhalt}</div>}
              <div style={{ display: "flex", gap: 16, flexWrap: "wrap", marginBottom: 12, fontSize: 12.5, color: C.muted }}>
                {m.von && <span><Clock size={12} style={{ display: "inline", marginRight: 4 }} />Vom {m.von}</span>}
                {m.bis && <span><Clock size={12} style={{ display: "inline", marginRight: 4 }} />Bis {m.bis}</span>}
                {m.ort && <span><MapPin size={12} style={{ display: "inline", marginRight: 4 }} />{m.ort}</span>}
              </div>
              <div style={{ display: "flex", gap: 20, flexWrap: "wrap" }}>
                <div>
                  <div style={{ fontSize: 11.5, color: C.green, marginBottom: 4 }}>✅ Zugesagt ({m.accepted.length})</div>
                  <div style={{ fontSize: 12.5, color: C.text }}>{m.accepted.map((p) => p.name).join(", ") || "—"}</div>
                </div>
                <div>
                  <div style={{ fontSize: 11.5, color: C.red, marginBottom: 4 }}>❌ Abgesagt ({m.declined.length})</div>
                  <div style={{ fontSize: 12.5, color: C.text }}>{m.declined.map((p) => p.name).join(", ") || "—"}</div>
                </div>
              </div>
            </Panel>
          ))}
        </div>
      )}
    </>
  );
}

function GiveawaySection() {
  const { live } = useLive();
  const { toast, confirm } = useDialog();
  const [list, setList] = useState(GIVEAWAYS);
  const [preis, setPreis] = useState("");
  const [dauer, setDauer] = useState(60);
  const [channelId, setChannelId] = useState("");

  const refresh = () => apiGet("/api/giveaways").then(setList).catch(() => {});

  useEffect(() => {
    if (!live) return;
    refresh();
    const interval = setInterval(refresh, 15000);
    return () => clearInterval(interval);
  }, [live]);

  const create = () => {
    if (!preis.trim() || !dauer || !channelId.trim()) return;
    if (!live) return toast("Nur im Live-Modus möglich.");
    apiPostQuery("/api/giveaways", { preis, dauer_minuten: dauer, channel_id: channelId })
      .then(() => { setPreis(""); setDauer(60); setChannelId(""); refresh(); toast("Giveaway gestartet.", "success"); })
      .catch((err) => toast(err.message || "Fehlgeschlagen — bist du mit Discord angemeldet?", "error"));
  };

  const end = async (g) => {
    if (!(await confirm(`Giveaway "${g.prize}" jetzt beenden und auslosen?`))) return;
    apiPostQuery(`/api/giveaways/${g.id}/end`, {}).then(refresh)
      .catch((err) => toast(err.message || "Fehlgeschlagen", "error"));
  };

  const reroll = async (g) => {
    if (!(await confirm(`Neuen Gewinner für "${g.prize}" auslosen?`))) return;
    apiPostQuery(`/api/giveaways/${g.id}/reroll`, {}).then(refresh)
      .catch((err) => toast(err.message || "Fehlgeschlagen", "error"));
  };

  return (
    <>
      <SectionTitle eyebrow="Community" title="Giveaway-System" />
      <Panel style={{ padding: 16, marginBottom: 8, display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
        <input
          value={preis} onChange={(e) => setPreis(e.target.value)} placeholder="Preis (z.B. VIP Gold Rolle)"
          style={{ flex: 1.4, minWidth: 180, background: C.panelAlt, border: `1px solid ${C.border}`, borderRadius: 6, padding: "8px 10px", color: C.text, fontSize: 13 }}
        />
        <input
          type="number" value={dauer} onChange={(e) => setDauer(e.target.value)} placeholder="Minuten"
          style={{ width: 100, background: C.panelAlt, border: `1px solid ${C.border}`, borderRadius: 6, padding: "8px 10px", color: C.text, fontFamily: "'JetBrains Mono', monospace", fontSize: 13 }}
        />
        <ChannelSelect
          value={channelId} onChange={setChannelId} placeholder="Kanal wählen…"
          style={{ flex: 1, minWidth: 160 }}
        />
        <PrimaryBtn icon={Gift} onClick={create}>Giveaway erstellen</PrimaryBtn>
      </Panel>
      <div style={{ fontSize: 11.5, color: C.muted, marginBottom: 18 }}>
        Teilnahme läuft über eine 🎉-Reaktion auf die gepostete Nachricht.
      </div>
      {list.length === 0 ? (
        <Panel style={{ padding: 18 }}><div style={{ fontSize: 13, color: C.muted }}>Noch keine Giveaways.</div></Panel>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px,1fr))", gap: 14 }}>
          {list.map((g) => (
            <Panel key={g.id} style={{ padding: 18 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                <Badge color={g.status === "aktiv" ? C.green : C.muted}>{g.status === "aktiv" ? "Aktiv" : "Beendet"}</Badge>
                <span style={{ fontSize: 10.5, color: C.muted, fontFamily: "'JetBrains Mono', monospace" }}>#{g.id}</span>
              </div>
              <div style={{ fontFamily: "'Fraunces', serif", fontWeight: 700, fontSize: 17, color: C.text, marginBottom: 8 }}>{g.prize}</div>
              <div style={{ fontSize: 12.5, color: C.muted, marginBottom: 4 }}>{g.entries} Teilnahmen</div>
              <div style={{ fontSize: 12.5, color: C.muted, marginBottom: 12 }}>
                {g.status === "aktiv" ? `Endet: ${g.ends ? new Date(g.ends).toLocaleString("de-DE") : "—"}` : `Gewinner: ${g.winner || "niemand teilgenommen"}`}
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                {g.status === "aktiv" ? (
                  <PrimaryBtn onClick={() => end(g)}>Jetzt beenden</PrimaryBtn>
                ) : (
                  <PrimaryBtn onClick={() => reroll(g)}>Neu auslosen</PrimaryBtn>
                )}
              </div>
            </Panel>
          ))}
        </div>
      )}
    </>
  );
}

function LogsSection() {
  const { live } = useLive();
  const [filter, setFilter] = useState("alle");
  const [logList, setLogList] = useState(LOGS);
  const [search, setSearch] = useState("");
  const types = ["alle", ...Object.keys(LOG_META)];

  useEffect(() => {
    if (!live) return;
    apiGet(`/api/logs?type=${filter}`).then(setLogList).catch(() => {});
  }, [live, filter]);

  const base = live ? logList : (filter === "alle" ? LOGS : LOGS.filter((l) => l.type === filter));
  const q = search.trim().toLowerCase();
  const filtered = q ? base.filter((l) => l.text.toLowerCase().includes(q)) : base;
  return (
    <>
      <SectionTitle eyebrow="Protokoll" title="Audit Logs" />
      <div style={{ display: "flex", gap: 8, marginBottom: 16, flexWrap: "wrap", alignItems: "center" }}>
        {types.map((t) => (
          <button key={t} onClick={() => setFilter(t)} style={{
            padding: "6px 12px", borderRadius: 6, fontSize: 12, cursor: "pointer",
            fontFamily: "'JetBrains Mono', monospace", textTransform: "capitalize",
            border: `1px solid ${filter === t ? C.gold : C.border}`,
            background: filter === t ? `${C.gold}1A` : "transparent",
            color: filter === t ? C.gold : C.muted,
          }}>
            {t === "alle" ? "Alle" : LOG_META[t].label}
          </button>
        ))}
        <div style={{ position: "relative", minWidth: 200, marginLeft: "auto" }}>
          <Search size={13} style={{ position: "absolute", left: 9, top: 9, color: C.muted }} />
          <input
            value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Log-Text durchsuchen…"
            style={{ width: "100%", background: C.panelAlt, border: `1px solid ${C.border}`, borderRadius: 6, padding: "6px 10px 6px 28px", color: C.text, fontSize: 12.5 }}
          />
        </div>
      </div>
      <Panel style={{ overflowX: "auto" }}>
        {filtered.length === 0 ? (
          <div style={{ padding: 18, fontSize: 13, color: C.muted }}>Keine Einträge gefunden.</div>
        ) : filtered.map((l, i) => (
          <div key={l.id} style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 16px", minWidth: 480, borderBottom: i < filtered.length - 1 ? `1px solid ${C.border}` : "none" }}>
            <Badge color={(LOG_META[l.type] || LOG_META.system).color}>{(LOG_META[l.type] || LOG_META.system).label}</Badge>
            <span style={{ flex: 1, fontSize: 13, color: C.text }}>{l.text}</span>
            <span style={{ fontSize: 11.5, color: C.muted, fontFamily: "'JetBrains Mono', monospace" }}>
              {/^\d{4}-\d{2}-\d{2}/.test(l.time) ? new Date(l.time).toLocaleString("de-DE") : l.time}
            </span>
          </div>
        ))}
      </Panel>
    </>
  );
}

function ActivityBar({ count, max, day, delay }) {
  const [grown, setGrown] = useState(false);
  const [hover, setHover] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setGrown(true), delay);
    return () => clearTimeout(t);
  }, [delay]);
  return (
    <div
      onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}
      style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 8, position: "relative" }}
    >
      {hover && (
        <div style={{
          position: "absolute", bottom: "calc(100% + 6px)", background: C.panel, border: `1px solid ${C.border}`,
          borderRadius: 6, padding: "4px 9px", fontSize: 11.5, color: C.text, whiteSpace: "nowrap",
          boxShadow: "0 6px 18px rgba(0,0,0,0.4)", zIndex: 5,
        }}>
          {count} Aktion{count === 1 ? "" : "en"}
        </div>
      )}
      <div style={{ fontSize: 10.5, color: hover ? C.gold : C.muted, fontFamily: "'JetBrains Mono', monospace", transition: "color 0.15s" }}>{count}</div>
      <div style={{ width: "100%", height: 110, display: "flex", alignItems: "flex-end" }}>
        <div
          style={{
            width: "100%", height: grown ? `${Math.max(2, (count / max) * 100)}%` : "0%",
            borderRadius: "4px 4px 0 0", background: `linear-gradient(to top, ${C.gold}, ${C.cyan})`,
            transition: "height 0.6s cubic-bezier(0.22, 1, 0.36, 1)", opacity: hover ? 1 : 0.9,
            boxShadow: hover ? `0 0 14px ${C.gold}55` : "none",
          }}
        />
      </div>
      <span style={{ fontSize: 11, color: C.muted, fontFamily: "'JetBrains Mono', monospace" }}>{day}</span>
    </div>
  );
}

function StatsSection() {
  const { live } = useLive();
  const [stats, setStats] = useState(null);

  useEffect(() => {
    if (!live) return;
    apiGet("/api/stats").then(setStats).catch(() => {});
  }, [live]);

  const days = stats?.weekly_activity?.map((d) => d.day) || ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];
  const counts = stats?.weekly_activity?.map((d) => d.count) || [0, 0, 0, 0, 0, 0, 0];
  const max = Math.max(1, ...counts);
  const total = counts.reduce((a, b) => a + b, 0);
  const busiest = counts.every((c) => c === 0) ? null : days[counts.indexOf(Math.max(...counts))];

  return (
    <>
      <SectionTitle eyebrow="Auswertung" title="Statistiken" />
      <div style={{ display: "flex", gap: 14, flexWrap: "wrap", marginBottom: 18 }}>
        <StatCard icon={Users} label="Mitglieder" value={stats ? stats.member_count : "0"} accent={C.cyan} />
        <StatCard icon={Activity} label="Aktive Nutzer (7T)" value={stats ? stats.active_users_7d : "0"} accent={C.green} />
        <StatCard icon={Coins} label="Gesamtvermögen" value={fmtMoney(stats ? stats.total_balance : 0)} accent={C.gold} />
        <StatCard icon={ShoppingBag} label="Shop-Verkäufe" value={stats ? stats.shop_sales : "0"} accent={C.cyan} />
        <StatCard icon={Clock} label="Dienststunden (heute)" value={`${stats ? stats.duty_hours_today : 0}h`} accent={C.green} />
        <StatCard icon={Gift} label="Giveaways gesamt" value={stats ? stats.giveaway_count : "0"} accent={C.gold} />
        <StatCard icon={Activity} label="Bot-Uptime" value={formatUptime(stats?.uptime_seconds)} accent={C.text} />
      </div>
      <Panel style={{ padding: 20 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 18, flexWrap: "wrap", gap: 6 }}>
          <div style={{ fontFamily: "'Fraunces', serif", fontWeight: 700, fontSize: 16, color: C.text }}>
            Aktivität diese Woche
          </div>
          <div style={{ fontSize: 11.5, color: C.muted }}>
            {total} Aktionen insgesamt{busiest ? ` · lebhaftester Tag: ${busiest}` : ""}
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "flex-end", gap: 14 }}>
          {counts.map((c, i) => (
            <ActivityBar key={i} count={c} max={max} day={days[i]} delay={i * 60} />
          ))}
        </div>
      </Panel>
    </>
  );
}

function UsersSection() {
  const { live } = useLive();
  const [q, setQ] = useState("");
  const [userList, setUserList] = useState(USERS);

  const refresh = () => apiGet("/api/users").then(setUserList).catch(() => {});

  useEffect(() => {
    if (!live) return;
    refresh();
  }, [live]);

  const filtered = userList.filter((u) => u.name.toLowerCase().includes(q.toLowerCase()));

  return (
    <>
      <SectionTitle eyebrow="Übersicht" title="Benutzer" />
      <div style={{ position: "relative", marginBottom: 16, maxWidth: 320 }}>
        <Search size={15} style={{ position: "absolute", left: 11, top: 10, color: C.muted }} />
        <input
          value={q} onChange={(e) => setQ(e.target.value)} placeholder="Benutzer suchen…"
          style={{ width: "100%", background: C.panelAlt, border: `1px solid ${C.border}`, borderRadius: 7, padding: "9px 12px 9px 32px", color: C.text, fontSize: 13 }}
        />
      </div>
      {filtered.length === 0 ? (
        <Panel style={{ padding: 18 }}><div style={{ fontSize: 13, color: C.muted }}>Keine Benutzer gefunden.</div></Panel>
      ) : (
      <Panel style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", minWidth: 560, borderCollapse: "collapse" }}>
          <thead><tr><Th>Benutzer</Th><Th>Status</Th><Th>Rolle</Th><Th>Kontostand</Th><Th>Dienst</Th><Th>AFK</Th><Th>Beigetreten</Th></tr></thead>
          <tbody>
            {filtered.map((u) => (
              <tr key={u.id}>
                <Td>
                  <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
                    <div style={{ width: 26, height: 26, borderRadius: 7, background: C.panelAlt, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 700, color: C.gold, fontFamily: "'Fraunces', serif" }}>
                      {u.name?.[0]?.toUpperCase() || "?"}
                    </div>
                    {u.name}
                  </div>
                </Td>
                <Td><span style={{ display: "flex", alignItems: "center", gap: 6 }}><StatusDot status={u.status} /><span style={{ color: C.muted, fontSize: 12, textTransform: "capitalize" }}>{u.status}</span></span></Td>
                <Td style={{ color: C.muted, fontSize: 12.5 }}>{u.role}</Td>
                <Td style={{ fontFamily: "'JetBrains Mono', monospace", color: C.gold }}>{fmtMoney(u.balance)}</Td>
                <Td>{u.onDutyFraction ? <Badge color={C.green}>{u.onDutyFraction}</Badge> : <span style={{ color: C.muted, fontSize: 12 }}>—</span>}</Td>
                <Td>{u.afkReason ? <Badge color={C.gold}>AFK</Badge> : <span style={{ color: C.muted, fontSize: 12 }}>—</span>}</Td>
                <Td style={{ color: C.muted, fontSize: 12 }}>{new Date(u.joined).toLocaleDateString("de-DE")}</Td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>
      )}
    </>
  );
}

function SecuritySection() {
  const { live } = useLive();
  const { toast, confirm } = useDialog();
  const [sessions, setSessions] = useState([]);
  const [overview, setOverview] = useState(null);

  const refresh = () => apiGet("/api/security/sessions").then(setSessions).catch(() => {});

  useEffect(() => {
    if (!live) return;
    refresh();
    apiGet("/api/security/overview").then(setOverview).catch(() => {});
  }, [live]);

  const revokeSession = async (s) => {
    if (!(await confirm("Diese Sitzung wirklich beenden? Das Gerät muss sich danach neu anmelden.", { danger: true, confirmLabel: "Beenden" }))) return;
    apiPostQuery(`/api/security/sessions/${s.id}/revoke`, {}).then(refresh)
      .catch((err) => toast(err.message || "Fehlgeschlagen", "error"));
  };

  return (
    <>
      <SectionTitle eyebrow="Zugriff" title="Sicherheit" />
      <div style={{ display: "flex", gap: 14, flexWrap: "wrap", marginBottom: 18 }}>
        <Panel style={{ padding: 18, flex: 1, minWidth: 220 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
            <LogIn size={16} color={C.cyan} />
            <span style={{ fontFamily: "'Fraunces', serif", fontWeight: 700, color: C.text }}>Discord Login</span>
          </div>
          <div style={{ fontSize: 12.5, color: C.muted, lineHeight: 1.6 }}>
            Anmeldung über OAuth2 · {overview ? overview.logins_24h : 0} Anmeldungen in den letzten 24h
          </div>
          <div style={{ marginTop: 10 }}><Badge color={C.green}>Aktiv</Badge></div>
        </Panel>
        <Panel style={{ padding: 18, flex: 1, minWidth: 220 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
            <KeyRound size={16} color={C.gold} />
            <span style={{ fontFamily: "'Fraunces', serif", fontWeight: 700, color: C.text }}>Admin-Berechtigungen</span>
          </div>
          <div style={{ fontSize: 12.5, color: C.muted, lineHeight: 1.6 }}>
            {overview ? overview.admin_count : 0} Nutzer mit Admin/Owner-Rolle (unter Benutzerverwaltung einstellbar)
          </div>
        </Panel>
      </div>
      <div style={{ fontFamily: "'Fraunces', serif", fontWeight: 700, fontSize: 16, color: C.text, marginBottom: 10 }}>Login-Verlauf</div>
      {sessions.length === 0 ? (
        <Panel style={{ padding: 18 }}><div style={{ fontSize: 13, color: C.muted }}>Noch keine Logins aufgezeichnet.</div></Panel>
      ) : (
      <Panel style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", minWidth: 560, borderCollapse: "collapse" }}>
          <thead><tr><Th>Benutzer</Th><Th>Gerät</Th><Th>IP-Adresse</Th><Th>Zeitpunkt</Th><Th align="right">Aktion</Th></tr></thead>
          <tbody>
            {sessions.map((s) => (
              <tr key={s.id}>
                <Td>{s.user}</Td><Td style={{ color: C.muted }}>{s.device}</Td>
                <Td style={{ fontFamily: "'JetBrains Mono', monospace", color: C.muted, fontSize: 12 }}>{s.ip}</Td>
                <Td style={{ color: C.muted, fontSize: 12 }}>{new Date(s.time).toLocaleString("de-DE")}</Td>
                <Td align="right">
                  {s.isMine ? (
                    <button
                      onClick={() => revokeSession(s)}
                      style={{ background: "transparent", border: `1px solid ${C.red}60`, color: C.red, borderRadius: 6, padding: "5px 10px", fontSize: 11.5, cursor: "pointer" }}
                    >
                      Beenden
                    </button>
                  ) : (
                    <span style={{ color: C.muted, fontSize: 11 }}>—</span>
                  )}
                </Td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>
      )}
    </>
  );
}

const SETTINGS_GROUPS = [
  { title: "Bot-Einstellungen", fields: [["log_kanal", "Log-Kanal", "channel"]] },
  { title: "Bank-Einstellungen", fields: [["startguthaben", "Startguthaben"], ["max_ueberweisung", "Max. Überweisungsbetrag"], ["zinssatz_taeglich", "Zinssatz (täglich, %)"]] },
  { title: "Shop-Einstellungen", fields: [["shop_kaufbestaetigung", "Kaufbestätigung erforderlich (ja/nein)"]] },
  { title: "Dienst-Einstellungen", fields: [["dienst_verguetung", "Vergütung pro Stunde"], ["dienst_auto_ende", "Automatischer Dienstende nach (Minuten)"]] },
  { title: "Ticket-Einstellungen", fields: [["ticket_kategorie", "Kategorie für Ticket-Kanäle", "category"], ["ticket_support_rolle", "Support-Rolle (sieht alle Tickets)", "role"]] },
  { title: "Ticket-Panel", fields: [["ticket_panel_titel", "Panel-Titel"], ["ticket_panel_text", "Panel-Beschreibungstext"], ["ticket_panel_bild_url", "Panel-Bannerbild (URL)"], ["ticket_kategorien", "Dropdown-Kategorien (kommagetrennt, z.B. Support, Bewerbung, Report)"], ["ticket_karte_grundplatte_url", "Ticket-Karte Grundplatte (Bild-URL, optional — Text wird live reingezeichnet)"]] },
  { title: "Adventskalender", fields: [["advent_betrag", "Belohnung pro Türchen (₡, Standard 500)"], ["advent_sonder", "Sonderbeträge (Tag:Betrag, z.B. 6:1500,24:10000)"]] },
  { title: "Rollen & Kanäle", fields: [["admin_rolle", "Admin-Rolle", "role"], ["ankuendigungskanal", "Ankündigungskanal", "channel"]] },
  {
    title: "Willkommen", fields: [
      ["willkommen_kanal", "Willkommens-Kanal (leer = Standardkanal)", "channel"],
      ["welcome_banner_url", "Willkommens-Banner (Bild-URL)"],
      ["willkommen_text", "Willkommenstext ({user}, {server}, {balance}, {mitgliederzahl})"],
    ]
  },
  {
    title: "Embed-Design", fields: [
      ["embed_banner_url", "Banner-Bild für alle Embeds (Bild-URL, optional)"],
    ]
  },
];

const OWNER_ONLY_KEYS = ["admin_rolle"];   // nur der Inhaber darf bestimmen, wer Admin ist (das Backend prüft das ebenfalls)

function SettingsSection() {
  const { live, role: ctxRole } = useLive();
  const { toast } = useDialog();
  const [values, setValues] = useState({});
  const [savedGroup, setSavedGroup] = useState(null);
  const [myRole, setMyRole] = useState(ctxRole ?? null);

  useEffect(() => {
    if (!live) return;
    apiGet("/api/settings").then(setValues).catch(() => {});
    apiGet("/api/my-role").then((r) => setMyRole(r.role)).catch(() => {});
  }, [live]);

  const setField = (key, val) => setValues((v) => ({ ...v, [key]: val }));

  const saveGroup = (group) => {
    const payload = {};
    group.fields.forEach(([key]) => { if (OWNER_ONLY_KEYS.includes(key) && myRole !== "Owner") return; payload[key] = values[key] ?? ""; });
    if (!live) return toast("Nur im Live-Modus möglich.");
    apiPost("/api/settings", payload)
      .then(() => { setSavedGroup(group.title); setTimeout(() => setSavedGroup(null), 2000); })
      .catch((err) => toast(err.message || "Speichern fehlgeschlagen — bist du mit Discord angemeldet?", "error"));
  };

  return (
    <>
      <SectionTitle eyebrow="Konfiguration" title="Einstellungen" />
      <div style={{ fontSize: 11.5, color: C.muted, marginBottom: 14 }}>
        Änderungen gelten sofort, nachdem du auf "Speichern" geklickt hast — pro Gruppe einzeln.
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px,1fr))", gap: 14 }}>
        {SETTINGS_GROUPS.filter((g) => g.title !== "Ticket-Panel" || !live || myRole === "Owner").map((g) => {
          return (
          <Panel key={g.title} style={{ padding: 18 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
              <div style={{ fontFamily: "'Fraunces', serif", fontWeight: 700, fontSize: 15, color: C.text }}>{g.title}</div>
              {g.title === "Ticket-Panel" && <Lock size={12} color={C.muted} title="Nur Server-Owner" />}
            </div>
            {g.fields.map(([key, label, type]) => (
              <div key={key} style={{ marginBottom: 12 }}>
                <div style={{ fontSize: 11.5, color: C.muted, marginBottom: 5 }}>{label}{OWNER_ONLY_KEYS.includes(key) && myRole !== "Owner" ? " (nur Inhaber)" : ""}</div>
                {OWNER_ONLY_KEYS.includes(key) && myRole !== "Owner" ? (
                  <div style={{ opacity: 0.55, pointerEvents: "none" }}><RoleSelect value={values[key] ?? ""} onChange={() => {}} style={{ width: "100%" }} /></div>
                ) : type === "channel" ? (
                  <ChannelSelect value={values[key] ?? ""} onChange={(v) => setField(key, v)} style={{ width: "100%" }} />
                ) : type === "category" ? (
                  <CategorySelect value={values[key] ?? ""} onChange={(v) => setField(key, v)} style={{ width: "100%" }} />
                ) : type === "role" ? (
                  <RoleSelect value={values[key] ?? ""} onChange={(v) => setField(key, v)} style={{ width: "100%" }} />
                ) : (
                  <input
                    value={values[key] ?? ""} onChange={(e) => setField(key, e.target.value)}
                    style={{ width: "100%", background: C.panelAlt, border: `1px solid ${C.border}`, borderRadius: 6, padding: "8px 10px", color: C.text, fontSize: 12.5, fontFamily: "'JetBrains Mono', monospace" }}
                    placeholder="—"
                  />
                )}
              </div>
            ))}
            <PrimaryBtn onClick={() => saveGroup(g)}>{savedGroup === g.title ? "Gespeichert ✓" : "Speichern"}</PrimaryBtn>
          </Panel>
          );
        })}
      </div>
    </>
  );
}

function ModuleSection() {
  const { live } = useLive();
  const { toast } = useDialog();
  const [modules, setModules] = useState({});
  const [loading, setLoading] = useState(true);

  const refresh = () => {
    apiGet("/api/modules").then((m) => { setModules(m); setLoading(false); }).catch(() => setLoading(false));
  };

  useEffect(() => {
    if (!live) { setLoading(false); return; }
    refresh();
  }, [live]);

  const toggleModule = (key, current) => {
    if (!live) {
      setModules((m) => ({ ...m, [key]: { ...m[key], enabled: !current } }));
      return;
    }
    // Optimistisch umschalten, bei Fehler zurücksetzen
    setModules((m) => ({ ...m, [key]: { ...m[key], enabled: !current } }));
    apiPost(`/api/modules/${key}`, { enabled: !current }).catch((err) => {
      setModules((m) => ({ ...m, [key]: { ...m[key], enabled: current } }));
      toast(err.message || "Fehlgeschlagen — bist du mit Discord angemeldet?", "error");
    });
  };

  const entries = Object.entries(modules);

  return (
    <>
      <SectionTitle eyebrow="Feature-Verwaltung" title="Module" />
      <div style={{ fontSize: 11.5, color: C.muted, marginBottom: 14 }}>
        Schalte einzelne Systeme pro Server an oder aus. Deaktivierte Module lehnen die zugehörigen Befehle mit einer klaren Meldung ab.
      </div>
      {loading ? (
        <Panel style={{ padding: 18 }}><div style={{ fontSize: 13, color: C.muted }}>Lädt…</div></Panel>
      ) : entries.length === 0 ? (
        <Panel style={{ padding: 18 }}><div style={{ fontSize: 13, color: C.muted }}>Keine Module gefunden — bist du mit Discord angemeldet und ein Server ausgewählt?</div></Panel>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px,1fr))", gap: 14 }}>
          {entries.map(([key, mod]) => (
            <Panel key={key} style={{ padding: 18, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div>
                <div style={{ fontFamily: "'Fraunces', serif", fontWeight: 700, fontSize: 15, color: C.text }}>{mod.name}</div>
                <Badge color={mod.enabled ? C.green : C.red} bg={undefined}>
                  <StatusDot status={mod.enabled ? "online" : "offline"} /> {mod.enabled ? "Aktiv" : "Deaktiviert"}
                </Badge>
              </div>
              <Toggle checked={mod.enabled} onChange={() => toggleModule(key, mod.enabled)} />
            </Panel>
          ))}
        </div>
      )}
    </>
  );
}

const TEAM_ROLES = ["Support", "Moderator", "Admin", "Owner"];

function TeamSection() {
  const { live, role: myRoleKey } = useLive();
  const iAmOwner = roleRank(myRoleKey) >= 4;
  const assignableRoles = TEAM_ROLES.filter((r) => r !== "Owner" || iAmOwner);   // nur Inhaber ernennen Inhaber
  const { toast, confirm } = useDialog();
  const [team, setTeam] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [search, setSearch] = useState("");
  const [showAdd, setShowAdd] = useState(false);

  const refresh = () => {
    apiGet("/api/team").then(setTeam).catch(() => {});
    apiGet("/api/users").then(setAllUsers).catch(() => {});
  };

  useEffect(() => {
    if (!live) return;
    refresh();
  }, [live]);

  const changeRole = (member, role) => {
    if (!live) { setTeam(team.map((x) => x.id === member.id ? { ...x, role } : x)); return; }
    apiPostQuery(`/api/users/${member.id}/role`, { role }).then(refresh)
      .catch((err) => toast(err.message || "Fehlgeschlagen — bist du mit Discord angemeldet?", "error"));
  };

  const removeFromTeam = async (member) => {
    if (!(await confirm(`${member.name} wirklich aus dem Team entfernen?`, { danger: true, confirmLabel: "Entfernen" }))) return;
    changeRole(member, "Mitglied");
  };

  const addToTeam = (u, role) => {
    if (!live) { setTeam([...team, { id: u.id, name: u.name, role, status: u.status, joined: u.joined }]); setShowAdd(false); return; }
    apiPostQuery(`/api/users/${u.id}/role`, { role }).then(() => { refresh(); setShowAdd(false); setSearch(""); })
      .catch((err) => toast(err.message || "Fehlgeschlagen — bist du mit Discord angemeldet?", "error"));
  };

  const teamIds = new Set(team.map((t) => t.id));
  const searchResults = search.trim()
    ? allUsers.filter((u) => !teamIds.has(u.id) && u.name.toLowerCase().includes(search.toLowerCase())).slice(0, 8)
    : [];

  return (
    <>
      <SectionTitle
        eyebrow="Verwaltung" title="Team"
        action={<PrimaryBtn icon={Plus} onClick={() => setShowAdd((v) => !v)}>Team-Mitglied hinzufügen</PrimaryBtn>}
      />
      {showAdd && (
        <Panel style={{ padding: 16, marginBottom: 14 }}>
          <div style={{ fontSize: 11.5, color: C.muted, marginBottom: 8 }}>Nutzer suchen und Team-Rolle vergeben</div>
          <input
            value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Name eingeben…"
            style={{ width: "100%", background: C.panelAlt, border: `1px solid ${C.border}`, borderRadius: 6, padding: "8px 10px", color: C.text, fontSize: 13, marginBottom: 10 }}
          />
          {searchResults.map((u) => (
            <div key={u.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "8px 4px", borderBottom: `1px solid ${C.border}` }}>
              <span style={{ fontSize: 13, color: C.text }}>{u.name}</span>
              <div style={{ display: "flex", gap: 6 }}>
                {assignableRoles.map((r) => (
                  <button
                    key={r} onClick={() => addToTeam(u, r)}
                    style={{ fontSize: 11, padding: "4px 9px", borderRadius: 5, border: `1px solid ${C.border}`, background: "transparent", color: C.muted, cursor: "pointer" }}
                  >
                    als {ROLE_LABEL[r] || r}
                  </button>
                ))}
              </div>
            </div>
          ))}
          {search.trim() && searchResults.length === 0 && (
            <div style={{ fontSize: 12.5, color: C.muted, padding: "6px 4px" }}>Keine passenden Mitglieder gefunden.</div>
          )}
        </Panel>
      )}
      <Panel style={{ padding: 0, overflowX: "auto" }}>
        {team.length === 0 ? (
          <div style={{ padding: 18, fontSize: 13, color: C.muted }}>Noch keine Team-Mitglieder. Admin/Owner werden automatisch über die Discord-Rolle synchronisiert, weitere Rollen kannst du hier manuell vergeben.</div>
        ) : (
          <table style={{ width: "100%", minWidth: 560, borderCollapse: "collapse" }}>
            <thead>
              <tr><Th>Name</Th><Th>Status</Th><Th>Rolle</Th><Th align="right">Aktion</Th></tr>
            </thead>
            <tbody>
              {team.map((m) => (
                <tr key={m.id}>
                  <Td>{m.name}</Td>
                  <Td><Badge color={m.status === "online" ? C.green : m.status === "idle" ? C.gold : C.muted}><StatusDot status={m.status} /> {m.status}</Badge></Td>
                  <Td>
                    <select
                      value={m.role} onChange={(e) => changeRole(m, e.target.value)} disabled={roleRank(m.role) >= 3 && !iAmOwner}
                      style={{ background: C.panelAlt, border: `1px solid ${C.border}`, borderRadius: 6, padding: "5px 8px", color: C.text, fontSize: 12.5 }}
                    >
                      {TEAM_ROLES.filter((r) => r !== "Owner" || iAmOwner || m.role === "Owner").map((r) => <option key={r} value={r}>{ROLE_LABEL[r] || r}</option>)}
                    </select>
                  </Td>
                  <Td align="right"><IconBtn icon={Trash2} danger onClick={() => removeFromTeam(m)} disabled={roleRank(m.role) >= 3 && !iAmOwner} /></Td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Panel>
    </>
  );
}

function TodoSection() {
  const { live } = useLive();
  const { toast } = useDialog();
  const [todos, setTodos] = useState([]);
  const [title, setTitle] = useState("");
  const [assignedTo, setAssignedTo] = useState("");
  const [filter, setFilter] = useState("offen");

  const refresh = () => apiGet("/api/todos").then(setTodos).catch(() => {});

  useEffect(() => {
    if (!live) return;
    refresh();
  }, [live]);

  const addTodo = () => {
    if (!title.trim()) return;
    if (!live) {
      setTodos([{ id: Date.now(), title, status: "offen", assigned_to: assignedTo || null, created_by: "Du" }, ...todos]);
      setTitle(""); setAssignedTo("");
      return;
    }
    apiPostQuery("/api/todos", { title, assigned_to: assignedTo }).then(() => { setTitle(""); setAssignedTo(""); refresh(); })
      .catch((err) => toast(err.message || "Fehlgeschlagen — bist du mit Discord angemeldet?", "error"));
  };

  const toggleTodo = (t) => {
    if (!live) { setTodos(todos.map((x) => x.id === t.id ? { ...x, status: x.status === "erledigt" ? "offen" : "erledigt" } : x)); return; }
    apiPostQuery(`/api/todos/${t.id}/toggle`, {}).then(refresh)
      .catch((err) => toast(err.message || "Fehlgeschlagen — bist du mit Discord angemeldet?", "error"));
  };

  const removeTodo = (t) => {
    if (!live) { setTodos(todos.filter((x) => x.id !== t.id)); return; }
    apiDelete(`/api/todos/${t.id}`).then(refresh)
      .catch(() => toast("Fehlgeschlagen — bist du mit Discord angemeldet?", "error"));
  };

  const filtered = todos.filter((t) => filter === "alle" ? true : t.status === filter);

  return (
    <>
      <SectionTitle eyebrow="Organisation" title="To-Do-Liste" />
      <Panel style={{ padding: 16, marginBottom: 14, display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
        <input
          value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Neue Aufgabe…"
          onKeyDown={(e) => e.key === "Enter" && addTodo()}
          style={{ flex: 2, minWidth: 200, background: C.panelAlt, border: `1px solid ${C.border}`, borderRadius: 6, padding: "8px 10px", color: C.text, fontSize: 13 }}
        />
        <input
          value={assignedTo} onChange={(e) => setAssignedTo(e.target.value)} placeholder="Zugewiesen an (optional)"
          onKeyDown={(e) => e.key === "Enter" && addTodo()}
          style={{ flex: 1, minWidth: 160, background: C.panelAlt, border: `1px solid ${C.border}`, borderRadius: 6, padding: "8px 10px", color: C.text, fontSize: 13 }}
        />
        <PrimaryBtn icon={Plus} onClick={addTodo}>Hinzufügen</PrimaryBtn>
      </Panel>
      <div style={{ display: "flex", gap: 6, marginBottom: 14 }}>
        {["offen", "erledigt", "alle"].map((f) => (
          <button
            key={f} onClick={() => setFilter(f)}
            style={{
              padding: "6px 12px", borderRadius: 6, fontSize: 12.5, cursor: "pointer",
              border: `1px solid ${filter === f ? C.gold : C.border}`,
              background: filter === f ? `${C.gold}14` : "transparent",
              color: filter === f ? C.gold : C.muted,
            }}
          >
            {f === "offen" ? "Offen" : f === "erledigt" ? "Erledigt" : "Alle"}
          </button>
        ))}
      </div>
      <Panel style={{ padding: 0, overflow: "hidden" }}>
        {filtered.length === 0 ? (
          <div style={{ padding: 18, fontSize: 13, color: C.muted }}>Keine Aufgaben in dieser Ansicht.</div>
        ) : filtered.map((t, i) => (
          <div key={t.id} style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 16px", borderBottom: i < filtered.length - 1 ? `1px solid ${C.border}` : "none" }}>
            <button
              onClick={() => toggleTodo(t)}
              style={{
                width: 20, height: 20, borderRadius: 5, flexShrink: 0, cursor: "pointer",
                border: `1.5px solid ${t.status === "erledigt" ? C.green : C.border}`,
                background: t.status === "erledigt" ? C.green : "transparent",
                display: "flex", alignItems: "center", justifyContent: "center", color: "#0A0E13", fontSize: 12, fontWeight: 700,
              }}
            >
              {t.status === "erledigt" ? "✓" : ""}
            </button>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 13.5, color: t.status === "erledigt" ? C.muted : C.text, textDecoration: t.status === "erledigt" ? "line-through" : "none" }}>
                {t.title}
              </div>
              <div style={{ fontSize: 11, color: C.muted, marginTop: 2 }}>
                {t.assigned_to ? `Zugewiesen an ${t.assigned_to} · ` : ""}von {t.created_by}
              </div>
            </div>
            <IconBtn icon={Trash2} danger onClick={() => removeTodo(t)} />
          </div>
        ))}
      </Panel>
    </>
  );
}

/* Wer bearbeitet ein Ticket? KI-Assistent (Bot), ein Teammitglied (mit Rolle) oder noch niemand - und wurde das Team gerufen? */
function ticketHandlerShort(t) {
  const h = t.handler;
  if (!h) return "";
  if (h.type === "team") return ` | 👤 ${h.name}${h.role ? ` (${ROLE_LABEL[h.role] || h.role})` : ""}`;
  if (h.type === "bot") return " | 🤖 KI-Assistent";
  if (h.type === "uebergeben") return " | ⏳ An Team übergeben";
  return "";
}

function TicketHandler({ t }) {
  const h = t.handler || { type: "keiner" };
  if (h.type === "team") {
    return (
      <span title={h.reason || "Von einem Teammitglied übernommen"} style={{ whiteSpace: "nowrap" }}>
        <Badge color={C.cyan}>👤 {h.name}</Badge>
        {h.role && <span style={{ fontSize: 11, color: C.muted, marginLeft: 6 }}>{ROLE_LABEL[h.role] || h.role}</span>}
      </span>
    );
  }
  if (h.type === "bot") return <span style={{ whiteSpace: "nowrap" }} title={`${t.ai_replies || 0} Antworten des KI-Assistenten`}><Badge color={C.gold}>🤖 KI-Assistent</Badge></span>;
  if (h.type === "uebergeben") return <span style={{ whiteSpace: "nowrap" }} title={h.reason || "KI abgeschaltet"}><Badge color={C.orange}>⏳ An Team übergeben</Badge></span>;
  return <span style={{ color: C.muted }}>—</span>;
}

function TicketCalled({ t }) {
  if (!t.team_called_at) return <span style={{ color: C.muted }}>—</span>;
  const when = new Date(t.team_called_at.endsWith("Z") || t.team_called_at.includes("+") ? t.team_called_at : t.team_called_at + "Z").toLocaleString("de-DE");
  return <span style={{ whiteSpace: "nowrap" }} title={`Team gerufen am ${when}`}><Badge color={C.pink}>📣 {agoText(t.team_called_at)}</Badge></span>;
}

function TicketsSection() {
  const { live } = useLive();
  const { toast, confirm } = useDialog();
  const [tickets, setTickets] = useState([]);
  const [filter, setFilter] = useState("offen");
  const [search, setSearch] = useState("");
  const [handling, setHandling] = useState("alle");

  const refresh = () => apiGet("/api/tickets").then(setTickets).catch(() => {});

  useEffect(() => {
    if (!live) return;
    refresh();
  }, [live]);

  const closeTicket = async (t) => {
    if (!live) { setTickets(tickets.map((x) => x.id === t.id ? { ...x, status: "geschlossen" } : x)); return; }
    if (!(await confirm(`Ticket ${t.case_id || "#" + t.id} von ${t.username} wirklich schließen? Der Kanal wird gelöscht.`, { danger: true, confirmLabel: "Schließen" }))) return;
    apiPost(`/api/tickets/${t.id}/close`, {}).then(refresh)
      .catch((err) => toast(err.message || "Fehlgeschlagen — bist du mit Discord angemeldet?", "error"));
  };

  const filtered = tickets
    .filter((t) => filter === "alle" ? true : t.status === filter)
    .filter((t) => handling === "alle" ? true : handling === "gerufen" ? !!t.team_called_at : t.handler?.type === handling)
    .filter((t) => {
      const q = search.trim().toLowerCase();
      if (!q) return true;
      return t.username?.toLowerCase().includes(q) || t.case_id?.toLowerCase().includes(q) || t.category?.toLowerCase().includes(q) || t.subject?.toLowerCase().includes(q);
    });

  return (
    <>
      <SectionTitle eyebrow="Support" title="Tickets" />
      <div style={{ fontSize: 11.5, color: C.muted, marginBottom: 14 }}>
        Nutzer öffnen Tickets über <code style={{ color: C.gold }}>/ticket</code> oder über ein Panel mit Kategorie-Auswahl (<code style={{ color: C.gold }}>/ticket_panel</code> in einen Kanal posten). Kategorie, Panel-Text und Support-Rolle stellst du unter Einstellungen ein.
      </div>
      <div style={{ display: "flex", gap: 10, marginBottom: 14, flexWrap: "wrap", alignItems: "center" }}>
        <div style={{ display: "flex", gap: 6 }}>
          {["offen", "geschlossen", "alle"].map((f) => (
            <button
              key={f} onClick={() => setFilter(f)}
              style={{
                padding: "6px 12px", borderRadius: 6, fontSize: 12.5, cursor: "pointer",
                border: `1px solid ${filter === f ? C.gold : C.border}`,
                background: filter === f ? `${C.gold}14` : "transparent",
                color: filter === f ? C.gold : C.muted,
              }}
            >
              {f === "offen" ? "Offen" : f === "geschlossen" ? "Geschlossen" : "Alle"}
            </button>
          ))}
        </div>
        <div style={{ position: "relative", minWidth: 200 }}>
          <Search size={13} style={{ position: "absolute", left: 9, top: 9, color: C.muted }} />
          <input
            value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Nutzer, Fall-ID, Kategorie…"
            style={{ width: "100%", background: C.panelAlt, border: `1px solid ${C.border}`, borderRadius: 6, padding: "6px 10px 6px 28px", color: C.text, fontSize: 12.5 }}
          />
        </div>
      </div>
      <div style={{ display: "flex", gap: 6, marginBottom: 14, flexWrap: "wrap", alignItems: "center" }}>
        <span style={{ fontSize: 11.5, color: C.muted, marginRight: 4 }}>Bearbeitung:</span>
        {[["alle", "Alle"], ["bot", "🤖 KI-Assistent"], ["team", "👤 Teammitglied"], ["uebergeben", "⏳ An Team übergeben"], ["gerufen", "📣 Team gerufen"]].map(([k, l]) => {
          const count = tickets.filter((t) => t.status === "offen" && (k === "alle" ? true : k === "gerufen" ? !!t.team_called_at : t.handler?.type === k)).length;
          return (
            <button key={k} onClick={() => setHandling(k)} title="Anzahl offener Tickets"
              style={{ padding: "5px 11px", borderRadius: 99, fontSize: 12, cursor: "pointer", border: `1px solid ${handling === k ? C.gold : C.border}`, background: handling === k ? `${C.gold}14` : "transparent", color: handling === k ? C.gold : C.muted }}>
              {l} <b style={{ marginLeft: 4 }}>{count}</b>
            </button>
          );
        })}
      </div>
      <Panel style={{ padding: 0, overflowX: "auto" }}>
        {filtered.length === 0 ? (
          <div style={{ padding: 18, fontSize: 13, color: C.muted }}>Keine Tickets in dieser Ansicht.</div>
        ) : (
          <table style={{ width: "100%", minWidth: 900, borderCollapse: "collapse" }}>
            <thead>
              <tr>
                <Th>Fall-ID</Th><Th>Nutzer</Th><Th>Kategorie</Th><Th>Betreff</Th><Th>Status</Th><Th>Bearbeitung</Th><Th>Team gerufen</Th><Th>Bewertung</Th><Th>Erstellt</Th><Th align="right">Aktion</Th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((t) => (
                <tr key={t.id}>
                  <Td style={{ fontFamily: "monospace", fontSize: 12 }}>{t.case_id || `#${t.id}`}</Td>
                  <Td>{t.username}</Td>
                  <Td>{t.category || "—"}</Td>
                  <Td>{t.subject || "—"}</Td>
                  <Td>
                    <Badge color={t.status === "offen" ? C.green : C.muted}>
                      <StatusDot status={t.status === "offen" ? "online" : "offline"} /> {t.status === "offen" ? "Offen" : "Geschlossen"}
                    </Badge>
                  </Td>
                  <Td><TicketHandler t={t} /></Td><Td><TicketCalled t={t} /></Td>
                  <Td>{t.feedback_rating ? "⭐".repeat(t.feedback_rating) : <span style={{ color: C.muted }}>—</span>}</Td>
                  <Td>{t.created_at ? new Date(t.created_at).toLocaleString("de-DE") : "—"}</Td>
                  <Td align="right">
                    {t.status === "offen" ? (
                      <PrimaryBtn style={{ padding: "5px 10px", fontSize: 11.5 }} onClick={() => closeTicket(t)}>Schließen</PrimaryBtn>
                    ) : (
                      <span style={{ fontSize: 11.5, color: C.muted }}>von {t.closed_by || "—"}</span>
                    )}
                  </Td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Panel>
    </>
  );
}

function BotSection() {
  const { live } = useLive();
  const { toast } = useDialog();
  const [overview, setOverview] = useState(null);
  const [maintenance, setMaintenance] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [annTitel, setAnnTitel] = useState("");
  const [annText, setAnnText] = useState("");
  const [sending, setSending] = useState(false);

  const refresh = () => {
    apiGet("/api/overview").then(setOverview).catch(() => {});
    apiGet("/api/settings").then((s) => setMaintenance(["ja", "yes", "true", "1", "an"].includes((s.wartungsmodus || "").toLowerCase()))).catch(() => {});
  };

  useEffect(() => {
    if (!live) return;
    refresh();
    const t = setInterval(refresh, 15000);
    return () => clearInterval(t);
  }, [live]);

  const toggleMaintenance = (val) => {
    if (!live) { setMaintenance(val); return; }
    apiPost("/api/settings", { wartungsmodus: val ? "ja" : "nein" }).then(() => setMaintenance(val))
      .catch((err) => toast(err.message || "Fehlgeschlagen — bist du mit Discord angemeldet?", "error"));
  };

  const doSync = () => {
    if (!live) { toast("Nur im Live-Modus möglich."); return; }
    setSyncing(true);
    apiPost("/api/bot/sync", {})
      .then((r) => toast(`✅ ${r.synced_count} Befehle synchronisiert.`, "success"))
      .catch((err) => toast(err.message || "Sync fehlgeschlagen — bist du mit Discord angemeldet?", "error"))
      .finally(() => setSyncing(false));
  };

  const sendAnnouncement = () => {
    if (!annTitel.trim() || !annText.trim()) return;
    if (!live) { toast("Nur im Live-Modus möglich."); return; }
    setSending(true);
    apiPostQuery("/api/announce", { titel: annTitel, nachricht: annText })
      .then((r) => { toast(`✅ Gesendet in #${r.channel}`, "success"); setAnnTitel(""); setAnnText(""); })
      .catch((err) => toast(err.message || "Fehlgeschlagen — ist ein Ankündigungskanal in den Einstellungen hinterlegt?", "error"))
      .finally(() => setSending(false));
  };

  return (
    <>
      <SectionTitle eyebrow="Systemstatus" title="Bot" />
      <div style={{ display: "flex", gap: 14, flexWrap: "wrap", marginBottom: 14 }}>
        <StatCard icon={Activity} label="Status" value={overview?.bot_status === "online" ? "Online" : "Offline"} accent={overview?.bot_status === "online" ? C.green : C.red} />
        <StatCard icon={Clock} label="Uptime" value={formatUptime(overview?.uptime_seconds)} accent={C.text} />
        <StatCard icon={Users} label="Mitglieder" value={overview ? overview.member_count : "0"} accent={C.cyan} />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px,1fr))", gap: 14, marginBottom: 14 }}>
        <Panel style={{ padding: 18 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
            <RefreshCw size={16} color={C.cyan} />
            <span style={{ fontFamily: "'Fraunces', serif", fontWeight: 700, color: C.text }}>Befehle synchronisieren</span>
          </div>
          <div style={{ fontSize: 12.5, color: C.muted, lineHeight: 1.5, marginBottom: 12 }}>
            Registriert alle Slash-Commands neu bei Discord. Nötig, wenn neue Befehle nicht auftauchen.
          </div>
          <PrimaryBtn icon={RefreshCw} onClick={doSync} disabled={syncing}>{syncing ? "Synchronisiere…" : "Jetzt synchronisieren"}</PrimaryBtn>
        </Panel>

        <Panel style={{ padding: 18 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <WifiOff size={16} color={C.gold} />
              <span style={{ fontFamily: "'Fraunces', serif", fontWeight: 700, color: C.text }}>Wartungsmodus</span>
            </div>
            <Toggle checked={maintenance} onChange={toggleMaintenance} />
          </div>
          <div style={{ fontSize: 12.5, color: C.muted, lineHeight: 1.5 }}>
            Blockt alle Befehle für normale Mitglieder (Administratoren können den Bot weiter nutzen).
          </div>
        </Panel>
      </div>

      <Panel style={{ padding: 18, maxWidth: 520 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
          <Megaphone size={16} color={C.gold} />
          <span style={{ fontFamily: "'Fraunces', serif", fontWeight: 700, color: C.text }}>Ankündigung senden</span>
        </div>
        <div style={{ fontSize: 12.5, color: C.muted, lineHeight: 1.5, marginBottom: 12 }}>
          Postet direkt in den unter Einstellungen festgelegten Ankündigungskanal. Geht auch per <code style={{ color: C.gold }}>/ankuendigen</code> in Discord.
        </div>
        <input
          value={annTitel} onChange={(e) => setAnnTitel(e.target.value)} placeholder="Titel…"
          style={{ width: "100%", background: C.panelAlt, border: `1px solid ${C.border}`, borderRadius: 6, padding: "8px 10px", color: C.text, fontSize: 13, marginBottom: 8 }}
        />
        <textarea
          value={annText} onChange={(e) => setAnnText(e.target.value)} placeholder="Text der Ankündigung…" rows={3}
          style={{ width: "100%", background: C.panelAlt, border: `1px solid ${C.border}`, borderRadius: 6, padding: "8px 10px", color: C.text, fontSize: 13, marginBottom: 10, resize: "vertical", fontFamily: "inherit" }}
        />
        <PrimaryBtn icon={Megaphone} onClick={sendAnnouncement} disabled={sending}>{sending ? "Sende…" : "Ankündigung senden"}</PrimaryBtn>
      </Panel>
    </>
  );
}

/* ---------------------------------------------------------
   KI-SUPPORT — Einstellungen, Wissensbasis, Statistik (pro Server)
--------------------------------------------------------- */
const KI_INPUT_STYLE = { width: "100%", background: C.panelAlt, border: `1px solid ${C.border}`, borderRadius: 6, padding: "8px 10px", color: C.text, fontSize: 13 };

function KiField({ label, hint, children }) {
  return (
    <div style={{ marginBottom: 14 }}>
      <div style={{ fontSize: 11.5, color: C.muted, marginBottom: 5 }}>{label}</div>
      {children}
      {hint && <div style={{ fontSize: 11, color: C.muted, marginTop: 4, opacity: 0.85 }}>{hint}</div>}
    </div>
  );
}

function KiSettingsTab() {
  const { live } = useLive();
  const { toast } = useDialog();
  const [cfg, setCfg] = useState(null);
  const [meta, setMeta] = useState({ providers: {}, models: {}, api_key_set: false });
  const [roles, setRoles] = useState([]);
  const [saved, setSaved] = useState(false);
  const [testing, setTesting] = useState(false);

  useEffect(() => {
    if (!live) return;
    apiGet("/api/ki/config")
      .then((r) => { setCfg(r.values); setMeta({ providers: r.providers, models: r.models, api_key_set: r.api_key_set }); })
      .catch((err) => toast(err.message?.includes("403") ? "Nur Admins und der Server-Owner dürfen den KI-Support verwalten." : "KI-Einstellungen konnten nicht geladen werden.", "error"));
    apiGet("/api/guild-roles").then(setRoles).catch(() => {});
  }, [live]);

  if (!live) return <Panel style={{ padding: 18, color: C.muted, fontSize: 13 }}>Der KI-Support ist nur im Live-Modus verfügbar (Anmeldung mit Discord nötig).</Panel>;
  if (!cfg) return <Panel style={{ padding: 18, color: C.muted, fontSize: 13 }}>Lade…</Panel>;

  const set = (k, v) => setCfg((c) => ({ ...c, [k]: v }));
  const roleIds = (cfg.ki_rollen || "").split(",").map((s) => s.trim()).filter(Boolean);
  const roleName = (id) => roles.find((r) => String(r.id) === String(id))?.name || id;
  const models = meta.models[cfg.ki_anbieter] || [];

  const save = () => {
    apiPost("/api/ki/config", cfg)
      .then(() => { setSaved(true); setTimeout(() => setSaved(false), 2000); })
      .catch((err) => toast(err.message || "Speichern fehlgeschlagen.", "error"));
  };
  const test = () => {
    setTesting(true);
    apiPost("/api/ki/test", {})
      .then((r) => toast(r.ok ? `Verbindung erfolgreich (${r.model}).` : `Verbindung fehlgeschlagen: ${r.error}`, r.ok ? "success" : "error"))
      .catch((err) => toast(err.message || "Test fehlgeschlagen.", "error"))
      .finally(() => setTesting(false));
  };

  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px,1fr))", gap: 14 }}>
      <Panel style={{ padding: 18 }}>
        <div style={{ fontFamily: "'Fraunces', serif", fontWeight: 700, fontSize: 15, marginBottom: 14 }}>Allgemein</div>
        <KiField label="KI-Support in Tickets" hint="Antwortet nur in offenen Support-Tickets und nur dem Ticket-Ersteller – bis ein Teammitglied übernimmt.">
          <Toggle checked={cfg.ki_aktiv === "ja"} onChange={(v) => set("ki_aktiv", v ? "ja" : "nein")} label={cfg.ki_aktiv === "ja" ? "Aktiv" : "Deaktiviert"} />
        </KiField>
        <KiField label="KI-Anbieter">
          <select value={cfg.ki_anbieter} onChange={(e) => set("ki_anbieter", e.target.value)} style={KI_INPUT_STYLE}>
            {Object.entries(meta.providers).map(([k, n]) => <option key={k} value={k}>{n}</option>)}
          </select>
        </KiField>
        <KiField label="Modell" hint="Kleinere Modelle sind günstiger und schneller, größere antworten gründlicher.">
          <select value={cfg.ki_modell} onChange={(e) => set("ki_modell", e.target.value)} style={KI_INPUT_STYLE}>
            {models.map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
        </KiField>
        <KiField label="API-Schlüssel" hint="Aus Sicherheitsgründen nur serverseitig als Umgebungsvariable ANTHROPIC_API_KEY beim Hoster hinterlegen – er wird hier nie angezeigt oder gespeichert.">
          <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
            <Badge color={meta.api_key_set ? C.green : C.red}>{meta.api_key_set ? "Hinterlegt" : "Nicht hinterlegt"}</Badge>
            <button onClick={test} disabled={testing || !meta.api_key_set}
              style={{ background: C.panelAlt, border: `1px solid ${C.border}`, color: C.text, borderRadius: 6, padding: "7px 12px", fontSize: 12.5, cursor: testing || !meta.api_key_set ? "not-allowed" : "pointer" }}>
              {testing ? "Teste…" : "Verbindung testen"}
            </button>
          </div>
        </KiField>
      </Panel>

      <Panel style={{ padding: 18 }}>
        <div style={{ fontFamily: "'Fraunces', serif", fontWeight: 700, fontSize: 15, marginBottom: 14 }}>Team & Tickets</div>
        <KiField label="Support-Rollen (werden bei „Teamler bitte“ benachrichtigt)" hint={roleIds.length ? null : "Leer = die Support-Rolle aus den Ticket-Einstellungen wird verwendet. Ist keine gesetzt, kann das Team nicht gerufen werden."}>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 8 }}>
            {roleIds.map((id) => (
              <span key={id} onClick={() => set("ki_rollen", roleIds.filter((x) => x !== id).join(","))}
                title="Klicken zum Entfernen"
                style={{ background: `${C.gold}22`, color: C.gold, borderRadius: 99, padding: "3px 10px", fontSize: 12, cursor: "pointer" }}>
                {roleName(id)} ✕
              </span>
            ))}
          </div>
          <RoleSelect value="" placeholder="Rolle hinzufügen…" style={{ width: "100%" }}
            onChange={(v) => { if (v && !roleIds.includes(v)) set("ki_rollen", [...roleIds, v].join(",")); }} />
        </KiField>
        <KiField label="Erlaubte Ticket-Kategorien (optional, kommagetrennt)" hint="Leer = alle Tickets. Beispiel: Support, Report. Tickets ohne Kategorie werden dann ausgelassen.">
          <input value={cfg.ki_kategorien} onChange={(e) => set("ki_kategorien", e.target.value)} placeholder="alle" style={KI_INPUT_STYLE} />
        </KiField>
        <KiField label="Websuche (nur Allgemeinwissen)" hint="Setzt voraus, dass Websuche in deinem Anthropic-Konto freigeschaltet ist. Internetinhalte gelten nie als offizielle Serverregeln.">
          <Toggle checked={cfg.ki_websuche === "ja"} onChange={(v) => set("ki_websuche", v ? "ja" : "nein")} label={cfg.ki_websuche === "ja" ? "An" : "Aus"} />
        </KiField>
      </Panel>

      <Panel style={{ padding: 18 }}>
        <div style={{ fontFamily: "'Fraunces', serif", fontWeight: 700, fontSize: 15, marginBottom: 14 }}>Kontext & Limits</div>
        {[
          ["ki_kontext_nachrichten", "Gesprächsverlauf (Nachrichten, 2–30)"],
          ["ki_max_tokens", "Max. Antwortlänge (Tokens, 100–1500)"],
          ["ki_wartezeit", "Sammelzeit für schnelle Nachrichten (Sek., 1–15)"],
          ["ki_max_antworten_ticket", "Max. KI-Antworten pro Ticket (1–100)"],
          ["ki_tageslimit", "Max. KI-Anfragen pro Tag und Server (10–5000)"],
        ].map(([k, l]) => (
          <KiField key={k} label={l}>
            <input type="number" value={cfg[k]} onChange={(e) => set(k, e.target.value)} style={KI_INPUT_STYLE} />
          </KiField>
        ))}
        <KiField label="Preis je 1 Mio. Tokens (optional, für Kostenschätzung)" hint="Aktuelle Preise stehen bei deinem Anbieter. Nur eine Schätzung auf Basis der eingetragenen Werte.">
          <div style={{ display: "flex", gap: 8 }}>
            <input value={cfg.ki_preis_input_mio} onChange={(e) => set("ki_preis_input_mio", e.target.value)} placeholder="Input" style={KI_INPUT_STYLE} />
            <input value={cfg.ki_preis_output_mio} onChange={(e) => set("ki_preis_output_mio", e.target.value)} placeholder="Output" style={KI_INPUT_STYLE} />
          </div>
        </KiField>
      </Panel>

      <Panel style={{ padding: 18, gridColumn: "1 / -1" }}>
        <div style={{ fontFamily: "'Fraunces', serif", fontWeight: 700, fontSize: 15, marginBottom: 14 }}>Verhalten der KI</div>
        <KiField label="Zusätzliche Anweisungen (Ton, Stil, Besonderheiten deines Servers)" hint="Ergänzt die festen Sicherheitsregeln (nichts erfinden, keine Admin-Aktionen, keine Geheimnisse) – kann sie nicht außer Kraft setzen.">
          <textarea value={cfg.ki_systemanweisung} onChange={(e) => set("ki_systemanweisung", e.target.value)} rows={5} maxLength={4000}
            placeholder="z. B. Sprich die Nutzer mit „du“ an und halte dich kurz."
            style={{ ...KI_INPUT_STYLE, resize: "vertical", fontFamily: "'Inter', sans-serif" }} />
        </KiField>
        <PrimaryBtn onClick={save}>{saved ? "Gespeichert ✓" : "Speichern"}</PrimaryBtn>
      </Panel>
    </div>
  );
}

function KiKnowledgeTab() {
  const { live } = useLive();
  const { toast, confirm } = useDialog();
  const [rows, setRows] = useState([]);
  const [draft, setDraft] = useState({ id: null, title: "", content: "", enabled: true });

  const refresh = () => apiGet("/api/ki/knowledge").then(setRows).catch(() => {});
  useEffect(() => { if (live) refresh(); }, [live]);

  if (!live) return <Panel style={{ padding: 18, color: C.muted, fontSize: 13 }}>Nur im Live-Modus verfügbar.</Panel>;

  const save = (entry) => {
    apiPost("/api/ki/knowledge", entry)
      .then(() => { setDraft({ id: null, title: "", content: "", enabled: true }); refresh(); toast("Gespeichert.", "success"); })
      .catch((err) => toast(err.message || "Speichern fehlgeschlagen.", "error"));
  };
  const remove = async (r) => {
    if (!(await confirm(`Eintrag „${r.title}“ wirklich löschen?`, { danger: true, confirmLabel: "Löschen" }))) return;
    apiDelete(`/api/ki/knowledge/${r.id}`).then(refresh).catch((err) => toast(err.message || "Löschen fehlgeschlagen.", "error"));
  };
  const importWissen = () => {
    apiPost("/api/ki/knowledge/import-wissen", {})
      .then((r) => { refresh(); toast(`${r.imported} Einträge aus wissen.py übernommen.`, "success"); })
      .catch((err) => toast(err.message || "Import fehlgeschlagen.", "error"));
  };

  return (
    <>
      <div style={{ fontSize: 11.5, color: C.muted, marginBottom: 12 }}>
        Alles, was hier steht, gilt für die KI als gesicherte Information über deinen Server (Regeln, Fraktionen, Bewerbungen, Funk, Ausweise …). Was nicht hier steht, erfindet sie nicht.
      </div>
      {rows.length === 0 && (
        <Panel style={{ padding: 16, marginBottom: 14, display: "flex", gap: 12, alignItems: "center", justifyContent: "space-between", flexWrap: "wrap" }}>
          <span style={{ fontSize: 13, color: C.muted }}>Noch keine Einträge. Du kannst mit den Inhalten der bisherigen <code style={{ color: C.gold }}>wissen.py</code> starten.</span>
          <PrimaryBtn onClick={importWissen}>Aus wissen.py übernehmen</PrimaryBtn>
        </Panel>
      )}
      <Panel style={{ padding: 18, marginBottom: 14 }}>
        <div style={{ fontFamily: "'Fraunces', serif", fontWeight: 700, fontSize: 15, marginBottom: 12 }}>{draft.id ? "Eintrag bearbeiten" : "Neuer Eintrag"}</div>
        <input value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} placeholder="Titel (z. B. Polizei – Voraussetzungen)" maxLength={120} style={{ ...KI_INPUT_STYLE, marginBottom: 8 }} />
        <textarea value={draft.content} onChange={(e) => setDraft({ ...draft, content: e.target.value })} rows={5} maxLength={4000} placeholder="Inhalt – so konkret wie möglich"
          style={{ ...KI_INPUT_STYLE, resize: "vertical", fontFamily: "'Inter', sans-serif", marginBottom: 10 }} />
        <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
          <PrimaryBtn onClick={() => save(draft)}>{draft.id ? "Änderung speichern" : "Hinzufügen"}</PrimaryBtn>
          {draft.id && <button onClick={() => setDraft({ id: null, title: "", content: "", enabled: true })} style={{ background: "transparent", border: "none", color: C.muted, cursor: "pointer", fontSize: 12.5 }}>Abbrechen</button>}
        </div>
      </Panel>
      <div style={{ display: "grid", gap: 10 }}>
        {rows.map((r) => (
          <Panel key={r.id} style={{ padding: 14 }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "center", marginBottom: 6 }}>
              <div style={{ fontWeight: 600, fontSize: 14 }}>{r.title}</div>
              <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                <Toggle checked={r.enabled} onChange={(v) => save({ ...r, enabled: v })} />
                <IconBtn icon={Pencil} onClick={() => setDraft(r)} title="Bearbeiten" />
                <IconBtn icon={Trash2} danger onClick={() => remove(r)} title="Löschen" />
              </div>
            </div>
            <div style={{ fontSize: 12.5, color: C.muted, whiteSpace: "pre-wrap", opacity: r.enabled ? 1 : 0.5 }}>{r.content}</div>
          </Panel>
        ))}
      </div>
    </>
  );
}

function KiStatsTab() {
  const { live } = useLive();
  const [s, setS] = useState(null);
  useEffect(() => { if (live) apiGet("/api/ki/stats").then(setS).catch(() => {}); }, [live]);
  if (!live) return <Panel style={{ padding: 18, color: C.muted, fontSize: 13 }}>Nur im Live-Modus verfügbar.</Panel>;
  if (!s) return <Panel style={{ padding: 18, color: C.muted, fontSize: 13 }}>Lade…</Panel>;
  const t = s.totals_30d;
  const fmt = (n) => (n || 0).toLocaleString("de-DE");
  return (
    <>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(190px,1fr))", gap: 12, marginBottom: 16 }}>
        <StatCard icon={BotIcon} label="Anfragen heute" value={`${fmt(s.today_requests)} / ${fmt(s.daily_limit)}`} accent={C.gold} />
        <StatCard icon={MessageSquare} label="Anfragen (30 Tage)" value={fmt(t.requests)} accent={C.cyan} />
        <StatCard icon={Activity} label="Tokens (Ein / Aus)" value={`${fmt(t.input_tokens)} / ${fmt(t.output_tokens)}`} accent={C.green} />
        <StatCard icon={Bell} label="Team gerufen" value={fmt(t.team_calls)} accent={C.pink} />
        <StatCard icon={WifiOff} label="Fehler (30 Tage)" value={fmt(t.errors)} accent={C.red} />
        <StatCard icon={Coins} label="Geschätzte Kosten" value={t.estimated_cost == null ? "– (Preise eintragen)" : t.estimated_cost.toLocaleString("de-DE", { maximumFractionDigits: 4 })} accent={C.orange} />
      </div>
      <Panel style={{ padding: 16, marginBottom: 16 }}>
        <div style={{ fontFamily: "'Fraunces', serif", fontWeight: 700, fontSize: 15, marginBottom: 8 }}>Fehlerstatus</div>
        <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap", fontSize: 13 }}>
          <Badge color={s.api_key_set ? C.green : C.red}>{s.api_key_set ? "API-Schlüssel hinterlegt" : "API-Schlüssel fehlt"}</Badge>
          {s.last_error
            ? <span style={{ color: C.muted }}>Letzter Fehler: {s.last_error.text}{s.last_error.at ? ` (${new Date(s.last_error.at + "Z").toLocaleString("de-DE")})` : ""}</span>
            : <span style={{ color: C.muted }}>Keine Fehler in den letzten 30 Tagen.</span>}
        </div>
      </Panel>
      <Panel style={{ padding: 0, overflow: "hidden" }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead><tr><Th>Tag</Th><Th align="right">Anfragen</Th><Th align="right">Tokens ein</Th><Th align="right">Tokens aus</Th><Th align="right">Team</Th><Th align="right">Fehler</Th></tr></thead>
          <tbody>
            {s.days.length === 0 && <tr><Td style={{ color: C.muted }}>Noch keine Daten.</Td><Td /><Td /><Td /><Td /><Td /></tr>}
            {s.days.map((d) => (
              <tr key={d.date}>
                <Td>{d.date}</Td><Td align="right">{fmt(d.requests)}</Td><Td align="right">{fmt(d.input_tokens)}</Td>
                <Td align="right">{fmt(d.output_tokens)}</Td><Td align="right">{fmt(d.team_calls)}</Td><Td align="right">{fmt(d.errors)}</Td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>
    </>
  );
}

function KiSupportSection() {
  const [tab, setTab] = useState("settings");
  const tabs = [["settings", "Einstellungen"], ["knowledge", "Wissensbasis"], ["stats", "Nutzung & Status"]];
  return (
    <>
      <SectionTitle eyebrow="Support" title="KI-Support" />
      <div style={{ display: "flex", gap: 6, marginBottom: 16, flexWrap: "wrap" }}>
        {tabs.map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)} style={{
            background: tab === k ? `${C.gold}22` : C.panelAlt, color: tab === k ? C.gold : C.muted,
            border: `1px solid ${tab === k ? C.gold + "66" : C.border}`, borderRadius: 7, padding: "7px 14px",
            fontSize: 13, fontWeight: 600, cursor: "pointer",
          }}>{l}</button>
        ))}
      </div>
      {tab === "settings" && <KiSettingsTab />}
      {tab === "knowledge" && <KiKnowledgeTab />}
      {tab === "stats" && <KiStatsTab />}
    </>
  );
}

/* ---------------------------------------------------------
   SERVERSTATISTIK  (Daten für den Discord-Command /serverstat)
--------------------------------------------------------- */
function ServerstatSection() {
  const { live } = useLive();
  const { toast } = useDialog();
  const [cfg, setCfg] = useState(null);
  const [roblox, setRoblox] = useState(null);
  const [geaendert, setGeaendert] = useState(null);
  const [denied, setDenied] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const load = () => apiGet("/api/serverstat")
    .then((r) => { setCfg(r.values); setRoblox(r.roblox); setGeaendert(r.geaendert); setDenied(false); })
    .catch((err) => {
      if (String(err.message).includes("403")) setDenied(true);
      else toast("Serverstatistik konnte nicht geladen werden.", "error");
    });
  useEffect(() => { if (live) load(); }, [live]);

  if (!live) return (
    <>
      <SectionTitle eyebrow="Roblox" title="Serverstatistik" />
      <Panel style={{ padding: 18, color: C.muted, fontSize: 13 }}>Die Serverstatistik ist nur im Live-Modus verfügbar (Anmeldung mit Discord nötig).</Panel>
    </>
  );
  if (denied) return (
    <>
      <SectionTitle eyebrow="Roblox" title="Serverstatistik" />
      <Panel style={{ padding: 18, color: C.muted, fontSize: 13 }}>Nur Admins und der Server-Owner dürfen die Serverstatistik verwalten.</Panel>
    </>
  );
  if (!cfg) return (
    <>
      <SectionTitle eyebrow="Roblox" title="Serverstatistik" />
      <Panel style={{ padding: 18, color: C.muted, fontSize: 13 }}>Lade…</Panel>
    </>
  );

  const set = (k, v) => setCfg((c) => ({ ...c, [k]: v }));
  const privat = cfg.serverstat_modus === "privat";
  const fmt = (ts) => new Date(ts * 1000).toLocaleString("de-DE");

  const save = async () => {
    setSaving(true);
    try {
      const res = await fetch(`${API_BASE}${withGuild("/api/serverstat")}`, {
        method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify(cfg),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(typeof data.detail === "string" ? data.detail : `Speichern fehlgeschlagen (${res.status}).`);
      setCfg(data.values); setGeaendert(data.geaendert);
      setSaved(true); setTimeout(() => setSaved(false), 2000);
      load();
    } catch (err) {
      toast(err.message || "Speichern fehlgeschlagen.", "error");
    } finally {
      setSaving(false);
    }
  };

  let preview;
  if (!roblox) {
    preview = <div style={{ fontSize: 13, color: C.muted }}>Keine Roblox-ID hinterlegt – die Spielerzahl kann nicht automatisch abgerufen werden.</div>;
  } else if (roblox.ok) {
    preview = (
      <div>
        <div style={{ fontSize: 26, fontWeight: 700, color: C.text }}>{roblox.playing}</div>
        <div style={{ fontSize: 12, color: C.muted }}>Spieler im gesamten Erlebnis (alle Server)</div>
        <div style={{ fontSize: 11.5, color: C.muted, marginTop: 6 }}>
          Abgerufen: {fmt(roblox.fetched_at)} {roblox.stale && <Badge color={C.red}>veraltet – {roblox.error_text}</Badge>}
        </div>
      </div>
    );
  } else {
    preview = <div style={{ fontSize: 13, color: C.red }}>Nicht verfügbar: {roblox.error_text}</div>;
  }

  return (
    <>
      <SectionTitle eyebrow="Roblox" title="Serverstatistik"
        action={<PrimaryBtn onClick={save} disabled={saving}>{saving ? "Speichere…" : saved ? "Gespeichert ✓" : "Speichern"}</PrimaryBtn>} />
      <div style={{ fontSize: 13, color: C.muted, marginBottom: 16, maxWidth: 640 }}>
        Diese Angaben erscheinen im Discord-Command <b>/serverstat</b>. Jeder Discord-Server hat eigene, getrennte Einstellungen.
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px,1fr))", gap: 14 }}>
        <Panel style={{ padding: 18 }}>
          <div style={{ fontFamily: "'Fraunces', serif", fontWeight: 700, fontSize: 15, marginBottom: 14 }}>Anzeige im Discord</div>
          <KiField label="Servername" hint="Leer = Name des Discord-Servers.">
            <input value={cfg.serverstat_name} maxLength={100} onChange={(e) => set("serverstat_name", e.target.value)} style={KI_INPUT_STYLE} />
          </KiField>
          <KiField label="Servereigentümer">
            <input value={cfg.serverstat_besitzer} maxLength={100} onChange={(e) => set("serverstat_besitzer", e.target.value)} style={KI_INPUT_STYLE} />
          </KiField>
          <KiField label="Einladungslink" hint="Vollständige Adresse, z. B. https://discord.gg/…">
            <input value={cfg.serverstat_einladung} maxLength={200} onChange={(e) => set("serverstat_einladung", e.target.value)} placeholder="https://" style={KI_INPUT_STYLE} />
          </KiField>
          <KiField label="Server Status" hint="Wird von dir gepflegt – Roblox liefert keinen Status für einzelne Server.">
            <select value={cfg.serverstat_status} onChange={(e) => set("serverstat_status", e.target.value)} style={KI_INPUT_STYLE}>
              <option value="">Nicht festgelegt</option>
              <option value="ONLINE">ONLINE</option>
              <option value="OFFLINE">OFFLINE</option>
              <option value="PAUSIERT">PAUSIERT</option>
            </select>
          </KiField>
          <KiField label="Version (manuell)" hint="Leer = „Nicht verfügbar“ im Embed.">
            <input value={cfg.serverstat_version} maxLength={50} onChange={(e) => set("serverstat_version", e.target.value)} style={KI_INPUT_STYLE} />
          </KiField>
        </Panel>

        <Panel style={{ padding: 18 }}>
          <div style={{ fontFamily: "'Fraunces', serif", fontWeight: 700, fontSize: 15, marginBottom: 14 }}>Roblox-Daten</div>
          <KiField label="Art der Spielerzahl" hint={privat
            ? "Für einzelne private Server bietet Roblox keine öffentliche Abfrage – du trägst die Zahl selbst ein."
            : "Zeigt die Spieler aller Server des Erlebnisses, abgerufen von Roblox."}>
            <select value={cfg.serverstat_modus || "erlebnis"} onChange={(e) => set("serverstat_modus", e.target.value)} style={KI_INPUT_STYLE}>
              <option value="erlebnis">Gesamtes Roblox-Erlebnis (automatisch)</option>
              <option value="privat">Einzelner privater Server (manuell)</option>
            </select>
          </KiField>
          <KiField label="Roblox Place-ID" hint="Die Zahl in der Adresse roblox.com/games/<Place-ID>/…">
            <input value={cfg.serverstat_place_id} inputMode="numeric" maxLength={20} onChange={(e) => set("serverstat_place_id", e.target.value.trim())} style={KI_INPUT_STYLE} />
          </KiField>
          <KiField label="Roblox Universe-ID (optional)" hint="Hat Vorrang vor der Place-ID, falls die automatische Umrechnung nicht klappt.">
            <input value={cfg.serverstat_universe_id} inputMode="numeric" maxLength={20} onChange={(e) => set("serverstat_universe_id", e.target.value.trim())} style={KI_INPUT_STYLE} />
          </KiField>
          {privat && (
            <KiField label="Spieler auf dem privaten Server (manuell)" hint="Leer = „Nicht verfügbar“ im Embed.">
              <input value={cfg.serverstat_spieler_manuell} inputMode="numeric" maxLength={6} onChange={(e) => set("serverstat_spieler_manuell", e.target.value.trim())} style={KI_INPUT_STYLE} />
            </KiField>
          )}
        </Panel>

        <Panel style={{ padding: 18 }}>
          <div style={{ fontFamily: "'Fraunces', serif", fontWeight: 700, fontSize: 15, marginBottom: 14 }}>Live-Vorschau (Roblox)</div>
          {preview}
          <div style={{ fontSize: 11.5, color: C.muted, marginTop: 12 }}>
            Roblox-Abfragen werden 60 Sekunden zwischengespeichert.
            {geaendert ? ` Zuletzt gespeichert: ${fmt(geaendert)}.` : ""}
          </div>
          <button onClick={load} style={{ marginTop: 12, background: C.panelAlt, border: `1px solid ${C.border}`, color: C.text, borderRadius: 6, padding: "7px 12px", fontSize: 12.5, cursor: "pointer" }}>
            Neu laden
          </button>
        </Panel>
      </div>
    </>
  );
}

/* ---------------------------------------------------------
   AUSWEISE  (Name, Beruf, Roblox-Nutzername – wie /ausweis im Discord)
--------------------------------------------------------- */
function AusweiseSection() {
  const { live } = useLive();
  const { toast } = useDialog();
  const [items, setItems] = useState(null);
  const [role, setRole] = useState(null);
  const [denied, setDenied] = useState(false);
  const [allUsers, setAllUsers] = useState([]);
  const [search, setSearch] = useState("");
  const [addSearch, setAddSearch] = useState("");
  const [editing, setEditing] = useState(null); // { discord_id, label, name, beruf, roblox_name }
  const [saving, setSaving] = useState(false);

  const canEdit = role === "Admin" || role === "Owner";
  const refresh = () => {
    apiGet("/api/ausweise").then((r) => { setItems(r); setDenied(false); })
      .catch((err) => { if (String(err.message).includes("403")) setDenied(true); else toast("Ausweise konnten nicht geladen werden.", "error"); });
    apiGet("/api/my-role").then((r) => setRole(r.role)).catch(() => {});
    apiGet("/api/members").then(setAllUsers).catch(() => {});
  };
  useEffect(() => { if (live) refresh(); }, [live]);

  const head = <SectionTitle eyebrow="Verwaltung" title="Ausweise" />;
  if (!live) return <>{head}<Panel style={{ padding: 18, color: C.muted, fontSize: 13 }}>Die Ausweise sind nur im Live-Modus verfügbar (Anmeldung mit Discord nötig).</Panel></>;
  if (denied) return <>{head}<Panel style={{ padding: 18, color: C.muted, fontSize: 13 }}>Nur das Team (Support, Moderator, Admin, Owner) darf die Ausweise sehen.</Panel></>;
  if (!items) return <>{head}<Panel style={{ padding: 18, color: C.muted, fontSize: 13 }}>Lade…</Panel></>;

  const fmt = (iso) => (iso ? new Date(iso).toLocaleString("de-DE") : "—");
  const startEdit = (it) => setEditing({
    discord_id: it.discord_id, label: it.member_name || it.discord_id,
    name: it.name || "", beruf: it.beruf || "", roblox_name: it.roblox_name || "",
  });
  const setField = (k, v) => setEditing((e) => ({ ...e, [k]: v }));

  const save = async () => {
    setSaving(true);
    try {
      const res = await fetch(`${API_BASE}${withGuild(`/api/ausweise/${editing.discord_id}`)}`, {
        method: "POST", credentials: "include", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: editing.name, beruf: editing.beruf, roblox_name: editing.roblox_name }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(typeof data.detail === "string" ? data.detail : `Speichern fehlgeschlagen (${res.status}).`);
      toast("Ausweis gespeichert.", "success");
      setEditing(null); refresh();
    } catch (err) {
      toast(err.message || "Speichern fehlgeschlagen.", "error");
    } finally {
      setSaving(false);
    }
  };

  const q = search.trim().toLowerCase();
  const shown = items.filter((i) => !q || [i.name, i.beruf, i.roblox_name, i.member_name].some((v) => (v || "").toLowerCase().includes(q)));
  const haveIds = new Set(items.map((i) => i.discord_id));
  const addResults = addSearch.trim()
    ? allUsers.filter((u) => (u.name || "").toLowerCase().includes(addSearch.trim().toLowerCase())).slice(0, 8) : [];
  const idOf = (u) => String(u.id).includes(":") ? String(u.id).split(":")[1] : String(u.id);

  return (
    <>
      <SectionTitle eyebrow="Verwaltung" title="Ausweise" />
      <div style={{ fontSize: 13, color: C.muted, marginBottom: 14, maxWidth: 640 }}>
        Jeder Ausweis hat Name, Beruf und Roblox-Nutzername. Mitglieder pflegen ihren eigenen mit <b>/ausweis bearbeiten</b>.
        {canEdit ? " Als Admin kannst du hier alle Ausweise bearbeiten." : " Bearbeiten dürfen hier nur Admins und der Server-Owner."}
      </div>

      {editing && (
        <Panel style={{ padding: 18, marginBottom: 14 }}>
          <div style={{ fontFamily: "'Fraunces', serif", fontWeight: 700, fontSize: 15, marginBottom: 12 }}>Ausweis bearbeiten – {editing.label}</div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px,1fr))", gap: 12 }}>
            <KiField label="Name"><input value={editing.name} maxLength={60} onChange={(e) => setField("name", e.target.value)} style={KI_INPUT_STYLE} /></KiField>
            <KiField label="Beruf"><input value={editing.beruf} maxLength={60} onChange={(e) => setField("beruf", e.target.value)} style={KI_INPUT_STYLE} /></KiField>
            <KiField label="Roblox-Nutzername" hint="3–20 Zeichen: Buchstaben, Ziffern, Unterstrich.">
              <input value={editing.roblox_name} maxLength={21} onChange={(e) => setField("roblox_name", e.target.value)} style={KI_INPUT_STYLE} />
            </KiField>
          </div>
          <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
            <PrimaryBtn onClick={save} disabled={saving}>{saving ? "Speichere…" : "Speichern"}</PrimaryBtn>
            <button onClick={() => setEditing(null)} style={{ background: C.panelAlt, border: `1px solid ${C.border}`, color: C.text, borderRadius: 6, padding: "7px 14px", fontSize: 13, cursor: "pointer" }}>Abbrechen</button>
          </div>
        </Panel>
      )}

      {canEdit && (
        <Panel style={{ padding: 16, marginBottom: 14 }}>
          <div style={{ fontSize: 11.5, color: C.muted, marginBottom: 8 }}>Ausweis für ein Mitglied anlegen oder bearbeiten</div>
          <input value={addSearch} onChange={(e) => setAddSearch(e.target.value)} placeholder="Mitglied suchen…" style={KI_INPUT_STYLE} />
          {addResults.map((u) => {
            const id = idOf(u); const existing = items.find((i) => i.discord_id === id);
            return (
              <div key={u.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "8px 4px", borderBottom: `1px solid ${C.border}` }}>
                <span style={{ fontSize: 13, color: C.text }}>{u.name} {haveIds.has(id) && <Badge color={C.green}>hat Ausweis</Badge>}</span>
                <button onClick={() => { setEditing({ discord_id: id, label: u.name, name: existing?.name || "", beruf: existing?.beruf || "", roblox_name: existing?.roblox_name || "" }); setAddSearch(""); }}
                  style={{ fontSize: 11.5, padding: "4px 10px", borderRadius: 5, border: `1px solid ${C.border}`, background: "transparent", color: C.muted, cursor: "pointer" }}>
                  {existing ? "Bearbeiten" : "Anlegen"}
                </button>
              </div>
            );
          })}
          {addSearch.trim() && addResults.length === 0 && <div style={{ fontSize: 12.5, color: C.muted, padding: "6px 4px" }}>Keine passenden Mitglieder gefunden.</div>}
        </Panel>
      )}

      <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="In Ausweisen suchen (Name, Beruf, Roblox)…"
        style={{ ...KI_INPUT_STYLE, marginBottom: 12, maxWidth: 420 }} />
      <Panel style={{ padding: 0, overflowX: "auto" }}>
        {shown.length === 0 ? (
          <div style={{ padding: 18, fontSize: 13, color: C.muted }}>{items.length === 0 ? "Noch keine Ausweise ausgefüllt." : "Keine Treffer."}</div>
        ) : (
          <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 640 }}>
            <thead><tr><Th>Mitglied</Th><Th>Name</Th><Th>Beruf</Th><Th>Roblox-Nutzername</Th><Th>Zuletzt geändert</Th>{canEdit && <Th align="right">Aktion</Th>}</tr></thead>
            <tbody>
              {shown.map((it) => (
                <tr key={it.id}>
                  <Td>{it.member_name || <span style={{ color: C.muted }}>{it.discord_id}</span>}</Td>
                  <Td>{it.name || "—"}</Td>
                  <Td>{it.beruf || "—"}</Td>
                  <Td>{it.roblox_name || "—"}</Td>
                  <Td style={{ color: C.muted, fontSize: 12.5 }}>{fmt(it.updated_at)}</Td>
                  {canEdit && <Td align="right"><IconBtn icon={Pencil} title="Bearbeiten" onClick={() => startEdit(it)} /></Td>}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Panel>
    </>
  );
}

/* ---------------------------------------------------------
   STARTSEITEN JE ROLLE: Übersicht (Admin), Team-Konsole, Bewohner-Übersicht, Meine Tickets, Mein Ausweis
--------------------------------------------------------- */
const roleRank = (r) => ({ Mitglied: 0, Member: 0, Support: 1, Moderator: 2, Admin: 3, Owner: 4 }[r] ?? 0);
const goTo = (key) => window.dispatchEvent(new CustomEvent("dashboard-nav", { detail: key }));
const monoFont = { fontFamily: "'JetBrains Mono', monospace", letterSpacing: 1 };
const serifFont = { fontFamily: "'Fraunces', serif" };

function agoText(iso) {
  if (!iso) return "—";
  const s = Math.max(0, (Date.now() - new Date(iso.endsWith("Z") || iso.includes("+") ? iso : iso + "Z").getTime()) / 1000);
  if (s < 60) return "gerade eben";
  if (s < 3600) return `vor ${Math.floor(s / 60)} Min.`;
  if (s < 86400) return `vor ${Math.floor(s / 3600)} Std.`;
  return `vor ${Math.floor(s / 86400)} Tagen`;
}

function useApiData(path) {
  const { live } = useLive();
  const [state, setState] = useState({ data: null, error: null });
  const load = () => apiGet(path).then((data) => setState({ data, error: null })).catch((e) => setState({ data: null, error: String(e.message || e) }));
  useEffect(() => { if (live) load(); }, [live]);
  return [state.data, state.error, load];
}

function HomeMessage({ eyebrow, title, children }) {
  return (
    <>
      <SectionTitle eyebrow={eyebrow} title={title} />
      <Panel style={{ padding: 18, color: C.muted, fontSize: 13 }}>{children}</Panel>
    </>
  );
}

function HomeStat({ icon: Icon, label, value, sub, accent = C.gold, delta, spark }) {
  return (
    <Panel hover style={{ padding: 18, flex: 1, minWidth: 170 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
        <div style={{ width: 44, height: 44, borderRadius: 10, background: `${accent}1F`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
          <Icon size={21} color={accent} />
        </div>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: 12.5, color: C.muted }}>{label}</div>
          <div style={{ ...serifFont, fontSize: 26, fontWeight: 700, color: accent === C.gold ? C.text : accent, lineHeight: 1.15 }}>{value}</div>
        </div>
      </div>
      {sub && <div style={{ fontSize: 12, color: C.muted, marginTop: 10 }}>{sub}</div>}
      {spark !== undefined && (
        <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 8, marginTop: 10 }}>
          {typeof delta === "number" ? (
            <span style={{ fontSize: 11.5, color: delta > 0 ? C.green : delta < 0 ? C.red : C.muted, display: "flex", alignItems: "center", gap: 2, whiteSpace: "nowrap" }}>
              {delta > 0 && <ArrowUpRight size={12} />}{delta < 0 && <ArrowDownRight size={12} />}{delta > 0 ? "+" : ""}{delta} diese Woche
            </span>
          ) : <span />}
          <div style={{ width: 90 }}><Sparkline data={spark} color={accent} /></div>
        </div>
      )}
    </Panel>
  );
}

function RoleBadge({ role }) {
  const I = ROLE_ICON[role] || User;
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 8, ...monoFont, fontSize: 12, fontWeight: 600, color: C.gold, border: `1px solid ${C.gold}88`, background: `${C.gold}1A`, borderRadius: 8, padding: "7px 14px" }}>
      <I size={15} />{(ROLE_LABEL[role] || role).toUpperCase()}
    </span>
  );
}

function LinkRow({ icon: Icon, title, text, onClick }) {
  return (
    <button onClick={onClick} style={{ display: "flex", alignItems: "center", gap: 14, width: "100%", textAlign: "left", background: C.panelAlt, border: `1px solid ${C.border}`, borderRadius: 12, padding: "14px 16px", marginBottom: 10, cursor: "pointer", color: C.text }}>
      <span style={{ width: 42, height: 42, borderRadius: 10, background: `${C.gold}1F`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}><Icon size={19} color={C.gold} /></span>
      <span style={{ flex: 1, minWidth: 0 }}>
        <span style={{ display: "block", fontWeight: 600, fontSize: 14.5 }}>{title}</span>
        <span style={{ display: "block", fontSize: 12.5, color: C.muted }}>{text}</span>
      </span>
      <ChevronRight size={16} color={C.muted} />
    </button>
  );
}

function ActivityList({ items }) {
  if (!items || items.length === 0) return <div style={{ fontSize: 13, color: C.muted, padding: "6px 2px" }}>Noch keine Aktivitäten.</div>;
  return (
    <div>
      {items.map((it, i) => (
        <div key={it.id ?? i} style={{ display: "flex", alignItems: "center", gap: 12, padding: "11px 4px", borderBottom: i === items.length - 1 ? "none" : `1px solid ${C.border}` }}>
          <span style={{ width: 8, height: 8, borderRadius: 99, background: C.gold, flexShrink: 0 }} />
          <span style={{ flex: 1, fontSize: 13.5, minWidth: 0, wordBreak: "break-word" }}>{it.text}</span>
          <span style={{ fontSize: 12, color: C.muted, whiteSpace: "nowrap" }}>{agoText(it.time)}</span>
        </div>
      ))}
    </div>
  );
}

/* ---------------- Übersicht "Server ist verbunden" (Admin / Owner) ---------------- */
const MODULE_INFO = {
  bank: [Landmark, "Wirtschaft, Konten und Überweisungen"],
  shop: [ShoppingBag, "Items, Fahrzeuge und Dienstleistungen"],
  dienst: [ShieldHalf, "Fraktionen und Dienstzeiten"],
  afk: [Moon, "Inaktivität automatisch erkennen"],
  giveaways: [Gift, "Gewinnspiele erstellen und verwalten"],
  tickets: [Ticket, "Support-Anfragen bearbeiten"],
  advent: [CalendarDays, "Täglich ein Türchen im Dezember"],
  serverstat: [Activity, "Status und Spieler des Roblox-Servers"],
  moderation: [Shield, "Warnen, Kicken und Bannen"],
};

function ConnectedOverview() {
  const { live } = useLive();
  const { toast } = useDialog();
  const [st, stErr] = useApiData("/api/server/status");
  const [team] = useApiData("/api/team/dashboard");
  if (!live) return <HomeMessage eyebrow="Übersicht" title="Übersicht">Nur im Live-Modus verfügbar (Anmeldung mit Discord nötig).</HomeMessage>;
  if (stErr) return <HomeMessage eyebrow="Übersicht" title="Übersicht">Die Serverübersicht konnte nicht geladen werden ({stErr.includes("403") ? "dafür fehlt dir die Berechtigung" : "Server oder Bot nicht erreichbar"}).</HomeMessage>;
  if (!st) return <HomeMessage eyebrow="Übersicht" title="Übersicht">Lade…</HomeMessage>;
  const online = st.bot_status === "online";
  const sync = () => apiPostQuery("/api/bot/sync", {}).then(() => toast("Befehle werden synchronisiert.", "success")).catch((e) => toast(e.message || "Synchronisierung fehlgeschlagen.", "error"));
  const Pill = ({ children }) => <span style={{ display: "inline-flex", alignItems: "center", gap: 8, ...monoFont, fontSize: 11.5, color: C.green, border: `1px solid ${C.green}88`, background: `${C.green}14`, borderRadius: 99, padding: "6px 14px" }}><span style={{ width: 7, height: 7, borderRadius: 99, background: C.green }} />{children}</span>;
  return (
    <>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))", gap: 16, marginBottom: 16 }}>
        <Panel style={{ padding: 26, border: `1px solid ${C.gold}66`, gridColumn: "span 2", minWidth: 0 }}>
          <div style={{ ...monoFont, fontSize: 11.5, color: C.muted, marginBottom: 12 }}>{online ? "VERBINDUNG ERFOLGREICH" : "BOT NICHT ERREICHBAR"}</div>
          <div style={{ ...serifFont, fontWeight: 700, fontSize: "clamp(28px, 4vw, 44px)", lineHeight: 1.1 }}>
            {st.name} {online ? <span style={{ color: C.green }}>ist verbunden</span> : <span style={{ color: C.red }}>ist offline</span>}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 12, margin: "18px 0 10px", color: online ? C.green : C.red, fontSize: 18, fontWeight: 600 }}>
            <span style={{ width: 14, height: 14, borderRadius: 99, background: online ? C.green : C.red, boxShadow: `0 0 12px ${online ? C.green : C.red}` }} />
            {online ? "Der Bot läuft und ist mit diesem Server verbunden." : "Der Bot meldet sich gerade nicht."}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap", marginTop: 20 }}>
            <span style={{ ...monoFont, fontSize: 12, border: `1px solid ${C.gold}88`, borderRadius: 10, padding: "12px 16px", color: C.gold }}>DASHBOARD</span>
            <Pill>LIVE VERBUNDEN</Pill>
            <span style={{ ...monoFont, fontSize: 12, border: `1px solid ${C.gold}88`, borderRadius: 10, padding: "12px 16px", color: C.gold }}>{st.name.toUpperCase()}</span>
          </div>
        </Panel>
        <Panel style={{ padding: 22 }}>
          <div style={{ ...serifFont, fontWeight: 700, fontSize: 20, marginBottom: 14, display: "flex", alignItems: "center", gap: 10 }}><Activity size={20} color={C.gold} />Server-Status</div>
          {[[online, online ? "Bot online" : "Bot offline", online ? "Der Bot ist mit Discord verbunden." : "Keine Verbindung zu Discord."],
            [true, "Verbindung steht", "Das Dashboard erreicht den Bot."],
            [true, `Letzte Prüfung: ${agoText(st.checked_at)}`, "Diese Seite wurde soeben vom Bot beantwortet."]].map(([ok, t, s], i) => (
            <div key={i} style={{ display: "flex", gap: 12, padding: "10px 0", borderBottom: `1px solid ${C.border}` }}>
              <span style={{ width: 11, height: 11, borderRadius: 99, background: ok ? C.green : C.red, marginTop: 5, flexShrink: 0 }} />
              <span><span style={{ display: "block", fontWeight: 600, fontSize: 14.5 }}>{t}</span><span style={{ fontSize: 12.5, color: C.muted }}>{s}</span></span>
            </div>
          ))}
          {[["Servername", st.name], ["Server-ID", st.id], ["Mitglieder", st.member_count?.toLocaleString("de-DE")], ["Rollen", st.role_count?.toLocaleString("de-DE")]].map(([k, v]) => (
            <div key={k} style={{ display: "flex", justifyContent: "space-between", gap: 12, padding: "10px 0", fontSize: 13.5 }}>
              <span style={{ color: C.muted }}>{k}</span><span style={{ ...(k === "Server-ID" ? monoFont : {}), textAlign: "right", wordBreak: "break-all" }}>{v}</span>
            </div>
          ))}
        </Panel>
      </div>

      <Panel style={{ padding: 22, marginBottom: 16 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 8, marginBottom: 6 }}>
          <div style={{ ...serifFont, fontWeight: 700, fontSize: 20, display: "flex", alignItems: "center", gap: 10 }}><LayoutGrid size={20} color={C.gold} />Module &amp; Funktionen</div>
          <button onClick={() => goTo("module")} style={{ background: "none", border: "none", color: C.gold, cursor: "pointer", fontSize: 13.5, display: "flex", alignItems: "center", gap: 6 }}>Alle Module anzeigen <ArrowRight size={15} /></button>
        </div>
        <div style={{ fontSize: 13, color: C.muted, marginBottom: 14 }}>Hier siehst du, welche Funktionen auf deinem Server eingeschaltet sind.</div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(230px, 1fr))", gap: 12 }}>
          {st.modules.map((m) => {
            const [I, desc] = MODULE_INFO[m.key] || [LayoutGrid, ""];
            return (
              <button key={m.key} onClick={() => goTo("module")} style={{ textAlign: "left", cursor: "pointer", background: C.panelAlt, border: `1px solid ${C.border}`, borderRadius: 12, padding: 16, color: C.text }}>
                <div style={{ display: "flex", gap: 12 }}>
                  <span style={{ width: 44, height: 44, borderRadius: 10, background: `${C.gold}1F`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}><I size={21} color={C.gold} /></span>
                  <span><span style={{ display: "block", fontWeight: 600 }}>{m.name}</span><span style={{ fontSize: 12.5, color: C.muted }}>{desc}</span></span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 14, fontWeight: 600, fontSize: 14, color: m.enabled ? C.green : C.muted }}>
                  <span style={{ width: 9, height: 9, borderRadius: 99, background: m.enabled ? C.green : C.muted }} />{m.enabled ? "Aktiv" : "Ausgeschaltet"}
                </div>
              </button>
            );
          })}
        </div>
      </Panel>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))", gap: 16 }}>
        <Panel style={{ padding: 22 }}>
          <div style={{ ...serifFont, fontWeight: 700, fontSize: 20, marginBottom: 8, display: "flex", alignItems: "center", gap: 10 }}><Activity size={20} color={C.gold} />Neueste Aktivitäten</div>
          <ActivityList items={team?.recent} />
          <button onClick={() => goTo("logs")} style={{ background: "none", border: "none", color: C.gold, cursor: "pointer", fontSize: 13.5, marginTop: 8, padding: 0 }}>Alle anzeigen →</button>
        </Panel>
        <Panel style={{ padding: 22 }}>
          <div style={{ ...serifFont, fontWeight: 700, fontSize: 20, marginBottom: 14, display: "flex", alignItems: "center", gap: 10 }}><Sparkles size={20} color={C.gold} />Schnellaktionen</div>
          <LinkRow icon={Settings} title="Server-Einstellungen" text="Prefix, Module, Berechtigungen" onClick={() => goTo("settings")} />
          <LinkRow icon={ScrollText} title="Logs anzeigen" text="Aktivitäten und Änderungen" onClick={() => goTo("logs")} />
          <LinkRow icon={RefreshCw} title="Befehle synchronisieren" text="Slash-Commands bei Discord aktualisieren" onClick={sync} />
        </Panel>
      </div>
    </>
  );
}

function DashboardRouter() {
  const { role } = useLive();
  return role ? <ConnectedOverview /> : <DashboardSection />;   // ohne Anmeldung bleibt die bisherige Demo-Übersicht
}

/* ---------------- Team-Konsole (Support, Moderator, Admin, Owner) ---------------- */
function TeamConsole() {
  const { live, role } = useLive();
  const [d, err] = useApiData("/api/team/dashboard");
  const [ov] = useApiData("/api/overview");   // enthält die echten Tagesverläufe der letzten 7 Tage
  const [pub, setPub] = useState(null);
  useEffect(() => { apiGet("/api/public-status").then(setPub).catch(() => {}); }, []);
  if (!live) return <HomeMessage eyebrow="Team" title="Team-Konsole">Nur im Live-Modus verfügbar (Anmeldung mit Discord nötig).</HomeMessage>;
  if (err) return <HomeMessage eyebrow="Team" title="Team-Konsole">Die Team-Konsole konnte nicht geladen werden ({err.includes("403") ? "nur für das Team" : "Server nicht erreichbar"}).</HomeMessage>;
  if (!d) return <HomeMessage eyebrow="Team" title="Team-Konsole">Lade…</HomeMessage>;
  const online = pub?.bot_status === "online";
  return (
    <>
      <div style={{ display: "flex", alignItems: "flex-end", gap: 16, flexWrap: "wrap", marginBottom: 6 }}>
        <div>
          <div style={{ fontSize: 17, color: C.muted }}>Willkommen in der</div>
          <div style={{ ...serifFont, fontWeight: 700, fontSize: "clamp(30px, 4vw, 48px)", lineHeight: 1.1 }}>Team-Konsole</div>
        </div>
        <RoleBadge role={role} />
      </div>
      <div style={{ fontSize: 15, color: C.muted, marginBottom: 20 }}>Verwalte, unterstütze und schütze unsere Community.</div>
      <div style={{ display: "flex", gap: 14, flexWrap: "wrap", marginBottom: 16 }}>
        <HomeStat icon={Ticket} label="Offene Tickets" value={d.open_tickets} accent={C.pink || C.gold} delta={ov?.open_tickets_delta_7d} spark={ov ? ov.trends?.tickets || [] : undefined} />
        <HomeStat icon={ShieldHalf} label="Im Dienst" value={d.on_duty} accent={C.cyan} />
        <HomeStat icon={Gift} label="Aktive Giveaways" value={d.active_giveaways} accent={C.gold} delta={ov?.active_giveaways_delta_7d} spark={ov ? ov.trends?.giveaways || [] : undefined} />
        <HomeStat icon={Shield} label="Moderationsfälle" value={d.mod_cases_7d ?? 0} accent={C.orange} sub="in den letzten 7 Tagen" />
        <HomeStat icon={Activity} label="Bot-Status" value={pub ? (online ? "Online" : "Offline") : "—"} accent={online ? C.green : C.muted} sub={pub ? `Laufzeit ${formatUptime(pub.uptime_seconds)}` : null} />
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))", gap: 16, marginBottom: 16 }}>
        <Panel style={{ padding: 22, gridColumn: "span 2", minWidth: 0 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, marginBottom: 4, flexWrap: "wrap" }}>
            <div style={{ ...serifFont, fontWeight: 700, fontSize: 21, display: "flex", alignItems: "center", gap: 10 }}><Ticket size={21} color={C.gold} />Support-Warteschlange</div>
            <button onClick={() => goTo("tickets")} style={{ background: C.panelAlt, border: `1px solid ${C.border}`, color: C.text, borderRadius: 8, padding: "8px 14px", fontSize: 13, cursor: "pointer" }}>Alle Tickets anzeigen →</button>
          </div>
          <div style={{ fontSize: 13, color: C.muted, marginBottom: 14 }}>Die neuesten offenen Tickets aus der Community</div>
          {d.queue.length === 0 ? <div style={{ fontSize: 13.5, color: C.muted, padding: "10px 2px" }}>Keine offenen Tickets. 🎉</div> : d.queue.map((t) => (
            <div key={t.id} style={{ display: "flex", alignItems: "center", gap: 14, background: C.panelAlt, border: `1px solid ${C.border}`, borderLeft: `3px solid ${t.claimed_by ? C.green : C.gold}`, borderRadius: 12, padding: "14px 16px", marginBottom: 10 }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 600, fontSize: 15 }}>{t.subject || "Ticket"}</div>
                <div style={{ fontSize: 12.5, color: C.muted, marginTop: 4 }}>{t.category || "Allgemein"} &nbsp;|&nbsp; {t.username} &nbsp;|&nbsp; {agoText(t.created_at)}{t.case_id ? ` | #${t.case_id}` : ""}{ticketHandlerShort(t)}{t.team_called_at ? " | 📣 Team gerufen" : ""}</div>
              </div>
              <button onClick={() => goTo("tickets")} style={{ background: C.panel, border: `1px solid ${C.border}`, color: C.text, borderRadius: 8, padding: "8px 16px", cursor: "pointer", fontSize: 13.5 }}>Öffnen</button>
            </div>
          ))}
        </Panel>
        <Panel style={{ padding: 22 }}>
          <div style={{ ...serifFont, fontWeight: 700, fontSize: 21, marginBottom: 4, display: "flex", alignItems: "center", gap: 10 }}><Sparkles size={21} color={C.gold} />Schnellzugriff</div>
          <div style={{ fontSize: 13, color: C.muted, marginBottom: 14 }}>Häufig genutzte Funktionen</div>
          <LinkRow icon={Shield} title="Moderation" text="Warnungen, Kicks und Banns" onClick={() => goTo("moderation")} />
          <LinkRow icon={ScrollText} title="Audit Logs" text="Aktivitäten und Änderungen einsehen" onClick={() => goTo("logs")} />
          <LinkRow icon={Contact} title="Ausweise" text="Name, Beruf und Roblox-Nutzername" onClick={() => goTo("ausweise")} />
          {roleRank(role) >= 3 && <LinkRow icon={Settings} title="Server-Einstellungen" text="Konfiguration und Integrationen" onClick={() => goTo("settings")} />}
          {roleRank(role) >= 3 && <LinkRow icon={Users} title="Rollen verwalten" text="Berechtigungen und Team-Rollen" onClick={() => goTo("users")} />}
          <div style={{ display: "flex", gap: 10, fontSize: 12.5, color: C.muted, border: `1px solid ${C.border}`, borderRadius: 10, padding: "12px 14px", marginTop: 4 }}><Info size={16} style={{ flexShrink: 0 }} />Diese Funktionen sind nur für Team-Mitglieder mit entsprechender Berechtigung verfügbar.</div>
        </Panel>
      </div>
      <Panel style={{ padding: 22 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, marginBottom: 4, flexWrap: "wrap" }}>
          <div style={{ ...serifFont, fontWeight: 700, fontSize: 21, display: "flex", alignItems: "center", gap: 10 }}><ScrollText size={21} color={C.gold} />Letzte Aktionen</div>
          <button onClick={() => goTo("logs")} style={{ background: C.panelAlt, border: `1px solid ${C.border}`, color: C.text, borderRadius: 8, padding: "8px 14px", fontSize: 13, cursor: "pointer" }}>Alle Logs anzeigen →</button>
        </div>
        <div style={{ fontSize: 13, color: C.muted, marginBottom: 8 }}>Neueste Einträge aus dem Server-Protokoll</div>
        <ActivityList items={d.recent} />
      </Panel>
    </>
  );
}

/* ---------------- Bewohner-Übersicht ---------------- */
function activityText(a, me) {
  const money = `${(a.amount || 0).toLocaleString("de-DE")} ₡`;
  if (a.type === "Überweisung") return a.from === me ? `Du hast ${money} an ${a.to} überwiesen.` : `${a.from} hat dir ${money} überwiesen.`;
  if (a.type === "Einzahlung") return `Du hast ${money} eingezahlt.`;
  if (a.type === "Auszahlung") return `Du hast ${money} abgehoben.`;
  if (a.type === "Zinsen") return `Zinsen gutgeschrieben: ${money}.`;
  return `${a.type || "Buchung"}: ${money}`;
}

function BalanceDonut({ bank, cash }) {
  const total = bank + cash, R = 70, CIRC = 2 * Math.PI * R;
  const bankLen = total ? (bank / total) * CIRC : 0;
  return (
    <svg width="190" height="190" viewBox="0 0 190 190" role="img" aria-label="Verteilung deines Guthabens">
      <g transform="rotate(-90 95 95)" fill="none" strokeWidth="26">
        <circle cx="95" cy="95" r={R} stroke={C.border} />
        {total > 0 && <circle cx="95" cy="95" r={R} stroke="#f59e0b" strokeDasharray={`${CIRC} ${CIRC}`} />}
        {bankLen > 0 && <circle cx="95" cy="95" r={R} stroke={C.gold} strokeDasharray={`${bankLen} ${CIRC}`} />}
      </g>
      <text x="95" y="92" textAnchor="middle" fill={C.text} fontSize="20" fontWeight="700" style={serifFont}>{total.toLocaleString("de-DE")} ₡</text>
      <text x="95" y="112" textAnchor="middle" fill={C.muted} fontSize="11.5">Gesamtguthaben</text>
    </svg>
  );
}

function ResidentHome() {
  const { live, role } = useLive();
  const [d, err] = useApiData("/api/me/dashboard");
  if (!live) return <HomeMessage eyebrow="Willkommen" title="Übersicht">Nur im Live-Modus verfügbar (Anmeldung mit Discord nötig).</HomeMessage>;
  if (err) return <HomeMessage eyebrow="Willkommen" title="Übersicht">Deine Übersicht konnte nicht geladen werden.</HomeMessage>;
  if (!d) return <HomeMessage eyebrow="Willkommen" title="Übersicht">Lade…</HomeMessage>;
  const pct = (v) => (d.total ? Math.round((v * 100) / d.total) : 0);
  const afkText = d.afk ? `seit ${new Date(d.afk.since.endsWith("Z") || d.afk.since.includes("+") ? d.afk.since : d.afk.since + "Z").toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" })} Uhr` : "Nicht AFK";
  return (
    <>
      <div style={{ fontSize: 17, color: C.muted }}>Willkommen zurück,</div>
      <div style={{ display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap", marginBottom: 4 }}>
        <div style={{ ...serifFont, fontWeight: 700, fontSize: "clamp(32px, 4.5vw, 52px)", lineHeight: 1.1 }}>{d.username}</div>
        <RoleBadge role={role} />
      </div>
      <div style={{ fontSize: 15, color: C.muted, marginBottom: 22 }}>Schön, dass du wieder da bist. Hier ist deine Übersicht.</div>
      <div style={{ display: "flex", gap: 14, flexWrap: "wrap", marginBottom: 16 }}>
        <HomeStat icon={Coins} label="Kontostand" value={fmtMoney(d.balance)} accent="#f59e0b" />
        <HomeStat icon={Wallet} label="Bargeld" value={fmtMoney(d.cash)} accent={C.cyan} />
        <HomeStat icon={Gift} label="Aktive Giveaways" value={d.active_giveaways} accent={C.pink || C.gold} />
        <HomeStat icon={Moon} label="AFK-Status" value={d.afk ? "AFK" : "Anwesend"} accent={d.afk ? C.muted : C.green} sub={d.afk ? afkText : "Du bist nicht AFK"} />
        <HomeStat icon={Ticket} label="Offene Tickets" value={d.open_tickets} accent={C.pink || C.gold} />
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))", gap: 16, marginBottom: 16 }}>
        <Panel style={{ padding: 22, gridColumn: "span 2", minWidth: 0 }}>
          <div style={{ ...serifFont, fontWeight: 700, fontSize: 21, marginBottom: 4 }}>Mein Guthaben</div>
          <div style={{ fontSize: 13, color: C.muted, marginBottom: 16 }}>Übersicht deiner Finanzen auf dem Server.</div>
          <div style={{ display: "flex", alignItems: "center", gap: 28, flexWrap: "wrap" }}>
            <BalanceDonut bank={d.balance} cash={d.cash} />
            <div style={{ flex: 1, minWidth: 220 }}>
              {[["Bank-System", d.balance, C.gold, `${pct(d.balance)}%`], ["Bargeld (Ingame)", d.cash, "#f59e0b", `${pct(d.cash)}%`]].map(([n, v, col, p]) => (
                <div key={n} style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 0", borderBottom: `1px solid ${C.border}` }}>
                  <span style={{ width: 13, height: 13, borderRadius: 4, background: col }} />
                  <span style={{ flex: 1 }}>{n}</span><span>{fmtMoney(v)}</span><span style={{ color: C.muted, width: 46, textAlign: "right" }}>{p}</span>
                </div>
              ))}
            </div>
          </div>
        </Panel>
        <Panel style={{ padding: 22 }}>
          <div style={{ ...serifFont, fontWeight: 700, fontSize: 21, marginBottom: 4, display: "flex", alignItems: "center", gap: 10 }}><Sparkles size={21} color={C.gold} />Schnellaktionen</div>
          <div style={{ fontSize: 13, color: C.muted, marginBottom: 14 }}>Direkt zu den wichtigsten Funktionen.</div>
          <LinkRow icon={Contact} title="Mein Ausweis" text="Name, Beruf und Roblox-Nutzername pflegen" onClick={() => goTo("myausweis")} />
          <LinkRow icon={Ticket} title="Meine Tickets" text="Deine Support-Anfragen ansehen" onClick={() => goTo("mytickets")} />
          <LinkRow icon={Moon} title="AFK-System" text="AFK-Status setzen oder beenden" onClick={() => goTo("afk")} />
        </Panel>
      </div>
      <Panel style={{ padding: 22 }}>
        <div style={{ ...serifFont, fontWeight: 700, fontSize: 21, marginBottom: 4, display: "flex", alignItems: "center", gap: 10 }}><Activity size={21} color={C.gold} />Neueste Aktivitäten</div>
        <div style={{ fontSize: 13, color: C.muted, marginBottom: 8 }}>Deine letzten Buchungen auf dem Server.</div>
        <ActivityList items={d.recent.map((a, i) => ({ id: i, text: activityText(a, d.username), time: a.time }))} />
      </Panel>
    </>
  );
}

/* ---------------- Meine Tickets / Mein Ausweis ---------------- */
function MyTicketsSection() {
  const { live } = useLive();
  const [items, err] = useApiData("/api/me/tickets");
  if (!live) return <HomeMessage eyebrow="Support" title="Meine Tickets">Nur im Live-Modus verfügbar.</HomeMessage>;
  if (err) return <HomeMessage eyebrow="Support" title="Meine Tickets">Deine Tickets konnten nicht geladen werden.</HomeMessage>;
  if (!items) return <HomeMessage eyebrow="Support" title="Meine Tickets">Lade…</HomeMessage>;
  return (
    <>
      <SectionTitle eyebrow="Support" title="Meine Tickets" />
      <div style={{ fontSize: 13, color: C.muted, marginBottom: 14 }}>Neue Tickets eröffnest du im Discord über das Ticket-Panel.</div>
      <Panel style={{ padding: items.length ? 0 : 18, overflowX: "auto" }}>
        {items.length === 0 ? <span style={{ fontSize: 13.5, color: C.muted }}>Du hast noch keine Tickets.</span> : (
          <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 520 }}>
            <thead><tr><Th>Betreff</Th><Th>Kategorie</Th><Th>Status</Th><Th>Erstellt</Th></tr></thead>
            <tbody>{items.map((t) => (
              <tr key={t.id}>
                <Td>{t.subject || "Ticket"}{t.case_id ? <span style={{ color: C.muted }}> #{t.case_id}</span> : null}</Td>
                <Td>{t.category || "—"}</Td>
                <Td><Badge color={t.status === "offen" ? C.green : C.muted}>{t.status}</Badge></Td>
                <Td style={{ color: C.muted, fontSize: 12.5 }}>{agoText(t.created_at)}</Td>
              </tr>))}
            </tbody>
          </table>
        )}
      </Panel>
    </>
  );
}

function MyAusweisSection() {
  const { live } = useLive();
  const { toast } = useDialog();
  const [a, err, reload] = useApiData("/api/me/ausweis");
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  useEffect(() => { if (a) setForm({ name: a.name || "", beruf: a.beruf || "", roblox_name: a.roblox_name || "" }); }, [a]);
  if (!live) return <HomeMessage eyebrow="Profil" title="Mein Ausweis">Nur im Live-Modus verfügbar.</HomeMessage>;
  if (err) return <HomeMessage eyebrow="Profil" title="Mein Ausweis">Dein Ausweis konnte nicht geladen werden.</HomeMessage>;
  if (!a || !form) return <HomeMessage eyebrow="Profil" title="Mein Ausweis">Lade…</HomeMessage>;
  const save = async () => {
    setSaving(true);
    try {
      const res = await fetch(`${API_BASE}${withGuild("/api/me/ausweis")}`, { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(typeof data.detail === "string" ? data.detail : `Speichern fehlgeschlagen (${res.status}).`);
      toast("Ausweis gespeichert.", "success"); reload();
    } catch (e) { toast(e.message || "Speichern fehlgeschlagen.", "error"); } finally { setSaving(false); }
  };
  return (
    <>
      <SectionTitle eyebrow="Profil" title="Mein Ausweis" action={<PrimaryBtn onClick={save} disabled={saving}>{saving ? "Speichere…" : "Speichern"}</PrimaryBtn>} />
      <div style={{ fontSize: 13, color: C.muted, marginBottom: 14, maxWidth: 560 }}>Dein Ausweis hat drei Angaben. Du siehst sie auch im Discord mit <b>/ausweis anzeigen</b>.</div>
      <Panel style={{ padding: 20, maxWidth: 520 }}>
        <KiField label="Name"><input value={form.name} maxLength={60} onChange={(e) => setForm({ ...form, name: e.target.value })} style={KI_INPUT_STYLE} /></KiField>
        <KiField label="Beruf"><input value={form.beruf} maxLength={60} onChange={(e) => setForm({ ...form, beruf: e.target.value })} style={KI_INPUT_STYLE} /></KiField>
        <KiField label="Roblox-Nutzername" hint="3–20 Zeichen: Buchstaben, Ziffern, Unterstrich."><input value={form.roblox_name} maxLength={21} onChange={(e) => setForm({ ...form, roblox_name: e.target.value.trim() })} style={KI_INPUT_STYLE} /></KiField>
        <div style={{ fontSize: 11.5, color: C.muted }}>Zuletzt geändert: {a.updated_at ? new Date(a.updated_at).toLocaleString("de-DE") : "—"}</div>
      </Panel>
    </>
  );
}

/* ---------------------------------------------------------
   BEWOHNER-SEITEN: Bank-System, Shop-System, Giveaways (eigene Funktionen) und Mitgliederliste (Team, nur lesen)
--------------------------------------------------------- */
function untilText(iso) {
  if (!iso) return "—";
  const s = (new Date(iso.endsWith("Z") || iso.includes("+") ? iso : iso + "Z").getTime() - Date.now()) / 1000;
  if (s <= 0) return "beendet";
  if (s < 3600) return `in ${Math.max(1, Math.floor(s / 60))} Min.`;
  if (s < 86400) return `in ${Math.floor(s / 3600)} Std.`;
  return `in ${Math.floor(s / 86400)} Tagen`;
}

function ModuleOff({ name }) {
  return <Panel style={{ padding: 18, color: C.muted, fontSize: 13.5 }}>Das Modul „{name}“ ist auf diesem Server ausgeschaltet.</Panel>;
}

function MoneyForm({ label, hint, busy, onSubmit, children }) {
  const [v, setV] = useState("");
  return (
    <Panel style={{ padding: 18, flex: 1, minWidth: 260 }}>
      <div style={{ ...serifFont, fontWeight: 700, fontSize: 17, marginBottom: 4 }}>{label}</div>
      <div style={{ fontSize: 12.5, color: C.muted, marginBottom: 12 }}>{hint}</div>
      {children}
      <div style={{ display: "flex", gap: 8 }}>
        <input value={v} inputMode="numeric" placeholder="Betrag in ₡" onChange={(e) => setV(e.target.value.replace(/[^0-9]/g, ""))} style={{ ...KI_INPUT_STYLE, flex: 1 }} />
        <PrimaryBtn disabled={busy || !v || parseInt(v, 10) <= 0} onClick={() => onSubmit(parseInt(v, 10), () => setV(""))}>{label}</PrimaryBtn>
      </div>
    </Panel>
  );
}

function MyBankSection() {
  const { live } = useLive();
  const { toast } = useDialog();
  const [mods] = useApiData("/api/modules");
  const [d, err, reloadD] = useApiData("/api/me/dashboard");
  const [tx, , reloadTx] = useApiData("/api/me/transactions");
  const [busy, setBusy] = useState(false);
  const [q, setQ] = useState("");
  const [results, setResults] = useState([]);
  const [target, setTarget] = useState(null);
  useEffect(() => {
    if (!live || target || q.trim().length < 2) { setResults([]); return; }
    const t = setTimeout(() => apiGet(`/api/members/search?q=${encodeURIComponent(q.trim())}`).then(setResults).catch(() => setResults([])), 300);
    return () => clearTimeout(t);
  }, [q, target, live]);
  if (!live) return <HomeMessage eyebrow="Wirtschaft" title="Bank-System">Nur im Live-Modus verfügbar (Anmeldung mit Discord nötig).</HomeMessage>;
  if (mods && mods.bank && !mods.bank.enabled) return <><SectionTitle eyebrow="Wirtschaft" title="Bank-System" /><ModuleOff name="Bank-System" /></>;
  if (err) return <HomeMessage eyebrow="Wirtschaft" title="Bank-System">Dein Konto konnte nicht geladen werden.</HomeMessage>;
  if (!d) return <HomeMessage eyebrow="Wirtschaft" title="Bank-System">Lade…</HomeMessage>;
  const reload = () => { reloadD(); reloadTx(); };
  const run = async (path, params, ok, done) => {
    setBusy(true);
    try { await apiPostQuery(path, params); toast(ok, "success"); done && done(); reload(); }
    catch (e) { toast(e.message || "Das hat nicht geklappt.", "error"); }
    finally { setBusy(false); }
  };
  return (
    <>
      <SectionTitle eyebrow="Wirtschaft" title="Bank-System" />
      <div style={{ display: "flex", gap: 14, flexWrap: "wrap", marginBottom: 14 }}>
        <HomeStat icon={Landmark} label="Bankguthaben" value={fmtMoney(d.balance)} accent="#f59e0b" />
        <HomeStat icon={Wallet} label="Bargeld" value={fmtMoney(d.cash)} accent={C.cyan} />
        <HomeStat icon={Coins} label="Gesamt" value={fmtMoney(d.total)} accent={C.gold} />
      </div>
      <div style={{ display: "flex", gap: 14, flexWrap: "wrap", marginBottom: 14 }}>
        <MoneyForm label="Einzahlen" hint="Bargeld auf dein Bankkonto legen." busy={busy}
          onSubmit={(n, done) => run("/api/bank/deposit", { betrag: n }, "Einzahlung erledigt.", done)} />
        <MoneyForm label="Abheben" hint="Geld vom Bankkonto als Bargeld holen." busy={busy}
          onSubmit={(n, done) => run("/api/bank/withdraw", { betrag: n }, "Auszahlung erledigt.", done)} />
        <MoneyForm label="Überweisen" hint="Geld an ein anderes Mitglied senden." busy={busy || !target}
          onSubmit={(n, done) => run("/api/bank/transfer", { empfaenger_id: target.id, betrag: n }, `${fmtMoney(n)} an ${target.name} überwiesen.`, () => { done(); setTarget(null); setQ(""); })}>
          {target ? (
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, marginBottom: 10, padding: "8px 12px", borderRadius: 8, background: C.panelAlt, border: `1px solid ${C.border}`, fontSize: 13.5 }}>
              <span>An: <b>{target.name}</b></span>
              <button onClick={() => { setTarget(null); setQ(""); }} style={{ background: "none", border: "none", color: C.muted, cursor: "pointer" }}>ändern</button>
            </div>
          ) : (
            <div style={{ marginBottom: 10 }}>
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Empfänger suchen (mind. 2 Buchstaben)" style={KI_INPUT_STYLE} />
              {results.map((r) => (
                <button key={r.id} onClick={() => setTarget(r)} style={{ display: "block", width: "100%", textAlign: "left", background: "none", border: "none", borderBottom: `1px solid ${C.border}`, color: C.text, padding: "8px 4px", cursor: "pointer", fontSize: 13.5 }}>{r.name}</button>
              ))}
            </div>
          )}
        </MoneyForm>
      </div>
      <Panel style={{ padding: 22 }}>
        <div style={{ ...serifFont, fontWeight: 700, fontSize: 21, marginBottom: 4 }}>Meine Buchungen</div>
        <div style={{ fontSize: 13, color: C.muted, marginBottom: 8 }}>Deine letzten Buchungen auf diesem Server.</div>
        <ActivityList items={(tx || []).map((t, i) => ({ id: i, text: activityText(t, d.username), time: t.time }))} />
      </Panel>
    </>
  );
}

function MyShopSection() {
  const { live } = useLive();
  const { toast, confirm } = useDialog();
  const [mods] = useApiData("/api/modules");
  const [items, err, reloadItems] = useApiData("/api/shop/items");
  const [d, , reloadD] = useApiData("/api/me/dashboard");
  const [busy, setBusy] = useState(null);
  if (!live) return <HomeMessage eyebrow="Wirtschaft" title="Shop-System">Nur im Live-Modus verfügbar (Anmeldung mit Discord nötig).</HomeMessage>;
  if (mods && mods.shop && !mods.shop.enabled) return <><SectionTitle eyebrow="Wirtschaft" title="Shop-System" /><ModuleOff name="Shop-System" /></>;
  if (err) return <HomeMessage eyebrow="Wirtschaft" title="Shop-System">Der Shop konnte nicht geladen werden.</HomeMessage>;
  if (!items || !d) return <HomeMessage eyebrow="Wirtschaft" title="Shop-System">Lade…</HomeMessage>;
  const buy = async (it) => {
    if (!(await confirm(`„${it.name}“ für ${fmtMoney(it.price)} kaufen? Dein Guthaben danach: ${fmtMoney(d.balance - it.price)}.`, { confirmLabel: "Kaufen" }))) return;
    setBusy(it.id);
    try {
      const r = await apiPostQuery(`/api/shop/items/${it.id}/buy`, {});
      toast(r.role === "fehlgeschlagen" ? `„${it.name}“ gekauft, aber die Rolle konnte nicht vergeben werden. Bitte das Team informieren.` : `„${it.name}“ gekauft.${r.role === "vergeben" ? " Die Rolle wurde vergeben." : ""}`, r.role === "fehlgeschlagen" ? "error" : "success");
      reloadItems(); reloadD();
    } catch (e) { toast(e.message || "Kauf fehlgeschlagen.", "error"); }
    finally { setBusy(null); }
  };
  const cats = [...new Set(items.map((i) => i.category || "Sonstiges"))];
  return (
    <>
      <SectionTitle eyebrow="Wirtschaft" title="Shop-System" />
      <div style={{ fontSize: 13.5, color: C.muted, marginBottom: 14 }}>Dein Bankguthaben: <b style={{ color: C.text }}>{fmtMoney(d.balance)}</b></div>
      {items.length === 0 && <Panel style={{ padding: 18, color: C.muted, fontSize: 13.5 }}>Im Shop gibt es noch keine Artikel.</Panel>}
      {cats.map((cat) => (
        <div key={cat} style={{ marginBottom: 18 }}>
          <div style={{ ...monoFont, fontSize: 11.5, color: C.gold, marginBottom: 10 }}>{cat.toUpperCase()}</div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(230px, 1fr))", gap: 12 }}>
            {items.filter((i) => (i.category || "Sonstiges") === cat).map((it) => (
              <Panel key={it.id} style={{ padding: 16 }}>
                <div style={{ fontWeight: 600, fontSize: 15.5 }}>{it.name}</div>
                <div style={{ fontSize: 12, color: C.muted, margin: "4px 0 12px" }}>{it.roleId ? "Enthält eine Discord-Rolle · " : ""}{it.sold}× verkauft</div>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                  <span style={{ ...serifFont, fontWeight: 700, fontSize: 18, color: C.gold }}>{fmtMoney(it.price)}</span>
                  <PrimaryBtn disabled={busy === it.id || d.balance < it.price} onClick={() => buy(it)}>{d.balance < it.price ? "Zu teuer" : "Kaufen"}</PrimaryBtn>
                </div>
              </Panel>
            ))}
          </div>
        </div>
      ))}
    </>
  );
}

function MyGiveawaysSection() {
  const { live } = useLive();
  const { toast } = useDialog();
  const [mods] = useApiData("/api/modules");
  const [list, err, reload] = useApiData("/api/me/giveaways");
  const [busy, setBusy] = useState(null);
  if (!live) return <HomeMessage eyebrow="Gewinnspiele" title="Giveaways">Nur im Live-Modus verfügbar (Anmeldung mit Discord nötig).</HomeMessage>;
  if (mods && mods.giveaways && !mods.giveaways.enabled) return <><SectionTitle eyebrow="Gewinnspiele" title="Giveaways" /><ModuleOff name="Giveaways" /></>;
  if (err) return <HomeMessage eyebrow="Gewinnspiele" title="Giveaways">Die Giveaways konnten nicht geladen werden.</HomeMessage>;
  if (!list) return <HomeMessage eyebrow="Gewinnspiele" title="Giveaways">Lade…</HomeMessage>;
  const toggle = async (g) => {
    setBusy(g.id);
    try {
      if (g.joined) await apiPostQuery(`/api/giveaways/${g.id}/leave`, {});
      else await apiPostQuery(`/api/giveaways/${g.id}/join`, {});
      toast(g.joined ? "Teilnahme beendet." : "Du nimmst teil. Viel Glück!", "success"); reload();
    }
    catch (e) { toast(e.message || "Das hat nicht geklappt.", "error"); }
    finally { setBusy(null); }
  };
  const active = list.filter((g) => g.status === "aktiv");
  const done = list.filter((g) => g.status !== "aktiv").slice(0, 8);
  return (
    <>
      <SectionTitle eyebrow="Gewinnspiele" title="Giveaways" />
      <div style={{ ...monoFont, fontSize: 11.5, color: C.gold, marginBottom: 10 }}>LAUFENDE GIVEAWAYS</div>
      {active.length === 0 && <Panel style={{ padding: 18, color: C.muted, fontSize: 13.5, marginBottom: 14 }}>Gerade läuft kein Giveaway.</Panel>}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: 12, marginBottom: 20 }}>
        {active.map((g) => (
          <Panel key={g.id} style={{ padding: 16 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}><Gift size={18} color={C.gold} /><span style={{ fontWeight: 600, fontSize: 15.5 }}>{g.prize}</span></div>
            <div style={{ fontSize: 12.5, color: C.muted, marginBottom: 12 }}>Endet {untilText(g.ends)} · {g.entries} Teilnehmer</div>
            <PrimaryBtn disabled={busy === g.id} onClick={() => toggle(g)}>{g.joined ? "Teilnahme beenden" : "Teilnehmen"}</PrimaryBtn>
            {g.joined && <span style={{ marginLeft: 10, fontSize: 12.5, color: C.green }}>Du bist dabei ✓</span>}
          </Panel>
        ))}
      </div>
      {done.length > 0 && (
        <>
          <div style={{ ...monoFont, fontSize: 11.5, color: C.muted, marginBottom: 10 }}>BEENDET</div>
          <Panel style={{ padding: "6px 18px" }}>
            {done.map((g, i) => (
              <div key={g.id} style={{ display: "flex", justifyContent: "space-between", gap: 10, padding: "11px 0", borderBottom: i === done.length - 1 ? "none" : `1px solid ${C.border}`, fontSize: 13.5 }}>
                <span>{g.prize}</span><span style={{ color: C.muted }}>{g.winner ? `Gewinner: ${g.winner}` : "kein Gewinner"}</span>
              </div>
            ))}
          </Panel>
        </>
      )}
    </>
  );
}

/* ---------------- Mitglieder (Team, nur lesen, ohne Guthaben) ---------------- */
function MembersReadSection() {
  const { live } = useLive();
  const [rows, err] = useApiData("/api/members");
  const [q, setQ] = useState("");
  if (!live) return <HomeMessage eyebrow="Team" title="Mitglieder">Nur im Live-Modus verfügbar (Anmeldung mit Discord nötig).</HomeMessage>;
  if (err) return <HomeMessage eyebrow="Team" title="Mitglieder">Die Mitgliederliste konnte nicht geladen werden.</HomeMessage>;
  if (!rows) return <HomeMessage eyebrow="Team" title="Mitglieder">Lade…</HomeMessage>;
  const shown = rows.filter((r) => !q.trim() || (r.name || "").toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <>
      <SectionTitle eyebrow="Team" title="Mitglieder" />
      <div style={{ fontSize: 13, color: C.muted, marginBottom: 12 }}>Nur Ansicht. Guthaben und Rollen verwalten Admins im Bereich Benutzer und Team.</div>
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Mitglied suchen…" style={{ ...KI_INPUT_STYLE, maxWidth: 360, marginBottom: 12 }} />
      <Panel style={{ padding: 0, overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 560 }}>
          <thead><tr><Th>Name</Th><Th>Rolle</Th><Th>Status</Th><Th>Dienst</Th><Th>AFK</Th></tr></thead>
          <tbody>
            {shown.map((r) => (
              <tr key={r.id}>
                <Td>{r.name}</Td>
                <Td>{ROLE_LABEL[r.role] || r.role}</Td>
                <Td><Badge color={r.status === "online" ? C.green : C.muted}>{r.status || "—"}</Badge></Td>
                <Td>{r.onDutyFraction || "—"}</Td>
                <Td>{r.afkReason ? r.afkReason : "—"}</Td>
              </tr>
            ))}
          </tbody>
        </table>
        {shown.length === 0 && <div style={{ padding: 16, fontSize: 13.5, color: C.muted }}>Keine Treffer.</div>}
      </Panel>
    </>
  );
}

/* ---------------------------------------------------------
   MODERATION: Warnen, Kicken, Bannen (Dashboard-Seite)
   Rechte: Supporter sehen die Fälle, Moderatoren warnen/kicken/heben Verwarnungen auf, Admins und Inhaber bannen/entbannen.
--------------------------------------------------------- */
async function apiJson(path, body) {
  const res = await fetch(`${API_BASE}${withGuild(path)}`, { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body || {}) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(typeof data.detail === "string" ? data.detail : `Das hat nicht geklappt (Fehler ${res.status}).`);
  return data;
}

const fmtTs = (iso) => (iso ? new Date(iso.endsWith("Z") || iso.includes("+") ? iso : iso + "Z").toLocaleString("de-DE", { dateStyle: "short", timeStyle: "short" }) : "—");
const MOD_TYPES = { warn: ["Warnung", "⚠️"], kick: ["Kick", "👢"], ban: ["Bann", "🔨"], unban: ["Entbannung", "✅"] };
const BAN_DURATIONS = [["", "Dauerhaft"], ["1h", "1 Stunde"], ["1d", "1 Tag"], ["7d", "7 Tage"], ["30d", "30 Tage"]];

function ModerationSection() {
  const { live, role } = useLive();
  const { toast, confirm, prompt } = useDialog();
  const rank = roleRank(role);
  const [mods] = useApiData("/api/modules");
  const [members] = useApiData("/api/members");
  const [filter, setFilter] = useState("");
  const [q, setQ] = useState("");
  const [data, setData] = useState(null);
  const [err, setErr] = useState(null);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ type: "warn", reason: "", duration: "", deleteDays: "0", rawId: "" });
  const [target, setTarget] = useState(null);
  const [search, setSearch] = useState("");

  const load = () => apiGet(`/api/moderation/cases?type=${filter}&q=${encodeURIComponent(q.trim())}`).then((d) => { setData(d); setErr(null); }).catch((e) => setErr(String(e.message || e)));
  useEffect(() => { if (!live) return; const t = setTimeout(load, q ? 300 : 0); return () => clearTimeout(t); }, [live, filter, q]);

  if (!live) return <HomeMessage eyebrow="Team" title="Moderation">Nur im Live-Modus verfügbar (Anmeldung mit Discord nötig).</HomeMessage>;
  if (mods && mods.moderation && !mods.moderation.enabled) return <><SectionTitle eyebrow="Team" title="Moderation" /><ModuleOff name="Moderation" /></>;
  if (err) return <HomeMessage eyebrow="Team" title="Moderation">Die Moderationsfälle konnten nicht geladen werden{err.includes("403") ? " (dafür fehlt dir die Berechtigung oder das Modul ist aus)" : ""}.</HomeMessage>;
  if (!data) return <HomeMessage eyebrow="Team" title="Moderation">Lade…</HomeMessage>;

  const canAct = rank >= 2, canBan = rank >= 3;
  const types = canBan ? ["warn", "kick", "ban"] : ["warn", "kick"];
  const matches = search.trim().length >= 2 && members ? members.filter((m) => (m.name || "").toLowerCase().includes(search.trim().toLowerCase())).slice(0, 6) : [];
  const targetId = target ? String(target.id).split(":").pop() : form.rawId.trim();
  const targetLabel = target ? target.name : form.rawId.trim() ? `ID ${form.rawId.trim()}` : "";

  const submit = async () => {
    const [label] = MOD_TYPES[form.type];
    if (!targetId) return toast("Bitte eine Person auswählen oder eine Discord-ID eintragen.", "error");
    if (form.reason.trim().length < 3) return toast("Bitte einen Grund angeben (mindestens 3 Zeichen).", "error");
    const dur = form.type === "ban" ? (BAN_DURATIONS.find((d) => d[0] === form.duration) || BAN_DURATIONS[0])[1] : "";
    const ok = await confirm(`${label} für ${targetLabel} wirklich ausführen?${form.type === "ban" ? ` Dauer: ${dur}.` : ""}`, { danger: form.type !== "warn", confirmLabel: label });
    if (!ok) return;
    setBusy(true);
    try {
      const body = { user_id: targetId, reason: form.reason };
      if (form.type === "ban") { body.duration = form.duration; body.delete_days = parseInt(form.deleteDays, 10) || 0; }
      const r = form.type === "ban" ? await apiJson("/api/moderation/ban", body)
        : form.type === "kick" ? await apiJson("/api/moderation/kick", body)
        : await apiJson("/api/moderation/warn", body);
      toast(`${label} #${r.case.case_id} ausgeführt.${r.dm === false ? " Die Person konnte nicht per Direktnachricht informiert werden." : ""}`, "success");
      setForm({ ...form, reason: "", rawId: "" }); setTarget(null); setSearch(""); load();
    } catch (e) { toast(e.message, "error"); } finally { setBusy(false); }
  };
  const removeWarn = async (c) => {
    if (!(await confirm(`Verwarnung #${c.case_id} für ${c.target_name} aufheben?`, { confirmLabel: "Aufheben" }))) return;
    try { await apiPostQuery(`/api/moderation/warn/${c.case_id}/remove`, {}); toast("Verwarnung aufgehoben.", "success"); load(); } catch (e) { toast(e.message, "error"); }
  };
  const unban = async (c) => {
    const reason = await prompt(`Grund für die Entbannung von ${c.target_name}:`, "Bann aufgehoben");
    if (reason === null || reason === undefined) return;
    try { await apiJson("/api/moderation/unban", { user_id: c.target_id, reason }); toast("Entbannt.", "success"); load(); } catch (e) { toast(e.message, "error"); }
  };

  const statusColor = (c) => (c.status === "aktiv" ? (c.type === "ban" ? C.red : C.orange) : c.status === "erledigt" ? C.green : C.muted);
  const sum = data.summary;
  return (
    <>
      <SectionTitle eyebrow="Team" title="Moderation" />
      <div style={{ display: "flex", gap: 14, flexWrap: "wrap", marginBottom: 14 }}>
        <HomeStat icon={Shield} label="Aktive Warnungen" value={sum.active_warns} accent={C.orange} />
        <HomeStat icon={Lock} label="Aktive Banns" value={sum.active_bans} accent={C.red} />
        <HomeStat icon={ScrollText} label="Fälle (7 Tage)" value={sum.cases_7d} accent={C.gold} />
      </div>

      {canAct ? (
        <Panel style={{ padding: 20, marginBottom: 16 }}>
          <div style={{ ...serifFont, fontWeight: 700, fontSize: 19, marginBottom: 12 }}>Neue Maßnahme</div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 14 }}>
            <KiField label="Art">
              <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} style={KI_INPUT_STYLE}>
                {types.map((t) => <option key={t} value={t}>{MOD_TYPES[t][1]} {MOD_TYPES[t][0]}</option>)}
              </select>
            </KiField>
            <KiField label="Person" hint={canBan ? "Suchen oder unten eine Discord-ID eintragen (z. B. für Personen, die nicht auf dem Server sind)." : "Mitglied suchen (mind. 2 Buchstaben)."}>
              {target ? (
                <div style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "center", ...KI_INPUT_STYLE }}>
                  <b>{target.name}</b><button onClick={() => { setTarget(null); setSearch(""); }} style={{ background: "none", border: "none", color: C.muted, cursor: "pointer" }}>ändern</button>
                </div>
              ) : (
                <>
                  <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Name suchen…" style={KI_INPUT_STYLE} />
                  {matches.map((m) => <button key={m.id} onClick={() => setTarget(m)} style={{ display: "block", width: "100%", textAlign: "left", background: "none", border: "none", borderBottom: `1px solid ${C.border}`, color: C.text, padding: "7px 4px", cursor: "pointer", fontSize: 13.5 }}>{m.name} <span style={{ color: C.muted, fontSize: 12 }}>· {ROLE_LABEL[m.role] || m.role}</span></button>)}
                  {canBan && <input value={form.rawId} inputMode="numeric" maxLength={20} onChange={(e) => setForm({ ...form, rawId: e.target.value.replace(/[^0-9]/g, "") })} placeholder="oder Discord-ID" style={{ ...KI_INPUT_STYLE, marginTop: 8 }} />}
                </>
              )}
            </KiField>
          </div>
          {form.type === "ban" && (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 14 }}>
              <KiField label="Dauer"><select value={form.duration} onChange={(e) => setForm({ ...form, duration: e.target.value })} style={KI_INPUT_STYLE}>{BAN_DURATIONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></KiField>
              <KiField label="Nachrichten der Person löschen"><select value={form.deleteDays} onChange={(e) => setForm({ ...form, deleteDays: e.target.value })} style={KI_INPUT_STYLE}><option value="0">Keine</option><option value="1">Letzter Tag</option><option value="7">Letzte 7 Tage</option></select></KiField>
            </div>
          )}
          <KiField label="Grund" hint="Wird der Person per Direktnachricht mitgeteilt und im Protokoll gespeichert.">
            <textarea value={form.reason} maxLength={500} rows={2} onChange={(e) => setForm({ ...form, reason: e.target.value })} style={{ ...KI_INPUT_STYLE, resize: "vertical" }} />
          </KiField>
          <PrimaryBtn onClick={submit} disabled={busy}>{busy ? "Wird ausgeführt…" : `${MOD_TYPES[form.type][0]} ausführen`}</PrimaryBtn>
        </Panel>
      ) : (
        <Panel style={{ padding: 14, marginBottom: 16, fontSize: 13, color: C.muted }}>Supporter sehen die Fälle. Warnen und Kicken dürfen Moderatoren, Bannen Admins und Inhaber.</Panel>
      )}

      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginBottom: 12 }}>
        {[["", "Alle"], ["warn", "Warnungen"], ["kick", "Kicks"], ["ban", "Banns"], ["unban", "Entbannungen"]].map(([v, l]) => (
          <button key={v} onClick={() => setFilter(v)} style={{ background: filter === v ? C.gold : C.panelAlt, border: `1px solid ${filter === v ? C.gold : C.border}`, color: filter === v ? "#fff" : C.text, borderRadius: 99, padding: "6px 14px", fontSize: 13, cursor: "pointer" }}>{l}</button>
        ))}
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Person, ID oder Moderator…" style={{ ...KI_INPUT_STYLE, maxWidth: 280, marginLeft: "auto" }} />
      </div>
      <Panel style={{ padding: 0, overflowX: "auto" }}>
        {data.cases.length === 0 ? <div style={{ padding: 18, fontSize: 13.5, color: C.muted }}>Keine Fälle gefunden.</div> : (
          <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 760 }}>
            <thead><tr><Th>Fall</Th><Th>Art</Th><Th>Person</Th><Th>Moderator</Th><Th>Grund</Th><Th>Datum</Th><Th>Status</Th>{canAct && <Th align="right">Aktion</Th>}</tr></thead>
            <tbody>
              {data.cases.map((c) => (
                <tr key={c.id}>
                  <Td>#{c.case_id}</Td>
                  <Td>{MOD_TYPES[c.type][1]} {MOD_TYPES[c.type][0]}</Td>
                  <Td>{c.target_name}<div style={{ fontSize: 11, color: C.muted }}>{c.target_id}</div></Td>
                  <Td>{c.moderator_name}</Td>
                  <Td style={{ maxWidth: 260 }}><span title={c.reason} style={{ display: "block", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: 260 }}>{c.reason}</span></Td>
                  <Td style={{ color: C.muted, fontSize: 12.5 }}>{fmtTs(c.created_at)}{c.expires_at && c.status === "aktiv" ? <div>bis {fmtTs(c.expires_at)}</div> : null}</Td>
                  <Td><Badge color={statusColor(c)}>{c.status}</Badge></Td>
                  {canAct && (
                    <Td align="right">
                      {c.type === "warn" && c.status === "aktiv" && <button onClick={() => removeWarn(c)} style={{ background: "none", border: `1px solid ${C.border}`, color: C.text, borderRadius: 6, padding: "4px 10px", fontSize: 12, cursor: "pointer" }}>Aufheben</button>}
                      {c.type === "ban" && c.status === "aktiv" && canBan && <button onClick={() => unban(c)} style={{ background: "none", border: `1px solid ${C.border}`, color: C.text, borderRadius: 6, padding: "4px 10px", fontSize: 12, cursor: "pointer" }}>Entbannen</button>}
                    </Td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Panel>
    </>
  );
}

const SECTIONS = {
  moderation: ModerationSection,
  mybank: MyBankSection, myshop: MyShopSection, mygiveaways: MyGiveawaysSection, members: MembersReadSection,
  dashboard: DashboardRouter, kennzahlen: DashboardSection, resident: ResidentHome, teamconsole: TeamConsole,
  mytickets: MyTicketsSection, myausweis: MyAusweisSection, bank: BankSection, shop: ShopSection, dienst: DienstSection,
  afk: AfkSection, team: TeamSection, meetings: MeetingsSection, giveaway: GiveawaySection, todo: TodoSection, logs: LogsSection,
  tickets: TicketsSection, ki: KiSupportSection, serverstat: ServerstatSection, stats: StatsSection, users: UsersSection, ausweise: AusweiseSection, security: SecuritySection,
  bot: BotSection, module: ModuleSection, settings: SettingsSection,
};

/* ---------------------------------------------------------
   APP
--------------------------------------------------------- */
/* ---------------------------------------------------------
   ANMELDESEITE + SERVERAUSWAHL (neues Design)
--------------------------------------------------------- */
const ROLE_LABEL = { Mitglied: "Bewohner", Support: "Supporter", Moderator: "Moderator", Admin: "Admin", Owner: "Inhaber" };
const ROLE_ICON = { Mitglied: User, Support: Headphones, Moderator: Shield, Admin: Crown, Owner: Crown };

function DiscordLogo({ size = 28, color = "#fff" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={color} aria-hidden="true">
      <path d="M20.317 4.37a19.79 19.79 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.74 19.74 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 0 0-.041-.106 13.1 13.1 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.3 12.3 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.84 19.84 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z" />
    </svg>
  );
}

/* Wappen: Schild mit Kirche (eigene SVG-Grafik, kein Bildmaterial nötig) */
function CrestLogo({ size = 40, glow = false }) {
  return (
    <svg width={size} height={size * 1.15} viewBox="0 0 100 115" aria-hidden="true" style={glow ? { filter: `drop-shadow(0 0 14px ${C.gold}99)` } : undefined}>
      <defs>
        <linearGradient id="crestFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={C.gold} stopOpacity="0.28" /><stop offset="1" stopColor={C.gold} stopOpacity="0.06" />
        </linearGradient>
      </defs>
      <path d="M50 4 L92 18 V58 C92 84 72 102 50 111 C28 102 8 84 8 58 V18 Z" fill="url(#crestFill)" stroke={C.gold} strokeWidth="3" strokeLinejoin="round" />
      <g fill={C.gold} opacity="0.95">
        <path d="M50 24 l3 10 h-6 z" /><rect x="49.2" y="14" width="1.6" height="12" />
        <path d="M34 40 l4 14 h-8 z" /><path d="M66 40 l4 14 h-8 z" />
        <path d="M38 62 C38 48 62 48 62 62 V86 H38 Z" />
        <rect x="28" y="56" width="10" height="30" /><rect x="62" y="56" width="10" height="30" />
        <path d="M44 86 V72 a6 6 0 0 1 12 0 V86 Z" fill="#14101f" />
      </g>
    </svg>
  );
}

function Skyline({ style }) {
  return (
    <svg viewBox="0 0 1200 260" preserveAspectRatio="xMidYMax slice" aria-hidden="true" style={style}>
      <defs>
        <linearGradient id="skyFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2a1f4d" /><stop offset="1" stopColor="#120e1f" /></linearGradient>
      </defs>
      <g fill="url(#skyFill)" opacity="0.9">
        <rect x="0" y="190" width="1200" height="70" />
        <rect x="40" y="150" width="46" height="110" /><path d="M40 150 l23 -26 l23 26 z" />
        <rect x="110" y="170" width="60" height="90" />
        <rect x="190" y="140" width="34" height="120" /><path d="M190 140 l17 -50 l17 50 z" />
        <rect x="250" y="165" width="70" height="95" />
        <path d="M360 260 V150 C360 90 480 90 480 150 V260 Z" /><rect x="418" y="52" width="4" height="40" /><circle cx="420" cy="50" r="5" />
        <rect x="340" y="140" width="22" height="120" /><path d="M340 140 l11 -40 l11 40 z" />
        <rect x="478" y="140" width="22" height="120" /><path d="M478 140 l11 -40 l11 40 z" />
        <rect x="520" y="175" width="80" height="85" />
        <rect x="640" y="120" width="30" height="140" /><path d="M640 120 l15 -60 l15 60 z" />
        <rect x="690" y="160" width="90" height="100" />
        <rect x="800" y="135" width="26" height="125" /><path d="M800 135 l13 -44 l13 44 z" />
        <rect x="846" y="170" width="70" height="90" />
        <path d="M940 260 V160 C940 120 1010 120 1010 160 V260 Z" />
        <rect x="1030" y="150" width="40" height="110" /><path d="M1030 150 l20 -30 l20 30 z" />
        <rect x="1090" y="175" width="80" height="85" />
      </g>
      <g fill="#fbbf24" opacity="0.55">
        {[[52,170],[64,190],[122,190],[200,170],[262,185],[300,200],[532,195],[704,185],[740,205],[858,190],[1042,175],[1104,195]].map(([x, y], i) => <rect key={i} x={x} y={y} width="3" height="4" />)}
      </g>
    </svg>
  );
}

function LoginScreen() {
  const [pub, setPub] = useState(null);
  useEffect(() => { apiGet("/api/public-status").then(setPub).catch(() => {}); }, []);
  const online = pub?.bot_status === "online";
  const mono = { fontFamily: "'JetBrains Mono', monospace", letterSpacing: 1.2 };
  return (
    <div style={{ minHeight: "100vh", background: `radial-gradient(900px circle at 22% 45%, #2b1f55 0%, transparent 60%), radial-gradient(700px circle at 85% 20%, #1d1640 0%, transparent 55%), ${C.bg}`, color: C.text, position: "relative", overflow: "hidden", fontFamily: "'Inter', sans-serif" }}>
      <style>{`
        .login-grid { display: grid; grid-template-columns: minmax(0,1.15fr) minmax(320px,460px); gap: 48px; align-items: center; padding: 70px 6vw 120px; position: relative; z-index: 2; }
        .login-btn { transition: transform .15s, box-shadow .15s, filter .15s; }
        .login-btn:hover { transform: translateY(-1px); filter: brightness(1.08); box-shadow: 0 10px 30px -8px ${C.gold}aa; }
        @media (max-width: 900px) { .login-grid { grid-template-columns: 1fr; padding-top: 40px; } .login-hero { display: none; } }
      `}</style>
      <Skyline style={{ position: "absolute", left: 0, right: 0, bottom: 0, width: "100%", height: "46%", opacity: 0.55, zIndex: 1 }} />

      <div style={{ position: "relative", zIndex: 3, margin: "18px 24px 0", display: "flex", alignItems: "center", gap: 28, flexWrap: "wrap", background: `${C.panel}cc`, border: `1px solid ${C.border}`, borderRadius: 12, padding: "12px 20px", ...mono, fontSize: 12 }}>
        <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ width: 8, height: 8, borderRadius: 99, background: online ? C.green : C.muted, boxShadow: online ? `0 0 8px ${C.green}` : "none" }} />
          <span style={{ color: C.muted }}>BOT-STATUS</span>
          <b style={{ color: online ? C.green : C.muted }}>{pub ? (online ? "ONLINE" : "OFFLINE") : "—"}</b>
        </span>
        <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <Clock size={14} color={C.muted} /><span style={{ color: C.muted }}>UPTIME</span>
          <b>{pub ? formatUptime(pub.uptime_seconds) : "—"}</b>
        </span>
      </div>

      <div className="login-grid">
        <div className="login-hero">
          <div style={{ ...mono, fontSize: 22, color: "#cfc8ea", fontWeight: 600 }}>DRESDEN RP</div>
          <div style={{ ...mono, fontSize: 11.5, color: C.muted, marginTop: 6 }}>MEHR ALS NUR EIN SERVER</div>
          <div style={{ width: 34, height: 3, background: C.gold, margin: "22px 0 18px", borderRadius: 2 }} />
          {["GEMEINSCHAFT", "ROLEPLAY", "WIRTSCHAFT", "SICHERHEIT", "PERSPEKTIVE"].map((t) => (
            <div key={t} style={{ ...mono, fontSize: 12, color: "#6f6a88", marginBottom: 10 }}>{t}</div>
          ))}
          <div style={{ marginTop: 36, display: "flex", justifyContent: "center" }}><CrestLogo size={150} glow /></div>
        </div>

        <div style={{ background: `linear-gradient(160deg, ${C.panelAlt}f2, ${C.panel}f2)`, border: `1px solid ${C.gold}55`, borderRadius: 20, padding: "34px 32px 30px", boxShadow: `0 30px 80px -30px ${C.gold}55`, position: "relative", textAlign: "center" }}>
          <span style={{ position: "absolute", top: 18, right: 18, display: "flex", alignItems: "center", gap: 7, ...mono, fontSize: 10, color: C.muted, border: `1px solid ${C.border}`, borderRadius: 6, padding: "5px 9px" }}>
            <span style={{ width: 6, height: 6, borderRadius: 99, background: C.green }} />SICHER &amp; OFFIZIELL
          </span>
          <div style={{ width: 104, height: 104, borderRadius: 99, margin: "26px auto 24px", background: `radial-gradient(circle, ${C.gold} 0%, #5b3fd0 100%)`, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: `0 0 0 14px ${C.gold}1f, 0 0 50px ${C.gold}55` }}>
            <DiscordLogo size={52} />
          </div>
          <div style={{ fontFamily: "'Fraunces', serif", fontWeight: 700, fontSize: 32, lineHeight: 1.15 }}>Willkommen bei</div>
          <div style={{ fontFamily: "'Fraunces', serif", fontWeight: 700, fontSize: 38, color: C.gold, lineHeight: 1.15, marginBottom: 14 }}>Dresden RP</div>
          <div style={{ fontSize: 14.5, color: C.muted, marginBottom: 26 }}>Melde dich an, um dein Server-Dashboard zu öffnen.</div>
          <a className="login-btn" href={`${API_BASE}/auth/login`} style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 12, background: `linear-gradient(90deg, #7c5cff, #5b3fd0)`, color: "#fff", textDecoration: "none", borderRadius: 10, padding: "17px 20px", fontWeight: 600, fontSize: 17 }}>
            <DiscordLogo size={22} /> Mit Discord anmelden <ArrowRight size={18} />
          </a>
          <div style={{ display: "flex", alignItems: "center", gap: 12, margin: "26px 0 14px", color: C.muted }}>
            <div style={{ flex: 1, height: 1, background: C.border }} /><Shield size={16} /><div style={{ flex: 1, height: 1, background: C.border }} />
          </div>
          <div style={{ fontSize: 13.5, color: C.muted, display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
            <Info size={15} /> Deine Rolle bestimmt deine Bereiche.
          </div>
        </div>
      </div>

      <div style={{ position: "absolute", left: "6vw", right: "6vw", bottom: 22, zIndex: 3, display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 12, ...mono, fontSize: 10.5, color: "#6f6a88" }}>
        <span style={{ borderLeft: `3px solid ${C.gold}`, paddingLeft: 10 }}>DRESDEN RP<br />REALITÄT ERLEBEN. GEMEINSAM GESTALTEN.</span>
        <span style={{ alignSelf: "flex-end" }}>ROLEPLAY COMMUNITY &nbsp;|&nbsp; DEUTSCHER SERVER &nbsp;|&nbsp; LANGFRISTIG. ECHT. FÜR EUCH.</span>
      </div>
    </div>
  );
}

function ServerSelectScreen({ guilds, overview, user }) {
  const roles = [...new Set(guilds.map((g) => g.my_role || "Mitglied"))];
  const [invite, setInvite] = useState(null);
  useEffect(() => { apiGet("/api/public-status").then((r) => setInvite(r.invite_url || null)).catch(() => {}); }, []);
  const mono = { fontFamily: "'JetBrains Mono', monospace", letterSpacing: 1.2 };
  return (
    <div style={{ background: C.bg, minHeight: "100vh", color: C.text, fontFamily: "'Inter', sans-serif", position: "relative" }}>
      <style>{`
        .srv-layout { display: flex; position: relative; z-index: 2; }
        .srv-side { width: 232px; flex-shrink: 0; border-right: 1px solid ${C.border}; min-height: calc(100vh - 41px); padding: 20px 12px; position: relative; }
        .srv-main { flex: 1; min-width: 0; padding: 40px 48px 120px; display: grid; grid-template-columns: minmax(0,1fr) 280px; gap: 32px; align-items: start; }
        .srv-card { transition: transform .15s, border-color .15s, box-shadow .15s; }
        .srv-card:hover { transform: translateY(-2px); box-shadow: 0 18px 40px -22px ${C.gold}; }
        @media (max-width: 1000px) { .srv-main { grid-template-columns: 1fr; padding: 24px 18px 90px; } }
        @media (max-width: 760px) { .srv-layout { flex-direction: column; } .srv-side { width: 100%; min-height: auto; } }
      `}</style>
      <Skyline style={{ position: "fixed", left: 0, right: 0, bottom: 0, width: "100%", height: "34%", opacity: 0.22, zIndex: 0, pointerEvents: "none" }} />
      <Ticker overview={overview} />
      <div className="srv-layout">
        <div className="srv-side">
          <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "0 8px", marginBottom: 26 }}>
            <CrestLogo size={30} />
            <div>
              <div style={{ fontFamily: "'Fraunces', serif", fontWeight: 700, fontSize: 15, letterSpacing: 0.4 }}>DRESDEN RP</div>
              <div style={{ fontSize: 9.5, color: C.gold, ...mono }}>DAS RP-ERLEBNIS</div>
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "11px 12px", borderRadius: 9, background: `${C.gold}22`, border: `1px solid ${C.gold}66`, color: C.gold, fontWeight: 600, fontSize: 14 }}>
            <Database size={17} /> Meine Server <ChevronRight size={14} style={{ marginLeft: "auto" }} />
          </div>
          <div style={{ position: "absolute", left: 20, bottom: 24, ...mono, fontSize: 10, color: "#6f6a88", lineHeight: 1.7 }}>GEMEINSAM<br />MEHR ERLEBEN <span style={{ display: "inline-block", width: 36, height: 1, background: C.gold, verticalAlign: "middle", marginLeft: 6 }} /></div>
        </div>

        <div className="srv-main">
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 14, ...mono, fontSize: 11.5, color: C.gold, marginBottom: 14 }}>
              <span style={{ width: 28, height: 1, background: C.gold }} />DISCORD SERVER
            </div>
            <div style={{ fontFamily: "'Fraunces', serif", fontWeight: 700, fontSize: "clamp(32px, 4.4vw, 56px)", lineHeight: 1.1 }}>
              Wähle deinen <span style={{ color: C.gold }}>Server</span>
            </div>
            <div style={{ fontSize: 16, color: C.muted, margin: "14px 0 32px" }}>Verwalte die Discord-Server, auf denen der Bot läuft und du Mitglied bist.</div>

            {guilds.length === 0 ? (
              <Panel style={{ padding: 22, fontSize: 14, color: C.muted }}>Der Bot ist auf keinem gemeinsamen Server mit deinem Discord-Konto zu finden.</Panel>
            ) : (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(250px, 1fr))", gap: 18 }}>
                {guilds.map((g, idx) => (
                  <div key={g.id} className="srv-card" style={{ background: `linear-gradient(170deg, ${C.panelAlt}, ${C.panel})`, border: `1px solid ${idx === 0 ? C.gold : C.border}`, borderRadius: 16, padding: 24 }}>
                    <div style={{ width: 88, height: 88, borderRadius: 99, border: `3px solid ${C.gold}`, overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center", background: "#0d0b14", marginBottom: 16, boxShadow: `0 0 28px ${C.gold}44` }}>
                      {g.icon_url ? <img src={g.icon_url} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <span style={{ fontFamily: "'Fraunces', serif", fontSize: 32, fontWeight: 700, color: C.gold }}>{(g.name || "?").slice(0, 1).toUpperCase()}</span>}
                    </div>
                    <div style={{ fontFamily: "'Fraunces', serif", fontWeight: 700, fontSize: 24, marginBottom: 10 }}>{g.name}</div>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 8, color: C.green, border: `1px solid ${C.green}88`, background: `${C.green}14`, borderRadius: 99, padding: "5px 14px", fontSize: 13.5, marginBottom: 18 }}>
                      <span style={{ width: 8, height: 8, borderRadius: 99, background: C.green }} />Verbunden
                    </span>
                    <div style={{ borderTop: `1px solid ${C.border}`, paddingTop: 14, display: "grid", gap: 10, color: C.text, fontSize: 14.5, marginBottom: 18 }}>
                      <span style={{ display: "flex", alignItems: "center", gap: 10 }}><Users size={17} color={C.muted} />{g.member_count?.toLocaleString("de-DE") ?? "—"} Mitglieder</span>
                      <span style={{ display: "flex", alignItems: "center", gap: 10 }}><Shield size={17} color={C.muted} />{g.role_count?.toLocaleString("de-DE") ?? "—"} Rollen</span>
                    </div>
                    <button onClick={() => selectGuild(g.id)} style={{ width: "100%", display: "flex", alignItems: "center", gap: 10, justifyContent: "center", background: `linear-gradient(90deg, #7c5cff, #5b3fd0)`, border: "none", color: "#fff", borderRadius: 9, padding: "13px 14px", fontSize: 15, fontWeight: 600, cursor: "pointer" }}>
                      <ExternalLink size={16} /> Dashboard öffnen <ChevronRight size={16} style={{ marginLeft: "auto" }} />
                    </button>
                  </div>
                ))}
                {invite && (
                  <a href={invite} target="_blank" rel="noopener noreferrer" className="srv-card" style={{ border: `2px dashed ${C.gold}88`, borderRadius: 16, padding: 24, textDecoration: "none", color: C.text, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center", gap: 12, minHeight: 280 }}>
                    <span style={{ width: 84, height: 84, borderRadius: 99, border: `2px solid ${C.gold}`, display: "flex", alignItems: "center", justifyContent: "center" }}><Plus size={38} color={C.gold} /></span>
                    <span style={{ fontFamily: "'Fraunces', serif", fontWeight: 700, fontSize: 22 }}>Weiteren Server verbinden</span>
                    <span style={{ fontSize: 13.5, color: C.muted }}>Lade den Bot auf einen weiteren Discord-Server ein.</span>
                  </a>
                )}
              </div>
            )}
          </div>

          <div style={{ background: `linear-gradient(170deg, ${C.panelAlt}, ${C.panel})`, border: `1px solid ${C.border}`, borderRadius: 16, padding: 24 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, fontFamily: "'Fraunces', serif", fontWeight: 700, fontSize: 20, marginBottom: 12 }}><Shield size={22} color={C.gold} />Deine Berechtigung</div>
            <div style={{ fontSize: 14, color: C.muted, marginBottom: 16 }}>Das sind deine Rollen auf {guilds.length === 1 ? "diesem Server" : "deinen Servern"}{user?.username ? ` (${user.username})` : ""}.</div>
            <div style={{ display: "grid", gap: 10 }}>
              {roles.map((r) => { const I = ROLE_ICON[r] || User; return (
                <span key={r} style={{ display: "inline-flex", alignItems: "center", gap: 10, color: C.gold, border: `1px solid ${C.gold}66`, background: `${C.gold}18`, borderRadius: 99, padding: "8px 16px", fontWeight: 600, width: "fit-content" }}>
                  <I size={18} />{ROLE_LABEL[r] || r}
                </span>); })}
            </div>
            <div style={{ borderTop: `1px solid ${C.border}`, marginTop: 20, paddingTop: 16, fontSize: 12.5, color: C.muted, display: "flex", gap: 10 }}>
              <Info size={16} style={{ flexShrink: 0, marginTop: 1 }} />Angezeigt werden Server, auf denen der Bot läuft und du Mitglied bist.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function DiscordBotDashboard() {
  const [active, setActive] = useState("dashboard");
  const [live, setLive] = useState(false);
  const [user, setUser] = useState(null);
  const [overview, setOverview] = useState(null);
  const [myGuilds, setMyGuilds] = useState(null); // null = noch nicht geladen
  const [guildInfo, setGuildInfo] = useState(null);
  const [role, setRole] = useState(null);   // Rolle auf dem gewählten Server (Mitglied, Support, Moderator, Admin, Owner)
  const [authState, setAuthState] = useState("loading"); // loading | in | out | offline
  const demo = typeof window !== "undefined" && new URLSearchParams(window.location.search).get("demo") === "1";
  const nav = role == null ? NAV : navForRole(role);
  const activeKey = nav.some((n) => n.key === active) ? active : nav[0].key;   // Bereiche außerhalb der eigenen Rolle werden nie gezeigt
  const Active = SECTIONS[activeKey];

  useEffect(() => {
    const handler = (e) => setActive(e.detail);
    window.addEventListener("dashboard-nav", handler);
    return () => window.removeEventListener("dashboard-nav", handler);
  }, []);

  useEffect(() => {
    let cancelled = false;
    // Verbindungscheck: klappt der Aufruf, ist die API erreichbar -> Live-Modus.
    // Verbindungscheck über die eigene Rolle (für jedes Servermitglied erlaubt). Klappt er, ist die API erreichbar -> Live-Modus.
    apiGet("/api/my-role")
      .then((r) => {
        if (cancelled) return;
        setRole(r.role);
        setLive(true);
        // Die Gesamtübersicht für die Statusleiste dürfen nur Team-Rollen abrufen.
        if (roleRank(r.role) >= 1) apiGet("/api/overview").then((data) => !cancelled && setOverview(data)).catch(() => {});
      })
      .catch(() => {
        // Backend nicht erreichbar (oder noch kein Server ausgewählt) -> Demo-Modus.
        setLive(false);
      });
    if (GuildState.id) {
      apiGet("/api/guild-info").then((gi) => !cancelled && setGuildInfo(gi)).catch(() => {});
    }
    apiGet("/auth/me")
      .then((u) => {
        if (cancelled) return;
        setUser(u);
        setAuthState("in");
        apiGet("/api/my-guilds").then((gs) => !cancelled && setMyGuilds(gs)).catch(() => !cancelled && setMyGuilds([]));
      })
      .catch((err) => {
        if (cancelled) return;
        // 401 = Backend erreichbar, aber nicht angemeldet -> Anmeldeseite. Alles andere = Backend nicht erreichbar (Demo-Ansicht wie bisher).
        setAuthState(String(err?.message || "").includes("401") ? "out" : "offline");
      });
    return () => { cancelled = true; };
  }, []);

  const needsGuildSelection = user && myGuilds && myGuilds.length > 0 &&
    !myGuilds.some((g) => g.id === GuildState.id);

  const fullBg = { background: C.bg, minHeight: "100vh" };
  const fontsCss = `@import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600;9..144,700&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500;600;700&display=swap'); * { box-sizing: border-box; } html, body, #root { margin: 0; padding: 0; width: 100%; min-height: 100%; background: ${C.bg}; }`;
  if (!demo && authState === "loading") return <div style={fullBg}><style>{fontsCss}</style></div>;
  if (!demo && authState === "out") return <><style>{fontsCss}</style><LoginScreen /></>;
  if (needsGuildSelection) {
    return (
      <DialogProvider>
        <LiveContext.Provider value={{ live, user, myGuilds, role }}>
          <style>{fontsCss}</style>
          <ServerSelectScreen guilds={myGuilds} overview={null} user={user} />
        </LiveContext.Provider>
      </DialogProvider>
    );
  }

  return (
    <DialogProvider>
    <LiveContext.Provider value={{ live, user, myGuilds, role }}>
    <div style={{ background: C.bg, minHeight: "100vh", color: C.text, fontFamily: "'Inter', sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600;9..144,700&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500;600;700&display=swap');
        * { box-sizing: border-box; }
        html, body, #root { margin: 0; padding: 0; width: 100%; min-height: 100%; background: ${C.bg}; }
        input:focus, select:focus { outline: none; border-color: ${C.gold} !important; }
        ::-webkit-scrollbar { height: 6px; width: 6px; }
        ::-webkit-scrollbar-thumb { background: ${C.border}; border-radius: 99px; }

        .app-bg-ambient {
          position: fixed; inset: 0; pointer-events: none; z-index: 0;
          background:
            radial-gradient(1000px circle at 50% -10%, ${C.gold}06, transparent 55%),
            radial-gradient(800px circle at 100% 100%, #00000030, transparent 60%);
        }
        .app-layout { display: flex; position: relative; z-index: 1; }
        .app-sidebar { width: 232px; flex-shrink: 0; }
        .app-main { flex: 1; min-width: 0; padding: 28px 32px; max-width: 1180px; }

        .nav-btn:not(.active):hover { background: ${C.panelAlt} !important; color: ${C.text} !important; }

        /* Discord-ähnliches Dropdown (DiscordSelect) */
        .ds-trigger { font-family: 'Inter', system-ui, -apple-system, 'Segoe UI', sans-serif, 'Noto Color Emoji', 'Apple Color Emoji', 'Segoe UI Emoji'; width: 100%; display: flex; align-items: center; justify-content: space-between; gap: 10px; text-align: left; font: inherit; font-size: 13.5px; color: ${C.text};
          background: ${C.panelAlt}; border: 1px solid ${C.border}; border-radius: 12px; padding: 10px 12px; cursor: pointer;
          transition: border-color .15s ease, box-shadow .15s ease, background .15s ease; }
        .ds-trigger:hover:not(:disabled) { border-color: ${C.gold}88; background: #272336; }
        .ds-trigger.open, .ds-trigger:focus-visible { outline: none; border-color: ${C.gold}; box-shadow: 0 0 0 3px ${C.gold}33; }
        .ds-trigger:disabled { opacity: .55; cursor: not-allowed; }
        .ds-chevron { flex-shrink: 0; color: ${C.muted}; transition: transform .18s ease; }
        .ds-trigger.open .ds-chevron { transform: rotate(180deg); color: ${C.gold}; }
        .ds-value { display: flex; align-items: center; gap: 8px; min-width: 0; }
        .ds-muted { color: ${C.muted}; }
        .ds-hash { color: ${C.muted}; font-weight: 600; font-size: 16px; line-height: 1; flex-shrink: 0; width: 14px; text-align: center; }
        .ds-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0; font-family: inherit; }
        .ds-name.cat { text-transform: uppercase; letter-spacing: .04em; font-size: 12.5px; font-weight: 600; }
        .ds-menu { font-family: 'Inter', system-ui, -apple-system, 'Segoe UI', sans-serif, 'Noto Color Emoji', 'Apple Color Emoji', 'Segoe UI Emoji'; position: fixed; z-index: 10000; display: flex; flex-direction: column; background: #1d1a29; border: 1px solid ${C.border}; border-radius: 14px;
          box-shadow: 0 22px 50px rgba(0,0,0,.55), 0 0 0 1px ${C.gold}1a; padding: 8px; outline: none; transform-origin: top center; animation: dsIn .14s ease-out; }
        .ds-menu.up { transform-origin: bottom center; }
        .ds-menu.closing { animation: dsOut .12s ease-in forwards; pointer-events: none; }
        @keyframes dsIn { from { opacity: 0; transform: translateY(-6px) scale(.98); } to { opacity: 1; transform: none; } }
        @keyframes dsOut { from { opacity: 1; transform: none; } to { opacity: 0; transform: translateY(-4px) scale(.98); } }
        .ds-search { display: flex; align-items: center; gap: 8px; padding: 0 10px; margin-bottom: 8px; background: #14111d; border: 1px solid ${C.border}; border-radius: 10px; color: ${C.muted}; }
        .ds-search:focus-within { border-color: ${C.gold}99; }
        .ds-search input { flex: 1; min-width: 0; background: transparent; border: none; outline: none; color: ${C.text}; font: inherit; font-size: 13.5px; padding: 9px 0; }
        .ds-clear { background: none; border: none; color: ${C.muted}; font-size: 18px; line-height: 1; cursor: pointer; padding: 0 2px; }
        .ds-clear:hover { color: ${C.text}; }
        .ds-list { overflow-y: auto; overscroll-behavior: contain; scrollbar-width: thin; scrollbar-color: ${C.border} transparent; min-height: 0; }
        .ds-list::-webkit-scrollbar { width: 8px; } .ds-list::-webkit-scrollbar-thumb { background: ${C.border}; border-radius: 99px; }
        .ds-opt { position: relative; display: flex; align-items: center; gap: 8px; padding: 8px 10px; border-radius: 9px; cursor: pointer; color: #cfcbdc; font-size: 13.5px; transition: background .1s ease, color .1s ease; }
        .ds-opt.act { background: ${C.gold}1f; color: ${C.text}; }
        .ds-opt.act .ds-hash { color: ${C.text}; }
        .ds-opt.sel { background: linear-gradient(90deg, ${C.gold}38, ${C.cyan}1f); color: #fff; }
        .ds-opt.sel::before { content: ""; position: absolute; left: 0; top: 7px; bottom: 7px; width: 3px; border-radius: 99px; background: linear-gradient(180deg, ${C.gold}, ${C.cyan}); }
        .ds-opt.sel .ds-hash { color: ${C.gold}; }
        .ds-opt.none { color: ${C.muted}; font-style: italic; }
        .ds-opt.none.sel { font-style: normal; }
        .ds-group { display: flex; align-items: center; gap: 4px; padding: 14px 10px 5px; font-size: 11px; font-weight: 700; letter-spacing: .06em; text-transform: uppercase;
          color: ${C.muted}; opacity: .5; cursor: default; user-select: none; pointer-events: none; }
        .ds-group span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0; }
        .ds-group svg { flex-shrink: 0; }
        @media (pointer: coarse) { .ds-opt { padding: 11px 10px; } .ds-trigger { padding: 12px; } }
        .ds-check { margin-left: auto; flex-shrink: 0; color: ${C.gold}; }
        .ds-mark { background: ${C.gold}55; color: inherit; border-radius: 3px; padding: 0 1px; }
        .ds-empty { padding: 14px 10px; font-size: 13px; color: ${C.muted}; text-align: center; }
        @media (prefers-reduced-motion: reduce) { .ds-menu, .ds-menu.closing { animation: none; } .ds-trigger, .ds-chevron, .ds-opt { transition: none; } }

        .section-fade { animation: sectionFadeIn 0.22s ease-out; }
        @keyframes sectionFadeIn { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: translateY(0); } }

        @media (max-width: 860px) {
          .app-layout { flex-direction: column; }
          .app-sidebar { width: 100%; min-height: auto !important; overflow-x: auto; padding: 12px !important; }
          .app-sidebar-nav { display: flex; flex-direction: row !important; gap: 4px; }
          .app-sidebar-nav button { white-space: nowrap; width: auto !important; flex-shrink: 0; }
          .app-main { padding: 16px !important; max-width: 100%; }
        }
      `}</style>
      <div className="app-bg-ambient" />

      <Ticker overview={overview} />

      <div className="app-layout">
        {/* Sidebar */}
        <div className="app-sidebar" style={{ borderRight: `1px solid ${C.border}`, minHeight: "calc(100vh - 40px)", padding: "20px 12px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "0 8px", marginBottom: 26 }}>
            {guildInfo?.icon_url ? (
              <img
                src={guildInfo.icon_url} alt={guildInfo.name || "Server"}
                style={{ width: 34, height: 34, borderRadius: 8, flexShrink: 0, objectFit: "cover" }}
              />
            ) : (
              <div style={{ width: 34, height: 34, borderRadius: 8, background: `linear-gradient(135deg, ${C.gold}, ${C.cyan})`, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, fontFamily: "'Fraunces', serif", color: "#0A0E13", fontSize: 15, flexShrink: 0 }}>
                ⌁
              </div>
            )}
            <div>
              <div style={{ fontFamily: "'Fraunces', serif", fontWeight: 700, fontSize: 15, letterSpacing: 0.3 }}>{(guildInfo?.name || "DRESDEN RP").toUpperCase()}</div>
              <div style={{ fontSize: 9.5, color: C.gold, fontFamily: "'JetBrains Mono', monospace", letterSpacing: 1.2 }}>DAS RP-ERLEBNIS</div>
            </div>
          </div>

          <div className="app-sidebar-nav">
          {nav.map((n) => {
            const Icon = n.icon;
            const isActive = activeKey === n.key;
            return (
              <button
                key={n.key}
                onClick={() => setActive(n.key)}
                className={`nav-btn${isActive ? " active" : ""}`}
                style={{
                  display: "flex", alignItems: "center", gap: 10, width: "100%",
                  padding: "9px 10px", marginBottom: 2, borderRadius: 7, border: "none",
                  background: isActive ? `${C.gold}14` : "transparent",
                  color: isActive ? C.gold : C.muted, cursor: "pointer",
                  fontSize: 13.5, fontFamily: "'Inter', sans-serif", fontWeight: isActive ? 600 : 500,
                  borderLeft: isActive ? `2px solid ${C.gold}` : "2px solid transparent",
                  textAlign: "left", transition: "background 0.15s, color 0.15s, border-color 0.15s",
                }}
              >
                <Icon size={16} />
                {n.label}
                {isActive && <ChevronRight size={13} style={{ marginLeft: "auto" }} />}
              </button>
            );
          })}
          </div>
        </div>

        {/* Main */}
        <div className="app-main">
          <div key={activeKey} className="section-fade">
            <Active />
          </div>
        </div>
      </div>
    </div>
    </LiveContext.Provider>
    </DialogProvider>
  );
}
