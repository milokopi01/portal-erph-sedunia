# SOP Komersial Portal eRPH untuk Sekolah

## Model
- Langganan tahunan, bukan jual fail/kod sumber.
- SATU pelayan portal dalam akaun pemilik untuk semua sekolah;
  sekolah tidak deploy apa-apa.
- Satu app GitHub, pautan setiap sekolah `?sekolah=KODSEKOLAH`.
- Rekod lesen dalam rekod pemilik; pangkalan data portal setiap sekolah
  berasingan (ID sekolah sendiri dikongsi akses edit kepada akaun
  pemilik, atau auto-cipta dalam satu folder sekolah berasingan dalam storan portal pemilik, berisi rekod sekolah dan subfolder storan fail).
- Tarikh tamat, sekatan, ID rekod dan kata laluan Master
  dikawal pemilik dalam panel pemilik; simpan terus berkuat kuasa.

## Onboarding sekolah
1. Sekolah sahkan pakej dan bayar.
2. Pemilik daftar sekolah dalam panel: kod, nama, tarikh tamat,
   ID rekod/storan atau kosong auto, kod Master jana automatik.
3. Beri pautan portal berkod sekolah + kata laluan Master
   kepada pentadbir sekolah.
4. Pentadbir set nama/logo/warna, cipta kumpulan, tag emel guru.
5. Ujian penerimaan: log masuk guru, hantar RPH, semakan ketua,
   bintang, papan pendahulu.

## Operasi dan perbaharui
- Sokongan WhatsApp; lihat ringkasan rekod sekolah dalam panel
  pemilik untuk sokongan, direkod audit, dinyatakan dalam
  perjanjian lesen.
- Peringatan 30 dan 7 hari sebelum tamat; bayar, pemilik lanjut
  dalam panel, portal hidup semula data kekal.
- Tidak perbaharui: portal berhenti, data kekal dalam pangkalan data portal
  sekolah/pemilik mengikut sumber rekod mereka.
- Kata laluan Master lupa: pemilik lihat/reset dalam panel.

## Perlindungan
- Jangan serah kod sumber; kunci lesen dan kod Master unik
  setiap sekolah; tarikh hanya pemilik + Master sekolah nampak.
- Kuota akaun pemilik dikongsi semua sekolah — pantau penggunaan
  bila bilangan sekolah bertambah.
- Panel pemilik dalam index yang sama (?pemilik=1); kodnya dalam
  fail awam GitHub tetapi dilindungi kata laluan pemilik yang
  disemak pelayan. Jangan kongsi pautan itu, guna kata laluan kuat.
