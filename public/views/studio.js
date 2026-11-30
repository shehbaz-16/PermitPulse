import {
  html, useState, useMemo, useApp, api, Icon, Modal, Switch, RadiusDiagram, wait,
  TRADES, PRICING, priceCampaign, mailCopy, offerLine, fmtCents, NEIGHBOURHOOD_FSA,
} from '/lib.js';
import { BrandPostcard, BrandLetter } from '/views/postcard.js';

const HOMES = [0, 10, 25, 50];
const APPROX_M = { 0: 0, 10: 80, 25: 130, 50: 190 };
const STAGES_MAIL = ['Validating addresses against Canada Post data', 'Generating print-ready proofs with your branding', 'Queueing mail for print & drop'];

/** What's missing from the profile that would make the postcard look like the contractor's own. */
export const profileGaps = (c) => [!c.logo_url && 'logo', !c.phone && 'phone', !(c.website || c.google_url || c.instagram_handle || c.facebook_page) && 'a website or social link'].filter(Boolean);

export function Studio({ permit, onClose }) {
  const { contractor, toast, bump, goto, meta } = useApp();
  const initialTrade = permit.trades.includes(contractor.trade) ? contractor.trade : permit.trades[0] || contractor.trade;
  const [format, setFormat] = useState('postcard');
  const [includeProperty, setIncludeProperty] = useState(true);
  const [homes, setHomes] = useState(25);
  const [audience, setAudience] = useState('property');
  const [flipped, setFlipped] = useState(false);
  const [trade, setTrade] = useState(initialTrade);
  const [style, setStyle] = useState(contractor.postcard_style || 'bold');
  const cityName = permit.city_name || meta.city.name;
  const [coupon, setCoupon] = useState(`${cityName.toUpperCase().replace(/[^A-Z]/g, '')}15`);
  const [launch, setLaunch] = useState(null);
  const [result, setResult] = useState(null);
  const [err, setErr] = useState('');

  const price = priceCampaign({ includeProperty, neighbourHomes: homes });
  const co = contractor.company_name;
  const cpn = (coupon.trim() || 'SAVE15').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 16) || 'SAVE15';
  const copy = useMemo(() => mailCopy(permit, trade, co, audience, cityName), [permit, trade, co, audience, cityName]);
  const area = permit.neighbourhood || cityName;
  const hood = /^[A-Z]\d[A-Z]$/.test(area) ? cityName : area;
  const fsa = permit.postal_fsa || NEIGHBOURHOOD_FSA[permit.neighbourhood] || '';
  const gaps = profileGaps(contractor);
  const canLaunch = price.pieces > 0 && !launch;
  const openProfile = () => { onClose(); goto('profile'); };

  const doLaunch = async () => {
    setErr('');
    setLaunch({ stage: 0, labels: STAGES_MAIL });
    try {
      const post = api.post('/api/campaigns', { permitId: permit.id, trade, format, includeProperty, neighbourHomes: homes, couponCode: cpn });
      for (let i = 0; i < STAGES_MAIL.length; i++) { setLaunch({ stage: i, labels: STAGES_MAIL }); await wait(520); }
      const c = await post;
      if (c.checkout_url) { setLaunch({ stage: STAGES_MAIL.length, labels: [...STAGES_MAIL, 'Opening secure Stripe checkout'] }); window.location.href = c.checkout_url; return; }
      setLaunch({ stage: STAGES_MAIL.length, labels: STAGES_MAIL });
      await wait(350);
      setResult(c); setLaunch(null); bump();
    } catch (e) { setLaunch(null); setErr(e.message); toast(e.message, 'err'); }
  };

  if (result) return html`<${Modal} title="Campaign launched" onClose=${onClose}>
    <div class="center-stack">
      <div class="big-check"><${Icon} name="check" size=${32} /></div>
      <h3>${result.address}: campaign #${result.id}</h3>
      <div class="badge-row"><span class="pill pill-amber">${result.mail_status}</span></div>
      <p class="muted">${result.mail_pieces} ${format === 'postcard' ? 'postcards' : 'letters'} queued · ${fmtCents(result.total_cents)} CAD incl. HST.</p>
      <p class="muted">Each piece carries your QR code. Every scan is counted on this campaign in Sent Campaigns, so you can see which mailings get people to look you up.</p>
      <p class="demo-note">Demo mode: nothing was printed. The campaign is saved to your Sent Campaigns log.</p>
      <div class="row-gap"><button class="btn btn-navy" onClick=${() => { onClose(); goto('campaigns'); }}>View Sent Campaigns</button><button class="btn btn-ghost" onClick=${onClose}>Back to feed</button></div>
    </div><//>`;

  const piece = format === 'postcard'
    ? html`<${BrandPostcard} brand=${contractor} style=${style} address=${permit.address} fsa=${fsa} cityName=${cityName} copy=${copy}
        offer=${offerLine(trade, permit.permit_code, cityName)} coupon=${cpn} flipped=${flipped} onFlip=${() => setFlipped(!flipped)} hood=${hood} />`
    : html`<${BrandLetter} brand=${contractor} address=${permit.address} fsa=${fsa} cityName=${cityName} copy=${copy} coupon=${cpn} />`;

  return html`<${Modal} title=${`Send a postcard · ${permit.address}`} onClose=${onClose} wide flush>
    <div class="studio">
      <div class="studio-main">
        <div class="permit-strip"><span class="permit-no">${permit.permit_number}</span><span>${permit.scope}</span></div>
        ${gaps.length ? html`<div class="brand-nudge"><${Icon} name="info" size=${15} /><span>Add your ${gaps.join(', ')} so this postcard looks like your business and the QR code leads somewhere useful.</span><button class="btn btn-ghost btn-sm" onClick=${openProfile}>Edit business profile</button></div>` : null}
        <div class="panel-grid">
          <section class="panel">
            <h4>Who gets it</h4>
            <div class="toggle-row"><div><b>Target Permit Property</b><small>1 home · ${fmtCents(PRICING.propertyCents)} CAD</small></div><${Switch} checked=${includeProperty} onChange=${setIncludeProperty} label="Target permit property" /></div>
            <div class="pill-label">Nearest Neighbour Homes <small>${fmtCents(PRICING.neighbourCents)} CAD / mailer</small></div>
            <div class="pills">${HOMES.map((n) => html`<button class=${`pill-btn ${homes === n ? 'on' : ''}`} onClick=${() => setHomes(n)}>${n === 0 ? 'None' : `+${n} homes`}<small>${n === 0 ? '—' : fmtCents(n * PRICING.neighbourCents)}</small></button>`)}</div>
            <${RadiusDiagram} homes=${homes} street=${permit.street_name} includeProperty=${includeProperty} />
            <p class="muted small">${price.pieces ? `${price.pieces} piece${price.pieces === 1 ? '' : 's'} · ${homes ? `reaches about ${APPROX_M[homes]} m from the permit address along ${permit.street_name}` : 'permit property only'}.` : 'Select at least one home to mail.'}</p>
            <div class="note-ok"><${Icon} name="shield" size=${14} /> Addressed to “Current Resident”. No owner names are ever used or stored.</div>
            <p class="muted small">Want to visit in person too? Print a free door-knock sheet from the feed and drop by on your own schedule.</p>
          </section>
          <section class="panel">
            <div class="panel-title"><h4>Your postcard</h4>
              <div class="seg seg-sm"><button class=${format === 'postcard' ? 'on' : ''} onClick=${() => setFormat('postcard')}>6″×9″ Postcard</button><button class=${format === 'letter' ? 'on' : ''} onClick=${() => setFormat('letter')}>Letter</button></div></div>
            ${format === 'postcard' && html`<div class="flip-ctl">
              <div class="seg seg-sm" role="group" aria-label="Postcard look">${meta.postcardStyles.map((s) => html`<button class=${style === s.key ? 'on' : ''} title=${s.hint} onClick=${() => setStyle(s.key)}>${s.label}</button>`)}</div>
              <button class=${`chip-btn ${!flipped ? 'on' : ''}`} onClick=${() => setFlipped(false)}>Front</button><button class=${`chip-btn ${flipped ? 'on' : ''}`} onClick=${() => setFlipped(true)}>Back</button></div>`}
            ${piece}
            <div class="aud"><span>Preview as</span><div class="seg seg-sm"><button class=${audience === 'property' ? 'on' : ''} onClick=${() => setAudience('property')}>Permit property</button><button class=${audience === 'neighbour' ? 'on' : ''} onClick=${() => setAudience('neighbour')}>Neighbour</button></div></div>
            <div class="custom-row">
              <label>Your service<select value=${trade} onChange=${(e) => setTrade(e.target.value)}>${TRADES.map((t) => html`<option value=${t.key}>${t.label}</option>`)}</select></label>
              <label>Voucher code<input value=${coupon} onInput=${(e) => setCoupon(e.target.value)} maxlength="16" /></label>
            </div>
            <p class="muted small">The QR code opens your own contact page: call, text, website, Google reviews and social links. <button type="button" class="link" onClick=${openProfile}>Edit what it shows</button></p>
          </section>
        </div>
      </div>

      <aside class="studio-summary">
        <h4>Campaign summary</h4>
        <div class="sum-lines">
          ${includeProperty && html`<div><span>Permit property × 1</span><b>${fmtCents(PRICING.propertyCents)}</b></div>`}
          ${homes > 0 && html`<div><span>Neighbour homes × ${homes} @ ${fmtCents(PRICING.neighbourCents)}</span><b>${fmtCents(homes * PRICING.neighbourCents)}</b></div>`}
          <div class="sum-sub"><span>Direct mail · ${format === 'postcard' ? '6″×9″ postcard' : 'letter'} (${price.pieces})</span><b>${fmtCents(price.mail)}</b></div>
          <div class="sum-rule"></div>
          <div><span>HST (13%)</span><b>${fmtCents(price.tax)}</b></div>
          <div class="sum-total"><span>Total (CAD)</span><b>${fmtCents(price.total)}</b></div>
        </div>
        ${err && html`<div class="form-error">${err}</div>`}
        ${launch ? html`<div class="launching"><div class="spinner sm"></div><ul>${launch.labels.map((l, i) => html`<li class=${i < launch.stage ? 'done' : i === launch.stage ? 'now' : ''}><${Icon} name=${i < launch.stage ? 'check' : 'refresh'} size=${13} /> ${l}</li>`)}</ul></div>`
          : html`<button class="btn btn-amber btn-block btn-lg" disabled=${!canLaunch} onClick=${doLaunch}><${Icon} name="send" size=${17} /> ${meta.billing.enabled ? `Pay ${fmtCents(price.total)} & send` : 'Send postcards'}</button>`}
        <p class="demo-note">${meta.billing.enabled
          ? `Secure payment by Stripe${meta.billing.mode === 'test' ? ' (test mode: use card 4242 4242 4242 4242, any future date and CVC)' : ''}.`
          : 'Demo mode: no card is charged and nothing is mailed.'}</p>
      </aside>
    </div><//>`;
}
