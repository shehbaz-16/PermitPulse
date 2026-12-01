// Optional "social media & AI marketing help" request. No pricing: it emails the PermitPulse team, who follow up.
import { html, useState, useApp, api, Icon, Modal, MARKETING_SERVICES } from '/lib.js';

function RequestModal({ onClose }) {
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
    try { await api.post('/api/marketing-request', { services, notes, contact_method: method, contact_value: value }); setDone(true); toast('Request sent'); }
    catch (x) { setErr(x.message); }
    setBusy(false);
  };
  return html`<${Modal} title="Social media & AI marketing help" onClose=${onClose}>
    ${done ? html`<div class="center-stack"><div class="big-check"><${Icon} name="check" size=${30} /></div><h3>Thanks, we got it</h3>
        <p class="muted">Someone from our team will ${method === 'phone' ? 'call' : 'email'} you within 1 business day to talk about what would help and what it would cost. No commitment.</p>
        <button class="btn btn-navy" onClick=${onClose}>Done</button></div>`
      : html`<form class="form-stack" onSubmit=${submit}>
        <p class="muted">Optional, on top of your permit leads and postcards. Tell us what you'd like help with and we'll get back to you. We use AI tools to write posts and ads faster, and a real person reviews everything before it goes out.</p>
        <div class="sub-h">What would you like help with?</div>
        <div class="check-list">${MARKETING_SERVICES.map((s) => html`<label class=${`check-item ${services.includes(s.key) ? 'on' : ''}`}><input type="checkbox" checked=${services.includes(s.key)} onChange=${() => toggle(s.key)} />${s.label}</label>`)}</div>
        <label>Anything we should know? <small>optional</small><textarea rows="3" maxlength="1000" value=${notes} onInput=${(e) => setNotes(e.target.value)} placeholder="e.g. We post on Instagram now and then but never get enquiries from it."></textarea></label>
        <div class="sub-h">Best way to reach you</div>
        <div class="seg seg-sm"><button type="button" class=${method === 'phone' ? 'on' : ''} onClick=${() => pickMethod('phone')}>Phone</button><button type="button" class=${method === 'email' ? 'on' : ''} onClick=${() => pickMethod('email')}>Email</button></div>
        <input value=${value} onInput=${(e) => setValue(e.target.value)} placeholder=${method === 'phone' ? '(905) 555-0142' : 'you@company.ca'} />
        ${err && html`<div class="form-error">${err}</div>`}
        <button class="btn btn-amber" disabled=${busy || !services.length}>${busy ? 'Sending…' : 'Send request'}</button>
        <p class="demo-note">Just a request: nothing is charged and nothing is posted.</p>
      </form>`}
  <//>`;
}

export function MarketingHelpCard() {
  const [open, setOpen] = useState(false);
  return html`<section class="card marketing-card">
    <div class="marketing-icon"><${Icon} name="zap" size=${18} /></div>
    <div><h3>Want more leads from social media?</h3>
      <p class="muted small">Ask us about social media and AI marketing help: posts, ads, your Google profile and reviews, or AI-written content. Optional, on top of what PermitPulse already does.</p>
      <button class="btn btn-ghost btn-sm" onClick=${() => setOpen(true)}>Request a call</button></div>
    ${open && html`<${RequestModal} onClose=${() => setOpen(false)} />`}
  </section>`;
}
