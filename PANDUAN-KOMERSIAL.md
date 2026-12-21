# Panduan Pakej Komersial eRPH — Langkah Demi Langkah

Panduan ini untuk Naim sahaja. Ikut satu langkah pada satu masa, siap satu
langkah baru pergi langkah seterusnya. Jangan lompat.

Fail yang terlibat dalam panduan ini:

| Fail | Kegunaan |
| --- | --- |
| `lesen/Code.gs` | Pelayan lesen pusat (milik Naim) |
| `lesen/panel-pemilik.html` | Panel pemilik untuk daftar/lanjut/sekat sekolah |
| `app/index.html` | App eRPH yang dibuka sekolah |
| `app/style.css` | Gaya paparan app |
| `app/app.js` | Logik app |
| `app/Code.gs` | Pelayan app setiap sekolah (deploy dalam akaun sekolah) |

**Peraturan paling penting, jangan langgar:**
Semua fail `Code.gs` — iaitu `lesen/Code.gs` dan `app/Code.gs` — **JANGAN
upload ke GitHub awam**. Fail-fail itu hanya ditampal dalam Apps Script.
Yang upload ke GitHub hanya `app/index.html`, `app/style.css` dan `app/app.js`.

---

## Langkah 1 — Deploy pelayan lesen (`lesen/Code.gs`)

Tujuan: hidupkan pelayan lesen pusat dalam akaun Google Naim sendiri.
Buat sekali sahaja.

1. Buka fail `lesen/Code.gs` dalam pakej ini. Salin **seluruh** kandungannya.
2. Buka `script.google.com` dalam pelayar. Pastikan log masuk akaun Google
   Naim sendiri (akaun pemilik), bukan akaun sekolah.
3. Klik **New project** (projek baharu).
4. Namakan projek itu, contohnya `eRPH Pelayan Lesen`. Klik nama projek di
   atas untuk tukar nama, kemudian simpan.
5. Dalam editor, fail `Code.gs` lalai sudah terbuka. Padam semua kod lalai
   di dalamnya, kemudian tampal kod dari `lesen/Code.gs` tadi.
6. Cari baris `KATA_LALUAN_PEMILIK` di bahagian atas kod. Tukar nilainya
   kepada kata laluan pemilik pilihan Naim sendiri. Kata laluan ini yang
   Naim guna untuk log masuk `lesen/panel-pemilik.html` nanti.
   - Jangan guna kata laluan yang sama dengan kata laluan lain.
   - Jangan kongsi kata laluan ini dengan sesiapa, termasuk sekolah pembeli.
7. Tekan **Ctrl+S** (atau klik ikon simpan) untuk simpan projek.
8. Klik butang **Deploy** di atas kanan, pilih **New deployment**.
9. Klik ikon gear di sebelah "Select type", pilih **Web app**.
10. Isi tetapan deployment tepat seperti ini:
    - **Execute as:** `Me` (akaun Naim)
    - **Who has access:** `Anyone`
11. Klik **Deploy**.
12. Jika Google minta kebenaran (Authorize access), klik **Authorize access**,
    pilih akaun Naim, dan benarkan. Jika keluar amaran "Google hasn't
    verified this app", klik **Advanced**, kemudian klik pautan
    **Go to ... (unsafe)** di bawah, kemudian **Allow**. Amaran ini normal
    untuk projek Apps Script sendiri.
13. Selepas deploy berjaya, Google papar **Web app URL** yang berakhir dengan
    `/exec`. Klik **Copy** untuk salin URL itu.
14. Simpan URL itu di tempat selamat. URL ini dipanggil `LICENSE_API_URL`
    dalam langkah seterusnya. Jangan beri URL ini kepada sekolah pembeli
    sebagai pautan untuk dibuka — sekolah hanya terima pautan app pada
    Langkah 6.

Siap Langkah 1 bila: Naim ada satu URL pelayan lesen berakhir `/exec`
disalin dan disimpan.

