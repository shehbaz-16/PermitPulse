// Shared (server + browser) permit → trade → outreach-copy mapping. Pure ES module, no Node imports.
// Served to the browser at /shared/mapping.js so the UI and the alert generator use identical logic.

export const TRADES = [
  { key: 'fencing',        label: 'Fencing & Enclosures',       short: 'Fencing' },
  { key: 'landscaping',    label: 'Landscaping & Interlock',    short: 'Landscaping' },
  { key: 'waterproofing',  label: 'Waterproofing & Foundation', short: 'Waterproofing' },
  { key: 'windows',        label: 'Windows & Blinds',           short: 'Windows' },
  { key: 'decks',          label: 'Decks, Porches & Pergolas',  short: 'Decks' },
  { key: 'roofing',        label: 'Roofing & Eavestroughs',     short: 'Roofing' },
  { key: 'reno',           label: 'Basement & Interior Reno',   short: 'Reno' },
  { key: 'general',        label: 'Additions & General Contracting', short: 'General' },
  { key: 'hvac',           label: 'HVAC (Heating & Cooling)',   short: 'HVAC' },
  { key: 'electrical',     label: 'Electrical',                 short: 'Electrical' },
  { key: 'plumbing',       label: 'Plumbing & Drains',          short: 'Plumbing' },
  { key: 'pest',           label: 'Pest Control',               short: 'Pest' },
  { key: 'tree',           label: 'Tree Services',              short: 'Tree' },
  { key: 'bins',           label: 'Bin Rentals & Junk Removal', short: 'Bins' },
  { key: 'painting',       label: 'Painting',                   short: 'Painting' },
  { key: 'flooring',       label: 'Flooring',                   short: 'Flooring' },
  { key: 'drywall',        label: 'Drywall & Insulation',       short: 'Drywall' },
  { key: 'kitchen',        label: 'Kitchens, Baths & Cabinetry', short: 'Kitchen & Bath' },
  { key: 'concrete',       label: 'Concrete & Masonry',         short: 'Concrete' },
  { key: 'siding',         label: 'Siding, Stucco & Exterior',  short: 'Siding' },
  { key: 'garage',         label: 'Garage Doors',               short: 'Garage' },
  { key: 'solar',          label: 'Solar & Energy Upgrades',    short: 'Solar' },
  { key: 'security',       label: 'Security & Smart Home',      short: 'Security' },
  { key: 'pool',           label: 'Pool Service & Maintenance', short: 'Pool' },
  { key: 'cleaning',       label: 'Post-Construction Cleaning', short: 'Cleaning' },
  { key: 'moving',         label: 'Movers & Storage',           short: 'Movers' },
];

export const CODES = [
  { code: 'PE',   label: 'PE — Pool Enclosure' },
  { code: 'HPRP', label: 'HP/RP — New Home / Infill' },
  { code: 'AL',   label: 'AL — Alteration / Addition / Basement Suite' },
  { code: 'PP',   label: 'PP — Plumbing / Backwater Valve' },
  { code: 'HV',   label: 'HV — HVAC / Mechanical' },
  { code: 'TP',   label: 'TP — Tree Permit (Open Data)' },
  { code: 'DA',   label: 'DA — Development Application' },
];

// Permit stages, earliest first. Markham and Vaughan publish permits once issued; Toronto also publishes earlier stages.
export const PRE_ISSUE_STATUSES = ['Under Review', 'Issuance Pending', 'On Hold'];
export const PERMIT_STATUSES = [
  { value: 'preissue', label: 'Not yet issued (earliest leads)' },
  { value: 'Under Review', label: 'Filed, under review' },
  { value: 'Issuance Pending', label: 'Approved, issuing soon' },
  { value: 'On Hold', label: 'Application on hold' },
  { value: 'Issued', label: 'Issued, work starting' },
  { value: 'Completed', label: 'Completed' },
  { value: 'Expired', label: 'Expired' },
  { value: 'Cancelled', label: 'Cancelled' },
];

export const LEAD_STATUSES = [
  { key: 'new',          label: 'New' },
  { key: 'contacted',    label: 'Contacted' },
  { key: 'quoted',       label: 'Quoted' },
  { key: 'won_archived', label: 'Won / Archived' },
];

export const tradeLabel = (key) => TRADES.find((t) => t.key === key)?.label || key;
export const tradeShort = (key) => TRADES.find((t) => t.key === key)?.short || key;

