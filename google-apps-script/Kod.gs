/**
 * Kedai ebook "Ramadan Penuh Makna"
 * Borang laman web -> bil Billplz -> ebook melalui e-mel -> rekod dalam Google Sheet.
 *
 * Kunci rahsia TIDAK ditulis di sini. Isi di Project Settings > Script properties:
 *   BILLPLZ_API_KEY        Secret Key akaun Billplz
 *   BILLPLZ_XSIGNATURE     X Signature Key akaun Billplz
 *   BILLPLZ_COLLECTION_ID  ID koleksi
 *   BILLPLZ_MODE           sandbox (ujian) atau live (jualan sebenar)
 *   EBOOK_FILE_ID          ID fail PDF di Google Drive
 *   SITE_URL               contoh: https://nama-laman.onrender.com
 *   WEBAPP_URL             URL web app yang berakhir dengan /exec
 */

var PRODUK = 'Ebook Ramadan Penuh Makna';
var HARGA_SEN = 1990; // RM19.90
var ZON = 'Asia/Kuala_Lumpur';
var KEPALA_PESANAN = ['Masa pesanan', 'No. pesanan', 'Nama', 'E-mel', 'Telefon', 'Jumlah (RM)',
  'ID bil', 'Status', 'Masa bayar', 'Masa e-mel dihantar', 'Bil. semakan', 'Catatan'];
var KEPALA_PELANGGAN = ['E-mel', 'Nama', 'Telefon', 'Beli pertama', 'Beli terakhir', 'Bil. belian', 'Jumlah belanja (RM)'];
var K = { MASA: 1, NO: 2, NAMA: 3, EMEL: 4, TEL: 5, JUMLAH: 6, BIL: 7, STATUS: 8, BAYAR: 9, HANTAR: 10, SEMAK: 11, NOTA: 12 };
var S = { TUNGGU: 'MENUNGGU BAYARAN', BAYAR: 'DIBAYAR', PROSES: 'SEDANG DIHANTAR', SIAP: 'EBOOK DIHANTAR' };

/* ---------- Pemasangan ---------- */

/** Jalankan sekali selepas Script properties diisi. */
function pasang() {
  ['BILLPLZ_API_KEY', 'BILLPLZ_XSIGNATURE', 'BILLPLZ_COLLECTION_ID', 'BILLPLZ_MODE', 'EBOOK_FILE_ID', 'SITE_URL'].forEach(tetapan_);
  var simpan = PropertiesService.getScriptProperties(), idBuku = simpan.getProperty('SHEET_ID');
  var buku = idBuku ? SpreadsheetApp.openById(idBuku)
    : SpreadsheetApp.getActiveSpreadsheet() || SpreadsheetApp.create('Kedai Ramadan Penuh Makna');
  simpan.setProperty('SHEET_ID', buku.getId());
  Logger.log('Google Sheet: ' + buku.getUrl());
  helaian_('Pesanan', KEPALA_PESANAN);
  helaian_('Pelanggan', KEPALA_PELANGGAN);
  var fail = DriveApp.getFileById(tetapan_('EBOOK_FILE_ID'));
  if (fail.getMimeType() !== 'application/pdf') throw new Error('EBOOK_FILE_ID bukan fail PDF.');
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'semakBerkala') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('semakBerkala').timeBased().everyMinutes(10).create();
  Logger.log('Siap. Ebook: %s. Mod: %s. Baki e-mel hari ini: %s',
    fail.getName(), tetapan_('BILLPLZ_MODE'), MailApp.getRemainingDailyQuota());
}

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Kedai ebook')
    .addItem('Hantar semula ebook (baris dipilih)', 'hantarSemula')
    .addItem('Semak bayaran sekarang', 'semakBerkala')
    .addToUi();
}

/* ---------- Web app ---------- */

function doGet() {
  return HtmlService.createHtmlOutput('OK');
}

function doPost(e) {
  if (e && e.parameter && e.parameter.action === 'callback') return terimaCallback_(e);
  var jawapan;
  try {
    jawapan = buatPesanan_(JSON.parse(e.postData.contents));
  } catch (err) {
    console.error(err);
    jawapan = { ok: false, mesej: err.untukPembeli ? err.message : 'Maaf, bil tidak dapat dibuat. Sila cuba sebentar lagi.' };
  }
  return ContentService.createTextOutput(JSON.stringify(jawapan)).setMimeType(ContentService.MimeType.JSON);
}