> Nota: Jika kod `lesen/Code.gs` diubah pada masa depan, deploy semula
> dengan **Deploy → Manage deployments → edit (ikon pensel) → Version:
> New version → Deploy** supaya URL `/exec` yang sama kekal. Jangan buat
> deployment baharu yang menghasilkan URL lain, nanti `LICENSE_API_URL`
> dalam app dan panel pemilik jadi tidak sepadan.

---

## Langkah 2 — Isi `LICENSE_API_URL` dan `WHATSAPP_PEMILIK` dalam `app/index.html`

Tujuan: sambungkan app kepada pelayan lesen yang baru dideploy.

1. Buka fail `app/index.html`.
2. Pergi ke **baris 7**. Isi `LICENSE_API_URL` dengan URL pelayan lesen
   yang disalin pada Langkah 1. Pastikan URL itu berakhir `/exec` dan
   berada dalam tanda petik.
3. Pergi ke **baris 8**. Isi `WHATSAPP_PEMILIK` dengan nombor WhatsApp
   Naim dalam format antarabangsa tanpa tanda `+`, tanpa ruang dan tanpa
   sengkang. Contoh format sahaja: `60123456789`.
   Nombor ini yang sekolah tekan bila lesen tamat dan mereka mahu
   perbaharui.
4. **Jangan ubah `API_URL` pada baris 5.** Itu pautan pelayan sedia ada
   untuk SK Selama. Baris 5 itu juga yang akan disalin pada Langkah 4.
5. Simpan fail `app/index.html`.

Siap Langkah 2 bila: baris 7 ada URL pelayan lesen, baris 8 ada nombor
WhatsApp Naim, baris 5 tidak disentuh.

---

## Langkah 3 — Upload app ke repo GitHub sedia ada

Tujuan: terbitkan app versi komersial ke pautan GitHub Pages sedia ada.

1. Buka repo GitHub eRPH sedia ada (repo yang sama yang hos app sekarang).
2. Upload **tiga fail ini sahaja**, sebelah-menyebelah dalam folder yang
   sama (akar repo), menggantikan fail lama yang sama nama:
   - `app/index.html`
   - `app/style.css`
   - `app/app.js`
3. Ketiga-tiga fail mesti duduk sebelah-menyebelah. Jangan letak
   `index.html` di satu folder dan `style.css`/`app.js` di folder lain —
   app tidak akan jumpa fail gayanya dan paparan jadi rosak.
4. **JANGAN upload** fail-fail ini ke GitHub awam:
   - `lesen/Code.gs`
   - `app/Code.gs`
   - `lesen/panel-pemilik.html` (panel ini untuk Naim sahaja, buka dari
     peranti Naim sendiri)
5. Commit perubahan itu.
6. Tunggu GitHub Pages siap terbit (biasanya beberapa minit), kemudian
   buka pautan app dan buat hard refresh (tarik untuk refresh pada telefon,
   atau Ctrl+Shift+R pada komputer) supaya cache lama tidak mengganggu.

Siap Langkah 3 bila: pautan app dibuka dan paparan eRPH keluar seperti
biasa selepas hard refresh.

---

## Langkah 4 — Daftar sekolah pertama: SK Selama (kod `KBA1008`)

Tujuan: masukkan SK Selama sebagai sekolah pertama dalam pelayan lesen,
guna pelayan app sedia ada SK Selama.

1. Buka fail `lesen/panel-pemilik.html` untuk diedit dahulu.
2. Di bahagian atas fail itu ada `LICENSE_API_URL`. Isi dengan URL pelayan
   lesen yang sama seperti Langkah 1 dan Langkah 2 (berakhir `/exec`).
   Simpan fail.
3. Buka `lesen/panel-pemilik.html` dalam pelayar (klik dua kali fail itu,
   atau buka dari peranti Naim).
4. Log masuk dengan kata laluan pemilik yang ditetapkan pada
   `KATA_LALUAN_PEMILIK` dalam Langkah 1.