// permit code → downstream trades (ordered by strength of fit)
export const TRADES_BY_CODE = {
  PE: ['fencing', 'landscaping', 'decks', 'electrical', 'plumbing', 'concrete', 'pool', 'bins'],
  HP: ['landscaping', 'fencing', 'windows', 'hvac', 'electrical', 'garage', 'security', 'moving', 'cleaning', 'solar', 'pest'],
  RP: ['bins', 'landscaping', 'fencing', 'windows', 'hvac', 'electrical', 'concrete', 'siding', 'garage', 'cleaning', 'pest'],
  AL: ['reno', 'general', 'hvac', 'electrical', 'plumbing', 'drywall', 'painting', 'flooring', 'kitchen', 'windows', 'waterproofing', 'bins', 'cleaning'],
  // A plumbing or mechanical permit is usually pulled by the plumber / HVAC company itself, so those trades are left out.
  PP: ['waterproofing', 'landscaping', 'concrete', 'drywall'],
  HV: ['electrical', 'solar'],
  TP: ['tree', 'landscaping', 'bins'],
  DA: ['landscaping', 'electrical', 'hvac', 'bins', 'cleaning', 'security', 'concrete'],
};

// Refines the code-based mapping with what the scope text actually says (e.g. a roof permit → roofing first).
const TEXT_TRADES = [
  [/\broof|shingle|eavestrough|soffit|fascia/i, 'roofing'],
  [/\bdeck\b|porch|pergola|gazebo|cabana|balcony/i, 'decks'],
  [/\bfence|gate\b|enclosure/i, 'fencing'],
  [/interlock|driveway|walkway|landscap|retaining wall|patio/i, 'landscaping'],
  [/\bwindows?\b|\bdoors?\b|glazing|skylight/i, 'windows'],
  [/furnace|hvac|heat pump|air.?condition|\bduct|boiler|heating|cooling/i, 'hvac'],
  [/electric|\bpanel\b|ev.?charg|solar|wiring|generator/i, 'electrical'],
  [/plumb|water heater|backwater|sewer|drain|water service|water line|fixture/i, 'plumbing'],
  [/waterproof|weeping|foundation|underpin|walkout|sump/i, 'waterproofing'],
  [/\btree|stump/i, 'tree'],
  [/basement|second unit|secondary suite|in-?law|accessory dwelling|renovat|interior/i, 'reno'],
  [/addition|storey|story|rebuild|infill|new (dwelling|house|home)|garage/i, 'general'],
  [/basement|second unit|secondary suite|accessory dwelling|new (dwelling|house|home)/i, 'pest'],
  [/demoli|tear.?down|gut(ted|ting)?\b|remove existing/i, 'bins'],
  [/\bpaint/i, 'painting'],
  [/flooring|hardwood|laminate|\btil(e|es|ing)\b/i, 'flooring'],
  [/drywall|insulat|spray foam/i, 'drywall'],
  [/kitchen|bathroom|washroom|cabinet|vanit/i, 'kitchen'],
  [/concrete|masonry|\bbrick|\bstone\b|footing|retaining wall/i, 'concrete'],
  [/siding|stucco|cladding|eifs|exterior finish/i, 'siding'],
  [/garage/i, 'garage'],
  [/solar|heat pump|ev.?charg|battery storage/i, 'solar'],
  [/alarm|security|camera|smart home/i, 'security'],
  [/\bpool|hot tub|\bspa\b/i, 'pool'],
];
// Basement apartments, second units, garden/laneway suites. Plain alternation only: the same string is used as a JS
// RegExp and as a Postgres `~*` pattern, so no \b, lookarounds or other JS-only syntax.
export const SECOND_UNIT_PATTERN = 'second(ary)? (dwelling )?(unit|suite)|accessory (apartment|dwelling)|additional (residential )?(dwelling )?unit|basement (apartment|unit|suite)|garden suite|laneway (suite|house|home)|coach house|two[ -]?(dwelling|family)?[ -]?units?|change of use to (a )?two|2nd (dwelling )?unit|in-?law (suite|apartment)';
export const SECOND_UNIT_RE = new RegExp(SECOND_UNIT_PATTERN, 'i');
export const LEGALIZE_RE = /legali[sz]|as-?built|w\/o permit|without (a )?permit/i;

