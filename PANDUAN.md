# Panduan pasang kedai ebook

Aliran: borang laman web → bil Billplz → pembeli bayar → Apps Script sahkan bayaran → ebook dihantar ke e-mel → rekod dalam Google Sheet.

Jangan hantar kunci Billplz kepada sesiapa atau simpan dalam GitHub. Kunci hanya diisi dalam Script properties.

## A. Google (kira-kira 10 minit)

1. Muat naik `Ramadan Penuh Makna.pdf` ke Google Drive. Buka fail itu dan salin ID dalam pautannya: `drive.google.com/file/d/ID-DI-SINI/view`. Tidak perlu kongsi fail kepada umum.
2. Buka [sheets.new](https://sheets.new) dan namakan "Kedai Ramadan Penuh Makna".
3. Pilih **Extensions > Apps Script**. Padam kod yang ada, tampal semua isi `google-apps-script/Kod.gs`, kemudian simpan.
4. Klik **Deploy > New deployment > Web app**. Pilih **Execute as: Me** dan **Who has access: Anyone**. Klik Deploy, benarkan akses, dan salin URL yang berakhir dengan `/exec`.
5. Buka **Project Settings > Script properties** dan isi:

| Property | Nilai |
| --- | --- |
| `BILLPLZ_API_KEY` | Secret Key Billplz |
| `BILLPLZ_XSIGNATURE` | X Signature Key Billplz |
| `BILLPLZ_COLLECTION_ID` | ID koleksi Billplz |
| `BILLPLZ_MODE` | `sandbox` semasa ujian, `live` untuk jualan sebenar |
| `EBOOK_FILE_ID` | ID daripada langkah 1 |
| `SITE_URL` | URL laman Render |
| `WEBAPP_URL` | URL `/exec` daripada langkah 4 |

6. Kembali ke Editor, pilih fungsi `pasang`, klik **Run** dan benarkan akses. Log patut memaparkan "Siap" dan pautan Google Sheet. Jika skrip tidak dibuat dari dalam Sheet, Sheet baharu dicipta secara automatik.

## B. Billplz

1. Untuk ujian, buat akaun di billplz-sandbox.com. Akaun dan kuncinya berasingan daripada akaun sebenar.
2. Buat satu Collection dan salin ID-nya.
3. Dalam tetapan akaun, salin Secret Key dan X Signature Key. Aktifkan X Signature untuk callback dan redirect.

## C. Render

Isi Environment pada static site: `APPS_SCRIPT_URL` (URL `/exec`), `PENULIS`, dan `HUBUNGI` (e-mel atau nombor WhatsApp). Semua nilai ini dipaparkan kepada umum.

## D. Uji sebelum jual

1. Dalam mod sandbox, beli guna e-mel anda sendiri.
2. Pastikan ebook sampai, dan status dalam helaian Pesanan ialah "EBOOK DIHANTAR".
3. Tukar kunci dan ID koleksi kepada akaun sebenar, dan tukar `BILLPLZ_MODE` kepada `live`.
4. Buat satu pembelian sebenar sebelum mula iklan.

## Perkara biasa

- **Pembeli tidak terima ebook:** dalam helaian Pesanan, pilih barisnya, kemudian **Kedai ebook > Hantar semula ebook**. Jika menu itu tiada (skrip dibuat berasingan daripada Sheet), tukar Status kepada `DIBAYAR` dan ebook dihantar semula dalam masa 10 minit.
- **Had e-mel:** akaun Gmail biasa boleh menghantar kepada 100 penerima sehari, Google Workspace 1,500. Pesanan yang melebihi had dihantar secara automatik selepas kuota pulih.
- **Tukar harga:** ubah `HARGA_SEN` dalam `Kod.gs` dan semua "RM19.90" dalam laman web. Ubah juga `19.90` dalam `pixel.js` dan `beli.js`.
- **Selepas mengubah kod:** Deploy > Manage deployments > Edit > New version. URL kekal sama.
- **Kemas kini ebook:** klik kanan fail dalam Drive > Manage versions. ID fail kekal sama.