5. Pilih tambah/daftar sekolah baharu. Isi tepat seperti ini:
   - **Kod sekolah:** `KBA1008`
   - **Nama sekolah:** `SK Selama`
   - **apiUrl:** salin nilai `API_URL` dari **baris 5** fail
     `app/index.html` dan tampal di ruangan apiUrl ini. Ini pautan pelayan
     sedia ada SK Selama — jangan taip semula dengan mata, salin dan tampal
     supaya tiada aksara tercicir.
   - **Tarikh tamat:** pilih tarikh tamat lesen SK Selama.
   - **ID Sheet** dan **ID folder Drive:** isi ID database SK Selama
     sedia ada (salin dari URL Sheet/folder seperti diterangkan dalam
     borang panel — boleh tampal URL penuh, panel ambil ID-nya).
6. Klik simpan/daftar, kemudian tekan butang **HANTAR KE SEKOLAH** pada
   kad `KBA1008`. Popup berjaya akan sebut nama Sheet dan nama folder
   yang disimpan di pelayan sekolah. Hantaran pertama ini menetapkan
   kunci lesen sekolah di pelayan SK Selama — buat langkah ini sendiri,
   jangan serah kepada orang lain.
7. Sahkan sekolah `KBA1008` muncul dalam senarai sekolah pada panel
   pemilik, dengan nama, apiUrl dan tarikh tamat yang betul.

Siap Langkah 4 bila: `KBA1008` ada dalam senarai panel pemilik dan
tarikh tamatnya belum lepas.

---

## Langkah 5 — Uji pautan `?sekolah=KBA1008`

Tujuan: sahkan app kenal SK Selama melalui pautan berkod sekolah.

1. Buka pautan app sedia ada dan tambah `?sekolah=KBA1008` di hujungnya.
   Bentuknya: `pautan-app-sedia-ada/?sekolah=KBA1008`
2. Semak satu-satu:
   - [ ] Paparan eRPH terbuka tanpa skrin lesen tamat/disekat.
   - [ ] Nama sekolah yang terpapar ialah SK Selama.
   - [ ] Log masuk guru/admin sedia ada masih berfungsi.
   - [ ] Data sedia ada (guru, kumpulan, hantaran) masih kelihatan seperti
         sebelum ini.
3. Jika paparan tidak betul, jangan ubah apa-apa lagi dahulu. Semak ikut
   urutan ini:
   - `LICENSE_API_URL` baris 7 `app/index.html` sudah diisi dan sama dengan
     URL Langkah 1?
   - Kod pada pautan tepat `KBA1008` (huruf besar, tiada ruang)?
   - Dalam panel pemilik, tarikh tamat `KBA1008` belum lepas dan sekolah
     tidak disekat?
   - apiUrl `KBA1008` dalam panel pemilik sama tepat dengan `API_URL`
     baris 5 `app/index.html`?
   - Sudah hard refresh selepas upload GitHub pada Langkah 3?
4. Ulang uji selepas setiap satu pembetulan. Jangan betulkan banyak benda
   serentak — nanti tidak tahu mana satu yang sebenarnya punca.

Siap Langkah 5 bila: pautan `?sekolah=KBA1008` buka app SK Selama dengan
data sedia ada. Selepas ini mod multi-sekolah dikira live untuk sekolah
pertama.

---

## Langkah 6 — Setup sekolah pembeli baharu

Buat langkah ini setiap kali ada sekolah baharu membeli langganan.
Satu sekolah = satu Sheet + satu folder Drive + satu pelayan app sekolah
itu + satu rekod dalam panel pemilik.

### 6.1 Database sekolah: ID sendiri ATAU auto database pemilik

Medan ID Sheet dan ID folder Drive dalam panel pemilik ialah **pilihan**:

- **Sekolah beri ID sendiri (digalakkan, privasi penuh):** salin (Make a
  copy) Google Sheet templat eRPH dan sediakan folder Drive dalam akaun
  sekolah itu. Sekolah beri **ID Sheet** dan **ID folder Drive** mereka
  (atau URL penuh) kepada Naim untuk diisi pada Langkah 6.3. Kad sekolah
  akan berlencana **DATABASE SEKOLAH**.
