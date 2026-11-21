// v1.67: neues Treffen aus dem Assistenten → Formularfelder (gespeichert wird erst mit „Anlegen“)
import test from 'node:test';
import assert from 'node:assert/strict';
import { FakeStorage } from './helpers.js';
globalThis.localStorage = new FakeStorage();
const { gatheringPrefill, isNewGatheringAction } = await import('../src/lib/gather.js');

test('Vorschlag wird zu Formularfeldern', () => {
  const f = gatheringPrefill({ typ: 'treffen_anlegen', name: 'Asado', datum: '2026-11-28', uhrzeit: '13:00', ort: 'Gorriti 4500', gaeste: ['Juan', 'Sofi'], aufgaben: ['Kohle kaufen'], event_art: 'zuhause' });
  assert.equal(f.name, 'Asado');
  assert.equal(f.time, '13:00');
  assert.equal(f.address, 'Gorriti 4500');
  assert.equal(f.guests, 'Juan, Sofi');
  assert.deepEqual(f.extra.todos, ['Kohle kaufen']);
});
test('nur neue Treffen gehen ins Formular', () => {
  const s = { gatherings: [{ id: 'g1', name: 'Asado' }] };
  assert.equal(isNewGatheringAction(s, { typ: 'treffen_anlegen', name: 'Asado' }), false);
  assert.equal(isNewGatheringAction(s, { typ: 'treffen_anlegen', name: 'Spieleabend' }), true);
});
