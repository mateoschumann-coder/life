// v1.65 (Mateo): Ort/Adresse überall gleich – erst Land und Stadt, darunter EIN Feld „Adresse oder Ort“,
// „🔎 Finden“ prüft die Adresse (kostenlos über OpenStreetMap, sonst „✨ KI“) bevor man sie übernimmt.
import { useState } from 'react';
import { cityOf, countryOf, findAddress, findAddressAi } from '../lib/outings';
import { getAi } from '../lib/ai';
import { Field, MapBtn, toast } from './ui';

const one = (x) => String(x || '').replace(/\s+/g, ' ').trim();
export const placeQuery = (v) => [one(v.place) && !/^bei (mir|ihm|ihr|uns)$/i.test(one(v.place)) && !one(v.address).toLowerCase().includes(one(v.place).toLowerCase()) ? one(v.place) : '', one(v.address)].filter(Boolean).join(', ');
const mapsQ = (q) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;

export default function AddressBox({ s, v, set, label = 'Adresse oder Ort', placeholder = 'z.B. Gorriti 4500 oder Don Julio', extra = null }) {
  const city = v.city ?? cityOf(s);
  const country = v.country ?? (countryOf(s, one(city)) || '');
  const shown = [one(v.place), one(v.address)].filter((x, i, a) => x && (i === 0 ? !a[1] || !a[1].toLowerCase().includes(x.toLowerCase()) : true)).join(', ');
  const [text, setText] = useState(null); // null = zeigt gespeicherten Wert
  const val = text ?? shown;
  const [res, setRes] = useState(null);
  const [busy, setBusy] = useState('');
  const commit = (t) => { const x = one(t); if (x === shown) return; set({ address: x, place: '' }); };
  const run = async (ai) => {
    const q = one(val);
    if (!q) return;
    commit(q);
    setBusy(ai ? 'ki' : 'osm'); setRes(null);
    try { setRes(await (ai ? findAddressAi(q, one(city), one(country)) : findAddress(q, one(city), one(country)))); }
    catch (e) { toast(e.message === 'KEIN_SCHLUESSEL' ? 'Für die KI-Suche braucht es einen API-Schlüssel' : 'Suche gerade nicht erreichbar'); setRes([]); }
    finally { setBusy(''); }
  };
  const take = (r) => {
    set({ place: r.name || '', address: r.address, ...(r.city ? { city: r.city } : {}), ...(r.country ? { country: r.country } : {}) });
    setText(null); setRes(null);
    toast('Adresse übernommen');
  };
  const full = [shown, one(city), one(country)].filter(Boolean).join(', ');
  return (
    <>
      <div style={{ display: 'flex', gap: 10 }}>
        <Field label="Land"><input className="input" value={country} onChange={(e) => set({ country: e.target.value })} placeholder="Land" /></Field>
        <Field label="Stadt"><input className="input" value={city} onChange={(e) => set({ city: e.target.value })} placeholder="Stadt" /></Field>
      </div>
      <Field label={label}>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <input className="input" style={{ flex: 1, minWidth: 0 }} value={val} onChange={(e) => { setText(e.target.value); setRes(null); }} onBlur={() => { if (text != null) { commit(text); setText(null); } }} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); run(false); } }} placeholder={placeholder} />
          <button type="button" className="btn small tint" style={{ whiteSpace: 'nowrap' }} disabled={!one(val) || !!busy} onClick={() => run(false)}>{busy === 'osm' ? '…' : '🔎 Finden'}</button>
        </div>
      </Field>
      {extra}
      {res && (
        <div className="list">
          {res.length === 0 && <span className="tiny" style={{ padding: '10px 14px' }}>Nichts Eindeutiges gefunden. Prüf die Schreibweise oder lass die KI suchen.</span>}
          {res.map((r, i) => (
            <div key={i} className="row compact" style={{ gap: 8 }}>
              <span className="row-main">
                <span className="row-title plain">{r.name || r.address}</span>
                <span className="row-meta">{[r.name && r.address, r.city, r.country].filter(Boolean).join(' · ')}</span>
              </span>
              <MapBtn href={mapsQ([r.name, r.address, r.city, r.country].filter(Boolean).join(', '))} />
              <button type="button" className="pill" onClick={() => take(r)}>✓ Übernehmen</button>
            </div>
          ))}
          <div style={{ display: 'flex', gap: 8, padding: '8px 12px', alignItems: 'center', flexWrap: 'wrap' }}>
            {getAi().apiKey && <button type="button" className="pill" disabled={!!busy} onClick={() => run(true)}>{busy === 'ki' ? 'KI sucht …' : '✨ Mit KI suchen'}</button>}
            <button type="button" className="link-btn" style={{ fontSize: 14 }} onClick={() => setRes(null)}>Schließen</button>
          </div>
        </div>
      )}
      {!res && shown && <MapBtn block href={mapsQ(full)} label="Auf der Karte prüfen" />}
    </>
  );
}
