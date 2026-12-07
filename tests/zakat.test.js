// Jalankan: npm test  (Node >= 16, tanpa dependensi)
const assert = require('assert');
const M = require('../js/zakat.js');
const t = (name, fn) => { fn(); console.log('✓ ' + name); };

t('hitungZakat: 2,5 kg/jiwa x harga', () => {
  assert.deepStrictEqual(M.hitungZakat(1, 16000), { kg: 2.5, rupiah: 40000 });
  assert.deepStrictEqual(M.hitungZakat(4, 16000), { kg: 10, rupiah: 160000 });
  assert.deepStrictEqual(M.hitungZakat(10, 16000), { kg: 25, rupiah: 400000 });
});
t('hitungZakat: input tidak valid menjadi 0', () => {
  assert.deepStrictEqual(M.hitungZakat('', 'abc'), { kg: 0, rupiah: 0 });
  assert.deepStrictEqual(M.hitungZakat(-3, 16000), { kg: 0, rupiah: 0 });
});
t('isAnomali: batas > 8 jiwa dan hormati penanda reviewed', () => {
  assert.strictEqual(M.isAnomali({ souls: 9 }), true);
  assert.strictEqual(M.isAnomali({ souls: 8 }), false);
  assert.strictEqual(M.isAnomali({ souls: 10, reviewed: true }), false);
});
t('nextId: berlanjut dari ID terbesar, tahan celah', () => {
  assert.strictEqual(M.nextId([]), 'MMZ-001');
  assert.strictEqual(M.nextId([{ id: 'MMZ-001' }, { id: 'MMZ-007' }]), 'MMZ-008');
});
t('toCSV: BOM, kutip ganda di-escape, formula injection dinetralkan', () => {
  const csv = M.toCSV([{ id: 'MMZ-001', name: '=HYPERLINK("x")', type: 'Beras', souls: 1, qty: 2.5, equivCash: 40000, status: 'Tervalidasi', timestamp: 't', amil: 'S' }]);
  assert.ok(csv.startsWith('\uFEFF"ID"'));
  assert.ok(csv.includes('"\'=HYPERLINK(""x"")"'));
});
t('validTx/normalizeTx: tolak struktur salah, bersihkan field', () => {
  assert.strictEqual(M.validTx({ id: 'a' }), false);
  const ok = { id: 'MMZ-001', name: 'A', type: 'Beras', souls: '2', qty: '5', equivCash: '80000', status: 'Tervalidasi', extra: 'x' };
  assert.strictEqual(M.validTx(ok), true);
  assert.strictEqual('extra' in M.normalizeTx(ok), false);
});
console.log('Semua tes lulus.');
