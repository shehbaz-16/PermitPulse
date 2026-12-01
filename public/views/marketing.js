// Optional "social media & AI marketing help". No pricing in the app: a request emails the PermitPulse team, who follow up.
import { html, useState, useApp, api, Icon, MARKETING_SERVICES } from '/lib.js';

export const MARKETING_OFFERS = [
  { icon: 'send', title: 'Social media posts', text: 'We turn your finished jobs into regular Facebook and Instagram posts, so your page looks active when homeowners check you out.' },
  { icon: 'target', title: 'Social media ads', text: 'Simple local ads in the cities you work in, set up and watched for you. You choose the budget.' },
  { icon: 'star', title: 'Google profile & reviews', text: 'A complete Google Business Profile with photos and services, plus an easy way to ask happy customers for reviews.' },
  { icon: 'edit', title: 'AI-written content', text: 'Post captions, ad text and website copy drafted with AI tools, then checked and edited by a real person.' },
];

function RequestForm({ onDone }) {
  const { contractor, toast } = useApp();
  const [services, setServices] = useState([]);
  const [notes, setNotes] = useState('');
  const [method, setMethod] = useState(contractor.phone ? 'phone' : 'email');
  const [value, setValue] = useState(contractor.phone || contractor.email || '');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [done, setDone] = useState(false);
  const toggle = (k) => setServices((s) => (s.includes(k) ? s.filter((x) => x !== k) : [...s, k]));
  const pickMethod = (m) => { setMethod(m); setValue(m === 'phone' ? contractor.phone || '' : contractor.email || ''); };
  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setErr('');
    try { await api.post('/api/marketing-request', { services, notes, contact_method: method, contact_value: value }); setDone(true); toast('Request sent'); onDone?.(); }
    catch (x) { setErr(x.message); }
    setBusy(false);
  };
  if (done) return html`<div class="center-stack"><div class="big-check"><${Icon} name="check" size=${30} /></div><h3>Thanks, we got it</h3>
    <p class="muted">Someone from our team will ${method === 'phone' ? 'call' : 'email'} you within 1 business day to talk about what would help and what it would cost. No commitment.</p></div>`;
  return html`<form class="form-stack" onSubmit=${submit}>
    <div class="sub-h">What would you like help with?</div>
    <div class="check-list">${MARKETING_SERVICES.map((s) => html`<label class=${`check-item ${services.includes(s.key) ? 'on' : ''}`}><input type="checkbox" checked=${services.includes(s.key)} onChange=${() => toggle(s.key)} />${s.label}</label>`)}</div>
    <label>Anything we should know? <small>optional</small><textarea rows="3" maxlength="1000" value=${notes} onInput=${(e) => setNotes(e.target.value)} placeholder="e.g. We post on Instagram now and then but never get enquiries from it."></textarea></label>
    <div class="sub-h">Best way to reach you</div>
    <div class="seg seg-sm"><button type="button" class=${method === 'phone' ? 'on' : ''} onClick=${() => pickMethod('phone')}>Phone</button><button type="button" class=${method === 'email' ? 'on' : ''} onClick=${() => pickMethod('email')}>Email</button></div>
    <input value=${value} onInput=${(e) => setValue(e.target.value)} placeholder=${method === 'phone' ? '(905) 555-0142' : 'you@company.ca'} />
    ${err && html`<div class="form-error">${err}</div>`}
    <button class="btn btn-amber" disabled=${busy || !services.length}>${busy ? 'Sending…' : 'Request a free call'}</button>
    <p class="demo-note">Just a request: nothing is charged and nothing is posted.</p>
  </form>`;
}

export function MarketingView() {
  return html`<div class="view">
    <div class="view-head"><div><span class="pill pill-amber">Optional add-on</span><h1>Social media & AI marketing help</h1>
      <p class="muted">PermitPulse finds the homes and mails them your postcard. If you'd also like help being found and trusted online, our team can do that for you. It's separate from your plan, and you only pay if you decide to go ahead.</p></div></div>
    <div class="mk-grid">${MARKETING_OFFERS.map((o) => html`<section class="card mk-offer"><span class="marketing-icon"><${Icon} name=${o.icon} size=${18} /></span><h3>${o.title}</h3><p class="muted small">${o.text}</p></section>`)}</div>
    <div class="mk-cols">
      <section class="card">
        <h3>How it works</h3>
        <ol class="mk-steps">
          <li><b>Send a request</b><span>Tick what you're interested in. Takes 30 seconds.</span></li>
          <li><b>Free 15-minute call</b><span>We look at your Google, Facebook and Instagram and suggest what would actually bring you work.</span></li>
          <li><b>Clear quote, no commitment</b><span>A simple monthly or one-time price. Say yes only if it makes sense.</span></li>
        </ol>
        <div class="mk-faq"><b>Is it all written by AI?</b><p class="muted small">AI helps us draft posts and ads quickly, which keeps the price down. A real person edits everything, and nothing is posted without your OK.</p></div>
        <div class="mk-faq"><b>Do I need this to use PermitPulse?</b><p class="muted small">No. Permit alerts, honest odds and branded postcards work on their own. This is only for contractors who want extra help online.</p></div>
      </section>
      <section class="card"><h3>Request a free call</h3><${RequestForm} /></section>
    </div>
  </div>`;
}

/** Small prompt used on other pages; opens the full Marketing Help page. */
export function MarketingHelpCard() {
  const { goto } = useApp();
  return html`<section class="card marketing-card">
    <div class="marketing-icon"><${Icon} name="zap" size=${18} /></div>
    <div><span class="pill pill-amber">Optional add-on</span><h3>Want more leads from social media?</h3>
      <p class="muted small">Our team can handle your social media posts, local ads, Google profile and reviews, with AI-written content checked by a real person. Separate from your plan, quoted after a free call.</p>
      <button class="btn btn-amber btn-sm" onClick=${() => goto('marketing')}>See marketing help</button></div>
  </section>`;
}