- **Sekolah tidak beri ID (auto database pemilik):** biarkan medan ID
  kosong. Semasa Naim tekan **HANTAR KE SEKOLAH**, pelayan lesen pusat
  (berjalan dalam akaun Naim) auto-cipta database **berasingan** untuk
  sekolah itu dalam akaun/Drive Naim: satu Sheet
  `eRPH Database - KOD NamaSekolah` dengan tab templat lengkap dan satu
  folder `eRPH Fail - KOD NamaSekolah`. ID baharu disimpan dalam rekod
  sekolah dan dihantar ke pelayan sekolah. Kad sekolah berlencana
  **DATABASE PEMILIK (AUTO)**. Tekan hantar semula tidak mencipta pendua.
  Jika hanya satu ID kosong, yang kosong sahaja dicipta auto; ID yang
  diberi kekal digunakan.
- **Tradeoff privasi mod auto:** Sheet/folder auto-cipta dikongsi
  **pautan editor (anyone with link can edit)** supaya akaun pelayan
  sekolah boleh mengaksesnya — sesiapa yang ada pautan boleh edit.
  Nyatakan ini kepada sekolah dan cadangkan mereka beri ID sendiri
  untuk privasi penuh. Penciptaan auto direkod dalam audit panel.
- Jangan kongsi Sheet/folder yang sama antara dua sekolah, dan jangan
  guna Sheet SK Selama untuk sekolah pembeli — mod auto pun mencipta
  database berasingan setiap sekolah, bukan berkongsi satu database.

### 6.2 Deploy `app/Code.gs` dalam akaun sekolah

1. Log masuk akaun Google sekolah pembeli (akaun milik sekolah itu,
   bukan akaun Naim dan bukan akaun peribadi guru).
2. Buka `script.google.com` dalam akaun sekolah itu, klik **New project**.
3. Namakan projek ikut sekolah, contohnya `eRPH - Nama Sekolah`.
4. Padam kod lalai dalam `Code.gs` projek itu, tampal seluruh kandungan
   fail `app/Code.gs` dari pakej ini.
5. **Tidak perlu edit ID Sheet atau ID folder dalam kod.** ID dalam kod
   hanya nilai lalai; ID sebenar sekolah itu Naim ejas dalam panel
   kawalan pemilik dan hantar dengan butang **HANTAR KE SEKOLAH**
   (Langkah 6.3). Tetapan itu berkuat kuasa serta-merta tanpa deploy
   semula.
6. Tekan **Ctrl+S** untuk simpan.
7. Klik **Deploy → New deployment**, klik ikon gear, pilih **Web app**.
8. Isi tetapan tepat seperti ini:
   - **Execute as:** `Me` (akaun sekolah itu)
   - **Who has access:** `Anyone`
9. Klik **Deploy**, benarkan kebenaran (Authorize) dengan akaun sekolah
   itu jika diminta, sama seperti Langkah 1 nombor 12.
10. Salin **Web app URL** sekolah itu yang berakhir `/exec`. URL ini ialah
    `apiUrl` sekolah tersebut untuk Langkah 6.3.

> `app/Code.gs` hanya ditampal dalam Apps Script akaun sekolah. Fail ini
> tetap **jangan upload ke GitHub awam**.

### 6.3 Daftar sekolah itu dalam panel pemilik

1. Buka `lesen/panel-pemilik.html` dan log masuk sebagai pemilik.
2. Pilih tambah/daftar sekolah baharu. Isi:
   - **Kod sekolah:** kod rasmi sekolah itu (huruf besar, contoh format
     `KBA1008`)
   - **Nama sekolah:** nama penuh sekolah itu
   - **apiUrl:** URL `/exec` sekolah itu dari Langkah 6.2 nombor 10
     (salin dan tampal, jangan taip semula)
   - **Tarikh tamat:** tarikh tamat langganan yang dibayar sekolah itu
   - **ID Sheet (pilihan):** ID Sheet sekolah itu dari Langkah 6.1
     (boleh tampal URL penuh), ATAU kosong untuk auto database pemilik
   - **ID folder Drive (pilihan):** ID folder sekolah itu, ATAU kosong
     untuk auto database pemilik
