# Panduan eRPH Komersial — Satu Apps Script

Satu script sahaja untuk semua sekolah. Sekolah tidak deploy apa-apa.

## Langkah 1 — Deploy satu script (sekali sahaja)

1. Buka fail `Code.gs`. Di bahagian atas, tukar kata laluan pemilik
   kepada kata laluan sendiri. ID Sheet lesen dan ID folder Drive
   pemilik sudah terisi — jangan usik.
2. Buka `script.google.com` dalam akaun Google pemilik, klik
   **New project**, padam kod lalai, tampal seluruh `Code.gs`.
3. Klik **Deploy → New deployment → Web app**. Execute as **Me**,
   Who has access **Anyone**. Klik Deploy dan benarkan akses.
4. Salin URL Web App yang berakhir `/exec`.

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
3. ID Sheet + ID folder Drive sekolah itu:
   - Sekolah ada ID sendiri: tampal ID atau URL penuh. Sheet dan
     folder itu mesti dikongsi **editor** kepada akaun Google
     pemilik, jika tidak simpan ditolak dengan mesej jelas.
   - Kosongkan: database berasingan dicipta automatik dalam
     folder Drive pemilik semasa simpan.
4. Kata laluan Master Admin kosongkan untuk dijana automatik unik.
5. Simpan. Terus berkuat kuasa — tiada langkah hantar.
6. Beri pentadbir sekolah pautan portal berkod mereka, contoh
   `https://kba1008.github.io/Erph/?sekolah=KBA1008`, bersama
   kata laluan Master Admin sekolah itu.

SK Selama didaftarkan sama seperti sekolah lain dengan kod
KBA1008 dan ID Sheet/folder baharu yang pemilik tetapkan.
Data lama hanya berpindah jika disalin manual ke database baharu.

## Operasi harian

- Lanjut/sekat lesen, edit ID database, lihat ringkasan database
  dan audit: semua dalam panel pemilik, terus berkuat kuasa.
- Sekolah lupa kata laluan Master: lihat pada kad sekolah atau
  tekan RESET KATA LALUAN MASTER, beri kod baharu.
- Master Admin sekolah boleh tukar kata laluan sendiri dalam
  portal; rekod panel pemilik terus dikemas kini.
- Tarikh tamat hanya pemilik dan Master Admin sekolah nampak.
  Lesen tamat/disekat: portal sekolah berhenti dengan mesej umum
  dan butang WhatsApp perbaharui.

## Had jujur

- Script berjalan dalam akaun pemilik; kuota akaun pemilik
  dikongsi semua sekolah.
- Database auto dalam Drive pemilik dikongsi pautan editor.
  Sekolah digalakkan beri ID sendiri dan kongsi editor hanya
  kepada akaun pemilik untuk privasi lebih baik.
- Kata laluan Master disimpan boleh dibaca pemilik untuk
  tujuan lihat/reset — nyatakan dalam perjanjian lesen.
- Kod panel pemilik kini dalam fail awam GitHub (index yang
  sama), dilindungi kata laluan pemilik yang disemak di
  pelayan Code.gs. Jangan kongsi pautan ?pemilik=1 dan guna
  kata laluan pemilik yang kuat.
