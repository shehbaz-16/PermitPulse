// Branded postcard + letter, built from the contractor's business profile (logo, colour, photo, links).
// Used by the outreach studio and the live preview on the Business Profile page.
import { html, Icon, QR, initials, postcardHeadline, tradeLabel } from '/lib.js';

const DEFAULT_BRAND = '#1F3A5F';
export const brandColor = (b) => (/^#[0-9a-f]{6}$/i.test(b?.brand_color || '') ? b.brand_color : DEFAULT_BRAND);

/** Dark text on light brand colours, white text on dark ones. */
export function inkOn(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.45 ? '#1E2A3A' : '#FFFFFF';
}

export const qrUrl = (brand, coupon, track = 'preview') =>
  `${location.origin}${brand?.contact_path || '/c/preview'}?code=${encodeURIComponent(coupon)}&t=${track}`;

const host = (u) => String(u || '').replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');

function LogoMark({ brand, size = 'md' }) {
  return brand.logo_url
    ? html`<img class=${`pc-logo pc-logo-${size}`} src=${brand.logo_url} alt="" />`
    : html`<span class=${`pc-logo pc-logo-${size} pc-mono`}>${initials(brand.company_name)}</span>`;
}

function ContactLine({ brand }) {
  const bits = [brand.phone, host(brand.website), brand.instagram_handle && `@${brand.instagram_handle}`].filter(Boolean);
  return bits.length ? html`<div class="pc-contact">${bits.map((b) => html`<span>${b}</span>`)}</div>` : null;
}

/** A warm illustrated home scene, tinted with the brand colour (used when there is no project photo). */
export function HomeScene({ color }) {
  const id = `hs${color.slice(1)}`;
  return html`<svg class="pc-scene" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs>
      <linearGradient id=${`${id}sky`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FDE7C7" /><stop offset=".55" stop-color="#F9D3A5" /><stop offset="1" stop-color="#F3B98A" /></linearGradient>
      <linearGradient id=${`${id}hill`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color=${color} stop-opacity=".55" /><stop offset="1" stop-color=${color} stop-opacity=".9" /></linearGradient>
    </defs>
    <rect width="400" height="300" fill=${`url(#${id}sky)`} />
    <circle cx="318" cy="78" r="34" fill="#FFF4DD" opacity=".95" />
    <path d="M0 196 Q90 150 190 182 T400 168 V300 H0z" fill=${`url(#${id}hill)`} opacity=".55" />
    <path d="M0 222 Q120 196 230 214 T400 206 V300 H0z" fill="#7FB37A" />
    <g transform="translate(118 108)">
      <path d="M-8 72 L82 8 L172 72z" fill="#3B3F4A" />
      <rect x="6" y="66" width="152" height="96" rx="3" fill="#FFFDF8" />
      <rect x="110" y="20" width="18" height="34" fill="#3B3F4A" />
      <rect x="22" y="84" width="34" height="30" rx="2" fill="#FFD27A" /><path d="M39 84v30M22 99h34" stroke="#FFFDF8" stroke-width="3" />
      <rect x="108" y="84" width="34" height="30" rx="2" fill="#FFD27A" /><path d="M125 84v30M108 99h34" stroke="#FFFDF8" stroke-width="3" />
      <rect x="68" y="110" width="28" height="52" rx="3" fill=${color} /><circle cx="90" cy="138" r="2.4" fill="#FFFDF8" />
      <rect x="62" y="160" width="40" height="6" rx="2" fill="#D9D2C5" />
    </g>
    <g fill="#5E8F58"><circle cx="64" cy="196" r="30" /><circle cx="44" cy="214" r="22" /><circle cx="350" cy="206" r="26" /></g>
    <rect x="61" y="214" width="6" height="34" fill="#6B4F3A" /><rect x="347" y="222" width="6" height="30" fill="#6B4F3A" />
    <g fill="#FFFDF8" opacity=".95">${Array.from({ length: 21 }, (_, i) => html`<rect x=${6 + i * 19} y="250" width="9" height="34" rx="2" />`)}<rect x="0" y="258" width="400" height="5" /><rect x="0" y="272" width="400" height="5" /></g>
    <path d="M150 300 Q190 268 205 270 L232 300z" fill="#E9DFCF" />
  </svg>`;
}

/** "15% off + free on-site quote" → big "15%", "OFF", small "free on-site quote". */
function sealParts(offer) {
  const m = /(\d{1,3})\s*%\s*off/i.exec(offer || '');
  if (m) return { big: `${m[1]}%`, mid: 'OFF', small: offer.replace(m[0], '').replace(/^[\s+&,·-]+|[\s+&,·-]+$/g, '') || 'your project' };
  const free = /free/i.test(offer || '');
  return { big: free ? 'FREE' : 'SAVE', mid: free ? 'QUOTE' : 'TODAY', small: offer || 'Free on-site quote' };
}

const PhoneIcon = () => html`<svg viewBox="0 0 24 24" class="pc-ico" aria-hidden="true"><path fill="currentColor" d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1A17 17 0 0 1 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1z"/></svg>`;

export function BrandPostcard({ brand, style, address, fsa, cityName, copy, trade, code, coupon, flipped, onFlip, hood, track }) {
  const color = brandColor(brand);
  const ink = inkOn(color);
  const look = style || brand.postcard_style || 'bold';
  const head = postcardHeadline(trade || brand.trade, code);
  const offerText = brand.offer_text || '15% off + free on-site quote';
  const seal = sealParts(offerText);
  const media = brand.photo_url ? html`<img class="pc-photo" src=${brand.photo_url} alt="" />` : html`<${HomeScene} color=${color} />`;
  const reach = brand.phone || host(brand.website) || 'Scan the back to get in touch';
  const points = [`Free on-site quote, no obligation`, `${tradeLabel(trade || brand.trade)} for ${hood} homes`, `Mention code ${coupon} to save`];
  return html`<div class="pc-stage" style=${{ '--brand': color, '--brand-ink': ink }}>
    <div class=${`pc ${flipped ? 'flipped' : ''}`} onClick=${onFlip} role="button" tabindex="0" aria-label="Flip postcard" onKeyDown=${(e) => (e.key === 'Enter' || e.key === ' ') && onFlip()}>
      <div class=${`pc-face pc-front pcv-${look}`}>
        <div class="pcf-media">${media}</div>
        <div class="pcf-body">
          <div class="pcf-brand"><${LogoMark} brand=${brand} size="sm" /><span>${brand.company_name}</span></div>
          <div class="pcf-eyebrow">For ${hood} homeowners</div>
          <h3 class="pcf-title">${head.title}</h3>
          <p class="pcf-sub">${head.sub}</p>
          <div class="pcf-cta">${brand.phone ? html`<${PhoneIcon} />` : null}<b>${reach}</b></div>
        </div>
        <div class="pcf-seal"><b>${seal.big}</b><span>${seal.mid}</span><small>${seal.small}</small></div>
      </div>
      <div class="pc-face pc-back">
        <div class="pc-back-left">
          <div class="pc-brand-row"><${LogoMark} brand=${brand} size="sm" /><div><div class="pc-brand">${brand.company_name}</div>${brand.tagline ? html`<small>${brand.tagline}</small>` : ''}</div></div>
          <ul class="pcb-points">${points.map((p) => html`<li>${p}</li>`)}</ul>
          <div class="pcb-qr"><${QR} text=${qrUrl(brand, coupon, track)} size=${70} />
            <div><small>SCAN ME</small><b>${offerText}</b><span>Photos of our work${brand.google_url ? ', Google reviews' : ''} and a quick way to reach us. Code <u>${coupon}</u></span></div></div>
          ${brand.phone ? html`<div class="pcb-phone"><${PhoneIcon} /> ${brand.phone}</div>` : null}
          <${ContactLine} brand=${{ ...brand, phone: null }} />
        </div>
        <div class="pc-back-right">
          <div class="pc-indicia">POSTAGE PAID<br/>PORT PAYÉ<br/>CANADA</div>
          <div class="pc-address"><b>CURRENT RESIDENT</b><br/>${address}<br/>${cityName.toUpperCase()} ON ${fsa} ···<small>Postal code completed from Canada Post address data at print</small></div>
        </div>
      </div>
    </div></div>`;
}

export function BrandLetter({ brand, address, fsa, cityName, copy, coupon, track }) {
  const color = brandColor(brand);
  return html`<div class="letter-stage" style=${{ '--brand': color, '--brand-ink': inkOn(color) }}>
    <div class="envelope"><div class="env-return">${brand.company_name}<br/>${cityName}, ON</div><div class="env-window"><b>CURRENT RESIDENT</b><br/>${address}<br/>${cityName.toUpperCase()} ON ${fsa} ···</div></div>
    <div class="paper">
      <div class="letterhead"><${LogoMark} brand=${brand} /><div><b>${brand.company_name}</b><span>${brand.tagline || `Licensed · Insured · Serving ${cityName} homeowners`}</span></div></div>
      <p class="lh-date">${new Date().toLocaleDateString('en-CA', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'America/Toronto' })}</p>
      <p><b>Dear Homeowner at ${address},</b></p>
      ${copy.letter.map((t) => html`<p>${t}</p>`)}
      <p>Sincerely,<br/><b>The ${brand.company_name} Team</b>${brand.phone ? html`<br/>${brand.phone}` : ''}${brand.website ? html` · ${host(brand.website)}` : ''}</p>
      <div class="voucher"><div class="cut"><${Icon} name="send" size=${13} /> tear here</div>
        <div class="voucher-body"><div><small>HOMEOWNER VOUCHER</small><b>${brand.offer_text || '15% off + free on-site quote'}</b><span>Code <u>${coupon}</u> · scan to call, text or see our reviews</span></div><${QR} text=${qrUrl(brand, coupon, track)} size=${58} /></div></div>
    </div></div>`;
}
