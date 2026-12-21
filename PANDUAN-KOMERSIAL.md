# Panduan eRPH Komersial — Satu pelayan portal

Satu pelayan sahaja untuk semua sekolah. Sekolah tidak deploy apa-apa.

## Langkah 1 — Deploy satu pelayan (sekali sahaja)

1. Buka fail `Code.gs`. Di bahagian atas, tukar kata laluan pemilik
   kepada kata laluan sendiri. ID rekod lesen dan ID storan
   pemilik sudah terisi — jangan usik.
2. Buka `panel pelayan pemilik` dalam akaun pemilik, klik
   **New project**, padam kod lalai, tampal seluruh `Code.gs`.
3. Klik **Deploy → New deployment → Perkhidmatan web**. Execute as **Me**,
   Who has access **Anyone**. Klik Deploy dan benarkan akses.
4. Salin URL perkhidmatan web yang berakhir `/exec`.

Siap bila: URL `/exec` disalin. Buka URL itu dalam pelayar — mesej
"Pelayan berfungsi" patut muncul.

## Langkah 2 — Isi URL di satu tempat sahaja

`index.html` baris 5: isi `API_URL` dengan URL tadi.
Baris 6 pautan AI dan baris 7 WhatsApp pemilik kekal.
Panel pemilik guna URL baris 5 yang sama — tiada URL kedua.

## Langkah 3 — Upload app ke GitHub

Upload `index.html`, `style.css`, `app.js`
sebelah-menyebelah dalam repo. Jangan upload `Code.gs`,

## Langkah 4 — Daftar sekolah dalam panel pemilik

1. Buka pautan khas panel pemilik pada index yang sama, contoh `https://kba1008.github.io/Erph/?pemilik=1`, masukkan kata laluan pemilik.
2. Klik tambah sekolah: nama, kod sekolah, tarikh tamat.
3. ID rekod + ID storan sekolah itu:
   - Sekolah ada ID sendiri: tampal ID atau URL penuh. rekod dan
     storan itu mesti dikongsi **akses edit** kepada akaun
     pemilik, jika tidak simpan ditolak dengan mesej jelas.
   - Kosongkan: pangkalan data portal berasingan dicipta automatik dalam
     storan portal pemilik semasa simpan.
4. Kata laluan Master Admin kosongkan untuk dijana automatik unik.
5. Simpan. Terus berkuat kuasa — tiada langkah hantar.
6. Beri pentadbir sekolah pautan portal berkod mereka, contoh
   `https://kba1008.github.io/Erph/?sekolah=KBA1008`, bersama
   kata laluan Master Admin sekolah itu.

SK Selama didaftarkan sama seperti sekolah lain dengan kod
KBA1008 dan ID rekod/storan baharu yang pemilik tetapkan.
Data lama hanya berpindah jika disalin manual ke pangkalan data portal baharu.

## Operasi harian

- Lanjut/sekat lesen, edit ID rekod, lihat ringkasan rekod sekolah
  dan audit: semua dalam panel pemilik, terus berkuat kuasa.
- Sekolah lupa kata laluan Master: lihat pada kad sekolah atau
  tekan RESET KATA LALUAN MASTER, beri kod baharu.
- Master Admin sekolah boleh tukar kata laluan sendiri dalam
  portal; rekod panel pemilik terus dikemas kini.
- Tarikh tamat hanya pemilik dan Master Admin sekolah nampak.
  Lesen tamat/disekat: portal sekolah berhenti dengan mesej umum
  dan butang WhatsApp perbaharui.

## Had jujur

- Pelayan berjalan dalam akaun pemilik; kuota akaun pemilik
  dikongsi semua sekolah.
- Rekod auto dalam storan portal pemilik dikongsi pautan akses edit.
  Sekolah digalakkan beri ID sendiri dan kongsi akses edit hanya
  kepada akaun pemilik untuk privasi lebih baik.
- Kata laluan Master disimpan boleh dibaca pemilik untuk
  tujuan lihat/reset — nyatakan dalam perjanjian lesen.
- Kod panel pemilik kini dalam fail awam GitHub (index yang
  sama), dilindungi kata laluan pemilik yang disemak di
  pelayan Code.gs. Jangan kongsi pautan ?pemilik=1 dan guna
  kata laluan pemilik yang kuat.