// Second units force new heating, wiring and plumbing, and owners often hire each trade directly.
const SECOND_UNIT_TRADES = ['plumbing', 'electrical', 'hvac', 'drywall', 'windows', 'flooring', 'painting', 'kitchen', 'reno', 'waterproofing', 'bins', 'cleaning', 'pest'];
const NEW_HOME_RE = /new (single|detached|semi|dwelling|house|home)/i;
// Toronto files "Plumbing" / "HVAC" companion permits alongside a building permit; those describe the whole project.
const isCompanion = (code, text) => (code === 'PP' || code === 'HV') && (SECOND_UNIT_RE.test(text) || NEW_HOME_RE.test(text) || /addition|construct(ion)? of/i.test(text));

export function tradesFor(code, text = '') {
  if (code === 'DA') return TRADES_BY_CODE.DA; // commercial / early-stage: keep the generic set
  const companion = isCompanion(code, text);
  const su = SECOND_UNIT_RE.test(text);
  const base = companion ? (su ? SECOND_UNIT_TRADES : TRADES_BY_CODE.AL) : su ? [...SECOND_UNIT_TRADES, ...(TRADES_BY_CODE[code] || [])] : (TRADES_BY_CODE[code] || []);
  const open = companion || ['AL', 'PE', 'HP', 'RP'].includes(code);
  const hit = TEXT_TRADES.filter(([re]) => re.test(text)).map(([, k]) => k)
    .filter((k) => base.includes(k) || (open && !(k === 'reno' && code !== 'AL' && !companion)));
  // text-matched trades lead (most specific), then the code defaults
  return [...new Set([...hit, ...base])].slice(0, 14);
}

// How likely the homeowner is still choosing this trade themselves, rather than it being inside a main contract.
export const ODDS = {
  separate: { label: 'Usually hired separately', rank: 0 },
  depends: { label: 'Owner may be hiring directly', rank: 1 },
  gc: { label: "Usually in the main contractor's job", rank: 2 },
};
const ALWAYS_SEPARATE = new Set(['security', 'moving', 'cleaning', 'solar', 'pest', 'pool']);
const OUTDOOR = new Set(['fencing', 'landscaping', 'decks']);

function primaryTrade(code, text, companion) {
  if (code === 'TP') return 'tree';
  if (code === 'HV' && !companion) return 'hvac';
  if (code === 'PP' && !companion) return 'plumbing';
  if (/re-?roof|roof replacement|shingl/i.test(text)) return 'roofing';
  if (/\bfence\b/i.test(text) && code !== 'PE') return 'fencing';
  if (code !== 'PE' && /\bdeck\b|porch|pergola/i.test(text) && !/addition|basement/i.test(text)) return 'decks';
  return null;
}

/** { key, label, reason } for one permit and one trade. Rule-based: permits rarely say who is running the job. */
export function hireOdds(p, trade) {
  const code = p.permit_code;
  const text = `${p.permit_type || ''} ${p.category || ''} ${p.scope || ''}`;
  const companion = isCompanion(code, text);
  const out = (key, reason) => ({ key, label: ODDS[key].label, reason });
  if (primaryTrade(code, text, companion) === trade) return out('gc', 'This permit is for this exact work, so the owner most likely already has a contractor for it.');
  if (ALWAYS_SEPARATE.has(trade)) return out('separate', 'Main contractors rarely include this. Owners hire it themselves, usually near the end of the project.');
  if (OUTDOOR.has(trade)) return out('separate', 'Outdoor work is usually a separate contract from the building work, often bought after construction.');
  if (code === 'DA') return out('gc', "Commercial or development project: the developer's contractor usually buys this.");
  if (code === 'HP' || code === 'RP' || NEW_HOME_RE.test(text)) {
    if (trade === 'windows') return out('separate', 'Builders rarely supply blinds and window coverings; new owners buy them after moving in.');
    return out('gc', 'New homes are built by a builder with their own trades. Best for upgrades after move-in.');
  }
  if (code === 'PE') {
    if (trade === 'electrical' || trade === 'plumbing') return out('separate', 'Pool builders usually leave the wiring, bonding and the gas line to the heater to separate licensed trades.');
    return out('depends', 'Some pool companies include this, many do not. Worth asking.');
  }
  if (code === 'HV' && !companion) {
    if (trade === 'electrical') return out('separate', 'A new heat pump or AC often needs a panel upgrade from a separate electrician.');
    return out('depends', 'Add-on work after a mechanical upgrade. Owners usually choose this themselves.');
  }
  if (code === 'PP' && !companion) {
    if (trade === 'waterproofing') return out('separate', 'Drain or backwater work means water has been a problem. Waterproofing is a separate job.');
    return out('depends', 'Follow-on work after plumbing or drainage. Owners usually choose this themselves.');
  }
  if (SECOND_UNIT_RE.test(text)) return out('depends', 'Many GTA owners manage basement apartment and garden suite projects themselves and hire each trade directly. Others use one contractor.');
  if (/addition|storey|story|rebuild|underpin|structural/i.test(text)) return out('gc', 'Additions and structural work usually run through one main contractor who brings their own trades.');
  return out('depends', 'Smaller renovations: owners often hire trades directly instead of using one contractor.');
}

