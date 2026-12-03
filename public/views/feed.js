import { MapView } from '/views/map.js';
import {
  html, useState, useEffect, useMemo, useCallback, useRef, useApp, api, qs, Icon, StatusPill, RadiusDiagram, useDebounced, useLocalState,
  ValueInfo, OddsInfo, TRADES, CODES, LEAD_STATUSES, tradeLabel, whyLead, compactMoney, fmtMoney, filedLabel, daysAgo, fmtDate, updateLead, PRICING, fmtCents, withCity, valueCaption,
} from '/lib.js';

// ---------------------------------------------------------------------------------------------------------------
export function DemoBanner({ stats }) {
  const { meta } = useApp();
  const [collapsed, setCollapsed] = useLocalState('pp.banner.collapsed', false);
  const [demo, setDemo] = useLocalState('pp.demo.figures', meta.showDemo);
  const k = meta.demoKpis;
  const useWeek = (stats?.thisWeek ?? 0) > 0;
  const permits = demo ? k.permitsThisWeek : useWeek ? stats?.thisWeek ?? 0 : stats?.last90 ?? 0;
  const value = demo ? k.projectValue : useWeek ? stats?.thisWeekValue ?? 0 : stats?.last90Value ?? 0;
  const liveLabel = useWeek ? `New Permits This Week (${meta.city.name})` : `Permits in the Last 90 Days (${meta.city.name})`;
  const tiles = [
    { tone: 'emerald', icon: 'building', big: String(permits), label: demo ? `New Permits This Week (${meta.city.name})` : liveLabel, sub: `${compactMoney(value)} Estimated Project Value`, tag: demo ? 'Demo scenario' : 'Live from database' },
    { tone: 'navy', icon: 'target', big: String(TRADES.length), label: 'Services Covered', sub: 'Every permit is mapped to the services that usually win the follow-on work, with a plain-English reason why' },
    { tone: 'amber', icon: 'mail', big: fmtCents(PRICING.propertyCents), label: 'Per Permit Mailer', sub: `Postcard to the permit address, ${fmtCents(PRICING.neighbourCents)} per nearby home. Pay only for what you send.` },
    { tone: 'navy', icon: 'shield', big: '0', label: 'Personal Records Stored', sub: 'Public permit records only. Mail is addressed to “Current Resident”; no names, phones or emails are collected.' },
  ];
  return html`<section class=${`demo-banner ${collapsed ? 'collapsed' : ''}`} aria-label="Contractor demo mode and ROI proof">
    <div class="demo-head">
      <div class="demo-title"><span class="pill pill-amber">Contractor Demo Mode</span><h2>How PermitPulse Turns a Permit Into a Campaign</h2></div>
      <div class="demo-controls">
        <label class="demo-toggle"><span>Demo figures</span><button type="button" role="switch" aria-checked=${demo} class=${`switch switch-sm ${demo ? 'on' : ''}`} onClick=${() => setDemo(!demo)}><span></span></button></label>
        <button class="icon-btn light" onClick=${() => setCollapsed(!collapsed)} aria-label=${collapsed ? 'Expand banner' : 'Collapse banner'}><${Icon} name="chevron" class=${collapsed ? '' : 'rot'} /></button>
      </div>
    </div>
    ${!collapsed && html`<div class="kpi-grid">
      ${tiles.map((t) => html`<div class=${`kpi kpi-${t.tone}`}>
        <div class="kpi-top"><span class="kpi-icon"><${Icon} name=${t.icon} size=${16} /></span>${t.tag ? html`<span class="kpi-tag">${t.tag}</span>` : null}</div>
        <div class="kpi-big">${t.big}</div><div class="kpi-label">${t.label}</div><div class="kpi-sub">${t.sub}</div></div>`)}
    </div>
    <div class="demo-foot">Mailer prices are this demo's pay-as-you-go rates before HST. Permit counts above are ${demo ? 'a pitch scenario (switch “Demo figures” off for live counts from this database)' : `live counts from the ${stats?.total ?? 0} records in this database`}.</div>`}
  </section>`;
}

// ---------------------------------------------------------------------------------------------------------------
export function LeadStatusSelect({ value, onChange, compact }) {
  return html`<select class=${`lead-select ls-${value} ${compact ? 'compact' : ''}`} value=${value} onChange=${(e) => onChange(e.target.value)} aria-label="Lead status">
    ${LEAD_STATUSES.map((s) => html`<option value=${s.key}>${s.label}</option>`)}</select>`;
}

export function PermitCard({ p, selected, onSelect, onChange, tradeKey }) {
  const { openStudio, openDetails, toast, bump, meta } = useApp();
  const fresh = daysAgo(p.filed_at) <= 3 && p.lead_status === 'new';
  const issuedOnly = p.issued_at && new Date(p.issued_at).getTime() === new Date(p.filed_at).getTime();
  const issuedLabel = (iso) => { const d = daysAgo(iso); return d === 0 ? 'Issued today' : d === 1 ? 'Issued 1 day ago' : `Issued ${d} days ago`; };
  const why = tradeKey && p.trades.includes(tradeKey) ? whyLead(p.permit_code, tradeKey) : p.why;
  const patch = async (body) => {
    try { const r = await updateLead(p.id, body); onChange({ ...p, ...r }); bump(); if (body.bookmarked !== undefined) toast(body.bookmarked ? 'Saved to your watchlist' : 'Removed from watchlist'); }
    catch (e) { toast(e.message, 'err'); }
  };
  return html`<article class=${`lead-card ${selected ? 'selected' : ''}`}>
    <div class="lead-top">
      <label class="check"><input type="checkbox" checked=${selected} onChange=${(e) => onSelect(p.id, e.target.checked)} aria-label=${`Select ${p.permit_number}`} /></label>
      <span class="permit-no">${p.permit_number}</span>
      ${fresh ? html`<span class="pill pill-green"><${Icon} name="zap" size=${12} /> High-Intent / New Lead</span>` : null}
      <span class="grow"></span>
      <button class=${`star ${p.bookmarked ? 'on' : ''}`} onClick=${() => patch({ bookmarked: !p.bookmarked })} aria-pressed=${p.bookmarked} aria-label=${p.bookmarked ? 'Remove from watchlist' : 'Save to watchlist'}><${Icon} name="star" size=${19} /></button>
    </div>
    <div class="lead-tags">
      <span class="tag tag-hood"><${Icon} name="pin" size=${12} /> ${p.neighbourhood || p.city_name || meta.city.name}</span>
      <span class="tag">${p.permit_type}</span>
      <${StatusPill} status=${p.status} />
      <span class=${`pill ${p.is_demo ? 'pill-slate' : 'pill-blue'}`} title=${p.is_demo ? 'Fictional sample record for demos' : 'Real public permit record'}>${p.is_demo ? 'Demo record' : 'Public record'}</span>
      <span class="filed">${issuedOnly ? issuedLabel(p.issued_at) : filedLabel(p.filed_at)}</span>
    </div>
    <div class="lead-addr"><div><h3>${p.address}</h3><span class="muted">${p.city_name || meta.city.name}, ON${p.postal_fsa ? ` · ${p.postal_fsa}` : ''}</span></div>
      <div class="lead-value"><b>${p.est_value == null ? (p.is_demo ? 'Not disclosed' : 'Value not published') : fmtMoney(p.est_value)}</b><span>${valueCaption(p)} <${ValueInfo} /></span></div></div>
    <p class="scope">${p.scope}</p>
    ${(() => { const chips = [...(p.facts?.facts || []).map((x) => `${x.label}: ${x.value}`), ...(p.facts?.tags || [])].slice(0, 7); return chips.length ? html`<div class="fact-chips">${chips.map((c) => html`<span>${c}</span>`)}</div>` : null; })()}
    <div class="why"><div class="why-h"><${Icon} name="target" size=${14} /> Why This Is a Lead For You</div><p>${why}</p>
      ${p.odds && html`<p class=${`odds odds-${p.odds.key}`}><b>${p.odds.label}${p.odds.trade && !tradeKey ? ` · ${tradeLabel(p.odds.trade)}` : ''}</b><span>${p.odds.reason}</span></p>`}
      <div class="why-trades">${p.trades.slice(0, 4).map((t) => html`<span class="chip">${tradeLabel(t)}</span>`)}</div></div>
    <div class="lead-actions">
      <button class="btn btn-amber" onClick=${() => openStudio(p)}><${Icon} name="send" size=${16} /> Send a Postcard</button>
      <button class="btn btn-ghost" onClick=${() => openDetails(p)}><${Icon} name="pin" size=${16} /> View Radius & Details</button>
      <${LeadStatusSelect} value=${p.lead_status} onChange=${(s) => patch({ status: s })} />
    </div>
  </article>`;
}

// ---------------------------------------------------------------------------------------------------------------
const csvUrl = (filters, ids) => withCity(`/api/permits.csv${qs({ ...filters, q: filters.q, ids: ids?.length ? ids.join(',') : undefined })}`);

export function Filters({ f, set, meta, onClear, multiCity }) {
  const { openTradeAddon } = useApp();
  const ta = meta.tradeAccess;
  const isLocked = (k) => !ta.all && !ta.trades.includes(k);
  const pick = (k) => (isLocked(k) ? openTradeAddon(k) : set({ trade: k }));
  const quick = (days) => {
    const to = new Date(); const from = new Date(Date.now() - days * 86400000);
    const iso = (d) => d.toLocaleDateString('en-CA', { timeZone: 'America/Toronto' });
    set({ from: iso(from), to: iso(to) });
  };
  return html`<div class="filters">
    <div class="search"><${Icon} name="search" size=${17} /><input type="search" placeholder="Search street, permit #, or keyword (e.g. pool, basement)" value=${f.q} onInput=${(e) => set({ q: e.target.value })} /></div>
    <button class=${`focus-chip ${f.units === '1' ? 'on' : ''}`} aria-pressed=${f.units === '1'} onClick=${() => set({ units: f.units === '1' ? '' : '1' })}>
      <${Icon} name="home" size=${16} /><span><b>Basement apartments & second units</b><small>Second suites, garden and laneway suites, and owners legalizing an existing unit</small></span>
    </button>
    <div class="trade-chips" role="group" aria-label="Filter by service">
      <button class=${`tchip ${f.trade === 'all' ? 'on' : ''}`} onClick=${() => set({ trade: 'all' })}>${ta.all ? 'All services' : 'All my services'}</button>
      ${TRADES.filter((t) => !isLocked(t.key)).map((t) => html`<button key=${t.key} class=${`tchip ${f.trade === t.key ? 'on' : ''}`} onClick=${() => set({ trade: t.key })}>${t.short}</button>`)}
      ${!ta.all && TRADES.filter((t) => isLocked(t.key)).map((t) => html`<button key=${t.key} class="tchip locked" title=${`Add ${t.label} for $${PRICING.extraTradeCents / 100}/month`} onClick=${() => openTradeAddon(t.key)}><${Icon} name="lock" size=${11} /> ${t.short}</button>`)}
    </div>
    ${!ta.all && html`<p class="muted small">Your plan follows ${ta.trades.length} of ${ta.limit} services. Locked services are $${PRICING.extraTradeCents / 100}/month each, or switch to Pro for every service.</p>`}
    <div class="filter-row">
      <label>Your service<select value=${f.trade} onChange=${(e) => pick(e.target.value)}><option value="all">${ta.all ? 'All services' : 'All my services'}</option>${TRADES.map((t) => html`<option value=${t.key}>${t.label}${isLocked(t.key) ? ` (locked · $${PRICING.extraTradeCents / 100}/mo)` : ''}</option>`)}</select></label>
      ${multiCity ? null : html`<label>Neighbourhood<select value=${f.neighbourhood} onChange=${(e) => set({ neighbourhood: e.target.value })}><option value="all">All neighbourhoods</option>${meta.neighbourhoods.map((n) => html`<option value=${n.name}>${n.name}</option>`)}</select></label>`}
      <label>Permit type / code<select value=${f.code} onChange=${(e) => set({ code: e.target.value })}><option value="all">All permit types</option>${CODES.map((c) => html`<option value=${c.code}>${c.label}</option>`)}</select></label>
      <label>Permit status<select value=${f.status} onChange=${(e) => set({ status: e.target.value })}><option value="all">Any status</option>
        ${meta.permitStatuses.map((s) => html`<option value=${s.value}>${s.label}</option>`)}
        ${meta.statuses.filter((s) => !meta.permitStatuses.some((x) => x.value === s)).map((s) => html`<option value=${s}>${s}</option>`)}</select></label>
      <label>Filed from<input type="date" value=${f.from} onChange=${(e) => set({ from: e.target.value })} /></label>
      <label>Filed to<input type="date" value=${f.to} onChange=${(e) => set({ to: e.target.value })} /></label>
    </div>
    <div class="filter-row value-row">
      <label><span class="lbl">Min est. value <${ValueInfo} /></span><select value=${f.value_min} onChange=${(e) => set({ value_min: e.target.value })}><option value="all">No minimum</option>${[10000, 25000, 50000, 100000, 250000, 500000, 1000000].map((v) => html`<option value=${String(v)}>${fmtMoney(v)}+</option>`)}</select></label>
      <label>Max est. value<select value=${f.value_max} onChange=${(e) => set({ value_max: e.target.value })}><option value="all">No maximum</option>${[25000, 50000, 100000, 250000, 500000, 1000000, 5000000].map((v) => html`<option value=${String(v)}>Up to ${fmtMoney(v)}</option>`)}</select></label>
      <label><span class="lbl">Hiring odds <${OddsInfo} /></span><select value=${f.odds} onChange=${(e) => set({ odds: e.target.value })}><option value="all">Any</option>
        <option value="separate">Usually hired separately</option><option value="depends">Owner may be hiring directly</option>
        <option value="hide_gc">Hide "main contractor's job"</option><option value="gc">Only "main contractor's job"</option></select></label>
      <label class="check-item has-value"><input type="checkbox" checked=${f.has_value === '1'} onChange=${(e) => set({ has_value: e.target.checked ? '1' : '' })} />Only permits that publish a value</label>
    </div>
    <div class="filter-foot">
      <div class="quick"><span>Quick range</span>${[[7, '7 days'], [30, '30 days'], [90, '90 days'], [365, '1 year']].map(([d, l]) => html`<button class="chip-btn" onClick=${() => quick(d)}>${l}</button>`)}<button class="chip-btn" onClick=${onClear}>Clear all</button></div>
      <label class="sort">Sort<select value=${f.sort} onChange=${(e) => set({ sort: e.target.value })}><option value="best">Best odds for you</option><option value="newest">Newest filed</option><option value="value">Highest project value</option><option value="status_change">Latest status change</option></select></label>
    </div>
  </div>`;
}

export const DEFAULT_FILTERS = { q: '', trade: 'all', neighbourhood: 'all', code: 'all', status: 'all', from: '', to: '', sort: 'best', value_min: 'all', value_max: 'all', has_value: '', units: '', odds: 'all', cities: null };

export function ExportBar({ total, selected, onClearSel, onSelectAll, filters }) {
  const n = selected.size;
  const href = csvUrl(filters, [...selected]);
  return html`<div class="export-bar">
    <label class="check"><input type="checkbox" checked=${n > 0 && n === total} onChange=${(e) => (e.target.checked ? onSelectAll() : onClearSel())} aria-label="Select all leads" /></label>
    <span>${n ? `${n} selected` : `${total} lead${total === 1 ? '' : 's'}`}</span>
    ${n ? html`<button class="chip-btn" onClick=${onClearSel}>Clear selection</button>` : null}
    <span class="grow"></span>
    <a class=${`btn btn-ghost btn-sm ${total === 0 ? 'disabled' : ''}`} href=${withCity(`/api/route-sheet${qs({ ...filters, q: filters.q, ids: n ? [...selected].join(',') : undefined })}`)} target="_blank" rel="noopener" title="Printable door-knock route for these permits"><${Icon} name="pin" size=${15} /> ${n ? `Door-knock sheet (${n})` : 'Door-knock sheet'}</a>
    <a class=${`btn btn-navy btn-sm ${total === 0 ? 'disabled' : ''}`} href=${href} download><${Icon} name="download" size=${15} /> ${n ? `Export ${n} to CSV` : `Export all ${total} to CSV`}</a>
  </div>`;
}

export function FeedView() {
  const { meta, tick, openDetails, openTradeAddon, openAddon } = useApp();
  const [f, setF] = useState(DEFAULT_FILTERS);
  const set = (patch) => setF((x) => ({ ...x, ...patch }));
  const dq = useDebounced(f.q, 250);
  const [items, setItems] = useState([]);
  const [lockedTrade, setLockedTrade] = useState(false);
  const [lockedCity, setLockedCity] = useState(false);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState(null);
  const [sel, setSel] = useState(new Set());
  const [view, setView] = useLocalState('pp.feed.view', 'list');
  const activeCities = meta.cities.filter((c) => c.status === 'active' && meta.cityAccess.allowed.includes(c.city_slug));
  const picked = f.cities || [meta.city.slug];
  const multiCity = picked.length > 1 || picked[0] !== meta.city.slug;
  const toggleCity = (slug) => {
    const next = picked.includes(slug) ? picked.filter((s) => s !== slug) : [...picked, slug];
    if (next.length) set({ cities: next, neighbourhood: 'all' });
  };
  useEffect(() => { set({ cities: null }); }, [meta.city.slug]);
  const query = useMemo(() => ({ ...f, cities: multiCity ? picked.join(',') : undefined, neighbourhood: multiCity ? 'all' : f.neighbourhood, q: dq }),
    [f.trade, f.neighbourhood, f.code, f.status, f.from, f.to, f.sort, f.value_min, f.value_max, f.has_value, f.units, f.odds, picked.join(','), meta.city.slug, dq]);
  const feedTitle = multiCity ? `Live Permit Feed · ${activeCities.filter((c) => picked.includes(c.city_slug)).map((c) => c.name).join(', ')}` : `Live ${meta.city.name} Permit Feed`;

  useEffect(() => { api.get('/api/stats').then(setStats).catch(() => {}); }, [tick]);
  useEffect(() => {
    let live = true;
    setLoading(true);
    api.get(`/api/permits${qs(query)}`).then((r) => { if (live) { setItems(r.items); setLockedTrade(Boolean(r.locked)); setLockedCity(Boolean(r.lockedCity)); setLoading(false); } }).catch(() => live && setLoading(false));
    return () => { live = false; };
  }, [query]);

  const onChange = useCallback((np) => setItems((xs) => xs.map((x) => (x.id === np.id ? { ...x, ...np } : x))), []);
  const onSelect = (id, on) => setSel((s) => { const n = new Set(s); on ? n.add(id) : n.delete(id); return n; });

  return html`<div class="view">
    <${DemoBanner} stats=${stats} />
    <div class="view-head"><div><h1>${feedTitle}</h1><p class="muted">Fresh municipal permits mapped to the services that win the follow-on work. Reach the home while the project is still being planned.</p></div>
      <div class="seg" role="tablist" aria-label="Feed view"><button role="tab" aria-selected=${view === 'list'} class=${view === 'list' ? 'on' : ''} onClick=${() => setView('list')}><${Icon} name="feed" size=${14} /> List</button><button role="tab" aria-selected=${view === 'map'} class=${view === 'map' ? 'on' : ''} onClick=${() => setView('map')}><${Icon} name="pin" size=${14} /> Map</button></div></div>
    ${activeCities.length > 1 && html`<div class="city-chips" role="group" aria-label="Cities in this feed"><span>Cities in this feed</span>
      ${activeCities.map((c) => html`<button class=${`tchip ${picked.includes(c.city_slug) ? 'on' : ''}`} aria-pressed=${picked.includes(c.city_slug)} onClick=${() => toggleCity(c.city_slug)}>${picked.includes(c.city_slug) ? '✓ ' : ''}${c.name}</button>`)}
      ${picked.length < activeCities.length ? html`<button class="chip-btn" onClick=${() => set({ cities: activeCities.map((c) => c.city_slug), neighbourhood: 'all' })}>All cities</button>` : null}</div>`}
    <${Filters} f=${f} set=${set} meta=${meta} multiCity=${multiCity} onClear=${() => setF(DEFAULT_FILTERS)} />
    <${ExportBar} total=${items.length} selected=${sel} filters=${query} onClearSel=${() => setSel(new Set())} onSelectAll=${() => setSel(new Set(items.map((i) => i.id)))} />
    ${lockedCity ? html`<div class="empty"><${Icon} name="lock" size=${28} />${meta.cityAccess.demo
        ? html`<h3>${meta.city.name} is locked in the demo</h3><p class="muted">Choose a plan to start your 30-day free trial and pick any ${PRICING.includedCities} cities.</p><button class="btn btn-amber" onClick=${() => { location.hash = '#/plans'; }}>See plans · 30 days free</button>`
        : html`<h3>${meta.city.name} isn't on your plan</h3><p class="muted">Your plan includes ${PRICING.includedCities} cities. Add ${meta.city.name} for ${fmtCents(meta.cities.find((c) => c.city_slug === meta.city.slug)?.priceCents || 0).replace('.00', '')}/month, or swap it in for one of your included cities in Plans & Cities.</p><button class="btn btn-amber" onClick=${() => openAddon(meta.cities.find((c) => c.city_slug === meta.city.slug))}>Add ${meta.city.name}</button>`}</div>`
      : lockedTrade ? html`<div class="empty"><${Icon} name="lock" size=${28} /><h3>${tradeLabel(f.trade)} isn't on your plan</h3><p class="muted">Add it for $${PRICING.extraTradeCents / 100}/month, or switch to Pro for every service.</p><button class="btn btn-amber" onClick=${() => openTradeAddon(f.trade)}>Add ${tradeLabel(f.trade)}</button></div>`
      : loading && !items.length ? html`<div class="empty"><div class="spinner"></div></div>`
      : !items.length ? html`<div class="empty"><${Icon} name="search" size=${28} /><h3>No permits match these filters</h3><p class="muted">Try clearing a filter or widening the date range.</p><button class="btn btn-ghost" onClick=${() => setF(DEFAULT_FILTERS)}>Clear filters</button></div>`
      : view === 'map' ? html`<${MapView} items=${items} />`
      : html`<div class=${`lead-grid ${loading ? 'dim' : ''}`}>${items.map((p) => html`<${PermitCard} key=${p.id} p=${p} tradeKey=${f.trade === 'all' ? null : f.trade} selected=${sel.has(p.id)} onSelect=${onSelect} onChange=${onChange} />`)}</div>`}
  </div>`;
}

// ---------------------------------------------------------------------------------------------------------------
function AiSummary({ permit }) {
  const { meta, toast } = useApp();
  const [e, setE] = useState(permit.enrichment || null);
  const [busy, setBusy] = useState(false);
  const run = async (refresh) => {
    setBusy(true);
    try { setE((await api.post(`/api/permits/${permit.id}/enrich`, { refresh })).enrichment); } catch (x) { toast(x.message, 'err'); }
    setBusy(false);
  };
  return html`<div class="ai-box">
    <div class="ai-head"><b>AI summary</b>${e ? html`<button class="link" disabled=${busy} onClick=${() => run(true)}>${busy ? 'Working…' : 'Regenerate'}</button>` : null}</div>
    ${e ? html`<p>${e.summary}</p>
        ${e.included.length ? html`<ul>${e.included.map((x) => html`<li>${x}</li>`)}</ul>` : null}
        ${e.opportunity ? html`<p><b>Opportunity:</b> ${e.opportunity}</p>` : null}
        ${e.ask.length ? html`<p><b>Ask the homeowner:</b></p><ul>${e.ask.map((x) => html`<li>${x}</li>`)}</ul>` : null}
        <small>Written by AI from this permit record only (no address or contact data is sent). It can only restate what the record says. Check before quoting.</small>`
      : meta.aiEnabled ? html`<p class="muted small">Turns the permit text into a plain-English summary, what the work includes and questions to ask.</p><button class="btn btn-ghost btn-sm" disabled=${busy} onClick=${() => run(false)}>${busy ? 'Writing…' : 'Generate AI summary'}</button>`
      : html`<p class="muted small">AI summaries are off. Add <code>ANTHROPIC_API_KEY</code> to your <code>.env</code> and restart to enable them. Only the permit text is sent, never the address or contact data.</p>`}
  </div>`;
}

const fmtDist = (m) => (m < 1000 ? `${m} m` : `${(m / 1000).toFixed(1)} km`);

function LocationMap({ p }) {
  const el = useRef();
  const [loc, setLoc] = useState(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let live = true;
    api.get(`/api/permits/${p.id}/location`).then((r) => live && setLoc(r)).catch(() => live && setFailed(true));
    return () => { live = false; };
  }, [p.id]);
  useEffect(() => {
    const L = window.L;
    if (!L || !el.current || loc?.lat == null) return;
    const map = L.map(el.current, { scrollWheelZoom: false }).setView([loc.lat, loc.lng], 13);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap contributors' }).addTo(map);
    L.circleMarker([loc.lat, loc.lng], { radius: 8, fillColor: '#F2A541', color: '#fff', weight: 3, fillOpacity: 1 }).addTo(map);
    const t = setTimeout(() => map.invalidateSize(), 250);
    return () => { clearTimeout(t); map.remove(); };
  }, [loc]);
  const gmaps = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${p.address}, ${p.city_name || ''}, ON`)}`;
  const x = loc?.intersection;
  return html`<div class="loc-box">
    <div class="loc-head"><${Icon} name="pin" size=${15} />
      ${!loc ? html`<span>${failed ? 'Location unavailable right now' : 'Finding the nearest major intersection…'}</span>`
        : x ? html`<span><b>${x.label}</b>${x.distance_m ? ` · about ${fmtDist(x.distance_m)} from the corner` : ''}</span>`
        : html`<span>${loc.lat != null ? 'Rough location' : 'The city did not publish a map location for this permit'}</span>`}</div>
    ${loc?.lat != null ? html`<div class="loc-map" ref=${el}></div>` : null}
    <div class="loc-foot">${loc?.approximate ? 'Demo record: approximate location. ' : loc?.source === 'geocoded' ? 'Placed from the street address. ' : ''}<a href=${gmaps} target="_blank" rel="noopener">Open in Google Maps</a></div>
  </div>`;
}

export function DetailsDrawer({ permit, onClose }) {
  const { openStudio, toast, bump, meta } = useApp();
  const [p, setP] = useState(permit);
  const [notes, setNotes] = useState(permit.notes || '');
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  const patch = async (body) => {
    setSaving(true);
    try { const r = await updateLead(p.id, body); setP({ ...p, ...r }); bump(); if (body.notes !== undefined) toast('Notes saved'); }
    catch (e) { toast(e.message, 'err'); }
    setSaving(false);
  };
  const mailCost = PRICING.propertyCents + 50 * PRICING.neighbourCents;
  const rows = [['Permit type', p.permit_type], ['Category', p.category], ['Status', p.status], ['Filed', fmtDate(p.filed_at)], ['Issued', p.issued_at ? fmtDate(p.issued_at) : 'Not yet issued'],
    ['Postal area', p.postal_fsa || '—'], ['Neighbourhood', p.neighbourhood || '—'], ['Data source', p.source_key]];
  return html`<div class="drawer-wrap" onMouseDown=${(e) => e.target === e.currentTarget && onClose()}>
    <aside class="drawer" role="dialog" aria-label="Permit details">
      <div class="drawer-head"><div><span class="permit-no">${p.permit_number}</span><h2>${p.address}</h2><span class="muted">${p.neighbourhood ? `${p.neighbourhood}, ` : ''}${p.city_name || meta.city.name} ON · ${p.est_value == null ? `Value not published (${valueCaption(p).toLowerCase()})` : `${fmtMoney(p.est_value)} · ${valueCaption(p).toLowerCase()}`} <${ValueInfo} /></span></div>
        <button class="icon-btn" onClick=${onClose} aria-label="Close"><${Icon} name="x" /></button></div>
      <div class="drawer-body">
        <p class="scope big">${p.scope}</p>
        <${LocationMap} p=${p} />
        <div class="detail-grid">${rows.map(([k, v]) => html`<div><span>${k}</span><b>${v}</b></div>`)}</div>
        <h4>Project details</h4>
        ${(() => { const rows2 = [...(p.facts?.facts || []).map((x) => [x.label, x.value]), ...Object.entries(p.details || {})]; return html`${p.facts?.tags?.length ? html`<div class="fact-chips">${p.facts.tags.map((t) => html`<span>${t}</span>`)}</div>` : null}
          ${rows2.length ? html`<div class="detail-grid">${rows2.map(([k, v]) => html`<div><span>${k}</span><b>${v}</b></div>`)}</div>` : html`<p class="muted small">The city published only the description above for this permit. No further details are available.</p>`}`; })()}
        <${AiSummary} permit=${p} />
        <h4>Radius reach</h4>
        <${RadiusDiagram} homes=${50} street=${p.street_name} />
        <p class="muted small">Mail this property plus up to 50 nearest neighbours: <b>${fmtCents(mailCost)}</b> total (${fmtCents(PRICING.propertyCents)} + 50 × ${fmtCents(PRICING.neighbourCents)}). Homes nearest the permit see your mailer first.</p>
        <h4>Why this is a lead for you</h4>
        ${p.trades.map((t) => html`<div class="why why-sm"><div class="why-h">${tradeLabel(t)}</div><p>${whyLead(p.permit_code, t)}</p></div>`)}
        <h4>Your pipeline</h4>
        <div class="seg">${LEAD_STATUSES.map((s) => html`<button class=${p.lead_status === s.key ? 'on' : ''} onClick=${() => patch({ status: s.key })}>${s.label}</button>`)}</div>
        <label class="notes">Internal notes<textarea rows="4" placeholder="Call log, quote amount, gate code, anything your crew needs…" value=${notes} onInput=${(e) => setNotes(e.target.value)} maxlength="4000"></textarea></label>
        <div class="drawer-actions">
          <button class="btn btn-navy btn-sm" disabled=${saving || notes === (p.notes || '')} onClick=${() => patch({ notes })}>Save notes</button>
          <button class=${`btn btn-ghost btn-sm`} onClick=${() => patch({ bookmarked: !p.bookmarked })}><${Icon} name="star" size=${15} /> ${p.bookmarked ? 'Saved' : 'Save lead'}</button>
          <a class="btn btn-ghost btn-sm" href=${withCity(`/api/permits.csv?ids=${p.id}`)} download><${Icon} name="download" size=${15} /> CSV</a>
        </div>
      </div>
      <div class="drawer-foot"><button class="btn btn-amber btn-block" onClick=${() => openStudio(p)}><${Icon} name="send" size=${16} /> Send a Postcard</button></div>
    </aside></div>`;
}
