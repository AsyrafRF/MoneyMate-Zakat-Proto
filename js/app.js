/* MoneyMate Zakat — aplikasi Vue 3 (build global, tanpa bundler). */
(function () {
  'use strict';
  var Vue_ = Vue, createApp = Vue_.createApp, ref = Vue_.ref, computed = Vue_.computed, watch = Vue_.watch;
  var M = window.MMZ;
  var KEY = 'moneymate-zakat:v1';        // data + pengaturan (dibagi antar tab)
  var ROLE_KEY = 'moneymate-zakat:role'; // peran aktif (per tab)
  var ROLES = ['amil', 'bendahara', 'tim_data', 'ketua'];

  var DEMO = function () {
    var d0 = nowStr().slice(0, 10); // tanggal demo = hari ini agar grafik tren bermakna
    return [
      { id: 'MMZ-001', name: 'Ahmad Fauzi', type: 'Beras', qty: 2.5, equivCash: 40000, souls: 1, status: 'Tervalidasi', timestamp: d0 + ' 08:30:00', amil: 'Siti' },
      { id: 'MMZ-002', name: 'Budi Santoso', type: 'Rupiah', qty: 10, equivCash: 160000, souls: 4, status: 'Menunggu Verifikasi', timestamp: d0 + ' 09:15:00', amil: 'Siti' },
      { id: 'MMZ-003', name: 'Hani Wijaya', type: 'Beras', qty: 7.5, equivCash: 120000, souls: 3, status: 'Menunggu Verifikasi', timestamp: d0 + ' 09:40:00', amil: 'Siti' },
      { id: 'MMZ-004', name: 'Muhammad Rizki (KK Besar)', type: 'Rupiah', qty: 25, equivCash: 400000, souls: 10, status: 'Menunggu Verifikasi', timestamp: d0 + ' 09:42:15', amil: 'Siti' }
    ];
  };
  var pad = function (n) { return String(n).padStart(2, '0'); };
  var nowStr = function () {
    var d = new Date(); // waktu lokal perangkat
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
  };
  var readStore = function () {
    try { var d = JSON.parse(localStorage.getItem(KEY)); return d && Array.isArray(d.transactions) ? d : null; } catch (e) { return null; }
  };
  var download = function (name, text, mime) {
    var url = URL.createObjectURL(new Blob([text], { type: mime }));
    var a = document.createElement('a'); a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  };

  createApp({
    setup: function () {
      var saved = readStore();
      var st = Object.assign({ pBeras: 16000, target: 15000000, kuotaBeras: 600, amilName: 'Siti' }, saved && saved.settings);
      var role0 = ''; try { role0 = sessionStorage.getItem(ROLE_KEY); } catch (e) {}

      var pBeras = ref(st.pBeras), target = ref(st.target), amilName = ref(st.amilName), kuotaBeras = ref(st.kuotaBeras);
      var currentRole = ref(ROLES.indexOf(role0) > -1 ? role0 : 'amil');
      var transactions = ref(saved ? saved.transactions : DEMO());
      var loadingBarWidth = ref(0), searchTerm = ref('');
      var showSuccessModal = ref(false), showOtorisasiModal = ref(false), showSettings = ref(false);
      var toast = ref(''), importFile = ref(null), now = ref(new Date());
      var newTx = ref({ name: '', type: 'Beras', souls: 1 });
      var lastCreatedTx = ref({});

      var toastTimer;
      var notify = function (msg) { toast.value = msg; clearTimeout(toastTimer); toastTimer = setTimeout(function () { toast.value = ''; }, 3500); };

      // ---- Persistensi ----
      var lastWritten = '';
      var persist = function () {
        try {
          lastWritten = JSON.stringify({ version: 1, settings: { pBeras: pBeras.value, target: target.value, kuotaBeras: kuotaBeras.value, amilName: amilName.value }, transactions: transactions.value });
          localStorage.setItem(KEY, lastWritten);
        } catch (e) { notify('Gagal menyimpan: penyimpanan browser penuh atau diblokir.'); }
      };
      if (!saved) persist();
      watch([transactions, pBeras, target, kuotaBeras, amilName], persist, { deep: true });
      watch(currentRole, function (r) { try { sessionStorage.setItem(ROLE_KEY, r); } catch (e) {} });
      // Sinkron antar tab pada browser yang sama (mis. Amil di tab 1, Bendahara di tab 2)
      window.addEventListener('storage', function (e) {
        if (e.key !== KEY || !e.newValue || e.newValue === lastWritten) return;
        var d = readStore(); if (!d) return;
        lastWritten = e.newValue;
        transactions.value = d.transactions;
        if (d.settings) { pBeras.value = d.settings.pBeras; target.value = d.settings.target; kuotaBeras.value = d.settings.kuotaBeras || kuotaBeras.value; amilName.value = d.settings.amilName; }
      });

      // ---- Perhitungan (Persamaan 1) ----
      var calc = computed(function () { return M.hitungZakat(newTx.value.souls, pBeras.value); });
      var calculatedWeight = computed(function () { return calc.value.kg.toFixed(2); });
      var calculatedCash = computed(function () { return calc.value.rupiah; });
      var formatCurrency = M.formatRupiah;
      var calculatedCashFormatted = computed(function () { return formatCurrency(calculatedCash.value); });

      var pendingTransactions = computed(function () { return transactions.value.filter(function (t) { return t.status === 'Menunggu Verifikasi'; }); });
      var validatedTransactions = computed(function () { return transactions.value.filter(function (t) { return t.status === 'Tervalidasi'; }); });
      var sum = function (list, f) { return list.reduce(function (s, t) { return s + f(t); }, 0); };
      var totalValidatedCash = computed(function () { return sum(validatedTransactions.value, function (t) { return t.equivCash; }); });
      var totalBerasKg = computed(function () {
        return sum(validatedTransactions.value.filter(function (t) { return t.type === 'Beras'; }), function (t) { return t.qty; }).toFixed(2);
      });
      var totalRupiahCash = computed(function () {
        return sum(validatedTransactions.value.filter(function (t) { return t.type === 'Rupiah'; }), function (t) { return t.equivCash; });
      });
      var percentageOfTarget = computed(function () {
        var tg = Number(target.value) > 0 ? Number(target.value) : 1;
        return Math.min(100, Math.round((totalValidatedCash.value / tg) * 100));
      });
      var anomalousTransactions = computed(function () { return transactions.value.filter(M.isAnomali); }); // FR-05
      var filteredTransactions = computed(function () {
        var q = searchTerm.value.trim().toLowerCase();
        return q ? transactions.value.filter(function (t) { return t.name.toLowerCase().indexOf(q) > -1; }) : transactions.value;
      });
      var currentDateTime = computed(function () { return now.value.toLocaleString('id-ID', { dateStyle: 'long', timeStyle: 'short' }); });

      // Tren 5 hari terakhir: total setara kas transaksi TERVALIDASI per hari (berdasarkan tanggal transaksi)
      var dailyTrend = computed(function () {
        var days = [], t0 = new Date();
        for (var i = 4; i >= 0; i--) {
          var d = new Date(t0.getFullYear(), t0.getMonth(), t0.getDate() - i);
          days.push({ key: d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()), isToday: i === 0,
            label: i === 0 ? 'Hari Ini' : pad(d.getDate()) + '/' + pad(d.getMonth() + 1), beras: 0, rupiah: 0 });
        }
        validatedTransactions.value.forEach(function (t) {
          var day = days.find(function (x) { return x.key === String(t.timestamp).slice(0, 10); });
          if (day) day[t.type === 'Beras' ? 'beras' : 'rupiah'] += t.equivCash;
        });
        var max = Math.max.apply(null, days.map(function (x) { return x.beras + x.rupiah; }));
        return days.map(function (x) {
          var tot = x.beras + x.rupiah, bp = tot ? Math.round(x.beras / tot * 100) : 0;
          return Object.assign(x, { total: tot, heightPct: tot ? Math.max(4, Math.round(tot / max * 100)) : 0, berasPct: bp, rupiahPct: tot ? 100 - bp : 0 });
        });
      });
      var trendMax = computed(function () { return Math.max.apply(null, dailyTrend.value.map(function (x) { return x.total; })); });

      // ---- Aksi ----
      var incrementSouls = function () { if (newTx.value.souls < 99) newTx.value.souls++; };
      var decrementSouls = function () { if (newTx.value.souls > 1) newTx.value.souls--; };

      var switchRole = function (role) {
        if (role === currentRole.value || loadingBarWidth.value > 0) return;
        loadingBarWidth.value = 30;
        var iv = setInterval(function () {
          if (loadingBarWidth.value >= 100) {
            clearInterval(iv); currentRole.value = role;
            setTimeout(function () { loadingBarWidth.value = 0; }, 300);
          } else { loadingBarWidth.value += 35; }
        }, 60);
      };

      var submitTransaction = function () { // FR-01
        var name = newTx.value.name.trim();
        if (!name) { notify('Nama muzakki wajib diisi.'); return; }
        var created = {
          id: M.nextId(transactions.value), name: name, type: newTx.value.type,
          qty: parseFloat(calculatedWeight.value), equivCash: calculatedCash.value, souls: newTx.value.souls,
          status: 'Menunggu Verifikasi', timestamp: nowStr(), amil: amilName.value
        };
        transactions.value.unshift(created);
        lastCreatedTx.value = created; showSuccessModal.value = true;
        newTx.value = { name: '', type: 'Beras', souls: 1 };
      };

      var validateTransaction = function (id) { // FR-03
        var tx = transactions.value.find(function (t) { return t.id === id; });
        if (tx) tx.status = 'Tervalidasi';
      };
      var dismissAnomaly = function (id) { // FR-05: tandai sudah ditinjau, data TIDAK diubah
        var tx = transactions.value.find(function (t) { return t.id === id; });
        if (tx) { tx.reviewed = true; notify('Anomali ' + id + ' ditandai sudah ditinjau.'); }
      };

      var triggerOtorisasiPDF = function () { now.value = new Date(); showOtorisasiModal.value = true; };
      var printReport = function () { // FR-07: cetak / simpan sebagai PDF lewat dialog cetak browser
        var sheet = document.querySelector('.report-sheet'); if (!sheet) return;
        var rootEl = document.createElement('div'); rootEl.id = 'print-root'; rootEl.innerHTML = sheet.outerHTML;
        document.body.appendChild(rootEl); document.body.classList.add('printing');
        var done = false, cleanup = function () {
          if (done) return; done = true;
          document.body.classList.remove('printing'); rootEl.remove(); window.removeEventListener('afterprint', cleanup);
        };
        window.addEventListener('afterprint', cleanup); setTimeout(cleanup, 5000);
        window.print();
      };

      var shareWhatsApp = function () {
        var t = lastCreatedTx.value;
        var text = '*Bukti Zakat Fitrah — MoneyMate Zakat*\nID: ' + t.id + '\nMuzakki: ' + t.name + '\nJenis: ' + t.type + '\nJiwa: ' + t.souls +
          '\nBerat: ' + Number(t.qty).toFixed(2) + ' kg\nSetara kas: Rp ' + formatCurrency(t.equivCash) +
          '\nStatus: ' + t.status + '\nAmil: ' + t.amil + '\nWaktu: ' + t.timestamp;
        window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank', 'noopener');
      };

      // ---- Data: ekspor / impor / reset ----
      var stamp = function () { return new Date().toISOString().slice(0, 10); };
      var exportCSV = function () { download('zakat-fitrah-' + stamp() + '.csv', M.toCSV(transactions.value), 'text/csv;charset=utf-8'); notify('CSV diekspor.'); };
      var exportJSON = function () {
        var data = { app: 'moneymate-zakat', version: 1, exportedAt: new Date().toISOString(),
          settings: { pBeras: pBeras.value, target: target.value, kuotaBeras: kuotaBeras.value, amilName: amilName.value }, transactions: transactions.value };
        download('moneymate-zakat-backup-' + stamp() + '.json', JSON.stringify(data, null, 2), 'application/json');
        notify('Backup JSON diunduh.');
      };
      var importJSON = function (e) {
        var file = e.target.files && e.target.files[0]; e.target.value = ''; if (!file) return;
        var fr = new FileReader();
        fr.onload = function () {
          try {
            var d = JSON.parse(fr.result), list = Array.isArray(d) ? d : d.transactions;
            var ids = Array.isArray(list) ? list.map(function (t) { return t && t.id; }) : [];
            if (!Array.isArray(list) || !list.every(M.validTx) || new Set(ids).size !== ids.length) throw new Error('format');
            if (!confirm('Ganti seluruh data saat ini dengan ' + list.length + ' transaksi dari file backup?')) return;
            transactions.value = list.map(M.normalizeTx);
            if (d.settings && !Array.isArray(d)) {
              if (Number(d.settings.pBeras) >= 0) pBeras.value = Number(d.settings.pBeras);
              if (Number(d.settings.target) > 0) target.value = Number(d.settings.target);
              if (Number(d.settings.kuotaBeras) > 0) kuotaBeras.value = Number(d.settings.kuotaBeras);
              if (d.settings.amilName) amilName.value = String(d.settings.amilName).slice(0, 60);
            }
            notify('Impor berhasil: ' + list.length + ' transaksi.');
          } catch (err) { notify('File tidak valid. Gunakan file backup JSON dari aplikasi ini.'); }
        };
        fr.readAsText(file);
      };
      var loadDemo = function () { if (confirm('Ganti seluruh data dengan data contoh (demo)?')) { transactions.value = DEMO(); notify('Data demo dimuat.'); } };
      var clearAll = function () { if (confirm('Hapus SEMUA transaksi? Tindakan ini tidak dapat dibatalkan. Ekspor backup dulu bila perlu.')) { transactions.value = []; notify('Semua data dihapus.'); } };

      return { pBeras: pBeras, target: target, kuotaBeras: kuotaBeras, dailyTrend: dailyTrend, trendMax: trendMax, amilName: amilName, currentRole: currentRole, loadingBarWidth: loadingBarWidth,
        searchTerm: searchTerm, showSuccessModal: showSuccessModal, showOtorisasiModal: showOtorisasiModal, showSettings: showSettings,
        toast: toast, importFile: importFile, transactions: transactions, newTx: newTx, lastCreatedTx: lastCreatedTx,
        calculatedWeight: calculatedWeight, calculatedCash: calculatedCash, calculatedCashFormatted: calculatedCashFormatted,
        pendingTransactions: pendingTransactions, validatedTransactions: validatedTransactions, totalValidatedCash: totalValidatedCash,
        totalBerasKg: totalBerasKg, totalRupiahCash: totalRupiahCash, percentageOfTarget: percentageOfTarget,
        anomalousTransactions: anomalousTransactions, filteredTransactions: filteredTransactions, currentDateTime: currentDateTime,
        incrementSouls: incrementSouls, decrementSouls: decrementSouls, formatCurrency: formatCurrency, switchRole: switchRole,
        submitTransaction: submitTransaction, validateTransaction: validateTransaction, dismissAnomaly: dismissAnomaly,
        triggerOtorisasiPDF: triggerOtorisasiPDF, printReport: printReport, shareWhatsApp: shareWhatsApp,
        exportCSV: exportCSV, exportJSON: exportJSON, importJSON: importJSON, loadDemo: loadDemo, clearAll: clearAll };
    }
  }).mount('#app');
})();