function buatPesanan_(d) {
  if (d.laman) throw ralat_('Permintaan tidak sah.'); // medan perangkap bot
  var nama = String(d.nama || '').replace(/\s+/g, ' ').trim();
  var emel = String(d.emel || '').trim().toLowerCase();
  var tel = telefon_(d.telefon);
  if (nama.length < 2 || nama.length > 100) throw ralat_('Sila isi nama anda.');
  if (emel.length > 200 || !/^[^\s@,;<>"]+@[^\s@,;<>"]+\.[a-z]{2,}$/.test(emel)) throw ralat_('Alamat e-mel tidak sah.');

  var cache = CacheService.getScriptCache();
  var kunci = 'had_' + emel, bil = Number(cache.get(kunci) || 0);
  if (bil >= 5) throw ralat_('Terlalu banyak cubaan. Sila cuba semula dalam 10 minit.');
  cache.put(kunci, String(bil + 1), 600);

  var no = 'RPM-' + Utilities.formatDate(new Date(), ZON, 'yyMMdd') + '-' +
    Utilities.getUuid().slice(0, 6).toUpperCase();
  var laman = tetapan_('SITE_URL').replace(/\/+$/, '');
  var muatan = {
    collection_id: tetapan_('BILLPLZ_COLLECTION_ID'), email: emel, name: nama, amount: String(HARGA_SEN),
    description: PRODUK, callback_url: webapp_() + '?action=callback',
    redirect_url: laman + '/terima-kasih.html', reference_1_label: 'No. pesanan', reference_1: no
  };
  if (tel) muatan.mobile = tel;
  var hasil = billplz_('post', '/bills', muatan);

  denganKunci_(function () {
    helaian_('Pesanan', KEPALA_PESANAN).appendRow([masa_(), no, selamat_(nama), selamat_(emel), selamat_(tel),
      HARGA_SEN / 100, selamat_(hasil.id), S.TUNGGU, '', '', 0, '']);
  });
  return { ok: true, url: hasil.url };
}

/** Billplz memanggil ini selepas pembeli membayar. */
function terimaCallback_(e) {
  // HtmlService membalas 200 terus. ContentService membalas dengan lencongan, yang Billplz kira gagal.
  try {
    var p = {};
    Object.keys(e.parameter).forEach(function (k) { if (k !== 'action') p[k] = e.parameter[k]; });
    if (!tandatanganSah_(p, tetapan_('BILLPLZ_XSIGNATURE'))) {
      console.warn('Callback ditolak: tandatangan tidak sah');
      return HtmlService.createHtmlOutput('OK');
    }
    if (p.paid === 'true') prosesBayaran_(p.id);
  } catch (err) {
    console.error(err); // semakBerkala akan mencuba semula
  }
  return HtmlService.createHtmlOutput('OK');
}

/* ---------- Bayaran dan penghantaran ---------- */

function prosesBayaran_(idBil) {
  var bil = billplz_('get', '/bills/' + encodeURIComponent(idBil)); // sahkan terus dengan Billplz
  if (bil.paid !== true || bil.collection_id !== tetapan_('BILLPLZ_COLLECTION_ID') || Number(bil.paid_amount) < Number(bil.amount)) return false;

  var kerja = denganKunci_(function () {
    var h = helaian_('Pesanan', KEPALA_PESANAN), baris = cariBaris_(h, K.BIL, idBil);
    if (!baris) throw new Error('Bil dibayar tetapi tiada dalam Pesanan: ' + idBil);
    var v = h.getRange(baris, 1, 1, KEPALA_PESANAN.length).getValues()[0];
    if (v[K.STATUS - 1] === S.SIAP) return null;
    if (v[K.STATUS - 1] === S.PROSES && Date.now() - tanda_(baris) < 15 * 60000) return null;
    if (v[K.STATUS - 1] === S.TUNGGU) {
      h.getRange(baris, K.BAYAR).setValue(masa_());
      catatPelanggan_(v);
    }
    tanda_(baris, Date.now());
    h.getRange(baris, K.STATUS).setValue(S.PROSES);
    return { baris: baris, nama: v[K.NAMA - 1], emel: v[K.EMEL - 1], no: v[K.NO - 1] };
  });
  if (!kerja) return false;
  return hantar_(kerja);
}

