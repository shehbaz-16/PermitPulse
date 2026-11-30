// City of Toronto Open Data: "Building Permits - Active Permits" (Open Government Licence – Toronto).
// Used only for permits that are NOT yet issued (under review, issuance pending, on hold): the earliest leads.
// Issued permits come from BuildData; when one arrives with the same permit number, sync.js merges this copy into it.
//   TORONTO_OPEN_DATA=off            disable (tests)
//   TORONTO_OPEN_DATA_BASE           CKAN base URL override (tests)
//   TORONTO_OPEN_LOOKBACK_DAYS=240   ignore older applications
// BUILDER_NAME is never read: it is often a private individual.
import { mapRecord } from './builddataAdapter.js';

const RESOURCE = '6d0229af-bc54-46de-9c2b-26759b01dd05';
const STAGES = { 'Under Review': 'Under Review', 'Issuance Pending': 'Issuance Pending', 'Application On Hold': 'On Hold' };
const NON_RESIDENTIAL = /apartment building|office|retail|industrial|institutional|mixed use|restaurant|hotel|school|hospital|warehouse|commercial|place of worship/i;
const base = () => (process.env.TORONTO_OPEN_DATA_BASE || 'https://ckan0.cf.opendata.inter.prod-toronto.ca').replace(/\/$/, '');

async function fetchStage(raw) {
  const p = new URLSearchParams({ resource_id: RESOURCE, filters: JSON.stringify({ STATUS: raw }), sort: 'APPLICATION_DATE desc', limit: '400' });
  const res = await fetch(`${base()}/api/3/action/datastore_search?${p}`, { signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error(`Toronto Open Data HTTP ${res.status}`);
  const j = await res.json();
  if (!j.success) throw new Error('Toronto Open Data returned an error');
  return j.result.records || [];
}

export function mapTorontoRow(x) {
  const stage = STAGES[String(x.STATUS || '').trim()];
  if (!stage) return null;
  if (NON_RESIDENTIAL.test(`${x.STRUCTURE_TYPE || ''} ${x.CURRENT_USE || ''} ${x.PROPOSED_USE || ''}`)) return null;
  const address = [x.STREET_NUM, x.STREET_NAME, x.STREET_TYPE, x.STREET_DIRECTION].filter(Boolean).join(' ');
  const units = Number(x.DWELLING_UNITS_CREATED) || 0;
  const p = mapRecord({
    record_id: `${x.PERMIT_NUM}|${x.REVISION_NUM ?? ''}`,
    permit_number: String(x.PERMIT_NUM || '').trim(),
    application_date: x.APPLICATION_DATE ? String(x.APPLICATION_DATE).slice(0, 10) : null,
    address, description: x.DESCRIPTION, permit_type: x.PERMIT_TYPE, work: x.WORK,
    structure_type: x.STRUCTURE_TYPE, current_use: x.CURRENT_USE, proposed_use: x.PROPOSED_USE,
    dwelling_units_created: units > 0 ? units : null,
    construction_value: x.EST_CONST_COST, postal_code: x.POSTAL, status_canonical: 'in_review',
  });
  if (!p) return null;
  return { ...p, status: stage, issued_at: null, status_changed_at: p.filed_at };
}

export const torontoOpenAdapter = {
  key: 'toronto_open',
  name: 'Toronto Open Data (not yet issued)',
  kind: 'ckan',
  description: 'Toronto permits still under review, pending issuance or on hold, from the City of Toronto Open Data portal.',
  unconfiguredMessage: 'Toronto Open Data is turned off (TORONTO_OPEN_DATA=off).',
  isConfigured: () => process.env.TORONTO_OPEN_DATA !== 'off',
  async fetchLive() {
    const since = new Date(Date.now() - Number(process.env.TORONTO_OPEN_LOOKBACK_DAYS || 240) * 86400000);
    const out = new Map();
    for (const raw of ['Under Review ', 'Under Review', 'Issuance Pending', 'Application On Hold']) {
      for (const x of await fetchStage(raw)) {
        const p = mapTorontoRow(x);
        if (p && p.filed_at >= since) out.set(p.source_id, p);
      }
    }
    const list = [...out.values()];
    list.info = `${list.length} Toronto permit(s) not yet issued.`;
    return list;
  },
  fixture: () => [],
};