export const PROJECT_NOUN = {
  PE: 'Backyard Project', HP: 'New Home', RP: 'New Home Build', AL: 'Home Renovation',
  PP: 'Home Upgrade', HV: 'Comfort Upgrade', TP: 'Property Project', DA: 'Development Project',
};

const WHY = {
  PE: {
    default: 'Homeowner is legally required to install a compliant perimeter fence before filling the pool—prime opportunity for fencing, patio interlock, and privacy landscaping.',
    decks: 'Pool decking, a surrounding deck or a pergola is almost always part of a pool project, and it is bought before the yard is finished.',
    electrical: 'Pools need bonding, GFCI protection and pump and lighting circuits by a licensed electrician. Pool builders usually leave this to a separate electrician.',
    plumbing: 'A pool heater needs a gas line, and many pools need a water line or drain. Pool builders usually leave this to a licensed plumber or gas fitter.',
    landscaping: 'A new pool means a bare, torn-up backyard. Decking, interlock surrounds, planting and privacy screening are all still undecided—get in before the pool crew leaves.',
    fencing: 'The pool cannot be filled until a compliant enclosure is in place. This homeowner has a hard deadline and needs a fence quote now.',
  },
  HP: {
    hvac: 'New builds often ship with basic builder-grade systems. Upgrades, air quality and add-on cooling are common first-year purchases.',
    electrical: 'New homeowners add EV chargers, pot lights, smart panels and backyard power soon after moving in.',
    pest: 'New builds and turned earth attract rodents and ants. Early preventative service is an easy first sale.',
    default: 'Brand-new build: the lot needs grading finish, sod or interlock, fencing, window coverings and mechanical service. Buyers decide fast once they move in.',
    landscaping: 'New-build lots arrive as bare dirt. Driveway, walkways, sod and backyard design are typically bought within months of occupancy.',
  },
  RP: {
    default: 'Custom infill: high-value rebuild on an established street. These owners spend heavily on landscaping, fencing, glazing and finishing trades.',
    landscaping: 'Infill owners invest in curb appeal to match the street. Driveway, front walkway, and rear yard are all open.',
  },
  AL: {
    default: 'Active renovation underway—the homeowner is already budgeting and hiring. Downstream trades (HVAC, electrical, plumbing, windows, finishing) are in play.',
    reno: 'Scope is already approved and the owner is in buying mode. Early contact beats the competition to the finishing and interior package.',
    waterproofing: 'New basement work or walkouts expose foundation walls. A waterproofing and drainage review fits naturally before finishing.',
    hvac: 'Added square footage or a basement suite needs ductwork, heating and cooling capacity. A strong HVAC upsell while walls are open.',
    electrical: 'New rooms or a basement suite need panel capacity, new circuits and ESA-inspected work. Electricians get called early on these.',
    general: 'Additions and structural work need a coordinating contractor, plus framing, finishing and inspections. A strong general-contracting lead.',
    plumbing: 'New bathrooms, kitchens or a basement suite mean rough-in plumbing and drains. Plumbers are booked well before drywall.',
    windows: 'New or enlarged openings mean new windows and doors. Quote before the framing is closed in.',
    pest: 'Opened-up basements and new suites are a good moment for rodent and ant proofing before walls are closed.',
  },
  PP: {
    default: 'Backwater valve and weeping tile work signals a wet basement or city flood-protection upgrade—an ideal moment to add waterproofing, sump and drainage services.',
    waterproofing: 'A backwater valve and weeping tile job means water has already been a problem. Interior or exterior waterproofing is an easy second sale.',
    plumbing: 'Active plumbing work on the property. Fixture, water-heater and drain upgrades often follow.',
  },
  HV: {
    electrical: 'A new furnace, AC or heat pump often needs a dedicated circuit or panel upgrade. Electricians are usually pulled in on the same job.',
    default: 'Mechanical permit filed: the owner is replacing or adding heating and cooling. Duct cleaning, panel upgrades, smart thermostats and air-quality add-ons follow.',
  },
  TP: {
    default: 'Tree removal under the City tree by-law. The yard is about to change: stump grinding, replanting, grading and landscape refresh are all open.',
    tree: 'Permit approved or pending for removal of a protected tree. Fastest-moving lead for a licensed arborist—the owner needs a crew booked.',
  },
  DA: {
    default: 'Early-stage development application. Not a homeowner lead—it is a pipeline signal for commercial landscaping, electrical and mechanical bids.',
  },
};