function hantar_(kerja) {
  var h = helaian_('Pesanan', KEPALA_PESANAN);
  try {
    if (MailApp.getRemainingDailyQuota() < 1) throw new Error('Kuota e-mel hari ini habis');
    var nama = String(kerja.nama).replace(/^'/, '');
    MailApp.sendEmail({
      to: String(kerja.emel).replace(/^'/, ''),
      subject: 'Ebook anda: Ramadan Penuh Makna',
      name: 'Ramadan Penuh Makna',
      body: 'Assalamualaikum ' + nama + ',\n\nTerima kasih kerana membeli Ramadan Penuh Makna. Ebook anda dilampirkan dalam format PDF.\n\n' +
        'No. pesanan: ' + kerja.no + '\nJumlah: RM' + (HARGA_SEN / 100).toFixed(2) + '\n\n' +
        'Simpan e-mel ini supaya anda boleh memuat turun semula ebook. Jika lampiran tidak dapat dibuka, balas e-mel ini.\n\n' +
        'Ebook ini untuk kegunaan anda dan keluarga. Mohon jangan sebarkan kepada umum.',
      attachments: [DriveApp.getFileById(tetapan_('EBOOK_FILE_ID')).getBlob().setName('Ramadan Penuh Makna.pdf')]
    });
  } catch (err) {
    h.getRange(kerja.baris, K.STATUS).setValue(S.BAYAR);
    h.getRange(kerja.baris, K.NOTA).setValue('Gagal hantar, akan dicuba semula: ' + err.message);
    return false;
  }
  h.getRange(kerja.baris, K.STATUS, 1, 3).setValues([[S.SIAP, h.getRange(kerja.baris, K.BAYAR).getValue(), masa_()]]);
  h.getRange(kerja.baris, K.NOTA).setValue('');
  return true;
}

/** Setiap 10 minit: cari bayaran yang callback-nya terlepas, dan e-mel yang gagal. */
function semakBerkala() {
  var h = helaian_('Pesanan', KEPALA_PESANAN), n = h.getLastRow() - 1;
  if (n < 1) return;
  var mula = Math.max(2, n + 1 - 1000 + 1), data = h.getRange(mula, 1, n + 2 - mula, KEPALA_PESANAN.length).getValues(), had = 15;
  for (var i = 0; i < data.length && had > 0; i++) {
    var v = data[i], st = v[K.STATUS - 1], cuba = Number(v[K.SEMAK - 1]) || 0;
    var umur = (Date.now() - baca_(v[K.MASA - 1])) / 60000;
    var perlu = st === S.BAYAR || st === S.PROSES ||
      (st === S.TUNGGU && cuba < 9 && umur > 10 * Math.pow(2, cuba)); // 10, 20, 40 minit ... kira-kira 2 hari
    if (!perlu) continue;
    had--;
    try {
      if (st === S.TUNGGU) h.getRange(mula + i, K.SEMAK).setValue(cuba + 1);
      prosesBayaran_(String(v[K.BIL - 1]).replace(/^'/, ''));
    } catch (err) { console.error(err); }
  }
}

function hantarSemula() {
  var ui = SpreadsheetApp.getUi(), h = SpreadsheetApp.getActiveSheet(), baris = h.getActiveRange().getRow();
  if (h.getName() !== 'Pesanan' || baris < 2) return ui.alert('Pilih satu baris dalam helaian Pesanan dahulu.');
  var v = h.getRange(baris, 1, 1, KEPALA_PESANAN.length).getValues()[0];
  if (v[K.STATUS - 1] === S.TUNGGU || !v[K.EMEL - 1]) return ui.alert('Pesanan ini belum dibayar.');
  if (ui.alert('Hantar ebook kepada ' + v[K.EMEL - 1] + '?', ui.ButtonSet.YES_NO) !== ui.Button.YES) return;
  var ok = hantar_({ baris: baris, nama: v[K.NAMA - 1], emel: v[K.EMEL - 1], no: v[K.NO - 1] });
  ui.alert(ok ? 'Sudah dihantar.' : 'Gagal. Lihat lajur Catatan.');
}

/* ---------- Alat bantu ---------- */

function catatPelanggan_(v) {
  var h = helaian_('Pelanggan', KEPALA_PELANGGAN), baris = cariBaris_(h, 1, v[K.EMEL - 1]), jumlah = Number(v[K.JUMLAH - 1]);
  if (!baris) return h.appendRow([selamat_(v[K.EMEL - 1]), selamat_(v[K.NAMA - 1]), selamat_(v[K.TEL - 1]), masa_(), masa_(), 1, jumlah]);
  var lama = h.getRange(baris, 1, 1, KEPALA_PELANGGAN.length).getValues()[0];
  h.getRange(baris, 2, 1, 6).setValues([[selamat_(v[K.NAMA - 1]), selamat_(v[K.TEL - 1] || lama[2]), lama[3], masa_(),
    Number(lama[5]) + 1, Number(lama[6]) + jumlah]]);
}

function billplz_(kaedah, laluan, muatan) {
  var hos = tetapan_('BILLPLZ_MODE') === 'live' ? 'https://www.billplz.com' : 'https://www.billplz-sandbox.com';
  var pilihan = { method: kaedah, muteHttpExceptions: true,
    headers: { Authorization: 'Basic ' + Utilities.base64Encode(tetapan_('BILLPLZ_API_KEY') + ':') } };
  if (muatan) pilihan.payload = muatan;
  var r = UrlFetchApp.fetch(hos + '/api/v3' + laluan, pilihan), kod = r.getResponseCode();
  if (kod < 200 || kod > 299) throw new Error('Billplz ' + kod + ': ' + r.getContentText().slice(0, 300));
  return JSON.parse(r.getContentText());
}

function tandatanganSah_(p, kunci) {
  if (!p.x_signature) return false;
  var sumber = Object.keys(p).filter(function (k) { return k !== 'x_signature'; })
    .map(function (k) { return k + p[k]; })
    .sort(function (a, b) { a = a.toLowerCase(); b = b.toLowerCase(); return a < b ? -1 : a > b ? 1 : 0; })
    .join('|');
  var kira = Utilities.computeHmacSha256Signature(sumber, kunci, Utilities.Charset.UTF_8)
    .map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join('');
  var beza = kira.length ^ p.x_signature.length;
  for (var i = 0; i < kira.length; i++) beza |= kira.charCodeAt(i) ^ p.x_signature.charCodeAt(i);
  return beza === 0;
}

function telefon_(t) {
  t = String(t || '').replace(/[^\d+]/g, '');
  if (!t) return '';
  if (/^0\d{8,10}$/.test(t)) t = '+6' + t;
  else if (/^60\d{8,10}$/.test(t)) t = '+' + t;
  if (!/^\+\d{9,15}$/.test(t)) throw ralat_('Nombor telefon tidak sah. Contoh: 0123456789');
  return t;
}

function helaian_(nama, kepala) {
  var id = PropertiesService.getScriptProperties().getProperty('SHEET_ID');
  var buku = id ? SpreadsheetApp.openById(id) : SpreadsheetApp.getActiveSpreadsheet();
  var h = buku.getSheetByName(nama);
  if (!h) {
    h = buku.insertSheet(nama);
    h.appendRow(kepala);
    h.setFrozenRows(1);
    h.getRange(1, 1, 1, kepala.length).setFontWeight('bold');
  }
  return h;
}

function cariBaris_(h, lajur, nilai) {
  var n = h.getLastRow() - 1;
  if (n < 1) return 0;
  var v = h.getRange(2, lajur, n, 1).getValues(), cari = String(nilai).replace(/^'/, '');
  for (var i = v.length - 1; i >= 0; i--) if (String(v[i][0]) === cari) return i + 2;
  return 0;
}

function denganKunci_(fn) {
  var kunci = LockService.getScriptLock();
  kunci.waitLock(10000);
  try { var r = fn(); SpreadsheetApp.flush(); return r; } finally { kunci.releaseLock(); }
}

function tanda_(baris, nilai) {
  var p = PropertiesService.getScriptProperties();
  if (nilai === undefined) return Number(p.getProperty('mula_' + baris) || 0);
  p.setProperty('mula_' + baris, String(nilai));
}

/** Semua nilai daripada pembeli disimpan sebagai teks, supaya tidak dibaca sebagai formula. */
function selamat_(t) { t = String(t || '').replace(/^'/, ''); return t ? "'" + t : ''; }
function masa_() { return "'" + Utilities.formatDate(new Date(), ZON, 'yyyy-MM-dd HH:mm:ss'); }
function baca_(t) { return new Date(String(t).replace(/^'/, '').replace(' ', 'T') + '+08:00').getTime(); }
function ralat_(m) { var e = new Error(m); e.untukPembeli = true; return e; }
function webapp_() { return PropertiesService.getScriptProperties().getProperty('WEBAPP_URL') || ScriptApp.getService().getUrl(); }
function tetapan_(k) {
  var v = PropertiesService.getScriptProperties().getProperty(k);
  if (!v) throw new Error('Script property belum diisi: ' + k);
  return v.trim();
}
