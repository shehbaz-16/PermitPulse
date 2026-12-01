import { html, useState, useApp, api, Icon, TRADES, offerLine, mailCopy } from '/lib.js';
import { BrandPostcard } from '/views/postcard.js';
import { MarketingHelpCard } from '/views/marketing.js';

/** Resize an image file in the browser and return a data: URL small enough to store. */
function shrink(file, maxSide, type, quality) {
  return new Promise((resolve, reject) => {
    if (!/^image\/(png|jpeg|webp|gif|bmp)$/.test(file.type)) { reject(new Error('Please choose a PNG, JPG or WebP image')); return; }
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, maxSide / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(img.width * k)); c.height = Math.max(1, Math.round(img.height * k));
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(img.src);
      resolve({ url: c.toDataURL(type, quality), canvas: c });
    };
    img.onerror = () => reject(new Error('That image could not be read'));
    img.src = URL.createObjectURL(file);
  });
}

/** Most common strong colour in a logo (ignores white, black, grey and transparent pixels). */
function logoColour(canvas) {
  const { data } = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);
  const buckets = new Map();
  for (let i = 0; i < data.length; i += 16) {
    const [r, g, b, a] = [data[i], data[i + 1], data[i + 2], data[i + 3]];
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    if (a < 200 || max - min < 40 || max > 245 || max < 30) continue;
    const key = `${r >> 4},${g >> 4},${b >> 4}`;
    const cur = buckets.get(key) || { n: 0, r: 0, g: 0, b: 0 };
    buckets.set(key, { n: cur.n + 1, r: cur.r + r, g: cur.g + g, b: cur.b + b });
  }
  const top = [...buckets.values()].sort((x, y) => y.n - x.n)[0];
  if (!top) return null;
  return `#${[top.r, top.g, top.b].map((v) => Math.round(v / top.n).toString(16).padStart(2, '0')).join('')}`.toUpperCase();
}

const SAMPLE = { address: '178 Main St', street_name: 'Main St', permit_number: '26-114892 PE', permit_code: 'PE', neighbourhood: 'Unionville' };