// Trade-level reasons, used when there is no permit-code-specific line for that trade.
const TRADE_WHY = {
  bins: 'Demolition, gutting or excavation fills bins fast. Crews book rentals and debris pickup before work starts.',
  painting: 'New walls, a new suite or an addition all need painting once drywall is done. Usually one of the last trades hired.',
  flooring: 'Renovated rooms, basements and additions need new flooring near the end of the job, often weeks after the permit.',
  drywall: 'New rooms, basement finishing and mechanical work mean framing to insulate, board, tape and finish.',
  kitchen: 'Renovations and new suites often include a new kitchen or bathroom. Cabinets and counters are ordered early.',
  concrete: 'Pools, rebuilds and commercial sites need pads, footings, walkways or masonry work around the project.',
  siding: 'Rebuilds and exterior alterations need new siding, stucco or cladding to finish the outside.',
  garage: 'New homes and rebuilds with garages need doors and openers, and owners often upgrade soon after moving in.',
  solar: 'New mechanical systems and new homes are a natural moment to add solar, heat pumps or battery storage.',
  security: 'New homes and new buildings need alarms, cameras and smart-home setups once construction wraps up.',
  pool: 'A new pool needs opening, closing and weekly maintenance from day one. Recurring revenue for pool service companies.',
  cleaning: 'Every finished build or renovation needs a post-construction clean before the owner moves back in.',
  moving: 'A new home means a move. Owners book movers and storage weeks before occupancy.',
};

export function whyLead(code, tradeKey) {
  const w = WHY[code] || WHY.AL;
  return (tradeKey && (w[tradeKey] || TRADE_WHY[tradeKey])) || w.default;
}

// Trade-specific one-line offers, printed on the postcard front.
const HOOKS = {
  fencing: {
    PE: 'Planning a backyard pool or patio this season? Get a free City of Markham compliant fence & interlock quote.',
    default: 'Need a new fence or gate before summer? Free on-site quote from a local Markham fencing crew.',
  },
  landscaping: {
    PE: 'Pool going in? Get your decking, interlock and privacy planting designed before the dig starts. Free Markham yard consult.',
    default: 'Upgrade your driveway, walkway or backyard with interlock and landscaping. Free design consult for Markham homeowners.',
  },
  waterproofing: {
    PP: 'Wet basement or backwater valve work? Keep your foundation dry for good. Free waterproofing inspection in Markham.',
    default: 'Protect your basement from water damage. Free foundation & waterproofing inspection for Markham homeowners.',
  },
  windows: {
    default: 'Quieter, warmer, better looking. Free in-home window & blind consultation across Markham.',
  },
  reno: {
    AL: 'Planning a basement or interior renovation? Get a free Markham renovation quote and permit-ready design.',
    default: 'Finish your basement or refresh your kitchen. Free in-home renovation quote for Markham homeowners.',
  },
  hvac: {
    default: 'New furnace, AC or heat pump? Licensed Markham HVAC crew. Free quote, same-week install.',
  },
  electrical: {
    default: 'Panel upgrade, EV charger or pot lights? ESA-licensed Markham electricians. Free quote.',
  },
  decks: {
    PE: 'Pool going in? Get your deck, pergola and privacy screen designed before the dig. Free Markham quote.',
    default: 'Custom decks, porches and pergolas built to City of Markham code. Free on-site quote.',
  },
  roofing: {
    default: 'Roof, eavestrough or soffit work? Free roof inspection and written quote for Markham homeowners.',
  },
  general: {
    default: 'Planning an addition or major renovation? Free Markham project consult and permit-ready scope.',
  },
  pest: {
    default: 'New home or finished basement? Protect it from rodents and ants. Free Markham pest inspection.',
  },
  plumbing: {
    default: 'Backwater valves, drains and water-line replacements by licensed Markham plumbers. Free on-site quote.',
  },
  tree: {
    default: 'Tree removal and stump grinding with City of Markham permit help. Free arborist assessment.',
  },
  bins: { default: 'Renovating or clearing out? Same-day bin rentals and junk removal across Markham. Book in 2 minutes.' },
  painting: { default: 'New rooms deserve a clean finish. Free interior and exterior painting quote for Markham homeowners.' },
  flooring: { default: 'Hardwood, vinyl or tile for your new space. Free in-home flooring measure and quote in Markham.' },
  drywall: { default: 'Framing done? Insulation, drywall and taping by a local Markham crew. Free quote.' },
  kitchen: { default: 'Planning a new kitchen or bathroom? Free design consult and cabinetry quote in Markham.' },
  concrete: { default: 'Pads, walkways, steps and masonry repairs. Free on-site concrete quote for Markham homeowners.' },
  siding: { default: 'New siding, stucco or exterior cladding. Free exterior consult for Markham homeowners.' },
  garage: { default: 'New or replacement garage doors and openers. Free in-home quote across Markham.' },
  solar: { default: 'Cut energy bills with solar, heat pumps or battery storage. Free Markham energy assessment.' },
  security: { default: 'Alarms, cameras and smart locks for your new home. Free Markham security consult.' },
  pool: { PE: 'New pool going in? Book openings, closings and weekly care with a local Markham pool service.', default: 'Pool openings, closings and weekly maintenance across Markham. Book your season now.' },
  cleaning: { default: 'Project wrapping up? Post-construction cleaning so your home is move-in ready. Free Markham quote.' },
  moving: { default: 'Moving into a new home? Local Markham movers and storage. Free moving quote.' },
};

