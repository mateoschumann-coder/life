// v1.63: Treffen-Adresse → Google-Maps-Link mit Stadt und Land
import test from 'node:test';
import assert from 'node:assert/strict';
import { FakeStorage } from './helpers.js';
globalThis.localStorage = new FakeStorage();
const { mapsLink } = await import('../src/lib/gather.js');

const q = (g) => decodeURIComponent(new URL(mapsLink(g)).searchParams.get('q'));

test('Stadt und Land werden an die Straße angehängt', () => {
  assert.equal(q({ address: 'Gorriti 4500', city: 'Buenos Aires', country: 'Argentinien' }), 'Gorriti 4500, Buenos Aires, Argentinien');
});
test('nichts doppelt, wenn die Adresse sie schon enthält', () => {
  assert.equal(q({ address: 'Gorriti 4500, Buenos Aires', city: 'Buenos Aires', country: 'Argentinien' }), 'Gorriti 4500, Buenos Aires, Argentinien');
});
test('ohne eigene Stadt gilt die aktuelle Stadt', () => {
  assert.equal(q({ address: 'Gorriti 4500' }), 'Gorriti 4500, Buenos Aires, Argentinien');
});