export function ProfileView() {
  const { meta, toast, reloadMeta } = useApp();
  const c = meta.contractor;
  const [f, setF] = useState({
    company_name: c.company_name, trade: c.trade, tagline: c.tagline || '', offer_text: c.offer_text || '', phone: c.phone || '', email: c.email || '',
    website: c.website || '', google_url: c.google_url || '', facebook_page: c.facebook_page || '', instagram_handle: c.instagram_handle ? `@${c.instagram_handle}` : '',
    tiktok_handle: c.tiktok_handle ? `@${c.tiktok_handle}` : '', brand_color: c.brand_color || '#1F3A5F', postcard_style: c.postcard_style || 'bold',
  });
  const [logo, setLogo] = useState({ url: c.logo_url, data: undefined });
  const [photo, setPhoto] = useState({ url: c.photo_url, data: undefined });
  const [suggested, setSuggested] = useState(null);
  const [flipped, setFlipped] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const pickLogo = async (e) => {
    const file = e.target.files?.[0]; if (!file) return;
    try {
      const { url, canvas } = await shrink(file, 360, 'image/png');
      const small = url.length > 380000 ? (await shrink(file, 360, 'image/webp', 0.9)).url : url;
      setLogo({ url: small, data: small });
      const col = logoColour(canvas);
      if (col) { setSuggested(col); setF((x) => ({ ...x, brand_color: col })); }
    } catch (x) { toast(x.message, 'err'); }
  };
  const pickPhoto = async (e) => {
    const file = e.target.files?.[0]; if (!file) return;
    try { const { url } = await shrink(file, 1400, 'image/jpeg', 0.8); setPhoto({ url, data: url }); setF((x) => ({ ...x, postcard_style: 'photo' })); }
    catch (x) { toast(x.message, 'err'); }
  };

  const save = async (e) => {
    e.preventDefault();
    setBusy(true); setErr('');
    try {
      await api.put('/api/contractor', { ...f, ...(logo.data !== undefined ? { logo_data: logo.data } : {}), ...(photo.data !== undefined ? { photo_data: photo.data } : {}) });
      await reloadMeta();
      setLogo((l) => ({ ...l, data: undefined })); setPhoto((p) => ({ ...p, data: undefined }));
      toast('Business profile saved. Every postcard now uses it.');
    } catch (x) { setErr(x.message); }
    setBusy(false);
  };

  const brand = { ...c, ...f, instagram_handle: f.instagram_handle.replace(/^@/, ''), logo_url: logo.url, photo_url: photo.url };
  const copy = mailCopy(SAMPLE, f.trade, f.company_name || 'Your company', 'property', meta.city.name);
  const contactUrl = c.contact_path ? `${location.origin}${c.contact_path}` : null;

  return html`<div class="view">
    <div class="view-head"><div><h1>Business profile</h1><p class="muted">Your logo, colours and links go on every postcard and letter, and on the page homeowners see when they scan your QR code.</p></div></div>
    <form class="profile-grid" onSubmit=${save}>
      <div class="card form-stack">
        <h3>Your business</h3>
        <label>Company name<input value=${f.company_name} onInput=${set('company_name')} maxlength="80" required /></label>
        <label>Main service<select value=${f.trade} onChange=${set('trade')}>${TRADES.map((t) => html`<option value=${t.key}>${t.label}</option>`)}</select></label>
        <label>Tagline <small>one line under your name</small><input value=${f.tagline} onInput=${set('tagline')} maxlength="90" placeholder="Custom fences, gates and interlock since 2009" /></label>
        <label>Your offer <small>printed big on the card</small><input value=${f.offer_text} onInput=${set('offer_text')} maxlength="60" placeholder="15% off + free on-site quote" /></label>

        <h3>How homeowners reach you</h3>
        <div class="two-col">
          <label>Phone<input value=${f.phone} onInput=${set('phone')} placeholder="(905) 555-0142" /></label>
          <label>Email<input type="email" value=${f.email} onInput=${set('email')} placeholder="quotes@yourcompany.ca" /></label>
        </div>
        <label>Website<input value=${f.website} onInput=${set('website')} placeholder="yourcompany.ca" /></label>
        <label>Google Business Profile link <small>Google Maps → your business → Share → Copy link</small><input value=${f.google_url} onInput=${set('google_url')} placeholder="https://maps.app.goo.gl/…" /></label>
        <div class="two-col">
          <label>Facebook Page<input value=${f.facebook_page} onInput=${set('facebook_page')} placeholder="facebook.com/yourcompany" /></label>
          <label>Instagram<input value=${f.instagram_handle} onInput=${set('instagram_handle')} placeholder="@yourcompany" /></label>
        </div>
        <label>TikTok <small>optional</small><input value=${f.tiktok_handle} onInput=${set('tiktok_handle')} placeholder="@yourcompany" /></label>

        <h3>Your look</h3>
        <div class="upload-row">
          <div class="upload-box">${logo.url ? html`<img src=${logo.url} alt="Logo" />` : html`<span>No logo yet</span>`}</div>
          <div><label class="btn btn-ghost btn-sm file-btn"><${Icon} name="edit" size=${14} /> ${logo.url ? 'Change logo' : 'Upload logo'}<input type="file" accept="image/png,image/jpeg,image/webp" onChange=${pickLogo} /></label>
            ${logo.url ? html`<button type="button" class="link" onClick=${() => setLogo({ url: null, data: null })}>Remove</button>` : null}
            <p class="muted small">PNG with a transparent background looks best. We pick your brand colour from it.</p></div>
        </div>
        <label>Brand colour<div class="color-row"><input type="color" value=${f.brand_color} onInput=${set('brand_color')} /><code>${f.brand_color}</code>${suggested && suggested !== f.brand_color ? html`<button type="button" class="link" onClick=${() => setF({ ...f, brand_color: suggested })}>Use logo colour</button>` : null}</div></label>
        <div class="upload-row">
          <div class="upload-box photo">${photo.url ? html`<img src=${photo.url} alt="Project photo" />` : html`<span>No photo yet</span>`}</div>
          <div><label class="btn btn-ghost btn-sm file-btn"><${Icon} name="edit" size=${14} /> ${photo.url ? 'Change photo' : 'Upload a project photo'}<input type="file" accept="image/png,image/jpeg,image/webp" onChange=${pickPhoto} /></label>
            ${photo.url ? html`<button type="button" class="link" onClick=${() => setPhoto({ url: null, data: null })}>Remove</button>` : null}
            <p class="muted small">Your best finished job: a fence, deck, basement or backyard. It fills the front of the "Project photo" postcard.</p></div>
        </div>
        <div class="pill-label">Postcard look</div>
        <div class="style-pick">${meta.postcardStyles.map((s) => html`<button type="button" class=${`style-opt ${f.postcard_style === s.key ? 'on' : ''}`} onClick=${() => setF({ ...f, postcard_style: s.key })}><b>${s.label}</b><small>${s.hint}</small></button>`)}</div>
        ${err && html`<div class="form-error">${err}</div>`}
        <button class="btn btn-navy" disabled=${busy}>${busy ? 'Saving…' : 'Save business profile'}</button>
      </div>

      <div class="profile-side">
        <div class="card">
          <div class="panel-title"><h3>Live postcard preview</h3><div class="seg seg-sm"><button type="button" class=${!flipped ? 'on' : ''} onClick=${() => setFlipped(false)}>Front</button><button type="button" class=${flipped ? 'on' : ''} onClick=${() => setFlipped(true)}>Back</button></div></div>
          <${BrandPostcard} brand=${brand} style=${f.postcard_style} address=${SAMPLE.address} fsa="L3R" cityName=${meta.city.name} copy=${copy}
            offer=${offerLine(f.trade, 'PE', meta.city.name)} coupon="SAVE15" flipped=${flipped} onFlip=${() => setFlipped(!flipped)} hood="Unionville" />
          <p class="muted small" style="margin-top:12px">Sample permit. Real postcards use each permit's address and your chosen service.</p>
        </div>
        <div class="card">
          <h3>Your QR contact page</h3>
          <p class="muted small">Every postcard's QR code opens this page: big buttons to call, text, email, visit your website, read your Google reviews or follow you. Scans are counted per mailing in Sent Campaigns.</p>
          ${contactUrl ? html`<a class="btn btn-ghost btn-sm" href=${`${contactUrl}?t=preview`} target="_blank" rel="noopener"><${Icon} name="send" size=${14} /> Open my contact page</a><p class="muted small"><code>${contactUrl}</code></p>` : html`<p class="muted small">Save your profile to create it.</p>`}
        </div>
        <${MarketingHelpCard} />
      </div>
    </form>
  </div>`;
}
