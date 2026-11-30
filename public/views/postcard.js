// Branded postcard + letter, built from the contractor's business profile (logo, colour, photo, links).
// Used by the outreach studio and the live preview on the Business Profile page.
import { html, Icon, QR, HouseArt, initials } from '/lib.js';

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

export function BrandPostcard({ brand, style, address, fsa, cityName, copy, offer, coupon, flipped, onFlip, hood, track }) {
  const color = brandColor(brand);
  const ink = inkOn(color);
  const look = style || brand.postcard_style || 'bold';
  const art = brand.photo_url ? html`<img class="pc-photo" src=${brand.photo_url} alt="" />` : html`<${HouseArt} accent=${color} />`;
  const offerText = brand.offer_text || '15% off + free on-site quote';
  return html`<div class="pc-stage" style=${{ '--brand': color, '--brand-ink': ink }}>
    <div class=${`pc ${flipped ? 'flipped' : ''}`} onClick=${onFlip} role="button" tabindex="0" aria-label="Flip postcard" onKeyDown=${(e) => (e.key === 'Enter' || e.key === ' ') && onFlip()}>
      <div class=${`pc-face pc-front pcs-${look}`}>
        ${look === 'photo' ? html`<div class="pc-bg">${art}</div>` : html`<div class="pc-art">${art}</div>`}
        <div class="pc-copy">
          <${LogoMark} brand=${brand} />
          <div class="pc-eyebrow">${hood} homeowners</div>
          <h3>${copy.headline}</h3>
          <p>${offer || copy.sub}</p>
          <div class="pc-offer-ribbon"><b>${offerText}</b><span>code ${coupon}</span></div>
        </div>
        <div class="pc-foot"><b>${brand.company_name}</b>${brand.phone ? html` · ${brand.phone}` : ''}${brand.website ? html` · ${host(brand.website)}` : ''}</div>
      </div>
      <div class="pc-face pc-back">
        <div class="pc-back-left">
          <div class="pc-brand-row"><${LogoMark} brand=${brand} size="sm" /><div><div class="pc-brand">${brand.company_name}</div>${brand.tagline ? html`<small>${brand.tagline}</small>` : ''}</div></div>
          <p>${copy.body}</p>
          <${ContactLine} brand=${brand} />
          <div class="pc-offer"><div><small>SCAN TO CONTACT US</small><b>${offerText}</b><span>Code <u>${coupon}</u>${brand.google_url ? ' · see our Google reviews' : ''}</span></div><${QR} text=${qrUrl(brand, coupon, track)} size=${62} /></div>
          <small class="pc-scan">Scan to call, text, visit our website${brand.instagram_handle || brand.facebook_page ? ' or follow us' : ''}</small>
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
