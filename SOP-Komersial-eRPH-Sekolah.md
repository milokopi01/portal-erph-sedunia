# SOP Komersial Portal eRPH untuk Sekolah

## Model perniagaan
- Jual langganan tahunan, bukan fail app dan bukan kod sumber.
- Satu app dalam akaun GitHub pemilik untuk semua sekolah.
- Pautan setiap sekolah: `kba1008.github.io/Erph/?sekolah=KODSEKOLAH`
  (kemudian boleh guna domain sendiri, contohnya `erphdigital.my/KODSEKOLAH`).
- Database Google Sheet dan folder Drive berasingan setiap sekolah:
  ID diberi sekolah (DATABASE SEKOLAH, privasi penuh) atau, jika sekolah
  tidak beri ID, database auto berasingan dicipta dalam akaun pemilik
  (DATABASE PEMILIK (AUTO), perkongsian pautan editor — tradeoff privasi
  mesti dimaklumkan; cadangkan ID sendiri). Sekolah tetap deploy pelayan
  sekolah sekali dan beri apiUrl.
- Lesen, tarikh tamat dan sekatan dikawal pemilik melalui pelayan lesen pusat.
- Panel pemilik berasingan untuk melihat senarai sekolah dan database bagi sokongan,
  dengan akses dinyatakan dalam perjanjian lesen, rekod audit dan lihat sahaja secara lalai.

## Fasa 1 — Sediakan produk
1. Bina pelayan lesen pusat bawah akaun pemilik: daftar sekolah, jana kunci lesen,
   set tarikh tamat, lanjut, sekat dan nyahsekat.
2. App semak lesen setiap kali dibuka mengikut kod sekolah pada pautan.
   Lesen tamat: papar skrin LESEN TAMAT dan butang WhatsApp perbaharui.
3. Buang keupayaan Master Admin sekolah mengejas tarikh lesen sendiri.
4. Bina blok TETAPAN SEKOLAH dalam panel Master sekolah: nama sekolah, kod sekolah,
   logo dan warna tema. Nama pada tajuk tab, bar navigasi dan banner ikut tetapan.
5. Bina panel pemilik: senarai sekolah, status lesen, bilangan guru/kumpulan,
   ringkasan hantaran, lihat database sekolah untuk sokongan, rekod audit akses.
6. Kukuhkan keselamatan: kod Master tidak tertanam dalam app, semakan kebenaran
   di pelayan, kata laluan tidak dipapar teks biasa.
7. Sediakan pakej setup sekolah: salinan Sheet, folder Drive, panduan deploy
   bergambar langkah demi langkah dan skrin semak sambungan.

## Fasa 2 — Pakej dan harga
1. Tetapkan harga langganan tahunan satu sekolah (cadangan RM299–RM499 setahun).
2. Tetapkan tempoh percubaan, contohnya 30 hari, untuk sekolah baharu.
3. Sediakan perjanjian lesen ringkas: satu lesen satu sekolah, tidak boleh
   jual semula/kongsi kunci, data milik sekolah, akses pemilik untuk sokongan
   teknikal sahaja, apa berlaku bila lesen tamat.
4. Sediakan bahan jualan: penerangan fungsi, tangkapan skrin, video demo pendek,
   senarai harga dan soalan lazim.

## Fasa 3 — Onboarding sekolah baharu
1. Sekolah hubungi pemilik melalui WhatsApp dan sahkan pakej.
2. Sekolah buat bayaran; pemilik sahkan bayaran.
3. Pemilik daftar sekolah dalam panel pemilik: nama, kod sekolah, tarikh tamat lesen.
4. Sekolah sediakan Sheet dan folder Drive mereka ikut panduan setup,
   deploy bahagian pelayan sekali dan beri alamat sambungan kepada pemilik.
5. Pemilik daftarkan alamat sambungan itu bersama kunci lesen sekolah.
6. Pentadbir sekolah set nama, logo dan warna dalam TETAPAN SEKOLAH.
7. Pentadbir cipta kumpulan dan tag emel guru; guru daftar/log masuk Google DELIMa.
8. Ujian penerimaan: log masuk guru, hantar fail RPH, semakan ketua, bintang,
   papan pendahulu dan popup — semua berfungsi.
9. Serah pautan rasmi sekolah dan kod QR untuk bilik guru.

## Fasa 4 — Operasi harian
1. Sokongan melalui WhatsApp; semak database sekolah dalam panel pemilik
   hanya untuk sokongan dan direkod dalam audit.
2. Kemas kini app dibuat sekali dalam GitHub pemilik; semua sekolah dapat versi baharu.
3. Pantau sekolah hampir tamat lesen dan hantar peringatan perbaharui.
4. Sandaran berkala senarai lesen dan tetapan pemilik.

## Fasa 5 — Perbaharui dan tamat lesen
1. Hantar peringatan 30 hari dan 7 hari sebelum tamat.
2. Sekolah bayar; pemilik lanjutkan tarikh tamat dalam panel pemilik.
   Portal sekolah hidup semula serta-merta, data lama kekal.
3. Jika tidak perbaharui, portal berhenti pada tarikh tamat dan papar
   skrin LESEN TAMAT. Data kekal dalam Drive sekolah.
4. Kunci lesen yang dikongsi sekolah lain boleh disekat pemilik.

## Peraturan perlindungan produk
- Jangan serah kod sumber penuh kepada pembeli.
- Kunci lesen terikat pada satu kod sekolah dan satu pautan portal.
- Tarikh tamat hanya pemilik boleh ejas.
- Akses pemilik ke data sekolah dinyatakan dalam perjanjian, bukan senyap.

## Kata laluan Master Admin sekolah
- Setiap sekolah: kata laluan Master Admin unik (jana automatik semasa
  daftar jika tidak diisi pemilik; minimum 6 aksara).
- Master Admin sekolah boleh tukar sendiri dalam panel KAWALAN PUSAT;
  rekod panel pemilik disegerakkan automatik.
- Sekolah lupa: hubungi pemilik; pemilik lihat kata laluan semasa pada
  kad sekolah dalam panel pemilik atau reset (jana/isi baharu) — kod
  baharu berkuat kuasa serta-merta di pelayan sekolah, kod lama mati.
- Kata laluan disimpan boleh dibaca pemilik untuk tujuan reset; mesti
  dinyatakan dalam perjanjian lesen sekolah.