KEMAS KINI PEMBAIKAN AUDIT LIVE (2026-12-21)
-------------------------------------------
- Kod sekolah salah/tidak wujud kini papar skrin "Kod Sekolah
  Tidak Dijumpai" dengan medan masuk kod betul (lesen tamat
  sebenar kekal skrin lesen tamat). Loading tidak tergantung.
- Portal kosong: ayat mesra portal baru disediakan untuk
  guru/awam; Master Admin nampak panduan langkah mula.
  Kumpulan baharu dapat folder MAKLUMAT UTAMA + MINGGU 1-44
  automatik; kumpulan lama ada butang CIPTA SEMUA FOLDER
  MINGGU pada panel kumpulan.
- Identiti sesi (nama/peranan + sekolah) papar pada bar atas;
  sesi kekal selepas refresh, hanya Keluar tamatkan sesi.
- Branding sekolah terakhir disimpan dalam peranti dan
  dipapar serta-merta; popup log masuk guna logo+nama sekolah.
- Popup log masuk: tab aktif jelas, butang Google kedua-dua
  tab, butang Google kedua-dua tab.
- Penapis papan pendahulu satu aktif jelas + label ikut
  pilihan; kontras kad matrik diperkuat; kaki portal
  Bantuan/Privasi/Hubungi Pentadbir; butang dashboard tidak
  menutup kandungan telefon.

LANGKAH PASANG KEMAS KINI INI
-----------------------------
1. Salin API_URL baris 5 yang sudah diisi dalam repo live ke
   baris 5 index.html baharu — JANGAN timpa dengan baris
   kosong.
2. Upload index.html, style.css, app.js ke GitHub. Zip
   eRPH-Upload-GitHub-Sahaja-3-Fail.zip hanya ada tiga fail
   ini dan selamat diupload semua isinya.
3. Code.gs berubah: tampal semula dalam pelayan portal dan
   Deploy > Manage deployments > Edit > New version supaya
   URL kekal sama. JANGAN upload Code.gs ke GitHub awam —
   kata laluan pemilik ada di dalamnya. Jika Code.gs pernah
   terupload ke repo awam, padam fail itu dari GitHub dan
   TUKAR kata laluan pemilik kepada yang baharu sebelum
   deploy, kerana sejarah GitHub masih menyimpan yang lama.

LOG MASUK GOOGLE DELIMA — RALAT 400 origin_mismatch
--------------------------------------------------
Ini tetapan Google Cloud Console pemilik, bukan kod app.
Langkah tepat (sekali sahaja):
1. Buka console.cloud.google.com dengan akaun Google yang
   sama yang mencipta OAuth client log masuk portal ini.
2. Menu APIs & Services > Credentials.
3. Klik OAuth 2.0 Client ID jenis Web application yang
   digunakan portal ini (client yang sama seperti dalam
   index.html — jangan cipta client baharu).
4. Pada Authorized JavaScript origins, klik ADD URI dan
   tambah tepat: https://milokopi01.github.io
   (tanpa laluan repo, tanpa garis miring di hujung).
5. Klik SAVE. Tunggu beberapa minit, kemudian uji butang
   log masuk Google pada portal sekolah.
Selagi origin belum ditambah, butang Google akan gagal —
tambah origin itu dahulu sebelum guru guna portal.


KEMAS KINI LOG MASUK GOOGLE SAHAJA (2026-12-21)
----------------------------------------------
- Popup log masuk dibersihkan: kotak nota panjang, borang
  emel + kata laluan, butang LOG MASUK DENGAN EMEL dan
  Lupa kata laluan dibuang. Guru dan pentadbir log masuk
  dengan akaun Google sahaja — Gmail biasa atau DELIMa,
  tiada sekatan domain emel.
- Tab DAFTAR: tekan Sign in with Google; akaun portal
  didaftarkan automatik guna nama dan emel Google, terus
  log masuk. Selepas daftar, maklumkan pentadbir sekolah
  supaya emel dimasukkan ke kumpulan yang betul (tagging
  kekal kerja pentadbir).
- Pautan "Log masuk Google tidak berfungsi?" membuka popup
  bantuan ringkas: cuba lagi atau hubungi pentadbir
  sekolah / WhatsApp bantuan.
- Langkah pasang: salin API_URL baris 5 live ke index.html
  baharu, upload index.html + style.css + app.js ke GitHub
  (zip selamat 3 fail), tampal Code.gs dalam pelayan portal
  dan deploy New version. Jangan upload Code.gs ke GitHub
  awam.
