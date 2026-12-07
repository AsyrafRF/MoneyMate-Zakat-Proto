# Tes end-to-end (Playwright, Python). Prasyarat: pip install playwright && playwright install chromium
# Jalankan dari folder proyek: python3 tests/e2e/smoke_e2e.py   (exit code 1 bila ada asersi gagal)
import re, json, os
from playwright.sync_api import sync_playwright
import tempfile
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
URL = 'file://' + os.path.join(ROOT, 'index.html')
TMP = tempfile.gettempdir()
res, errs, ext = [], [], []
def ok(c, m): res.append(c); print(('PASS ' if c else 'FAIL ') + m)
def store(pg): return json.loads(pg.evaluate("localStorage.getItem('moneymate-zakat:v1')"))
def role(pg, name):
    pg.locator('header').get_by_role('button', name=re.compile(name)).click(); pg.wait_for_timeout(750)
with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={'width': 1280, 'height': 900}, accept_downloads=True)
    pg = ctx.new_page()
    pg.on('dialog', lambda d: d.accept())
    pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('request', lambda r: ext.append(r.url) if not r.url.startswith(('file://', 'data:')) else None)
    pg.goto(URL); pg.wait_for_selector('#app')
    ok(len(store(pg)['transactions']) == 4, 'first-run: 4 data demo tersimpan otomatis')

    # 1) Amil
    name = pg.locator('main input:not([type=number]):not([type=radio]):not([type=file])').first
    sb = pg.get_by_text('SIMPAN & KIRIM TRANSAKSI')
    name.fill('   '); ok(sb.locator('xpath=ancestor::button').is_disabled(), 'nama kosong/spasi: tombol simpan nonaktif')
    name.fill('Tes Muzakki'); pg.get_by_text('SIMPAN & KIRIM TRANSAKSI').click()
    ok(pg.get_by_text('Transaksi Berhasil!').is_visible(), 'transaksi Amil berhasil + modal struk')
    ok(pg.get_by_text('MMZ-005').first.is_visible(), 'ID berikutnya MMZ-005')
    pg.evaluate("window.__o=null; window.open=(u,t,f)=>{window.__o=[u,t,f]}; 0")
    pg.get_by_text('Share WA').click(); o = pg.evaluate("window.__o")
    ok(bool(o) and o[0].startswith('https://wa.me/?text=') and o[2] == 'noopener', 'Share WA membuka wa.me dengan noopener (bukan alert simulasi)')
    pg.get_by_role('button', name=re.compile('Tutup|Selesai|Kembali|Baru', re.I)).first.click() if pg.get_by_text('Transaksi Berhasil!').is_visible() else None
    pg.screenshot(path=TMP + '/mmz-amil.png')

    # 2) Bendahara memvalidasi
    role(pg, 'Bendahara')
    before = len([t for t in store(pg)['transactions'] if t['status'] == 'Tervalidasi'])
    pg.locator('main button').filter(has_text=re.compile('valid|verifikasi|setuju', re.I)).first.click()
    after = len([t for t in store(pg)['transactions'] if t['status'] == 'Tervalidasi'])
    ok(after == before + 1, 'Bendahara: validasi 1-klik mengubah status & tersimpan')

    # 3) Reload: data + peran bertahan
    pg.reload(); pg.wait_for_selector('#app')
    ok(len(store(pg)['transactions']) == 5, 'reload: 5 transaksi bertahan')
    ok(pg.locator('header button.bg-mate').count() == 1, 'reload: peran Bendahara bertahan (sessionStorage)')

    # 4) Tim Data: anomali ditinjau tanpa mengubah data
    role(pg, 'Tim Data')
    ok(pg.get_by_text('Abaikan & Verifikasi Integritas').count() == 1, 'Tim Data: 1 anomali (MMZ-004, 10 jiwa)')
    pg.get_by_text('Abaikan & Verifikasi Integritas').click()
    rizki = [t for t in store(pg)['transactions'] if t['id'] == 'MMZ-004'][0]
    ok(rizki['souls'] == 10 and rizki['reviewed'] is True, 'Anomali ditandai reviewed, jumlah jiwa TIDAK dimanipulasi')
    pg.locator('main input[type=text], main input[type=search]').first.fill('hani')
    ok(pg.locator('tbody tr').count() == 1, 'Tim Data: pencarian memfilter 1 baris')
    pg.locator('main input[type=text], main input[type=search]').first.fill('')

    # 5) Ketua: laporan + cetak
    role(pg, 'Ketua'); pg.screenshot(path=TMP + '/mmz-ketua.png')
    ok(pg.locator('[data-total]').last.get_attribute('data-total') == '80000', 'Grafik tren: batang Hari Ini = total tervalidasi nyata (Rp 80.000)')
    pg.locator('main button').filter(has_text=re.compile('laporan|pdf|otorisasi', re.I)).first.click()
    ok(pg.locator('.report-sheet').is_visible(), 'Ketua: pratinjau laporan tampil')
    pg.evaluate("window.__p=0; window.print=()=>{window.__p++}; 0")
    pg.get_by_role('button', name=re.compile('Cetak.+Simpan PDF')).click()
    ok(pg.evaluate("window.__p") == 1 and pg.locator('#print-root .report-sheet').count() == 1, 'Cetak: window.print() dipanggil dengan salinan laporan')
    pg.emulate_media(media='print')
    ok(pg.evaluate("getComputedStyle(document.querySelector('#app')).display") == 'none' and
       pg.evaluate("getComputedStyle(document.querySelector('#print-root')).display") == 'block', 'Media print: hanya laporan yang tampil')
    pdf = pg.pdf(format='A4'); ok(len(pdf) > 3000 and pdf[:4] == b'%PDF', 'PDF A4 berhasil dibuat dari layout cetak (%d byte)' % len(pdf))
    pg.emulate_media(media='screen'); pg.evaluate("window.dispatchEvent(new Event('afterprint'))")
    ok(pg.locator('#print-root').count() == 0 and not pg.evaluate("document.body.classList.contains('printing')"), 'Setelah cetak: DOM cetak dibersihkan')
    pg.get_by_role('button', name='Kembali').click()

    # 6) Pengaturan: ekspor, hapus, impor
    pg.get_by_role('button', name=re.compile('Pengaturan')).click()
    with pg.expect_download() as d1: pg.get_by_text('Ekspor CSV').click()
    csv = open(d1.value.path(), encoding='utf-8', newline='').read()
    ok(csv.startswith('\ufeff"ID"') and csv.count('\r\n') == 5, 'Ekspor CSV: BOM + header + 5 baris')
    with pg.expect_download() as d2: pg.get_by_text('Backup JSON').click()
    bk = d2.value.path(); bj = json.load(open(bk)); ok(bj['app'] == 'moneymate-zakat' and len(bj['transactions']) == 5, 'Backup JSON valid (5 transaksi)')
    pg.get_by_text('Hapus Semua Data').click(); ok(len(store(pg)['transactions']) == 0, 'Hapus semua data (dengan konfirmasi)')
    pg.locator('input[type=file]').set_input_files(bk); pg.wait_for_timeout(400)
    ok(len(store(pg)['transactions']) == 5, 'Impor backup memulihkan 5 transaksi')
    bad = os.path.join(TMP, 'mmz-bad.json'); open(bad, 'w').write('{"transactions":[{"id":1}]}')
    pg.locator('input[type=file]').set_input_files(bad); pg.wait_for_timeout(400)
    ok(len(store(pg)['transactions']) == 5 and pg.get_by_text('File tidak valid').count() == 1, 'Impor file rusak ditolak, data aman')
    pg.get_by_role('button', name='Tutup').click()

    # 7) Sinkron antar tab (peran berbeda per tab)
    p2 = ctx.new_page(); p2.on('pageerror', lambda e: errs.append(str(e)))
    p2.goto(URL); p2.wait_for_selector('#app'); role(p2, 'Tim Data')
    n0 = p2.locator('tbody tr').count()
    pg.bring_to_front(); pg.get_by_role('button', name=re.compile('Pengaturan')).click(); pg.get_by_text('Muat Data Demo').click(); pg.wait_for_timeout(600)
    n1 = p2.locator('tbody tr').count()
    ok(n0 == 5 and n1 == 4, 'Sinkron antar tab: Tim Data di tab 2 ikut berubah (%d -> %d baris)' % (n0, n1))
    b.close()
print('error konsol:', errs); print('request eksternal:', ext)
print('HASIL: %d/%d lulus' % (sum(res), len(res)))
import sys; sys.exit(0 if all(res) and not errs and not ext else 1)