3. Klik simpan/daftar dan sahkan sekolah itu muncul dalam senarai panel
   pemilik dengan lencana **DATABASE SEKOLAH** (ID diberi) atau
   **DATABASE PEMILIK (AUTO)** (ID kosong).
4. Tekan butang **HANTAR KE SEKOLAH** pada kad sekolah itu. Jika ID
   kosong, database auto pemilik dicipta dahulu (popup pengesahan dan
   popup berjaya akan menyebutnya), ID diisi ke rekod, kemudian dihantar.
   Sahkan popup berjaya menyebut nama Sheet dan nama folder.
   Hantaran pertama ini menetapkan kunci lesen sekolah di pelayan
   mereka — Naim buat sendiri semasa setup, jangan serah langkah ini
   kepada sekolah atau orang lain.
5. Jika popup kata ID tidak boleh diakses: Sheet/folder itu mesti boleh
   dibuka oleh akaun Google yang deploy pelayan sekolah (akaun sekolah
   pada Langkah 6.2). Betulkan perkongsian Sheet/folder itu atau ID-nya
   dalam panel pemilik, simpan, kemudian tekan **HANTAR KE SEKOLAH**
   semula. Selagi hantaran belum berjaya, tetapan lama/lalai kekal
   digunakan dan tiada apa-apa yang rosak.
6. Bila-bila masa Naim mahu tukar database sekolah itu (Sheet atau
   folder baharu): tekan **Edit** pada kad sekolah, tukar ID, simpan,
   kemudian tekan **HANTAR KE SEKOLAH** semula. Tidak perlu deploy
   semula pelayan sekolah.

### 6.4 Beri pautan dan QR kepada sekolah

1. Pautan sekolah itu ialah pautan app sedia ada ditambah kod sekolahnya:
   `pautan-app-sedia-ada/?sekolah=KODSEKOLAH`
   Ganti `KODSEKOLAH` dengan kod rasmi sekolah itu, contohnya
   `?sekolah=KBA1008` untuk SK Selama.
2. Jana kod QR daripada pautan penuh itu (pautan yang sudah ada
   `?sekolah=KODSEKOLAH`).
3. Uji sendiri dahulu: imbas QR itu dengan telefon Naim dan sahkan app
   sekolah yang betul terbuka. Jangan hantar QR yang belum diuji.
4. Hantar kepada pentadbir sekolah: pautan penuh + QR. Terangkan pautan
   itu khusus untuk sekolah mereka — guru sekolah itu mesti guna pautan
   berkod tersebut, bukan pautan kosong tanpa `?sekolah=`.

### 6.5 Pentadbir set TETAPAN SEKOLAH dalam panel Master

1. Pentadbir sekolah buka pautan `?sekolah=KODSEKOLAH` mereka dan log
   masuk panel Master sekolah mereka.
2. Dalam blok **TETAPAN SEKOLAH**, pentadbir isi:
   - Nama sekolah
   - Logo sekolah
   - Warna tema sekolah
3. Klik simpan, kemudian refresh pautan sekolah itu.
4. Sahkan nama/logo/warna baharu terpapar pada app sekolah itu, dan
   paparan SK Selama pada `?sekolah=KBA1008` tidak berubah. Setiap
   sekolah hanya nampak tetapan dan data sekolah sendiri.

### 6.6 Uji bersama sekolah sebelum serah penuh

- [ ] Pentadbir boleh log masuk panel Master.
- [ ] Seorang guru boleh daftar/log masuk melalui pautan berkod sekolah.
- [ ] Hantaran RPH ujian masuk dan kelihatan pada tempatnya.
- [ ] Nama/logo/warna sekolah betul selepas refresh.
- [ ] Tarikh tamat dalam panel pemilik sama dengan tempoh yang dibayar.

Siap Langkah 6 bila: sekolah pembeli buka pautan/QR mereka sendiri,
nampak nama dan data sekolah mereka sahaja, dan rekod mereka wujud dalam
panel pemilik dengan tarikh tamat yang betul.

---

## Langkah 7 — Perbaharui lesen dan sekat sekolah