export function offerLine(tradeKey, code, city = 'Markham') {
  const h = HOOKS[tradeKey] || HOOKS.reno;
  return (h[code] || h.default).replaceAll('Markham', city);
}

const TRADE_PHRASE = {
  fencing: 'custom fencing, gates and pool enclosures',
  landscaping: 'landscaping, interlock and outdoor living spaces',
  waterproofing: 'foundation waterproofing and drainage',
  windows: 'windows, doors and window coverings',
  reno: 'basement and interior renovations',
  hvac: 'heating, cooling and air-quality upgrades',
  electrical: 'electrical panels, EV chargers and wiring',
  decks: 'custom decks, porches and pergolas',
  roofing: 'roofing, eavestroughs and exterior repairs',
  general: 'additions, structural work and general contracting',
  pest: 'pest prevention and control',
  plumbing: 'plumbing, drains and backwater protection',
  tree: 'tree removal and arborist services',
  bins: 'bin rentals, debris removal and junk hauling',
  painting: 'interior and exterior painting',
  flooring: 'hardwood, vinyl and tile flooring',
  drywall: 'insulation, drywall and finishing',
  kitchen: 'kitchens, bathrooms and custom cabinetry',
  concrete: 'concrete, walkways and masonry',
  siding: 'siding, stucco and exterior cladding',
  garage: 'garage doors and openers',
  solar: 'solar panels, heat pumps and energy upgrades',
  security: 'alarm systems, cameras and smart-home setup',
  pool: 'pool openings, closings and maintenance',
  cleaning: 'post-construction cleaning',
  moving: 'moving and storage',
};

export function mailCopy(permit, tradeKey, company, audience = 'property', city = 'Markham') {
  const street = permit.street_name;
  const noun = PROJECT_NOUN[permit.permit_code] || 'Home Project';
  const phrase = TRADE_PHRASE[tradeKey] || 'home improvement services';
  const hood = permit.neighbourhood || city;
  const isProp = audience === 'property';
  const headline = isProp
    ? `Congrats on Your Upcoming ${noun} on ${street}!`
    : `Your Neighbours on ${street} Are Upgrading. Is Your Home Next?`;
  const sub = isProp
    ? `Free on-site quote from ${company}`
    : `${company} is working in ${hood} this season`;
  const body = isProp
    ? `We saw your recent building permit with the City of ${city}. Whether you're managing the project yourself or have a contractor, check whether your plan covers ${phrase}. If not, ${company} would be glad to give you a free, no-obligation quote.`
    : `${company} is completing ${phrase} projects near you on ${street}. Book a free on-site quote and see why ${hood} homeowners call us first.`;
  const letter = isProp
    ? [
        `Congratulations on your recent building permit application with the City of ${city} (${permit.permit_number}). Projects like yours are exciting, and the details you decide on early make the biggest difference.`,
        `At ${company}, we specialize in ${phrase}. Many homeowners hire this work directly, even when a contractor handles the main build. If it isn't already in your contractor's quote, or you're managing the project yourself, we can help. We work with ${hood} homeowners every season and know the City of ${city} requirements inside and out.`,
        `We would welcome the chance to give you a free, no-obligation quote. Bring the voucher below or mention the code when you call, and we will take 15% off your project.`,
      ]
    : [
        `Your neighbours on ${street} are upgrading their homes, and ${company} is working in ${hood} right now.`,
        `We specialize in ${phrase} and we would be glad to give you a free, no-obligation quote while our crew is nearby.`,
        `Bring the voucher below or mention the code when you call, and we will take 15% off your project.`,
      ];
  return { headline, sub, body, letter, noun, phrase };
}

