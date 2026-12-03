// Adapter registry, keyed by city_slug. Adding a city = add an entry here (and a municipalities row).
//
// Adapter interface:
//   key, name, kind, description
//   isConfigured(): boolean                 — is a live endpoint configured?
//   fetchLive(): Promise<NormalizedPermit[]> — real ingestion (throws on failure)
//   fixture(now): NormalizedPermit[]         — offline fallback
import { seedAdapter } from './seedAdapter.js';
import { arcgisAdapter } from './arcgisAdapter.js';
import { eplanAdapter } from './eplanAdapter.js';
import { builddataAdapter, makeBuilddataAdapter } from './builddataAdapter.js';
import { torontoOpenAdapter } from './torontoOpenAdapter.js';
import { MUNICIPALITIES, BUILDDATA_SLUG } from './fixtures.js';

const live = MUNICIPALITIES.filter((m) => m.status === 'active');
export const ADAPTERS = Object.fromEntries(live.map((m) => [m.slug, [makeBuilddataAdapter(BUILDDATA_SLUG[m.slug] || m.slug, m.name)]]));
ADAPTERS.markham = [builddataAdapter, arcgisAdapter, eplanAdapter, seedAdapter];
ADAPTERS.toronto.push(torontoOpenAdapter);

export const adaptersFor = (slug) => ADAPTERS[slug] || [];