### Perbaharui (lanjut tarikh tamat)

1. Semak bayaran sekolah itu sudah benar-benar masuk dahulu. Jangan
   lanjut lesen berdasarkan janji bayaran.
2. Buka `lesen/panel-pemilik.html`, log masuk sebagai pemilik.
3. Cari sekolah itu ikut kod sekolahnya dalam senarai.
4. Lanjut **tarikh tamat** mengikut tempoh baharu yang dibayar.
5. Klik simpan.
6. Maklumkan sekolah supaya refresh pautan `?sekolah=KODSEKOLAH` mereka
   dan sahkan app kembali terbuka seperti biasa (jika sebelum ini lesen
   sudah tamat).

### Sekat (bila perlu)

1. Sekat hanya bila perlu, contohnya langganan tamat dan tidak diperbaharui
   selepas dimaklumkan, atau ada pelanggaran perjanjian lesen.
2. Buka `lesen/panel-pemilik.html`, log masuk sebagai pemilik.
3. Cari sekolah itu ikut kod sekolahnya dan pilih **sekat** untuk sekolah
   tersebut. Sahkan tindakan itu.
4. Uji pautan `?sekolah=KODSEKOLAH` sekolah itu dan sahkan aksesnya
   memang tersekat/tamat seperti sepatutnya.
5. Bila sekolah sudah bayar dan mahu sambung: nyahsekat sekolah itu dalam
   panel pemilik **dan** lanjut tarikh tamatnya (Langkah 7 bahagian
   Perbaharui). Buat kedua-duanya, kemudian uji pautan mereka sekali lagi.


## Kata laluan Master Admin setiap sekolah

Setiap sekolah ada kata laluan Master Admin yang **unik** — bukan kod
yang sama untuk semua sekolah.

1. Semasa daftar sekolah dalam panel pemilik, medan kata laluan Master
   Admin boleh dikosongkan untuk dijana automatik, atau Naim isi sendiri
   (minimum 6 aksara). Popup berjaya memaparkan kata laluan itu — beri
   kepada pentadbir sekolah, kemudian tekan **HANTAR KE SEKOLAH** supaya
   kata laluan itu berkuat kuasa di pelayan sekolah.
2. Pentadbir sekolah log masuk melalui **Akses Master Admin** dengan kata
   laluan sekolah mereka. Semakan dibuat di pelayan sekolah, bukan kod
   dalam app.
3. Master Admin sekolah boleh tukar kata laluan sendiri dalam panel
   KAWALAN PUSAT, blok **TUKAR KATA LALUAN MASTER ADMIN** (kata laluan
   semasa + baharu + sahkan). Rekod dalam panel pemilik dikemas kini
   automatik; jika popup menyatakan rekod pemilik belum segerak, sekolah
   perlu hubungi Naim untuk segerakkan.
4. **Jika sekolah lupa kata laluan:** sekolah hubungi Naim. Dalam panel
   pemilik, kad sekolah memaparkan kata laluan Master semasa (butang
   **Tunjuk** / **Salin**) — Naim boleh beritahu semula kata laluan itu,
   atau tekan **RESET KATA LALUAN MASTER** untuk jana/isi kata laluan
   baharu. Kata laluan baharu dihantar terus ke pelayan sekolah dan
   berkuat kuasa serta-merta; kata laluan lama tidak lagi boleh
   digunakan. Beri kata laluan baharu kepada pentadbir sekolah.
5. Kata laluan Master disimpan dalam bentuk yang boleh dibaca pemilik
   supaya aliran lupa kata laluan di atas boleh dibuat. Perkara ini
   **mesti dinyatakan dalam perjanjian lesen** setiap sekolah: pemilik
   sistem boleh melihat dan mereset kata laluan Master Admin sekolah
   untuk tujuan sokongan. Jangan akses kata laluan sekolah secara
   senyap tanpa dinyatakan dalam perjanjian.

---

## Had jujur — baca sebelum jual kepada sekolah pertama