export const NEIGHBOURHOOD_FSA = {
  Unionville: 'L3R', 'Markham Village': 'L3P', Cornell: 'L6B', Wismer: 'L6E', 'Box Grove': 'L6B',
  'Berczy Village': 'L6C', 'Angus Glen': 'L6C', Thornhill: 'L3T', Milliken: 'L3S',
};

// Approximate neighbourhood centres, used ONLY to place fictional demo permits on the map (with deterministic jitter).
export const NEIGHBOURHOOD_CENTROID = {
  Unionville: [43.8565, -79.3115], 'Markham Village': [43.8760, -79.2610], Cornell: [43.8830, -79.2200],
  Wismer: [43.8985, -79.2780], 'Box Grove': [43.8700, -79.2170], 'Berczy Village': [43.8890, -79.3020],
  'Angus Glen': [43.9030, -79.3150], Thornhill: [43.8200, -79.3300], Milliken: [43.8275, -79.2945],
};
export function demoCoords(id, hood) {
  const c = NEIGHBOURHOOD_CENTROID[hood];
  if (!c) return [null, null];
  let h = 0; for (const ch of String(id)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const a = (h % 1000) / 1000, b = ((h >>> 10) % 1000) / 1000;
  return [Number((c[0] + (a - 0.5) * 0.008).toFixed(5)), Number((c[1] + (b - 0.5) * 0.010).toFixed(5))];
}

// Pricing (authoritative copy lives here; the server recomputes on every campaign).
export const PRICING = {
  propertyCents: 250,
  neighbourCents: 135,
  neighbourOptions: [0, 10, 25, 50],
  plans: {
    starter: { name: 'Starter Scout', monthlyCents: 14900, annualCents: 149000 }, // annual = 2 months free
    pro: { name: 'Exclusive Neighborhood Pro', monthlyCents: 39900, annualCents: 399000 },
  },
  trialDays: 30,
  hstRate: 0.13,
  includedTrades: { starter: 3 }, // plans not listed here (Pro, or no plan yet) see every trade
  extraTradeCents: 2900,
  includedCities: 3, // any 3 live cities the contractor picks
  // Extra cities are priced by how much permit activity they have, and how fresh it is.
  cityTierCents: { large: 5900, mid: 3900, small: 1900, monthly: 1900 },
  unlimitedCitiesCents: 19900,
};

// Ontario Consumer Protection Act (O. Reg. 17/05 s. 35.1) bans unsolicited door-to-door selling of furnaces, air
// conditioners, air cleaners/purifiers, water heaters, water treatment devices/filters/softeners and duct cleaning.
// Used by the self-serve door-knock route sheet to warn contractors.
export const DOORKNOCK_BLOCKED_TRADES = ['hvac'];
export const DOORKNOCK_CAUTION_TRADES = { plumbing: 'water heaters or water treatment', solar: 'heat pumps', drywall: 'duct cleaning' };

export const CITY_TIERS = {
  large: { label: 'Large market', hint: 'High permit volume, updated daily' },
  mid: { label: 'Mid-size city', hint: 'Steady permits, updated daily' },
  small: { label: 'Smaller city', hint: 'Fewer permits, updated daily' },
  monthly: { label: 'Monthly updates', hint: 'The city publishes permits about once a month' },
};
export const cityPriceCents = (tier) => PRICING.cityTierCents[tier] ?? PRICING.cityTierCents.mid;

/** What PermitPulse invoices for a mail campaign, plus HST. */
export function priceCampaign({ includeProperty, neighbourHomes }) {
  const pieces = (includeProperty ? 1 : 0) + neighbourHomes;
  const mail = (includeProperty ? PRICING.propertyCents : 0) + neighbourHomes * PRICING.neighbourCents;
  const tax = Math.round(mail * PRICING.hstRate);
  return { pieces, mail, subtotal: mail, tax, total: mail + tax };
}

// Short postcard-front headlines: [title, subtitle]. Permit-code overrides first, then the trade default.
const POSTCARD_HEADLINES = {
  fencing: { PE: ['Pool going in? Your fence comes first.', 'A compliant pool enclosure, built to look great.'], default: ['A fence you will love coming home to.', 'Privacy, safety and curb appeal, built to code.'] },
  landscaping: { PE: ['Make the new pool the best spot in the yard.', 'Interlock, planting and privacy, designed around it.'], HP: ['Turn bare dirt into a backyard.', 'Sod, interlock and planting for your new home.'], default: ['Your yard, finished beautifully.', 'Interlock, planting and outdoor living.'] },
  decks: { PE: ['Poolside decks and pergolas.', 'Designed before the dig, built to last.'], default: ['More summer, right off your kitchen.', 'Custom decks, porches and pergolas.'] },
  electrical: { PE: ['Your pool needs a licensed electrician.', 'Bonding, pump and lighting circuits, done right.'], HV: ['New heat pump? Check your panel.', 'Panel upgrades by licensed electricians.'], default: ['Power for everything you are adding.', 'Panels, EV chargers and new circuits.'] },
  plumbing: { PE: ['Heating your new pool?', 'Gas lines and water lines by licensed pros.'], default: ['Plumbing done right the first time.', 'Bathrooms, kitchens, drains and backwater valves.'] },
  hvac: { default: ['Comfortable in every room, all year.', 'Heat pumps, furnaces and AC for your project.'] },
  waterproofing: { default: ['Keep the basement dry for good.', 'Foundation waterproofing and drainage.'] },
  windows: { HP: ['New home? Finish it with the right blinds.', 'Window coverings measured and installed.'], default: ['Brighter rooms, lower bills.', 'Windows, doors and coverings.'] },
  roofing: { default: ['A roof you never have to think about.', 'Roofing, eavestroughs and soffits.'] },
  reno: { default: ['Love the space you already have.', 'Basements and interiors, start to finish.'] },
  general: { default: ['Building more room? We can help.', 'Additions and major renovations.'] },
  pest: { default: ['Keep pests out of your new space.', 'Prevention before the walls close.'] },
  tree: { default: ['Tree work, done safely.', 'Removal, stumps and replanting.'] },
  bins: { default: ['Renovating? Book your bin today.', 'Same-day bins and junk removal.'] },
  painting: { default: ['The finish everyone notices.', 'Interior and exterior painting.'] },
  flooring: { default: ['Floors that make the room.', 'Hardwood, vinyl and tile.'] },
  drywall: { default: ['Smooth walls, quiet rooms.', 'Insulation, drywall and taping.'] },
  kitchen: { default: ['The kitchen you have been picturing.', 'Kitchens, baths and cabinetry.'] },
  concrete: { default: ['Steps, walkways and pads that last.', 'Concrete and masonry.'] },
  siding: { default: ['Give the outside a fresh face.', 'Siding, stucco and exterior finishes.'] },
  garage: { default: ['A garage door that makes an entrance.', 'New doors and openers.'] },
  solar: { default: ['Lower bills from your own roof.', 'Solar, heat pumps and energy upgrades.'] },
  security: { default: ['Know your home is safe.', 'Alarms, cameras and smart locks.'] },
  pool: { default: ['Enjoy the pool. We will look after it.', 'Openings, closings and weekly care.'] },
  cleaning: { default: ['Move-in ready, the day the dust settles.', 'Post-construction cleaning.'] },
  moving: { default: ['Moving in? Let us carry the load.', 'Local movers and storage.'] },
};
export function postcardHeadline(tradeKey, code) {
  const h = POSTCARD_HEADLINES[tradeKey] || POSTCARD_HEADLINES.reno;
  const [title, sub] = h[code] || h.default;
  return { title, sub };
}

// Optional "social media & AI marketing help": a request only. The team follows up by hand; nothing is priced or automated.
export const MARKETING_SERVICES = [
  { key: 'social_posts', label: 'Social media posts' },
  { key: 'social_ads', label: 'Social media ads' },
  { key: 'google', label: 'Google profile and reviews' },
  { key: 'ai_content', label: 'AI-written content (posts, ad text, website copy)' },
  { key: 'unsure', label: 'Not sure yet / something else' },
];

// Postcard looks. Every one is recoloured with the contractor's brand colour and logo.
export const POSTCARD_STYLES = [
  { key: 'bold', label: 'Bold', hint: 'Big headline on your brand colour' },
  { key: 'photo', label: 'Project photo', hint: 'Your best job photo fills the front' },
  { key: 'clean', label: 'Clean', hint: 'White card, logo up top, colour accents' },
];
