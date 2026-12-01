import { TRADES, MARKETING_SERVICES } from '/shared/mapping.js';

// Optional marketing help request (no sign-up needed).
const mk = document.getElementById('mk-form');
if (mk) {
  const checks = mk.querySelector('.mk-checks');
  for (const s of MARKETING_SERVICES) {
    const l = document.createElement('label'); l.className = 'check-line';
    const i = document.createElement('input'); i.type = 'checkbox'; i.value = s.key;
    l.append(i, ` ${s.label}`); checks.append(l);
  }
  const say = (text, kind) => { const m = mk.querySelector('.form-msg'); m.textContent = text; m.className = `form-msg ${kind}`; };
  mk.addEventListener('submit', async (e) => {
    e.preventDefault();
    const contact = mk.elements.contact.value.trim();
    const services = [...checks.querySelectorAll('input:checked')].map((i) => i.value);
    if (!mk.elements.company.value.trim()) return say('Enter your company name.', 'err');
    if (!services.length) return say('Tick at least one thing you would like help with.', 'err');
    const isEmail = contact.includes('@');
    const button = mk.querySelector('button'); button.disabled = true;
    try {
      const r = await fetch('/api/marketing-request', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ source: 'landing', company: mk.elements.company.value, services, notes: mk.elements.notes.value, contact_method: isEmail ? 'email' : 'phone', contact_value: contact }) });
      const data = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(data.error || 'Something went wrong. Please try again.');
      mk.reset();
      say(`Thanks! We'll ${isEmail ? 'email' : 'call'} you within 1 business day to set up a free 15-minute call.`, 'ok');
    } catch (err) { say(err.message, 'err'); }
    finally { button.disabled = false; }
  });
}

const form = document.getElementById('early-form');
const msg = form.querySelector('.form-msg');
const tradeSelect = form.elements.trade;

tradeSelect.innerHTML = TRADES.map((t) => `<option value="${t.key}">${t.label}</option>`).join('');

fetch('/api/second-units').then((r) => (r.ok ? r.json() : null)).then((d) => {
  for (const c of d?.cities || []) {
    const el = document.querySelector(`[data-units-city="${c.city_slug}"]`);
    if (el) el.textContent = c.n;
  }
}).catch(() => {});

const show = (text, kind) => { msg.textContent = text; msg.className = `form-msg ${kind}`; };

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = form.elements;
  const company = f.company.value.trim();
  const email = f.email.value.trim();
  if (!company) return show('Enter your company name.', 'err');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return show('Enter a valid work email.', 'err');

  const select = f.city;
  const city = select.value;
  const cityName = select.options[select.selectedIndex].text.replace(/\s*\(.*\)$/, '');
  const kind = /\(live\)/.test(select.options[select.selectedIndex].text) ? 'live'
    : /\(add-on\)/.test(select.options[select.selectedIndex].text) ? 'addon' : 'waitlist';
  const url = { live: `/api/territory/reserve?city=${city}`, addon: '/api/cities/addon', waitlist: '/api/waitlist' }[kind];
  const marketing = Boolean(f.marketing?.checked);
  const body = kind === 'live'
    ? { plan: 'starter', trade: f.trade.value, company, email, marketing }
    : { city_slug: city, trade: f.trade.value, company, email, marketing };

  const button = form.querySelector('button');
  button.disabled = true;
  try {
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(data.error || 'Something went wrong. Please try again.');
    form.reset();
    show({
      live: `Thanks! We'll set up your ${cityName} feed and email you to book a walkthrough. Your 30-day free trial starts when you're set up.`,
      addon: `Thanks! ${cityName} is a $49/month add-on on top of the 3 included cities. We'll be in touch to set it up.`,
      waitlist: `Thanks! You're #${data.position} on the ${data.city} early-access list for your service.`,
    }[kind], 'ok');
  } catch (err) {
    show(err.message, 'err');
  } finally {
    button.disabled = false;
  }
});