- Selagi `LICENSE_API_URL` baris 7 `app/index.html` belum diisi **dan**
  pelayan lesen `lesen/Code.gs` belum dideploy (Langkah 1–2), mod
  multi-sekolah **belum live**. App yang live sekarang masih mod satu
  sekolah seperti sedia ada. Jangan jual atau janji tarikh mula kepada
  sekolah pembeli sebelum Langkah 1–5 siap dan diuji.
- Pengesahan sebenar perlu dibuat di peranti Naim sendiri: buka pautan
  `?sekolah=KBA1008` pada telefon Naim, log masuk, dan semak data selepas
  upload GitHub. Ujian di tempat lain tidak menggantikan ujian peranti
  sebenar ini.
- Database auto pemilik hanya auto pada bahagian database: sekolah
  tetap perlu deploy pelayan sekolah sekali (Langkah 6.2) dan beri
  `apiUrl`. Tanpa apiUrl, butang **HANTAR KE SEKOLAH** ditolak jelas.
  Sheet/folder auto dikongsi pautan editor — tradeoff privasi yang
  mesti dinyatakan kepada sekolah; ID sendiri lebih privasi.
- Sheet dan folder Drive setiap sekolah mesti boleh diakses oleh akaun
  Google yang deploy pelayan sekolah itu; jika tidak, butang
  **HANTAR KE SEKOLAH** akan ditolak dengan mesej jelas dan tetapan
  tidak disimpan. Hantaran pertama menetapkan kunci lesen di pelayan
  sekolah — buat hantaran pertama itu sendiri semasa setup sekolah,
  kerana sesiapa yang menghantar dahulu dengan kunci lesen sekolah itu
  akan menetapkan kuncinya.
- Akses pemilik ke data sekolah mesti dinyatakan dengan jelas dalam
  perjanjian lesen dengan setiap sekolah pembeli: Naim sebagai pemilik
  sistem boleh mengakses data sekolah melalui panel pemilik untuk tujuan
  sokongan dan penyelenggaraan, termasuk melihat dan mereset kata
  laluan Master Admin sekolah jika sekolah lupa, dan sekolah bersetuju
  dengan akses itu semasa melanggan. Jangan akses data atau kata laluan
  sekolah secara senyap tanpa dinyatakan dalam perjanjian.

---

## Senarai semak akhir

- [ ] Langkah 1: `lesen/Code.gs` dideploy (Execute as Me / Anyone), URL
      `/exec` pelayan lesen disalin dan disimpan.
- [ ] Langkah 2: `LICENSE_API_URL` baris 7 dan `WHATSAPP_PEMILIK` baris 8
      `app/index.html` diisi; `API_URL` baris 5 tidak diubah.
- [ ] Langkah 3: `app/index.html`, `app/style.css`, `app/app.js` upload
      sebelah-menyebelah ke repo GitHub sedia ada; tiada `Code.gs` diupload.
- [ ] Langkah 4: `lesen/panel-pemilik.html` diisi `LICENSE_API_URL`,
      log masuk berjaya, SK Selama `KBA1008` didaftar dengan apiUrl dari
      `API_URL` baris 5 dan tarikh tamat.
- [ ] Langkah 5: pautan `?sekolah=KBA1008` diuji di peranti Naim, data
      sedia ada kelihatan.
- [ ] Langkah 6 (setiap sekolah pembeli): sekolah beri ID Sheet + ID
      folder kepada Naim ATAU ID dikosongkan untuk auto database pemilik
      (lencana kad disemak, tradeoff pautan editor dimaklumkan), `app/Code.gs`
      dideploy dalam akaun sekolah (tanpa edit ID dalam kod), sekolah
      didaftar dalam panel pemilik dengan ID tersebut, butang
      **HANTAR KE SEKOLAH** ditekan dan popup berjaya menyebut nama
      Sheet/folder, pautan `?sekolah=KOD` + QR diuji dan diberi,
      pentadbir set TETAPAN SEKOLAH (nama/logo/warna).
- [ ] Langkah 7: perbaharui hanya selepas bayaran disemak; sekat/nyahsekat
      melalui panel pemilik dan diuji pada pautan sekolah itu.
