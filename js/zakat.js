/* MoneyMate Zakat — logika murni (tanpa DOM) agar mudah diuji. */
(function (root) {
  'use strict';
  var BERAS_PER_JIWA = 2.5; // kg beras per jiwa (zakat fitrah)
  var ANOMALY_LIMIT = 8;    // jiwa per transaksi; lebih dari ini ditandai anomali (FR-05)

  var num = function (v) { var n = Number(v); return isFinite(n) && n > 0 ? n : 0; };

  /** Persamaan 1: berat = jiwa x 2,5 kg; rupiah = jiwa x harga/kg x 2,5 */
  function hitungZakat(jiwa, hargaPerKg) {
    var kg = num(jiwa) * BERAS_PER_JIWA;
    return { kg: Math.round(kg * 100) / 100, rupiah: Math.round(kg * num(hargaPerKg)) };
  }
  function formatRupiah(v) { return new Intl.NumberFormat('id-ID').format(Math.round(num(v))); }
  function isAnomali(t) { return num(t.souls) > ANOMALY_LIMIT && !t.reviewed; }

  function nextId(list) {
    var max = list.reduce(function (m, t) { return Math.max(m, parseInt(String(t.id).replace(/\D/g, ''), 10) || 0); }, 0);
    return 'MMZ-' + String(max + 1).padStart(3, '0');
  }

  function csvCell(v) {
    var s = String(v == null ? '' : v);
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; // cegah formula injection di Excel/Sheets
    return '"' + s.replace(/"/g, '""') + '"';
  }
  function toCSV(list) {
    var cols = [['id', 'ID'], ['name', 'Muzakki'], ['type', 'Jenis'], ['souls', 'Jiwa'], ['qty', 'Berat (kg)'],
      ['equivCash', 'Setara Kas (Rp)'], ['status', 'Status'], ['timestamp', 'Waktu'], ['amil', 'Amil']];
    var rows = [cols.map(function (c) { return csvCell(c[1]); }).join(',')];
    list.forEach(function (t) { rows.push(cols.map(function (c) { return csvCell(t[c[0]]); }).join(',')); });
    return '\uFEFF' + rows.join('\r\n'); // BOM agar Excel membaca UTF-8
  }

  function validTx(t) {
    return !!t && typeof t === 'object' && typeof t.id === 'string' && typeof t.name === 'string' &&
      (t.type === 'Beras' || t.type === 'Rupiah') &&
      (t.status === 'Menunggu Verifikasi' || t.status === 'Tervalidasi') &&
      isFinite(Number(t.souls)) && isFinite(Number(t.qty)) && isFinite(Number(t.equivCash));
  }
  function normalizeTx(t) {
    return {
      id: String(t.id).slice(0, 20), name: String(t.name).slice(0, 120), type: t.type,
      souls: Math.max(1, Math.round(Number(t.souls))), qty: Number(t.qty), equivCash: Math.round(Number(t.equivCash)),
      status: t.status, timestamp: String(t.timestamp || ''), amil: String(t.amil || ''), reviewed: !!t.reviewed
    };
  }

  var api = { BERAS_PER_JIWA: BERAS_PER_JIWA, ANOMALY_LIMIT: ANOMALY_LIMIT, hitungZakat: hitungZakat,
    formatRupiah: formatRupiah, isAnomali: isAnomali, nextId: nextId, toCSV: toCSV, validTx: validTx, normalizeTx: normalizeTx };
  root.MMZ = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
