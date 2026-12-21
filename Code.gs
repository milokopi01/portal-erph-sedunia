/**
 * ============================================================
 * eRPH KOMERSIAL — SATU APPS SCRIPT UNTUK SEMUA SEKOLAH
 * ============================================================
 * Fail TUNGGAL ini ialah pelayan lesen pusat DAN pelayan semua
 * sekolah pelanggan. Deploy SEKALI sahaja dalam akaun pemilik;
 * sekolah tidak deploy apa-apa. Satu URL /exec digunakan oleh
 * app sekolah dan panel pemilik.
 *
 * CARA PASANG:
 * 1. Kata laluan pemilik TIDAK tertanam dalam kod ini. Ia
 *    dibaca dari sel A1 tab KEY dalam rekod utama lesen.
 *    Tab KEY auto-cipta; log masuk pertama pemilik dengan
 *    kata laluan semasa auto-isi A1 (migrasi selamat).
 * 2. ID Sheet lesen + ID folder Drive pemilik sudah terisi.
 * 3. Deploy > New deployment > Web app (Execute as: Me,
 *    Who has access: Anyone). Salin URL /exec.
 * 4. Isi URL itu pada baris 5 app/index.html sahaja.
 *    Upload tiga fail app ke satu repo GitHub. Panel pemilik
 *    dibuka dengan pautan khas ?pemilik=1 pada index sama.
 * 5. Daftar setiap sekolah dalam panel pemilik: isi ID Sheet +
 *    ID folder Drive sekolah itu, atau kosongkan untuk database
 *    auto-cipta: satu folder "KOD - NAMA SEKOLAH" dalam folder
 *    pemilik, Sheet database di dalam folder sekolah itu dan
 *    subfolder fail RPH juga di dalam folder sekolah itu.
 *
 * NOTA: script ini berjalan dalam akaun pemilik. Sheet/folder
 * ID yang diberi sekolah mesti dikongsi (editor) kepada akaun
 * pemilik supaya script boleh mengaksesnya. Kuota akaun pemilik
 * dikongsi semua sekolah pelanggan.
 * ============================================================
 */

// ------------------------------------------------------------
// PEMALAR — SEMAK DAN TUKAR SEBELUM GUNA
// ------------------------------------------------------------

// Kata laluan pemilik disimpan pada sel A1 tab KEY rekod
// utama lesen sahaja — tiada nilai tertanam dalam kod ini.

// PILIHAN: ID Google Sheet sedia ada untuk simpan rekod lesen
// (contohnya Sheet sedia ada milik pemilik sendiri). Jika diisi,
// tab SEKOLAH dan AUDIT dicipta dalam Sheet itu — lesen duduk
// sekali dalam Sheet yang sama, tiada Sheet baharu. Jika kosong,
// Sheet baharu "eRPH Lesen Pusat" dicipta automatik.
var ID_SHEET_LESEN = "1H6Rwb9Gi48gA1aLf7hqDxGV_X1AWlOfctaAr5UMFO_s";

// Folder Drive pemilik: Sheet/folder database auto-cipta untuk
// sekolah yang tidak beri ID sendiri akan diletakkan dalam folder
// ini supaya tersusun di satu tempat dalam Drive pemilik.
var ID_FOLDER_DRIVE_PEMILIK = "1bc2feg3oP4Mac4-RwdBtkyTEmOVGV4fm";

// Nama spreadsheet yang dicipta automatik jika ID di atas kosong.
var NAMA_SHEET_LESEN = "eRPH Lesen Pusat";

// Nama tab dalam spreadsheet lesen.
var NAMA_TAB_SEKOLAH = "SEKOLAH";
var NAMA_TAB_AUDIT = "AUDIT";
var NAMA_TAB_KEY = "KEY";
// Hash pengesah migrasi sekali sahaja (bukan kata laluan): hanya
// digunakan bila A1 tab KEY masih kosong untuk sahkan log masuk
// pertama pemilik, kemudian A1 jadi sumber kebenaran tunggal.
var HASH_MIGRASI_KATA_PEMILIK = "cc3c49ccc51e0bb804a695f67d9f4d29c7f476149d3e79e3455440a5c92f50e7";

// Zon masa rasmi untuk kiraan tarikh tamat lesen.
var ZON_MASA = "Asia/Kuala_Lumpur";

// Nama kunci dalam Script Properties.
var PROP_ID_SPREADSHEET = "ID_SPREADSHEET_LESEN";
var PROP_KATA_LALUAN_PEMILIK = "KATA_LALUAN_PEMILIK";

// Pengepala kolum tab SEKOLAH (susunan ini jangan diubah sewenang-wenangnya).
var PENGEPALA_SEKOLAH = [
  "kodSekolah",
  "namaSekolah",
  "kunciLesen",
  "apiUrl",
  "logoUrl",
  "warnaTema",
  "tarikhMula",
  "tarikhTamat",
  "status",
  "emelPentadbir",
  "telefon",
  "catatan",
  "diciptaPada",
  "dikemasKiniPada",
  "sheetId",
  "driveFolderId",
  "sumberDatabase",
  "kodMaster",
  "namaLink",
  "folderSekolahId"
];

// Pengepala kolum tab AUDIT.
var PENGEPALA_AUDIT = ["masa", "tindakan", "kodSekolah", "butiran"];

// Nilai status sekolah yang disimpan dalam sheet.
var STATUS_AKTIF = "AKTIF";
var STATUS_SEKAT = "SEKAT";

// Sumber database sekolah: "PEMILIK" = database auto-cipta dalam
// akaun pemilik (lalai jika sekolah tidak beri ID), "SEKOLAH" =
// ID Sheet/folder diberi sekolah sendiri.
var SUMBER_PEMILIK = "PEMILIK";
var SUMBER_SEKOLAH = "SEKOLAH";

// Tab templat database sekolah auto-cipta (header ikut app/Code.gs).
var TAB_TEMPLAT_DATABASE = [
  { nama: "user", pengepala: ["Timestamp", "Nama", "Email", "Password", "Role", "Group", "AiUrl"] },
  { nama: "groups", pengepala: ["Nama Kumpulan", "Admin Emel", "Folder ID", "Ahli"] },
  { nama: "Folders", pengepala: ["Week", "ID", "Date", "GroupName"] },
  { nama: "Ratings", pengepala: ["Timestamp", "Group", "Week", "TeacherName", "FileID",
      "FileName", "Rating", "Comment", "AIRating", "Reflection", "EditedBy", "EditedAt",
      "StickyNote", "StickyBy", "StickyAt", "CommentBy", "CommentAt"] },
  { nama: "API_KEY", pengepala: ["Kunci", "Nilai"] }
];

// ------------------------------------------------------------
// TITIK MASUK WEB APP
// ------------------------------------------------------------

// ------------------------------------------------------------
// TINDAKAN AWAM: SEMAK LESEN
// ------------------------------------------------------------

/**
 * Semak lesen sesebuah sekolah berdasarkan kod sekolah.
 * data: { kod: "KODSEKOLAH" }  (kodSekolah juga diterima)
 */
function normalTelefonAdmin_(nilai) {
  var mentah = String(nilai || "").trim();
  if (!mentah) return "";
  if (/[A-Za-z]/.test(mentah)) return null;
  var digit = mentah.replace(/\D/g, "");
  if (digit.indexOf("00") === 0) digit = digit.slice(2);
  if (digit.charAt(0) === "0") digit = "60" + digit.slice(1);
  if (!/^\d{8,15}$/.test(digit)) return null;
  if (digit.indexOf("60") === 0 && !/^60\d{8,10}$/.test(digit)) return null;
  return digit;
}
function telefonAdminSemasa_() {
  var r = (typeof KONTEKS_SEKOLAH !== "undefined" && KONTEKS_SEKOLAH && KONTEKS_SEKOLAH.rekod) || {};
  return normalTelefonAdmin_(r.telefon) || "";
}
function semakLesen_(data) {
  var kod = normalKod_(data.kod || data.kodSekolah);
  if (!kod) {
    return {
      status: "error",
      aktif: false,
      kodSekolah: "",
      namaSekolah: "",
      logoUrl: "",
      warnaTema: "",
      sumberDatabase: "",
      tarikhTamat: "",
      bakiHari: null,
      mesej: "Kod sekolah tidak diberi."
    };
  }

  var jumpa = cariSekolah_(kod);
  if (!jumpa) {
    return {
      status: "tidak_wujud",
      aktif: false,
      kodSekolah: kod,
      namaSekolah: "",
      logoUrl: "",
      warnaTema: "",
      sumberDatabase: "",
      tarikhTamat: "",
      bakiHari: null,
      mesej: "Kod sekolah tidak dijumpai. Semak semula kod pada pautan sekolah anda."
    };
  }

  var rekod = jumpa.rekod;
  var kiraan = kiraStatusLesen_(rekod);

  var mesej;
  if (kiraan.aktif) {
    mesej = "Lesen aktif.";
  } else if (kiraan.sebab === "disekat") {
    mesej = "Lesen sekolah ini telah disekat. Sila hubungi pentadbir sistem.";
  } else if (kiraan.sebab === "tamat") {
    mesej = "Lesen sekolah ini telah tamat. Sila hubungi pentadbir sekolah untuk pembaharuan.";
  } else {
    mesej = "Lesen sekolah ini tidak aktif. Sila hubungi pentadbir sistem.";
  }

  return {
    status: kiraan.aktif ? "aktif" : kiraan.sebab,
    aktif: kiraan.aktif,
    namaSekolah: rekod.namaSekolah,
    kodSekolah: rekod.kodSekolah,
    namaLink: rekod.namaLink || "",
    logoUrl: rekod.logoUrl,
    warnaTema: rekod.warnaTema,
    sumberDatabase: rekod.sumberDatabase || "",
    telefonAdmin: kiraan.aktif ? (normalTelefonAdmin_(rekod.telefon) || "") : "",
    tarikhTamat: rekod.tarikhTamat,
    bakiHari: kiraan.bakiHari,
    mesej: mesej
  };
}

// ------------------------------------------------------------
// TINDAKAN PEMILIK
// ------------------------------------------------------------

/** Senarai semua sekolah beserta status lesen yang dikira. */
function senaraiSekolah_() {
  var semua = bacaSemuaSekolah_();
  semua.forEach(function (item) { pastikanKodMaster_(item); });
  var senarai = semua.map(function (item) {
    return bentukRekodUntukPemilik_(item.rekod);
  });
  // Susun ikut nama sekolah supaya senarai kemas.
  senarai.sort(function (a, b) {
    return String(a.namaSekolah).localeCompare(String(b.namaSekolah));
  });
  return {
    status: "ok",
    jumlah: senarai.length,
    senarai: senarai,
    mesej: "Senarai sekolah berjaya dimuatkan."
  };
}


/**
 * Sahkan medan logo sekolah yang disimpan dalam sel Sheet:
 * kosong atau URL http/https pendek sahaja. Data URL imej hasil
 * muat naik TIDAK disimpan dalam sel (had 50,000 aksara) —
 * prosesLogoUntukSimpan_ menukarnya jadi fail Drive + URL.
 * Rekod lama berlogo URL kekal sah.
 */
function sahkanLogo_(logo) {
  var nilai = String(logo || "").trim();
  if (!nilai) return "";
  if (/^https?:\/\/[^\s"'<>]+$/i.test(nilai)) {
    if (nilai.length > 4096) throw new Error("URL logo terlalu panjang.");
    return nilai;
  }
  throw new Error("Logo tidak sah. Muat naik imej PNG/JPG/WebP atau tampal URL logo http/https.");
}

/** Folder khas logo dalam folder Drive pemilik (dicipta jika tiada). */
function folderLogoPemilik_() {
  var induk = ID_FOLDER_DRIVE_PEMILIK
    ? DriveApp.getFolderById(ID_FOLDER_DRIVE_PEMILIK)
    : DriveApp.getRootFolder();
  var jumpa = induk.getFoldersByName("Logo Sekolah eRPH");
  if (jumpa.hasNext()) return jumpa.next();
  return induk.createFolder("Logo Sekolah eRPH");
}

/**
 * Tukar logo untuk disimpan: URL/kosong kekal; data URL imej
 * muat naik disimpan sebagai fail dalam folder Drive pemilik,
 * dikongsi pautan lihat, dan URL pendeknya sahaja dipulangkan
 * untuk sel Sheet. Ralat Drive dipetakan ke ayat Melayu mesra.
 */
function prosesLogoUntukSimpan_(logo, kodSekolah) {
  var nilai = String(logo || "").trim();
  if (!nilai || /^https?:\/\//i.test(nilai)) return sahkanLogo_(nilai);
  var m = nilai.match(/^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/=]+)$/);
  if (!m) {
    throw new Error("Logo tidak sah. Muat naik imej PNG/JPG/WebP atau tampal URL logo http/https.");
  }
  if (nilai.length > 1500 * 1024) {
    throw new Error("Logo yang dimuat naik terlalu besar. Sila muat naik semula logo yang lebih kecil.");
  }
  try {
    var sambungan = m[1] === "jpeg" ? "jpg" : m[1];
    var namaFail = "logo-" + String(kodSekolah || "sekolah").toLowerCase() +
      "-" + new Date().getTime() + "." + sambungan;
    var blob = Utilities.newBlob(
      Utilities.base64Decode(m[2]), "image/" + m[1], namaFail);
    var fail = folderLogoPemilik_().createFile(blob);
    fail.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    return "https://drive.google.com/thumbnail?id=" + fail.getId() + "&sz=w512";
  } catch (e) {
    throw new Error("Logo tidak dapat disimpan dalam storan portal pemilik. " +
      "Semak storan portal pemilik boleh diakses, kemudian cuba simpan semula. " +
      "Maklumat lain dalam borang tidak hilang.");
  }
}

/** ID fail Drive daripada URL logo kita (thumbnail/uc), jika ada. */
function idFailLogoDrive_(url) {
  var m = String(url || "").match(
    /drive\.google\.com\/(?:thumbnail\?id=|uc\?[^#]*\bid=)([A-Za-z0-9_-]+)/);
  return m ? m[1] : "";
}

/**
 * Buang fail logo lama dalam Drive selepas rekod berjaya ditulis
 * dengan logo baharu/tiada logo. Hanya fail logo kita sendiri;
 * kegagalan buang tidak menggagalkan simpan (fail lama tinggal
 * dalam folder logo dan boleh dibuang manual).
 */
function buangLogoDriveLama_(urlLama, urlBaharu) {
  var idLama = idFailLogoDrive_(urlLama);
  if (!idLama || idLama === idFailLogoDrive_(urlBaharu)) return;
  try { DriveApp.getFileById(idLama).setTrashed(true); } catch (e) {}
}

/**
 * Daftar sekolah baharu. Kunci lesen dijana automatik dan unik.
 * data: { kodSekolah, namaSekolah, logoUrl, warnaTema,
 *         tarikhMula, tarikhTamat, emelPentadbir, telefon, catatan,
 *         sheetId, driveFolderId }
 */
function daftarSekolah_(data) {
  return denganKunciTulis_(function () {
    var kod = normalKod_(data.kodSekolah || data.kod);
    var nama = String(data.namaSekolah || "").trim();
    if (!kod) throw new Error("Kod sekolah wajib diisi.");
    if (!nama) throw new Error("Nama sekolah wajib diisi.");

    if (cariIkutKodSahaja_(kod)) {
      throw new Error("Kod sekolah " + kod + " sudah didaftarkan. Kod pendua tidak dibenarkan.");
    }
    if (namaLinkDigunakan_(kod, null)) {
      throw new Error("Kod sekolah " + kod + " bertindih dengan nama link sekolah lain. Pilih kod lain.");
    }
    var namaLink = sahkanNamaLink_(data.namaLink, null);

    var hariIni = tarikhHariIni_();
    var tarikhMula = normalTarikh_(data.tarikhMula) || hariIni;
    var tarikhTamat = normalTarikh_(data.tarikhTamat) || tambahBulanPadaTarikh_(tarikhMula, 12);
    if (data.tarikhTamat && !normalTarikh_(data.tarikhTamat)) {
      throw new Error("Format tarikh tamat tidak sah. Guna format YYYY-MM-DD.");
    }

    var kodMasterDiberi = String(data.kodMaster || "").trim();
    if (kodMasterDiberi && kodMasterDiberi.length < 6) {
      throw new Error("Kata laluan Master Admin mesti sekurang-kurangnya 6 aksara, atau kosongkan untuk dijana automatik.");
    }
    if (kodMasterDiberi && kodMasterDigunakanSekolahLain_(kodMasterDiberi, kod)) {
      throw new Error("Kata laluan Master Admin itu sudah digunakan oleh sekolah lain. Pilih yang lain atau kosongkan untuk dijana automatik.");
    }

    var sekarang = masaSekarang_();
    var rekod = {
      kodSekolah: kod,
      namaSekolah: nama,
      kunciLesen: janaKunciLesenUnik_(),
      logoUrl: String(data.logoUrl || "").trim(),
      warnaTema: String(data.warnaTema || "").trim(),
      tarikhMula: tarikhMula,
      tarikhTamat: tarikhTamat,
      status: STATUS_AKTIF,
      emelPentadbir: String(data.emelPentadbir || "").trim(),
      telefon: String(data.telefon || "").trim(),
      catatan: String(data.catatan || "").trim(),
      diciptaPada: sekarang,
      dikemasKiniPada: sekarang,
      sheetId: ekstrakIdGoogle_(data.sheetId),
      driveFolderId: ekstrakIdGoogle_(data.driveFolderId),
      sumberDatabase: "",
      kodMaster: kodMasterDiberi || janaKodMasterUnik_(),
      namaLink: namaLink,
      folderSekolahId: ""
    };
    // ID lengkap diberi sekolah = database sekolah; ID kosong =
    // database auto pemilik, dicipta terus semasa daftar ini.
    sahkanIdDatabaseDiberi_(rekod);
    rekod.sumberDatabase = (rekod.sheetId && rekod.driveFolderId)
      ? SUMBER_SEKOLAH : SUMBER_PEMILIK;

    rekod.logoUrl = prosesLogoUntukSimpan_(rekod.logoUrl, kod);
    var struktur = pastikanStruktur_();
    struktur.tabSekolah.appendRow(rekodKeBaris_(rekod));
    naikkanVersiLesen_();
    var jumpaBaharu = cariSekolah_(kod);
    if (jumpaBaharu) {
      pastikanDatabaseAuto_(jumpaBaharu);
      rekod = jumpaBaharu.rekod;
    }
    rekodAudit_("daftarSekolah", kod,
      "Sekolah didaftarkan: " + nama + " (tamat " + tarikhTamat + ").");

    return {
      status: "ok",
      sekolah: bentukRekodUntukPemilik_(rekod),
      mesej: "Sekolah " + nama + " (" + kod + ") berjaya didaftarkan."
    };
  });
}

/**
 * Kemas kini maklumat sekolah sedia ada.
 * data.kodSekolahAsal (atau kodSekolah) mengenal pasti rekod;
 * medan lain yang diberi akan dikemas kini. Kod sekolah boleh
 * ditukar melalui data.kodSekolahBaharu.
 */
function kemasKiniSekolah_(data) {
  return denganKunciTulis_(function () {
    var kodAsal = normalKod_(data.kodSekolahAsal || data.kodSekolah || data.kod);
    if (!kodAsal) throw new Error("Kod sekolah wajib diisi untuk kemas kini.");

    var jumpa = cariSekolah_(kodAsal);
    if (!jumpa) throw new Error("Sekolah dengan kod " + kodAsal + " tidak dijumpai.");

    var rekod = jumpa.rekod;
    var logoUrlLama = rekod.logoUrl || "";

    var kodBaharu = normalKod_(data.kodSekolahBaharu);
    if (kodBaharu && kodBaharu !== kodAsal) {
      var jumpaKodBaharu = cariIkutKodSahaja_(kodBaharu);
      if (jumpaKodBaharu && jumpaKodBaharu.baris !== jumpa.baris) {
        throw new Error("Kod sekolah " + kodBaharu + " sudah digunakan oleh sekolah lain.");
      }
      if (namaLinkDigunakan_(kodBaharu, jumpa.baris)) {
        throw new Error("Kod sekolah " + kodBaharu + " bertindih dengan nama link sekolah lain. Pilih kod lain.");
      }
      rekod.kodSekolah = kodBaharu;
    }

    var sheetIdAsal = rekod.sheetId || "";
    var folderIdAsal = rekod.driveFolderId || "";
    var medanTeks = ["namaSekolah", "logoUrl", "warnaTema",
      "emelPentadbir", "telefon", "catatan", "sheetId", "driveFolderId", "kodMaster", "namaLink"];
    medanTeks.forEach(function (medan) {
      if (data[medan] !== undefined && data[medan] !== null) {
        rekod[medan] = String(data[medan]).trim();
      }
    });

    if (data.tarikhMula !== undefined && data.tarikhMula !== null && data.tarikhMula !== "") {
      var mula = normalTarikh_(data.tarikhMula);
      if (!mula) throw new Error("Format tarikh mula tidak sah. Guna format YYYY-MM-DD.");
      rekod.tarikhMula = mula;
    }
    if (data.tarikhTamat !== undefined && data.tarikhTamat !== null && data.tarikhTamat !== "") {
      var tamat = normalTarikh_(data.tarikhTamat);
      if (!tamat) throw new Error("Format tarikh tamat tidak sah. Guna format YYYY-MM-DD.");
      rekod.tarikhTamat = tamat;
    }
    rekod.namaLink = sahkanNamaLink_(rekod.namaLink, jumpa.baris);
    rekod.logoUrl = prosesLogoUntukSimpan_(rekod.logoUrl, rekod.kodSekolah);
    if (!rekod.namaSekolah) throw new Error("Nama sekolah tidak boleh kosong.");
    if (!rekod.kodMaster) rekod.kodMaster = janaKodMasterUnik_();
    if (String(rekod.kodMaster).length < 6) {
      throw new Error("Kata laluan Master Admin mesti sekurang-kurangnya 6 aksara.");
    }
    if (kodMasterDigunakanSekolahLain_(rekod.kodMaster, rekod.kodSekolah)) {
      throw new Error("Kata laluan Master Admin itu sudah digunakan oleh sekolah lain.");
    }
    // Sumber database: ID dikosongkan = kembali mod auto pemilik;
    // kedua-dua ID ditukar manual = database sekolah; selain itu
    // kekalkan sumber sedia ada (edit nama dll tidak menukar sumber).
    if (!rekod.sheetId || !rekod.driveFolderId) {
      rekod.sumberDatabase = SUMBER_PEMILIK;
    } else if (rekod.sheetId !== sheetIdAsal && rekod.driveFolderId !== folderIdAsal) {
      rekod.sumberDatabase = SUMBER_SEKOLAH;
    } else if (!rekod.sumberDatabase) {
      rekod.sumberDatabase = SUMBER_SEKOLAH;
    }

    rekod.sheetId = ekstrakIdGoogle_(rekod.sheetId);
    rekod.driveFolderId = ekstrakIdGoogle_(rekod.driveFolderId);
    sahkanIdDatabaseDiberi_(rekod);
    rekod.dikemasKiniPada = masaSekarang_();
    tulisRekodPadaBaris_(jumpa.baris, rekod);
    buangLogoDriveLama_(logoUrlLama, rekod.logoUrl);
    // ID yang dikosongkan dicipta auto terus; simpan berkuat kuasa.
    jumpa.rekod = rekod;
    pastikanDatabaseAuto_(jumpa);
    rekod = jumpa.rekod;
    rekodAudit_("kemasKiniSekolah", rekod.kodSekolah,
      "Maklumat sekolah dikemas kini: " + rekod.namaSekolah + ".");

    return {
      status: "ok",
      sekolah: bentukRekodUntukPemilik_(rekod),
      mesej: "Maklumat sekolah " + rekod.namaSekolah + " berjaya dikemas kini."
    };
  });
}

/**
 * Lanjut lesen: tambah bilangan bulan ATAU set tarikh tamat baharu.
 * data: { kodSekolah, bulan: 12 } atau { kodSekolah, tarikhTamat: "2027-12-31" }
 * Jika lesen sudah tamat, bulan dikira dari hari ini; jika belum
 * tamat, bulan ditambah dari tarikh tamat sedia ada.
 */
function lanjutLesen_(data) {
  return denganKunciTulis_(function () {
    var kod = normalKod_(data.kodSekolah || data.kod);
    if (!kod) throw new Error("Kod sekolah wajib diisi untuk lanjut lesen.");

    var jumpa = cariSekolah_(kod);
    if (!jumpa) throw new Error("Sekolah dengan kod " + kod + " tidak dijumpai.");

    var rekod = jumpa.rekod;
    var tamatAsal = rekod.tarikhTamat;
    var tamatBaharu;

    if (data.tarikhTamat) {
      tamatBaharu = normalTarikh_(data.tarikhTamat);
      if (!tamatBaharu) throw new Error("Format tarikh tamat tidak sah. Guna format YYYY-MM-DD.");
    } else {
      var bulan = parseInt(data.bulan, 10);
      if (!bulan || bulan <= 0) {
        throw new Error("Nyatakan bilangan bulan (lebih daripada 0) atau tarikh tamat baharu.");
      }
      var hariIni = tarikhHariIni_();
      var asas = (tamatAsal && tamatAsal > hariIni) ? tamatAsal : hariIni;
      tamatBaharu = tambahBulanPadaTarikh_(asas, bulan);
    }

    rekod.tarikhTamat = tamatBaharu;
    rekod.dikemasKiniPada = masaSekarang_();
    tulisRekodPadaBaris_(jumpa.baris, rekod);
    rekodAudit_("lanjutLesen", kod,
      "Lesen dilanjutkan dari " + (tamatAsal || "-") + " ke " + tamatBaharu + ".");

    return {
      status: "ok",
      sekolah: bentukRekodUntukPemilik_(rekod),
      mesej: "Lesen " + rekod.namaSekolah + " dilanjutkan sehingga " + tamatBaharu + "."
    };
  });
}

/** Sekat atau nyahsekat sesebuah sekolah. */
function tukarStatusSekolah_(data, statusBaharu, namaTindakan) {
  return denganKunciTulis_(function () {
    var kod = normalKod_(data.kodSekolah || data.kod);
    if (!kod) throw new Error("Kod sekolah wajib diisi.");

    var jumpa = cariSekolah_(kod);
    if (!jumpa) throw new Error("Sekolah dengan kod " + kod + " tidak dijumpai.");

    var rekod = jumpa.rekod;
    rekod.status = statusBaharu;
    rekod.dikemasKiniPada = masaSekarang_();
    tulisRekodPadaBaris_(jumpa.baris, rekod);
    rekodAudit_(namaTindakan, kod,
      (statusBaharu === STATUS_SEKAT ? "Sekolah disekat: " : "Sekatan sekolah dibuka: ") +
      rekod.namaSekolah + ".");

    return {
      status: "ok",
      sekolah: bentukRekodUntukPemilik_(rekod),
      mesej: statusBaharu === STATUS_SEKAT
        ? "Sekolah " + rekod.namaSekolah + " telah disekat."
        : "Sekatan sekolah " + rekod.namaSekolah + " telah dibuka."
    };
  });
}

/** Padam rekod sekolah sepenuhnya dari sheet. */
function padamSekolah_(data) {
  return denganKunciTulis_(function () {
    var kod = normalKod_(data.kodSekolah || data.kod);
    if (!kod) throw new Error("Kod sekolah wajib diisi untuk padam.");

    var jumpa = cariSekolah_(kod);
    if (!jumpa) throw new Error("Sekolah dengan kod " + kod + " tidak dijumpai.");

    var nama = jumpa.rekod.namaSekolah;
    var struktur = pastikanStruktur_();
    struktur.tabSekolah.deleteRow(jumpa.baris);
    naikkanVersiLesen_();
    rekodAudit_("padamSekolah", kod, "Rekod sekolah dipadam: " + nama + ".");

    return {
      status: "ok",
      mesej: "Rekod sekolah " + nama + " (" + kod + ") telah dipadam."
    };
  });
}

/** Senarai rekod audit terkini (terbaru dahulu). data.had = bilangan maks. */
function senaraiAudit_(data) {
  var had = parseInt(data && data.had, 10);
  if (!had || had <= 0) had = 100;
  if (had > 500) had = 500;

  var struktur = pastikanStruktur_();
  var tab = struktur.tabAudit;
  var barisAkhir = tab.getLastRow();
  var senarai = [];
  if (barisAkhir > 1) {
    var nilai = tab.getRange(2, 1, barisAkhir - 1, PENGEPALA_AUDIT.length).getValues();
    for (var i = nilai.length - 1; i >= 0 && senarai.length < had; i--) {
      senarai.push({
        masa: formatNilaiMasa_(nilai[i][0]),
        tindakan: String(nilai[i][1] || ""),
        kodSekolah: String(nilai[i][2] || ""),
        butiran: String(nilai[i][3] || "")
      });
    }
  }
  return {
    status: "ok",
    jumlah: senarai.length,
    senarai: senarai,
    mesej: "Rekod audit berjaya dimuatkan."
  };
}

/**
 * Pastikan ID Sheet + folder sekolah wujud. Yang kosong dicipta
 * automatik dalam akaun pemilik — database BERASINGAN untuk
 * sekolah ini, BUKAN Sheet/folder sekolah lain. Struktur auto:
 * folder pemilik > "KOD - NAMA SEKOLAH" > Sheet database +
 * subfolder fail RPH. Rekod lesen simpan ID Sheet, ID subfolder
 * fail (driveFolderId, digunakan semua operasi fail) dan ID
 * folder sekolah (folderSekolahId). Yang sudah lengkap ID tidak
 * disentuh langsung — sekolah sedia ada tidak dipindah automatik
 * dan simpan berulang tidak mencipta pendua.
 * Pulangkan { sheet, folder, folderSekolah } apa yang baru dicipta.
 */
function pastikanDatabaseAuto_(jumpa) {
  var rekod = jumpa.rekod;
  var dicipta = { sheet: false, folder: false, folderSekolah: false };
  if (rekod.sheetId && rekod.driveFolderId) return dicipta;

  return denganKunciTulis_(function () {
    // Baca semula dalam kunci supaya tidak cipta pendua serentak.
    var segar = cariSekolah_(rekod.kodSekolah);
    if (segar) { jumpa.baris = segar.baris; jumpa.rekod = segar.rekod; rekod = segar.rekod; }
    if (rekod.sheetId && rekod.driveFolderId) return dicipta;

    var hasilFolder = dapatkanFolderSekolahAuto_(rekod);
    var folderSekolah = hasilFolder.folder;
    dicipta.folderSekolah = hasilFolder.dicipta;
    if (rekod.folderSekolahId !== folderSekolah.getId()) {
      rekod.folderSekolahId = folderSekolah.getId();
      // Tulis terus: jika proses terhenti selepas ini, cubaan
      // semula guna folder sekolah yang sama, bukan cipta baharu.
      tulisRekodPadaBaris_(jumpa.baris, rekod);
    }
    if (!rekod.sheetId) {
      var hasilSheet = ciptaSheetDatabaseAuto_(rekod, folderSekolah);
      rekod.sheetId = hasilSheet.id;
      dicipta.sheet = hasilSheet.dicipta;
      tulisRekodPadaBaris_(jumpa.baris, rekod);
    }
    if (!rekod.driveFolderId) {
      var hasilFail = ciptaFolderDatabaseAuto_(rekod, folderSekolah);
      rekod.driveFolderId = hasilFail.id;
      dicipta.folder = hasilFail.dicipta;
    }
    rekod.sumberDatabase = SUMBER_PEMILIK;
    rekod.dikemasKiniPada = masaSekarang_();
    tulisRekodPadaBaris_(jumpa.baris, rekod);
    return dicipta;
  });
}

function namaFolderSekolahAuto_(rekod) {
  return rekod.kodSekolah + " - " + rekod.namaSekolah;
}

/**
 * Folder sekolah auto dalam folder pemilik. Guna semula ikut
 * folderSekolahId direkod, atau cari nama tepat yang sama dalam
 * folder pemilik (daftar gagal separuh tidak cipta pendua).
 */
function dapatkanFolderSekolahAuto_(rekod) {
  if (rekod.folderSekolahId) {
    try {
      return { folder: DriveApp.getFolderById(rekod.folderSekolahId), dicipta: false };
    } catch (ralatId) { /* ID lama tidak boleh diakses: cari/cipta di bawah */ }
  }
  var nama = namaFolderSekolahAuto_(rekod);
  var induk = null;
  try {
    if (ID_FOLDER_DRIVE_PEMILIK) induk = DriveApp.getFolderById(ID_FOLDER_DRIVE_PEMILIK);
  } catch (ralatInduk) { induk = null; }
  if (!induk) {
    try { induk = DriveApp.getRootFolder(); } catch (ralatAkar) { induk = null; }
  }
  if (induk && typeof induk.getFoldersByName === "function") {
    var jumpaFolder = induk.getFoldersByName(nama);
    if (jumpaFolder && jumpaFolder.hasNext()) {
      var sediaAda = jumpaFolder.next();
      rekodAudit_("ciptaDatabaseAuto", rekod.kodSekolah,
        "Folder sekolah auto sedia ada digunakan semula: " + nama +
        " (ID " + sediaAda.getId() + ").");
      return { folder: sediaAda, dicipta: false };
    }
  }
  var folder = induk ? induk.createFolder(nama) : DriveApp.createFolder(nama);
  rekodAudit_("ciptaDatabaseAuto", rekod.kodSekolah,
    "Folder sekolah auto dicipta dalam storan portal pemilik: " + nama +
    " (ID " + folder.getId() + ").");
  return { folder: folder, dicipta: true };
}

function pastikanTabTemplatDatabase_(ss) {
  TAB_TEMPLAT_DATABASE.forEach(function (tab, indeks) {
    var helaian = ss.getSheetByName(tab.nama);
    if (!helaian) {
      if (indeks === 0 && ss.getSheets().length === 1) {
        helaian = ss.getSheets()[0];
        helaian.setName(tab.nama);
      } else {
        helaian = ss.insertSheet(tab.nama);
      }
    }
    if (helaian.getLastRow() === 0) {
      helaian.getRange(1, 1, 1, tab.pengepala.length).setValues([tab.pengepala.slice()]);
      if (typeof helaian.setFrozenRows === "function") helaian.setFrozenRows(1);
    }
  });
}

/**
 * Cipta Sheet database baharu DI DALAM folder sekolah auto dengan
 * tab templat lengkap, kongsi pautan editor (anyone with link can
 * edit) supaya akaun pelayan sekolah boleh mengaksesnya. Jika
 * Sheet nama sama sudah ada dalam folder sekolah (proses daftar
 * terhenti separuh), guna semula Sheet itu.
 * TRADEOFF mod database pemilik: sesiapa yang ada pautan boleh
 * edit — sekolah digalakkan beri ID sendiri untuk privasi penuh.
 */
function ciptaSheetDatabaseAuto_(rekod, folderSekolah) {
  var nama = "eRPH Database - " + rekod.kodSekolah + " " + rekod.namaSekolah;
  if (folderSekolah && typeof folderSekolah.getFilesByName === "function") {
    var jumpaFail = folderSekolah.getFilesByName(nama);
    while (jumpaFail && jumpaFail.hasNext()) {
      var failSediaAda = jumpaFail.next();
      try {
        var ssSediaAda = SpreadsheetApp.openById(failSediaAda.getId());
        pastikanTabTemplatDatabase_(ssSediaAda);
        DriveApp.getFileById(ssSediaAda.getId()).setSharing(
          DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.EDIT);
        rekodAudit_("ciptaDatabaseAuto", rekod.kodSekolah,
          "Pangkalan data portal auto sedia ada dalam folder sekolah digunakan semula: " +
          nama + " (ID " + ssSediaAda.getId() + ").");
        return { id: ssSediaAda.getId(), dicipta: false };
      } catch (ralatBuka) { /* bukan Sheet sah: cuba fail seterusnya / cipta baharu */ }
    }
  }
  var ss = SpreadsheetApp.create(nama);
  pastikanTabTemplatDatabase_(ss);
  // Sheet mesti duduk dalam folder sekolah itu.
  DriveApp.getFileById(ss.getId()).moveTo(folderSekolah);
  DriveApp.getFileById(ss.getId()).setSharing(
    DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.EDIT);
  rekodAudit_("ciptaDatabaseAuto", rekod.kodSekolah,
    "Pangkalan data portal auto dicipta dalam folder sekolah: " + nama +
    " (ID " + ss.getId() + "), perkongsian pautan editor.");
  return { id: ss.getId(), dicipta: true };
}

/**
 * Subfolder fail RPH DI DALAM folder sekolah auto + kongsi pautan
 * editor. Nama sama sedia ada digunakan semula (tiada pendua).
 * ID subfolder ini disimpan sebagai driveFolderId dan digunakan
 * semua operasi fail kumpulan/minggu/muat naik.
 */
function ciptaFolderDatabaseAuto_(rekod, folderSekolah) {
  var nama = "eRPH Fail - " + rekod.kodSekolah + " " + rekod.namaSekolah;
  if (folderSekolah && typeof folderSekolah.getFoldersByName === "function") {
    var jumpaSub = folderSekolah.getFoldersByName(nama);
    if (jumpaSub && jumpaSub.hasNext()) {
      var subSediaAda = jumpaSub.next();
      subSediaAda.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.EDIT);
      rekodAudit_("ciptaDatabaseAuto", rekod.kodSekolah,
        "Storan portal auto sedia ada dalam folder sekolah digunakan semula: " +
        nama + " (ID " + subSediaAda.getId() + ").");
      return { id: subSediaAda.getId(), dicipta: false };
    }
  }
  var folder = folderSekolah.createFolder(nama);
  folder.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.EDIT);
  rekodAudit_("ciptaDatabaseAuto", rekod.kodSekolah,
    "Storan portal auto dicipta dalam folder sekolah: " + nama +
    " (ID " + folder.getId() + "), perkongsian pautan editor.");
  return { id: folder.getId(), dicipta: true };
}

// ------------------------------------------------------------
// KESELAMATAN PEMILIK
// ------------------------------------------------------------

/** Tab KEY dalam rekod utama lesen (auto-cipta, tiada pengepala). */
function tabKey_() {
  return pastikanStruktur_().tabKey;
}

/** Baca kata laluan pemilik dari sel A1 tab KEY (cache pendek 15 saat). */
function bacaKataLaluanPemilikRekod_() {
  return cacheBacaUmum_("kataLaluanPemilikKeyA1", 15, function () {
    var v = tabKey_().getRange(1, 1).getValue();
    return (v === null || v === undefined) ? "" : String(v);
  });
}

function kosongkanCacheKataLaluanPemilik_() {
  try {
    var cache = CacheService.getScriptCache();
    var kunci = "erph_c_" + hashKunciCache_("kataLaluanPemilikKeyA1");
    cache.remove(kunci);
    cache.remove(kunci + "_0");
  } catch (e) {}
}

/** Simpan kata laluan pemilik ke sel A1 tab KEY. */
function simpanKataLaluanPemilikRekod_(kataBaharu) {
  tabKey_().getRange(1, 1).setValue(String(kataBaharu));
  kosongkanCacheKataLaluanPemilik_();
}

function hashKataPemilik_(teks) {
  var bait = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,
    String(teks), Utilities.Charset.UTF_8);
  var hex = "";
  for (var i = 0; i < bait.length; i++) {
    var b = (bait[i] + 256) % 256;
    hex += (b < 16 ? "0" : "") + b.toString(16);
  }
  return hex;
}

/**
 * Kata laluan pemilik: sel A1 tab KEY sahaja.
 * Migrasi selamat bila A1 kosong: kata laluan semasa pemilik
 * disahkan dengan hash migrasi (nilai asal tidak tertanam),
 * atau Script Properties lama jika ditetapkan; nilai yang
 * disahkan auto-diisi ke A1 dan selepas itu A1 sumber tunggal.
 * Pulangkan "" jika A1 kosong (pengesahan dibuat sahkanPemilik_).
 */
function dapatkanKataLaluanPemilik_() {
  return bacaKataLaluanPemilikRekod_();
}

function sahkanPemilik_(data, namaTindakan) {
  var diberi = (data && data.kataLaluanPemilik !== undefined && data.kataLaluanPemilik !== null)
    ? String(data.kataLaluanPemilik) : "";
  var sebenar = dapatkanKataLaluanPemilik_();
  if (!sebenar && diberi) {
    var migrasiSah = false;
    try { migrasiSah = hashKataPemilik_(diberi) === HASH_MIGRASI_KATA_PEMILIK; } catch (e) {}
    if (!migrasiSah) {
      try {
        var props = PropertiesService.getScriptProperties();
        var dariProps = props.getProperty(PROP_KATA_LALUAN_PEMILIK);
        if (dariProps && diberi === String(dariProps)) {
          migrasiSah = true;
          props.deleteProperty(PROP_KATA_LALUAN_PEMILIK);
        }
      } catch (e2) {}
    }
    if (migrasiSah) {
      simpanKataLaluanPemilikRekod_(diberi);
      sebenar = diberi;
      try { rekodAudit_("migrasiKataLaluanPemilik", "",
        "Kata laluan pemilik dimigrasi ke sel A1 tab KEY rekod utama lesen."); } catch (e3) {}
    }
  }
  if (!sebenar) {
    throw new Error("Kata laluan pemilik belum ditetapkan pada sel A1 tab KEY " +
      "rekod utama lesen. Pemilik sila log masuk dengan kata laluan semasa " +
      "untuk migrasi automatik, atau isi A1 tab KEY, kemudian cuba semula.");
  }
  if (!diberi || diberi !== sebenar) {
    try {
      rekodAudit_("logMasukGagal", normalKod_(data && (data.kodSekolah || data.kod)),
        "Percubaan tindakan pemilik \"" + namaTindakan + "\" dengan kata laluan yang salah.");
    } catch (ralatAudit) {}
    throw new Error("Kata laluan pemilik salah. Tindakan pemilik ditolak.");
  }
}

/** Tukar kata laluan pemilik (semasa sudah disahkan router); tulis A1 tab KEY. */
function tukarKataLaluanPemilik_(data) {
  var baharu = String((data && data.kataLaluanBaharu) || "");
  var sahkan = String((data && data.kataLaluanBaharuSahkan) || "");
  if (baharu.length < 8) {
    throw new Error("Kata laluan pemilik baharu mesti sekurang-kurangnya 8 aksara.");
  }
  if (baharu !== sahkan) {
    throw new Error("Kata laluan baharu dan pengesahannya tidak sama. Cuba semula.");
  }
  if (baharu === dapatkanKataLaluanPemilik_()) {
    throw new Error("Kata laluan baharu sama dengan kata laluan semasa. Pilih kata laluan lain.");
  }
  simpanKataLaluanPemilikRekod_(baharu);
  try { rekodAudit_("tukarKataLaluanPemilik", "", "Kata laluan pemilik ditukar melalui panel pemilik."); } catch (e) {}
  return { status: "ok", mesej: "Kata laluan pemilik berjaya ditukar dan terus berkuat kuasa." };
}

// ------------------------------------------------------------
// STRUKTUR SPREADSHEET
// ------------------------------------------------------------

/**
 * Pastikan spreadsheet lesen dan kedua-dua tab wujud.
 * Spreadsheet dicipta automatik pada kali pertama dan ID-nya
 * disimpan dalam Script Properties.
 */
function pastikanStruktur_() {
  var properties = PropertiesService.getScriptProperties();
  var spreadsheet = null;
  var calonId = [String(ID_SHEET_LESEN || "").trim(),
    properties.getProperty(PROP_ID_SPREADSHEET)];
  for (var i = 0; i < calonId.length && !spreadsheet; i++) {
    if (!calonId[i]) continue;
    try {
      spreadsheet = SpreadsheetApp.openById(calonId[i]);
    } catch (ralatBuka) {
      spreadsheet = null; // cuba calon seterusnya / cipta baharu di bawah.
    }
  }
  if (!spreadsheet) {
    spreadsheet = SpreadsheetApp.create(NAMA_SHEET_LESEN);
    properties.setProperty(PROP_ID_SPREADSHEET, spreadsheet.getId());
  }

  var tabSekolah = dapatkanAtauCiptaTab_(spreadsheet, NAMA_TAB_SEKOLAH, PENGEPALA_SEKOLAH);
  var tabAudit = dapatkanAtauCiptaTab_(spreadsheet, NAMA_TAB_AUDIT, PENGEPALA_AUDIT);
  var tabKey = spreadsheet.getSheetByName(NAMA_TAB_KEY);
  if (!tabKey) tabKey = spreadsheet.insertSheet(NAMA_TAB_KEY);

  return {
    spreadsheet: spreadsheet,
    tabSekolah: tabSekolah,
    tabAudit: tabAudit,
    tabKey: tabKey
  };
}

/** Dapatkan tab; cipta jika tiada dan pastikan baris pengepala betul. */
function dapatkanAtauCiptaTab_(spreadsheet, namaTab, pengepala) {
  var tab = spreadsheet.getSheetByName(namaTab);
  if (!tab) {
    tab = spreadsheet.insertSheet(namaTab);
  }
  if (tab.getLastRow() === 0) {
    tab.getRange(1, 1, 1, pengepala.length).setValues([pengepala.slice()]);
    if (typeof tab.setFrozenRows === "function") tab.setFrozenRows(1);
  } else {
    // Migrasi selamat: tab lama yang belum ada kolum baharu
    // (cth sheetId/driveFolderId di hujung) — tambah pengepala
    // yang tiada sahaja, data lama tidak disentuh.
    var barisPengepala = tab.getRange(1, 1, 1, pengepala.length).getValues()[0];
    for (var i = 0; i < pengepala.length; i++) {
      var sel = String(barisPengepala[i] || "").trim();
      if (sel !== pengepala[i] && sel === "") {
        tab.getRange(1, i + 1).setValue(pengepala[i]);
      }
    }
  }
  return tab;
}

// ------------------------------------------------------------
// BACA / TULIS REKOD SEKOLAH
// ------------------------------------------------------------

/** Baca semua rekod sekolah: [{ baris: nomborBarisSheet, rekod: {...} }] */
function bacaSemuaSekolah_() {
  var struktur = pastikanStruktur_();
  var tab = struktur.tabSekolah;
  var barisAkhir = tab.getLastRow();
  var hasil = [];
  if (barisAkhir <= 1) return hasil;

  var nilai = tab.getRange(2, 1, barisAkhir - 1, PENGEPALA_SEKOLAH.length).getValues();
  for (var i = 0; i < nilai.length; i++) {
    var rekod = barisKeRekod_(nilai[i]);
    if (!rekod.kodSekolah) continue; // Abaikan baris kosong.
    hasil.push({ baris: i + 2, rekod: rekod });
  }
  return hasil;
}

/** Cari sekolah ikut kod ATAU nama link (tidak peka huruf besar/kecil).
 * Kod sekolah asal sentiasa berfungsi walaupun nama link ditetapkan. */
function cariSekolah_(kod) {
  var kodNormal = normalKod_(kod);
  if (!kodNormal) return null;
  // Rekod lesen dicache 45 saat: setiap permintaan tidak lagi membuka
  // spreadsheet lesen. Sebarang tulisan rekod menaikkan versi lesen.
  return cacheBacaUmum_('sekolah|' + kodNormal + '|v' + versiLesen_(), 45, function () {
    var semua = bacaSemuaSekolah_();
    for (var i = 0; i < semua.length; i++) {
      if (normalKod_(semua[i].rekod.kodSekolah) === kodNormal) return semua[i];
    }
    for (var j = 0; j < semua.length; j++) {
      if (semua[j].rekod.namaLink &&
          normalKod_(semua[j].rekod.namaLink) === kodNormal) return semua[j];
    }
    return null;
  });
}

/** Cari sekolah ikut kod sekolah sahaja (bukan nama link). */
function cariIkutKodSahaja_(kod) {
  var kodNormal = normalKod_(kod);
  if (!kodNormal) return null;
  var semua = bacaSemuaSekolah_();
  for (var i = 0; i < semua.length; i++) {
    if (normalKod_(semua[i].rekod.kodSekolah) === kodNormal) return semua[i];
  }
  return null;
}

/** Adakah nama link ini sudah digunakan sekolah lain? */
function namaLinkDigunakan_(namaLink, kecualiBaris) {
  var normal = normalKod_(namaLink);
  if (!normal) return false;
  var semua = bacaSemuaSekolah_();
  for (var i = 0; i < semua.length; i++) {
    if (kecualiBaris && semua[i].baris === kecualiBaris) continue;
    if (semua[i].rekod.namaLink &&
        normalKod_(semua[i].rekod.namaLink) === normal) return true;
  }
  return false;
}

/**
 * Sahkan nama link sekolah: huruf kecil a-z, nombor dan sengkang
 * sahaja; unik merentas semua sekolah dan tidak bertindih kod
 * sekolah sekolah lain. Kosong = guna kod sekolah pada link.
 * Pulangkan nama link ternormal (huruf kecil) atau "".
 */
function sahkanNamaLink_(namaLink, kecualiBaris) {
  var nama = String(namaLink || "").trim().toLowerCase();
  if (!nama) return "";
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(nama) || nama.length < 2 || nama.length > 40) {
    throw new Error("Format nama link tidak sah. Guna huruf kecil a-z, nombor dan sengkang sahaja " +
      "(cth: skselama atau sk-sungai-ular), 2 hingga 40 aksara, tanpa ruang.");
  }
  var semua = bacaSemuaSekolah_();
  for (var i = 0; i < semua.length; i++) {
    if (kecualiBaris && semua[i].baris === kecualiBaris) continue;
    if (semua[i].rekod.namaLink &&
        normalKod_(semua[i].rekod.namaLink) === normalKod_(nama)) {
      throw new Error("Nama link " + nama + " sudah digunakan oleh sekolah lain. Pilih nama link lain.");
    }
    if (normalKod_(semua[i].rekod.kodSekolah) === normalKod_(nama)) {
      throw new Error("Nama link " + nama + " bertindih dengan kod sekolah sekolah lain. Pilih nama link lain.");
    }
  }
  return nama;
}

/** Tukar baris sheet menjadi objek rekod. */
function barisKeRekod_(baris) {
  var rekod = {};
  PENGEPALA_SEKOLAH.forEach(function (medan, indeks) {
    var nilai = baris[indeks];
    if (medan === "tarikhMula" || medan === "tarikhTamat") {
      rekod[medan] = formatNilaiTarikh_(nilai);
    } else if (medan === "diciptaPada" || medan === "dikemasKiniPada") {
      rekod[medan] = formatNilaiMasa_(nilai);
    } else if (medan === "kodSekolah") {
      rekod[medan] = normalKod_(nilai);
    } else if (medan === "namaLink") {
      rekod[medan] = String(nilai || "").trim().toLowerCase();
    } else if (medan === "status") {
      rekod[medan] = String(nilai || STATUS_AKTIF).trim().toUpperCase() || STATUS_AKTIF;
    } else {
      rekod[medan] = (nilai === null || nilai === undefined) ? "" : String(nilai).trim();
    }
  });
  return rekod;
}

/** Tukar objek rekod menjadi baris sheet mengikut susunan pengepala. */
function rekodKeBaris_(rekod) {
  return PENGEPALA_SEKOLAH.map(function (medan) {
    var nilai = rekod[medan];
    return (nilai === null || nilai === undefined) ? "" : nilai;
  });
}

/** Tulis semula satu rekod pada baris sheet tertentu. */
function tulisRekodPadaBaris_(nomborBaris, rekod) {
  var struktur = pastikanStruktur_();
  struktur.tabSekolah
    .getRange(nomborBaris, 1, 1, PENGEPALA_SEKOLAH.length)
    .setValues([rekodKeBaris_(rekod)]);
  naikkanVersiLesen_();
}

/** Bentuk rekod untuk panel pemilik (termasuk status lesen yang dikira). */
function bentukRekodUntukPemilik_(rekod) {
  var kiraan = kiraStatusLesen_(rekod);
  return {
    kodSekolah: rekod.kodSekolah,
    namaSekolah: rekod.namaSekolah,
    kunciLesen: rekod.kunciLesen,
    logoUrl: rekod.logoUrl,
    warnaTema: rekod.warnaTema,
    tarikhMula: rekod.tarikhMula,
    tarikhTamat: rekod.tarikhTamat,
    status: rekod.status,
    aktif: kiraan.aktif,
    sebabTidakAktif: kiraan.aktif ? "" : kiraan.sebab,
    bakiHari: kiraan.bakiHari,
    emelPentadbir: rekod.emelPentadbir,
    telefon: rekod.telefon,
    catatan: rekod.catatan,
    sheetId: rekod.sheetId || "",
    driveFolderId: rekod.driveFolderId || "",
    folderSekolahId: rekod.folderSekolahId || "",
    sumberDatabase: rekod.sumberDatabase ||
      ((rekod.sheetId && rekod.driveFolderId) ? SUMBER_SEKOLAH : SUMBER_PEMILIK),
    kodMaster: rekod.kodMaster || "",
    namaLink: rekod.namaLink || "",
    diciptaPada: rekod.diciptaPada,
    dikemasKiniPada: rekod.dikemasKiniPada
  };
}

// ------------------------------------------------------------
// AUDIT
// ------------------------------------------------------------

/** Rekod satu baris audit: masa, tindakan, kodSekolah, butiran. */
function rekodAudit_(tindakan, kodSekolah, butiran) {
  var struktur = pastikanStruktur_();
  struktur.tabAudit.appendRow([
    masaSekarang_(),
    String(tindakan || ""),
    normalKod_(kodSekolah),
    String(butiran || "")
  ]);
}


// ------------------------------------------------------------
// KATA LALUAN MASTER ADMIN SEKOLAH (unik setiap sekolah)
// Master Admin sekolah boleh tukar sendiri; pemilik boleh lihat
// dan reset dalam panel pemilik jika sekolah lupa. Nilai disimpan
// boleh dibaca pemilik atas permintaan pemilik untuk tujuan reset
// — nyatakan dalam perjanjian lesen sekolah. semakLesen awam
// TIDAK sekali-kali memulangkan kodMaster.
// ------------------------------------------------------------

/** Jana kod Master unik 6 aksara mudah disebut (huruf+angka jelas). */
function janaKodMasterUnik_() {
  var sediaAda = {};
  bacaSemuaSekolah_().forEach(function (item) {
    if (item.rekod.kodMaster) sediaAda[String(item.rekod.kodMaster)] = true;
  });
  var aksara = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  for (var cubaan = 0; cubaan < 200; cubaan++) {
    var kod = "";
    for (var i = 0; i < 6; i++) {
      kod += aksara.charAt(Math.floor(Math.random() * aksara.length));
    }
    if (!sediaAda[kod]) return kod;
  }
  throw new Error("Gagal menjana kata laluan Master Admin unik. Cuba lagi.");
}

function kodMasterDigunakanSekolahLain_(kodMaster, kodSekolahSendiri) {
  var semua = bacaSemuaSekolah_();
  for (var i = 0; i < semua.length; i++) {
    if (semua[i].rekod.kodSekolah !== kodSekolahSendiri &&
        String(semua[i].rekod.kodMaster || "") === String(kodMaster)) return true;
  }
  return false;
}

/** Rekod lama tanpa kodMaster: jana, simpan, pulangkan rekod. */
function pastikanKodMaster_(jumpa) {
  if (jumpa && jumpa.rekod && !jumpa.rekod.kodMaster) {
    jumpa.rekod.kodMaster = janaKodMasterUnik_();
    jumpa.rekod.dikemasKiniPada = masaSekarang_();
    tulisRekodPadaBaris_(jumpa.baris, jumpa.rekod);
  }
  return jumpa;
}

// ------------------------------------------------------------
// KUNCI LESEN
// ------------------------------------------------------------

/** Jana kunci lesen unik format ERPH-XXXX-XXXX-XXXX. */
function janaKunciLesenUnik_() {
  var sediaAda = {};
  bacaSemuaSekolah_().forEach(function (item) {
    if (item.rekod.kunciLesen) sediaAda[item.rekod.kunciLesen.toUpperCase()] = true;
  });

  var aksara = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // Tanpa aksara mengelirukan (I, O, 0, 1).
  for (var cubaan = 0; cubaan < 100; cubaan++) {
    var bahagian = [];
    for (var b = 0; b < 3; b++) {
      var teks = "";
      for (var c = 0; c < 4; c++) {
        teks += aksara.charAt(Math.floor(Math.random() * aksara.length));
      }
      bahagian.push(teks);
    }
    var kunci = "ERPH-" + bahagian.join("-");
    if (!sediaAda[kunci]) return kunci;
  }
  throw new Error("Gagal menjana kunci lesen unik. Cuba lagi.");
}

// ------------------------------------------------------------
// TARIKH DAN STATUS LESEN
// ------------------------------------------------------------

/**
 * Kira sama ada lesen aktif:
 * aktif jika status bukan SEKAT dan hari ini (Asia/Kuala_Lumpur)
 * tidak melepasi tarikhTamat (lesen sah sehingga 23:59 pada
 * tarikh tamat).
 */
function kiraStatusLesen_(rekod) {
  var hariIni = tarikhHariIni_();
  var tarikhTamat = normalTarikh_(rekod.tarikhTamat);
  var bakiHari = tarikhTamat ? bezaHari_(hariIni, tarikhTamat) : null;

  if (String(rekod.status || "").toUpperCase() === STATUS_SEKAT) {
    return { aktif: false, sebab: "disekat", bakiHari: bakiHari };
  }
  if (!tarikhTamat) {
    return { aktif: false, sebab: "tiada_tarikh_tamat", bakiHari: null };
  }
  if (hariIni > tarikhTamat) {
    return { aktif: false, sebab: "tamat", bakiHari: bakiHari };
  }
  return { aktif: true, sebab: "", bakiHari: bakiHari };
}

/** Tarikh hari ini di zon Asia/Kuala_Lumpur, format YYYY-MM-DD. */
function tarikhHariIni_() {
  return Utilities.formatDate(new Date(), ZON_MASA, "yyyy-MM-dd");
}

/** Masa sekarang di zon Asia/Kuala_Lumpur, format YYYY-MM-DD HH:mm:ss. */
function masaSekarang_() {
  return Utilities.formatDate(new Date(), ZON_MASA, "yyyy-MM-dd HH:mm:ss");
}

/**
 * Normalkan nilai tarikh kepada YYYY-MM-DD.
 * Terima rentetan YYYY-MM-DD (atau ISO penuh) dan objek Date.
 * Pulangkan "" jika tidak sah/kosong.
 */
function normalTarikh_(nilai) {
  if (!nilai) return "";
  if (nilai instanceof Date) {
    if (isNaN(nilai.getTime())) return "";
    return Utilities.formatDate(nilai, ZON_MASA, "yyyy-MM-dd");
  }
  var teks = String(nilai).trim();
  var padanan = teks.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!padanan) return "";
  var tahun = parseInt(padanan[1], 10);
  var bulan = parseInt(padanan[2], 10);
  var hari = parseInt(padanan[3], 10);
  if (bulan < 1 || bulan > 12 || hari < 1 || hari > 31) return "";
  // Sahkan tarikh benar-benar wujud (cth: 2026-02-30 ditolak).
  var semak = new Date(Date.UTC(tahun, bulan - 1, hari));
  if (semak.getUTCFullYear() !== tahun ||
      semak.getUTCMonth() !== bulan - 1 ||
      semak.getUTCDate() !== hari) {
    return "";
  }
  return padanan[1] + "-" + padanan[2] + "-" + padanan[3];
}

/** Format nilai sel tarikh (mungkin objek Date dari Sheet). */
function formatNilaiTarikh_(nilai) {
  return normalTarikh_(nilai);
}

/** Format nilai sel masa (mungkin objek Date dari Sheet). */
function formatNilaiMasa_(nilai) {
  if (!nilai) return "";
  if (nilai instanceof Date) {
    if (isNaN(nilai.getTime())) return "";
    return Utilities.formatDate(nilai, ZON_MASA, "yyyy-MM-dd HH:mm:ss");
  }
  return String(nilai).trim();
}

/** Beza hari dari tarikhA ke tarikhB (positif jika B selepas A). */
function bezaHari_(tarikhA, tarikhB) {
  var a = tarikhKeUtcMs_(tarikhA);
  var b = tarikhKeUtcMs_(tarikhB);
  if (a === null || b === null) return null;
  return Math.round((b - a) / 86400000);
}

function tarikhKeUtcMs_(tarikh) {
  var normal = normalTarikh_(tarikh);
  if (!normal) return null;
  var bahagian = normal.split("-");
  return Date.UTC(
    parseInt(bahagian[0], 10),
    parseInt(bahagian[1], 10) - 1,
    parseInt(bahagian[2], 10)
  );
}

/**
 * Tambah bilangan bulan pada tarikh YYYY-MM-DD.
 * Hari dikepit kepada hari terakhir bulan sasaran jika perlu
 * (cth: 31 Jan + 1 bulan = 28/29 Feb).
 */
function tambahBulanPadaTarikh_(tarikh, bilanganBulan) {
  var normal = normalTarikh_(tarikh);
  if (!normal) return "";
  var bahagian = normal.split("-");
  var tahun = parseInt(bahagian[0], 10);
  var bulan = parseInt(bahagian[1], 10) - 1;
  var hari = parseInt(bahagian[2], 10);

  var jumlahBulan = tahun * 12 + bulan + bilanganBulan;
  var tahunBaharu = Math.floor(jumlahBulan / 12);
  var bulanBaharu = jumlahBulan - tahunBaharu * 12;
  var hariTerakhir = new Date(Date.UTC(tahunBaharu, bulanBaharu + 1, 0)).getUTCDate();
  var hariBaharu = Math.min(hari, hariTerakhir);

  return tahunBaharu + "-" + pad2_(bulanBaharu + 1) + "-" + pad2_(hariBaharu);
}

function pad2_(nombor) {
  return (nombor < 10 ? "0" : "") + nombor;
}

// ------------------------------------------------------------
// UTILITI AM
// ------------------------------------------------------------

/** Normalkan kod sekolah: buang ruang dan jadikan huruf besar. */
function normalKod_(kod) {
  return String(kod || "").trim().toUpperCase();
}

/** Jalankan fungsi tulis di bawah LockService supaya tidak bertindih. */
function denganKunciTulis_(fungsi) {
  var kunci = LockService.getScriptLock();
  kunci.waitLock(10000);
  try {
    return fungsi();
  } finally {
    kunci.releaseLock();
  }
}

/** Bina respon JSON untuk Web App. */
function responJson_(objek) {
  return ContentService
    .createTextOutput(JSON.stringify(objek))
    .setMimeType(ContentService.MimeType.JSON);
}

// ============================================================
// FUNGSI SEKOLAH (konteks ikut rekod sekolah semasa)
// ============================================================
const SHEET_NAME_USER = "user";
const SHEET_NAME_GROUPS = "groups";
const SHEET_NAME_FOLDERS = "Folders";
const SHEET_NAME_RATINGS = "Ratings";
const SHEET_NAME_API = "API_KEY";
const GOOGLE_CLIENT_ID = "1069445355837-u97af72e6kh3olq6hd8tkpq6vboodn7n.apps.googleusercontent.com"; // sama dengan data-client_id dalam index.html

// Konteks sekolah semasa permintaan ini sahaja. Ditetapkan router
// selepas lesen sekolah disahkan aktif; semua getter di bawah
// membaca rekod sekolah itu, bukan Properties global.
let KONTEKS_SEKOLAH = null;
function rekodSemasa_() { return KONTEKS_SEKOLAH ? KONTEKS_SEKOLAH.rekod : null; }
function kodSemasa_() { const r = rekodSemasa_(); return r ? r.kodSekolah : ""; }
function dapatkanSheetId_() { const r = rekodSemasa_(); return r ? String(r.sheetId || "").trim() : ""; }
function dapatkanFolderId_() { const r = rekodSemasa_(); return r ? String(r.driveFolderId || "").trim() : ""; }
function dapatkanKodMaster_() { const r = rekodSemasa_(); return r ? String(r.kodMaster || "") : ""; }
function kodMasterSah_(kod) {
  const sebenar = dapatkanKodMaster_();
  return !!sebenar && String(kod || "") === sebenar;
}
const MESEJ_SETUP_MASTER = "Kata laluan Master Admin sekolah ini belum ditetapkan. " +
  "Sila hubungi pemilik sistem.";
const MESEJ_SETUP_DATABASE = "Setup sekolah ini belum lengkap: ID rekod dan ID storan " +
  "belum ditetapkan pemilik sistem. Sila hubungi pentadbir sekolah atau pemilik sistem.";
const MESEJ_LESEN_TAMAT = "Tempoh penggunaan portal sekolah ini telah tamat atau disekat. " +
  "Sila hubungi pentadbir sekolah untuk pembaharuan.";
let _ssCache = null;
let _ssCacheId = "";
function getSS() {
  const id = dapatkanSheetId_();
  if (!id) throw new Error(MESEJ_SETUP_DATABASE);
  if (!_ssCache || _ssCacheId !== id) { _ssCache = SpreadsheetApp.openById(id); _ssCacheId = id; }
  return _ssCache;
}
function databaseSudahSetup_() {
  return !!dapatkanSheetId_() && !!dapatkanFolderId_();
}

// --- Prestasi penggunaan serentak ---
// Baca hanya kolum yang perlu, bukan seluruh tab.
let _tabMemo = {};
let _tetapanMemo = null;
function bacaTab_(name, cols) {
  const kunciMemo = name + '|' + cols;
  if (_tabMemo[kunciMemo]) return _tabMemo[kunciMemo];
  const sheet = getSS().getSheetByName(name);
  if (!sheet) return [];
  const rows = sheet.getLastRow();
  if (rows < 1) return [];
  const nilai = sheet.getRange(1, 1, rows, cols).getValues();
  _tabMemo[kunciMemo] = nilai;
  return nilai;
}
// Cache bacaan pendek: ramai pengguna serentak berkongsi hasil yang sama
// dalam tempoh TTL, jadi pelayan tidak membaca tab penuh berulang kali.
// Setiap tulisan menaikkan versi cache -> bacaan seterusnya segar semula.
function versiCache_() {
  try { return CacheService.getScriptCache().get('erph_ver_' + kodSemasa_()) || '1'; } catch (e) { return '1'; }
}
function naikkanVersiCache_() {
  _tabMemo = {}; _tetapanMemo = null;
  try {
    const c = CacheService.getScriptCache();
    const kunciVer = 'erph_ver_' + kodSemasa_();
    c.put(kunciVer, String((parseInt(c.get(kunciVer) || '1', 10) || 1) + 1), 21600);
  } catch (e) {}
}
function versiLesen_() {
  try { return CacheService.getScriptCache().get('erph_ver_lesen') || '1'; } catch (e) { return '1'; }
}
function naikkanVersiLesen_() {
  try {
    const c = CacheService.getScriptCache();
    c.put('erph_ver_lesen', String((parseInt(c.get('erph_ver_lesen') || '1', 10) || 1) + 1), 21600);
  } catch (e) {}
}
// CacheService had ~100KB satu nilai: data besar (pengguna/matrik sekolah
// besar) dipecah ketul 80KB supaya cache benar-benar berfungsi, bukan gagal
// senyap. Kunci dihash pendek supaya nama kumpulan panjang tidak melebihi had.
function hashKunciCache_(teks) {
  let h1 = 5381, h2 = 52711;
  for (let i = 0; i < teks.length; i++) {
    const c = teks.charCodeAt(i);
    h1 = ((h1 << 5) + h1 + c) >>> 0;
    h2 = ((h2 << 5) + h2) ^ c; h2 = h2 >>> 0;
  }
  return h1.toString(36) + '_' + h2.toString(36) + '_' + teks.length;
}
function cacheBacaUmum_(key, ttl, fn) {
  let cache = null;
  const kunci = 'erph_c_' + hashKunciCache_(key);
  try {
    cache = CacheService.getScriptCache();
    const meta = cache.get(kunci);
    if (meta) {
      const bil = parseInt(meta, 10) || 0;
      if (bil > 0 && bil <= 40) {
        let teks = '';
        for (let i = 0; i < bil; i++) {
          const ketul = cache.get(kunci + '_' + i);
          if (ketul === null || ketul === undefined) { teks = null; break; }
          teks += ketul;
        }
        if (teks !== null) return JSON.parse(teks);
      }
    }
  } catch (e) { cache = null; }
  const hasil = fn();
  try {
    if (cache && hasil !== undefined) {
      const teks = JSON.stringify(hasil);
      const SAIZ = 80000;
      const bil = Math.ceil(teks.length / SAIZ);
      if (bil <= 40) {
        for (let i = 0; i < bil; i++) cache.put(kunci + '_' + i, teks.slice(i * SAIZ, (i + 1) * SAIZ), ttl);
        cache.put(kunci, String(bil), ttl);
      }
    }
  } catch (e) {}
  return hasil;
}
function cacheBaca_(key, ttl, fn) {
  return cacheBacaUmum_(kodSemasa_() + '|' + key + '|v' + versiCache_(), ttl, fn);
}
// Kunci tulisan: elak dua pengguna serentak bertindih baris / pendua.
function denganKunci_(fn) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return { status: "error", message: "Pelayan sedang sibuk dengan pengguna lain. Sila cuba sekali lagi." };
  try { return fn(); } finally { _tabMemo = {}; _tetapanMemo = null; lock.releaseLock(); }
}
function getSheetSafe(name, headers) {
  const ss = getSS();
  let sheet = ss.getSheetByName(name);
  if (!sheet) { sheet = ss.insertSheet(name); if (headers) sheet.appendRow(headers); }
  return sheet;
}

// Semakan kesihatan: buka URL Web App dalam pelayar untuk sahkan deployment aktif.
// ROUTER UTAMA
// Emel sah sahaja — No. IC tidak lagi diterima di mana-mana.
function emelSah_(e) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(e || "").trim().toLowerCase()); }
function pecahSenaraiEmel_(str) {
  const sah = [], tidakSah = [], nampak = {};
  String(str || "").split(/[,;\n]+/).map(s => s.trim().toLowerCase()).filter(Boolean).forEach(e => {
    if (emelSah_(e)) { if (!nampak[e]) { nampak[e] = 1; sah.push(e); } }
    else tidakSah.push(e);
  });
  return { sah: sah, tidakSah: tidakSah };
}
function sahkanSenaraiKumpulan_(adminEmail, memberEmailsStr) {
  const admin = pecahSenaraiEmel_(adminEmail);
  const ahli = pecahSenaraiEmel_(memberEmailsStr);
  const buruk = admin.tidakSah.concat(ahli.tidakSah);
  if (buruk.length) return { ralat: "Entri bukan emel sah: " + buruk.join(", ") + ". Sila guna emel guru sahaja, No. IC tidak lagi diterima." };
  if (admin.sah.length === 0) return { ralat: "Sila isi sekurang-kurangnya satu Emel Admin Kumpulan yang sah." };
  return { admin: admin.sah.join(", "), ahli: ahli.sah.join(", ") };
}

function verifyUserLogin(email, password) {
  try {
    const ss = getSS();
    const userSheet = ss.getSheetByName(SHEET_NAME_USER);
    const groupSheet = ss.getSheetByName(SHEET_NAME_GROUPS);
    
    const userData = bacaTab_(SHEET_NAME_USER, 9);
    let validUser = null;
    const inputEmail = String(email || "").trim().toLowerCase();
    
    for (let i = 1; i < userData.length; i++) {
       let uEmail = String(userData[i][2]).trim().toLowerCase();
       if (uEmail === inputEmail) {
         if (String(userData[i][3]) === String(password)) {
           validUser = { name: userData[i][1], email: uEmail,
             status: statusPenggunaBaris_(userData[i]) }; 
         } else {
           return { found: false, message: "Kata laluan salah." };
         }
         break;
       }
    }
    
    if (!validUser) return { found: false, message: "Emel tidak berdaftar." };
    if (validUser.status === "MENUNGGU") return { found: true, menunggu: true,
      statusPengguna: "MENUNGGU", name: validUser.name, email: validUser.email, groups: [],
      telefonAdmin: telefonAdminSemasa_(),
      namaSekolah: (rekodSemasa_() || {}).namaSekolah || "",
      message: "Terima kasih. Pendaftaran anda telah diterima dan menunggu pengesahan admin portal eRPH sekolah anda." };
    if (validUser.status === "DITOLAK") return { found: true, ditolak: true,
      statusPengguna: "DITOLAK", name: validUser.name, email: validUser.email, groups: [],
      message: "Pendaftaran anda telah ditolak oleh pentadbir sekolah. Sila hubungi pentadbir sekolah." };

    const groupData = bacaTab_(SHEET_NAME_GROUPS, 4);
    let accessList = [];
    
    for (let i = 1; i < groupData.length; i++) {
       let gName = groupData[i][0];
       let admins = String(groupData[i][1]).toLowerCase().split(',').map(s=>s.trim());
       let members = String(groupData[i][3]).toLowerCase().split(',').map(s=>s.trim());
       
       if (admins.includes(inputEmail)) {
         accessList.push({ group: gName, role: "ADMIN_KUMPULAN" });
       } 
       else if (members.includes(inputEmail)) {
         accessList.push({ group: gName, role: "GURU" });
       }
    }

    return { 
      found: true, 
      name: validUser.name, 
      email: validUser.email,
      groups: accessList 
    };

  } catch (err) { return { found: false, message: "Maklumat tidak dapat disemak buat masa ini. Cuba semula sebentar lagi." }; }
}

function registerUserToDrive(data) {
  try {
    let sheet = getSheetSafe(SHEET_NAME_USER, ["Timestamp", "Nama", "Email", "Password", "Role", "Group"]);
    const allData = sheet.getDataRange().getValues();
    const nama = String((data && data.name) || "").trim();
    const kataLaluan = String((data && data.pass) || "");
    const inputEmail = String((data && (data.email || data.ic)) || "").trim().toLowerCase();
    if (!nama || !kataLaluan) {
      return { status: "error", message: "Sila lengkapkan nama penuh dan kata laluan." };
    }
    if (!emelSah_(inputEmail)) {
      return { status: "error", message: "Sila masukkan emel yang sah (Gmail/DELIMa). No. IC tidak digunakan lagi." };
    }
    for (let i = 1; i < allData.length; i++) {
      let sheetEmail = allData[i][2] ? allData[i][2].toString().trim().toLowerCase() : "";
      if (sheetEmail === inputEmail) {
        return { status: "error", message: "Emel ini sudah berdaftar. Sila log masuk menggunakan emel dan kata laluan anda." };
      }
    }
    sheet.appendRow([new Date(), nama, inputEmail, kataLaluan, "GURU", "PENDING", "", "MENUNGGU"]);
    // Pulangkan objek berstatus success (bukan teks sahaja) supaya frontend
    // papar popup berjaya dan terus auto log masuk. Kumpulan turut
    // dipulangkan jika emel ini sudah ditag Admin sebelum mendaftar.
    return {
      status: "success",
      menunggu: true,
      statusPengguna: "MENUNGGU",
      telefonAdmin: telefonAdminSemasa_(),
      namaSekolah: (rekodSemasa_() || {}).namaSekolah || "",
      message: "Terima kasih. Pendaftaran anda telah diterima dan menunggu pengesahan admin portal eRPH sekolah anda.",
      name: nama,
      email: inputEmail,
      groups: []
    };
  } catch (err) {
    return { status: "error", message: "Pendaftaran tidak berjaya. Cuba semula sebentar lagi." };
  }
}

// Format nama folder minggu DIKUNCI: MINGGU 1 hingga MINGGU 44 sahaja
// (MAKLUMAT UTAMA kekal dibenarkan sebagai folder khas sedia ada).
function normalNamaMinggu_(nama) {
  const n = String(nama || "").trim().replace(/\s+/g, " ").toUpperCase();
  // Ketua hanya taip nombor sahaja: 10 -> MINGGU 10.
  if (/^\d+$/.test(n)) return "MINGGU " + parseInt(n, 10);
  return n;
}
function namaMingguSah_(nama) {
  return /^MINGGU (?:[1-9]|[1-3][0-9]|4[0-4])$/.test(nama) || nama === "MAKLUMAT UTAMA";
}
const MESEJ_FORMAT_MINGGU = "Tidak diterima. Taip nombor minggu sahaja, 1 hingga 44 (contoh: 10 untuk folder MINGGU 10).";

function backendCreateFolder(weekName, groupName) {
  weekName = normalNamaMinggu_(weekName);
  if (!namaMingguSah_(weekName)) return { status: "error", message: MESEJ_FORMAT_MINGGU };
  try {
    const groupSheet = getSS().getSheetByName(SHEET_NAME_GROUPS);
    if(!groupSheet) return { status: "error", message: "Rekod kumpulan belum tersedia." };
    const groups = groupSheet.getDataRange().getValues();
    let targetParentId = dapatkanFolderId_();
    for(let i=1; i<groups.length; i++) { if(groups[i][0] === groupName) { targetParentId = groups[i][2]; break; } }
    
    const folderSedia = bacaTab_(SHEET_NAME_FOLDERS, 4);
    for (let i = 1; i < folderSedia.length; i++) {
      if (folderSedia[i][3] === groupName && normalNamaMinggu_(folderSedia[i][0]) === weekName) {
        return { status: "error", message: "Folder '" + weekName + "' sudah wujud dalam kumpulan ini." };
      }
    }
    const newFolder = DriveApp.getFolderById(targetParentId).createFolder(weekName);
    newFolder.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    
    let folderSheet = getSheetSafe(SHEET_NAME_FOLDERS, ["Week", "ID", "Date", "GroupName"]);
    folderSheet.appendRow([weekName, newFolder.getId(), new Date(), groupName]);
    return { status: "success", message: "Folder " + weekName + " berjaya dicipta." };
  } catch (e) { return { status: "error", message: e.toString() }; }
}

function getAvailableWeeks(groupName, role, userName) {
  return cacheBaca_('weeks|' + groupName + '|' + (role || '') + '|' + (userName || ''), 15, function() {
    const data = bacaTab_(SHEET_NAME_FOLDERS, 4).slice(1);
    const weeks = data.filter(r => r[3] === groupName).map(r => r[0]).reverse();
    if (!role) return weeks;
    const rateData = bacaTab_(SHEET_NAME_RATINGS, 7);
    const kira = {};
    for (let i = 1; i < rateData.length; i++) {
      const r = rateData[i];
      if (r[1] !== groupName) continue;
      if (role === 'GURU' && r[3] !== userName) continue;
      const k = r[2];
      if (!kira[k]) kira[k] = { total: 0, verified: 0, buatSemula: 0 };
      kira[k].total++;
      const bintangM = parseInt(r[6]) || 0;
      if (bintangM >= 2) kira[k].verified++;
      else if (bintangM === 1) kira[k].buatSemula++;
    }
    return weeks.map(w => {
      const k = kira[w] || { total: 0, verified: 0, buatSemula: 0 };
      let status = 'DEFAULT';
      if (role === 'GURU') status = k.total === 0 ? 'RED' : (k.buatSemula > 0 ? 'REDO' : (k.verified < k.total ? 'YELLOW' : 'GREEN'));
      else if (role === 'ADMIN') status = (k.total > 0 && k.verified < k.total) ? 'RED' : (k.total > 0 ? 'YELLOW' : 'DEFAULT');
      return { name: w, status: status };
    });
  });
}

function backendUpload(obj) {
  try {
    const statusUp = statusPenggunaUntukUpload_(obj);
    if (statusUp === "MENUNGGU")
      return "Ralat: Pendaftaran anda masih menunggu kelulusan pentadbir sekolah. Anda belum boleh menghantar RPH.";
    if (statusUp === "DITOLAK")
      return "Ralat: Pendaftaran anda telah ditolak oleh pentadbir sekolah. Sila hubungi pentadbir sekolah.";
    const folderSheet = getSS().getSheetByName(SHEET_NAME_FOLDERS);
    const folderData = bacaTab_(SHEET_NAME_FOLDERS, 4);
    let targetId = "";
    for(let i=1; i<folderData.length; i++) { 
      if(folderData[i][0] === obj.week && folderData[i][3] === obj.group) { targetId = folderData[i][1]; break; } 
    }
    if(!targetId) return "Ralat: Folder minggu tidak dijumpai.";
    
    const newFileName = "[" + obj.userName + "] " + obj.fileName;
    const blob = Utilities.newBlob(Utilities.base64Decode(obj.data), obj.mimeType, newFileName);
    const newFile = DriveApp.getFolderById(targetId).createFile(blob);
    newFile.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    
    const rateSheet = getSheetSafe(SHEET_NAME_RATINGS, ["Timestamp", "Group", "Week", "TeacherName", "FileID", "FileName", "Rating", "Comment"]);
    const hasilAppend = denganKunci_(function() {
      rateSheet.appendRow([new Date(), obj.group, obj.week, obj.userName, newFile.getId(), newFileName, 0, ""]);
      return { status: "success" };
    });
    if (hasilAppend.status !== "success") return "Ralat Upload: pelayan sibuk, sila cuba lagi.";

    return newFile.getUrl();
  } catch(e) { return "Ralat Upload: " + e.toString(); }
}

// Cipta folder MAKLUMAT UTAMA + MINGGU 1..44 yang belum wujud untuk
// satu kumpulan (subfolder folder kumpulan) dan rekod dalam tab
// Folders. Pulangkan bilangan folder baharu dicipta.
function ciptaFolderMingguKumpulan_(groupName, folderKumpulan) {
  const sedia = {};
  const baris = bacaTab_(SHEET_NAME_FOLDERS, 4);
  for (let i = 1; i < baris.length; i++) {
    if (baris[i][3] === groupName) sedia[normalNamaMinggu_(baris[i][0])] = true;
  }
  const namaSemua = ["MAKLUMAT UTAMA"];
  for (let n = 1; n <= 44; n++) namaSemua.push("MINGGU " + n);
  const folderSheet = getSheetSafe(SHEET_NAME_FOLDERS,
    ["Week", "ID", "Date", "GroupName"]);
  const barisBaharu = [];
  namaSemua.forEach(function (nama) {
    if (sedia[nama]) return;
    const f = folderKumpulan.createFolder(nama);
    f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    barisBaharu.push([nama, f.getId(), new Date(), groupName]);
  });
  if (barisBaharu.length) {
    folderSheet.getRange(folderSheet.getLastRow() + 1, 1,
      barisBaharu.length, 4).setValues(barisBaharu);
  }
  return barisBaharu.length;
}
function backendCiptaSemuaFolderMinggu(groupName) {
  try {
    const groups = bacaTab_(SHEET_NAME_GROUPS, 4);
    let folderId = "";
    for (let i = 1; i < groups.length; i++) {
      if (groups[i][0] === groupName) { folderId = groups[i][2]; break; }
    }
    if (!folderId) return { status: "error", message: "Kumpulan tidak dijumpai." };
    const bilangan = ciptaFolderMingguKumpulan_(groupName,
      DriveApp.getFolderById(folderId));
    return { status: "success", dicipta: bilangan,
      message: bilangan
        ? bilangan + " folder minggu berjaya dicipta untuk kumpulan " + groupName +
          " (MAKLUMAT UTAMA dan MINGGU 1 hingga MINGGU 44)."
        : "Semua folder minggu kumpulan " + groupName + " sudah wujud." };
  } catch (e) {
    return { status: "error",
      message: "Folder minggu tidak dapat dicipta. Cuba semula sebentar lagi." };
  }
}

function saveGroup(groupName, adminEmail, memberEmailsStr) {
  try {
    const semak = sahkanSenaraiKumpulan_(adminEmail, memberEmailsStr);
    if (semak.ralat) return { status: "error", message: semak.ralat };
    const userSheet = getSheetSafe(SHEET_NAME_USER, ["Timestamp", "Nama", "Email", "Password", "Role", "Group"]);
    const groupFolder = DriveApp.getFolderById(dapatkanFolderId_()).createFolder(groupName);
    groupFolder.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);

    let groupSheet = getSheetSafe(SHEET_NAME_GROUPS, ["Nama Kumpulan", "Admin Emel", "Folder ID", "Ahli"]);
    groupSheet.appendRow([groupName, semak.admin, groupFolder.getId(), semak.ahli]);
    // Folder minggu automatik: MAKLUMAT UTAMA + MINGGU 1..44.
    let bilanganFolder = 0;
    try { bilanganFolder = ciptaFolderMingguKumpulan_(groupName, groupFolder); }
    catch (eFolder) { bilanganFolder = 0; }

    return { status: "success", folderDicipta: bilanganFolder,
      message: "Kumpulan berjaya didaftarkan!" + (bilanganFolder
        ? " Folder MAKLUMAT UTAMA dan MINGGU 1 hingga MINGGU 44 dicipta automatik."
        : " Folder minggu boleh dicipta dari panel kumpulan.") };
  } catch (e) { return { status: "error", message: "Ralat Kumpulan: " + e.toString() }; }
}

const KEPALA_RATINGS = ["Timestamp", "Group", "Week", "TeacherName", "FileID", "FileName", "Rating",
  "Comment", "AIRating", "Reflection", "EditedBy", "EditedAt", "StickyNote", "StickyBy", "StickyAt",
  "CommentBy", "CommentAt"];
// Link penjana AI sendiri setiap pengguna (kolum G tab user: AiUrl).
// Kosong = guna link default admin dalam index.html baris ke-6.
function barisPenggunaEmel_(email) {
  const sheet = getSheetSafe(SHEET_NAME_USER, ["Timestamp", "Nama", "Email", "Password", "Role", "Group", "AiUrl"]);
  if (sheet.getLastColumn() < 7) sheet.getRange(1, 7).setValue("AiUrl");
  const raw = sheet.getDataRange().getValues();
        const tetapanGS = tetapanMarkah_();
        const resetGS = masaResetMarkah_();
  const emel = String(email || "").toLowerCase().trim();
  for (let i = 1; i < raw.length; i++) {
    if (String(raw[i][2]).toLowerCase().trim() === emel) return { sheet: sheet, row: i + 1, aiUrl: String(raw[i][6] || "") };
  }
  return { sheet: sheet, row: -1, aiUrl: "" };
}
function backendGetMyAiUrl(data) {
  try {
    const b = barisPenggunaEmel_(data.email);
    return { status: "success", aiUrl: b.aiUrl || "" };
  } catch (e) { return { status: "error", message: e.toString() }; }
}
function backendSetMyAiUrl(data) {
  try {
    const url = String(data.aiUrl || "").trim();
    if (url && !/^https:\/\/[^\s]+\.[^\s]+/.test(url))
      return { status: "error", message: "Link tidak sah. Mesti bermula https:// dan lengkap." };
    const b = barisPenggunaEmel_(data.email);
    if (b.row === -1) return { status: "error", message: "Akaun emel tidak jumpa. Daftar akaun dahulu." };
    b.sheet.getRange(b.row, 7).setValue(url);
    return { status: "success", aiUrl: url,
      message: url ? "Link penjana AI anda dikunci pada akaun." : "Link sendiri dipadam. Kembali kepada link default admin." };
  } catch (e) { return { status: "error", message: e.toString() }; }
}

function getRatingsMap(rawSediaAda) {
  const data = rawSediaAda || bacaTab_(SHEET_NAME_RATINGS, 17);
  let map = {};
  for(let i=1; i<data.length; i++) {
    map[data[i][4]] = { rating: data[i][6], comment: data[i][7], aiRating: data[i][8] || 0,
      reflection: data[i][9] || "", editedBy: data[i][10] || "",
      editedAt: data[i][11] ? new Date(data[i][11]).toISOString() : "",
      stickyNote: data[i][12] || "", stickyBy: data[i][13] || "",
      stickyAt: data[i][14] ? new Date(data[i][14]).toISOString() : "",
      commentBy: data[i][15] || "",
      commentAt: data[i][16] ? new Date(data[i][16]).toISOString() : "" };
  }
  return map;
}
// Cari baris Ratings fail ini; cipta jika belum ada (untuk rekod edit/nota ketua).
function barisRatingsFail_(data) {
  const sheet = getSheetSafe(SHEET_NAME_RATINGS, KEPALA_RATINGS);
  if (sheet.getLastColumn() < 17) sheet.getRange(1, 1, 1, 17).setValues([KEPALA_RATINGS]);
  const raw = sheet.getDataRange().getValues();
  for (let i = 1; i < raw.length; i++) if (raw[i][4] === data.fileId) return { sheet: sheet, row: i + 1 };
  sheet.appendRow([new Date(), data.group || "", data.week || "", data.teacherName || "",
    data.fileId, data.fileName || "", 0, "", 0, "", "", "", "", "", "", "", ""]);
  return { sheet: sheet, row: sheet.getLastRow() };
}
function backendSaveStickyNote(data) {
  try {
    if (!data.fileId || !String(data.note || "").trim()) return { status: "error", message: "Nota ketua kosong." };
    const b = barisRatingsFail_(data);
    b.sheet.getRange(b.row, 13, 1, 3).setValues([[String(data.note).trim(), data.stickyBy || "", new Date()]]);
    return { status: "success", message: "Nota ketua dihantar kepada cikgu." };
  } catch (e) { return { status: "error", message: e.toString() }; }
}
function backendClearStickyNote(data) {
  try {
    const b = barisRatingsFail_(data);
    b.sheet.getRange(b.row, 13, 1, 3).setValues([["", "", ""]]);
    return { status: "success", message: "Nota ketua ditandakan selesai." };
  } catch (e) { return { status: "error", message: e.toString() }; }
}

function getAdminSubmissionsData(groupName, weekName) {
  return cacheBaca_('adminData|' + groupName + '|' + weekName, 45, function() {
  try {
    const userSheet = getSS().getSheetByName(SHEET_NAME_USER);
    const groupSheet = getSS().getSheetByName(SHEET_NAME_GROUPS);
    const groupData = bacaTab_(SHEET_NAME_GROUPS, 4);
    let teacherEmails = [];
    
    for(let i=1; i<groupData.length; i++) {
        if(groupData[i][0] === groupName) {
            teacherEmails = String(groupData[i][3]).toLowerCase().split(',').map(s=>s.trim());
            break;
        }
    }
    
    const users = bacaTab_(SHEET_NAME_USER, 3);
    let teachers = [];
    for(let i=1; i<users.length; i++) {
        let uEmail = String(users[i][2]).toLowerCase().trim();
        if(teacherEmails.includes(uEmail)) teachers.push(users[i][1]);
    }

    const folderSheet = getSS().getSheetByName(SHEET_NAME_FOLDERS);
    const folderData = folderSheet.getDataRange().getValues();
    let targetId = "";
    for(let i=1; i<folderData.length; i++) { 
      if(folderData[i][0] === weekName && folderData[i][3] === groupName) { targetId = folderData[i][1]; break; } 
    }
    if(!targetId) return { status: "error", message: "Folder tidak wujud" };

    const folder = DriveApp.getFolderById(targetId);
    const files = folder.getFiles();
    let allFiles = [];
    while(files.hasNext() && allFiles.length < 300) {
      let f = files.next();
      allFiles.push({ id: f.getId(), name: f.getName(), url: f.getUrl() });
    }

    const ratingMap = getRatingsMap();
    let dashboardData = [];
    
    teachers.forEach(teacherName => {
        let teacherFiles = allFiles.filter(f => f.name.includes("[" + teacherName + "]"));
        let totalStars = 0;
        teacherFiles.forEach(f => {
           if(ratingMap[f.id]) {
             f.rating = ratingMap[f.id].rating;
             f.comment = ratingMap[f.id].comment;
             f.aiRating = ratingMap[f.id].aiRating;
             f.reflection = ratingMap[f.id].reflection || "";
             f.editedBy = ratingMap[f.id].editedBy || ""; f.editedAt = ratingMap[f.id].editedAt || "";
             f.stickyNote = ratingMap[f.id].stickyNote || ""; f.stickyBy = ratingMap[f.id].stickyBy || "";
             f.stickyAt = ratingMap[f.id].stickyAt || "";
             f.commentBy = ratingMap[f.id].commentBy || ""; f.commentAt = ratingMap[f.id].commentAt || "";
             totalStars += parseInt(f.rating || 0);
           }
        });

        dashboardData.push({ teacherName: teacherName, files: teacherFiles, totalStars: totalStars });
    });

    return { status: "success", data: dashboardData };
  } catch(e) { return { status: "error", message: e.toString() }; }
  });
}

function getTeacherFiles(groupName, weekName, userName) {
  return cacheBaca_('teacherFiles|' + groupName + '|' + weekName + '|' + userName, 45, function() {
  try {
    const folderSheet = getSS().getSheetByName(SHEET_NAME_FOLDERS);
    const folderData = folderSheet.getDataRange().getValues();
    let targetId = "";
    for(let i=1; i<folderData.length; i++) { 
      if(folderData[i][0] === weekName && folderData[i][3] === groupName) { targetId = folderData[i][1]; break; } 
    }
    if(!targetId) return { status: "error", message: "Folder minggu tidak wujud" };

    const folder = DriveApp.getFolderById(targetId);
    const files = folder.getFiles();
    let list = [];
    const rawRatings = bacaTab_(SHEET_NAME_RATINGS, 17);
    const ratingMap = getRatingsMap(rawRatings);

    while(files.hasNext() && list.length < 120) {
        let f = files.next();
        if(f.getName().includes("[" + userName + "]")) {
             let fid = f.getId();
             let r = ratingMap[fid] ? ratingMap[fid].rating : 0;
             let c = ratingMap[fid] ? ratingMap[fid].comment : "";
             let air = ratingMap[fid] ? ratingMap[fid].aiRating : 0;
             const rm = ratingMap[fid] || {};
             list.push({ id: fid, name: f.getName(), url: f.getUrl(), rating: r, comment: c, aiRating: air,
               reflection: rm.reflection || "", editedBy: rm.editedBy || "", editedAt: rm.editedAt || "",
               stickyNote: rm.stickyNote || "", stickyBy: rm.stickyBy || "", stickyAt: rm.stickyAt || "",
               commentBy: rm.commentBy || "", commentAt: rm.commentAt || "" }); 
        }
    }
    
    let scores = calculateCumulativeScore(groupName, rawRatings);
    let myScore = scores[userName] ? parseFloat(scores[userName].toFixed(2)) : 0;
    
    return { status: "success", files: list, cumulativeScore: myScore };
  } catch(e) { return { status: "error", message: e.toString() }; }
  });
}

// --- NEW RATING LOGIC ---

function backendRateStar(data) {
  try {
     const sheet = getSheetSafe(SHEET_NAME_RATINGS, KEPALA_RATINGS);
     if (!sheet.getRange(1, 16).getValue()) sheet.getRange(1, 16, 1, 2).setValues([["CommentBy", "CommentAt"]]);
     const raw = sheet.getDataRange().getValues();
     let rowToUpdate = -1;
     
     for(let i=1; i<raw.length; i++) {
       if(raw[i][4] === data.fileId) { rowToUpdate = i + 1; break; }
     }
     
     const komenSedia = rowToUpdate !== -1 ? String(raw[rowToUpdate - 1][7] || '').trim() : '';
     const komenBaharu = String(data.comment || '').trim();
     if ((parseInt(data.rating) || 0) < 2 && !komenSedia && !komenBaharu) {
       return { status: "error", message: "Bintang bawah 2 wajib ada komen supaya guru tahu apa yang salah dan perlu dibuat semula." };
     }
     if(rowToUpdate !== -1) {
       sheet.getRange(rowToUpdate, 7).setValue(data.rating);
       if (komenBaharu) { sheet.getRange(rowToUpdate, 8).setValue(komenBaharu);
         sheet.getRange(rowToUpdate, 16, 1, 2).setValues([[data.adminName || "", new Date()]]); }
     } else {
       sheet.appendRow([new Date(), data.group, data.week, data.teacherName, data.fileId, data.fileName, data.rating, komenBaharu, 0, "", "", "", "", "", "", komenBaharu ? (data.adminName || "") : "", komenBaharu ? new Date() : ""]);
     }
     return { status: "success", message: "Rating Disimpan" };
  } catch(e) { return { status: "error", message: e.toString() }; }
}

function backendSaveComment(data) {
  // Ulasan manual sahaja — tiada analisis AI.
  try {
     const sheet = getSheetSafe(SHEET_NAME_RATINGS, KEPALA_RATINGS);
     if (!sheet.getRange(1, 16).getValue()) sheet.getRange(1, 16, 1, 2).setValues([["CommentBy", "CommentAt"]]);
     const hasilTulis = denganKunci_(function() {
       const segar = sheet.getDataRange().getValues();
       let baris = -1;
       for (let i = 1; i < segar.length; i++) { if (segar[i][4] === data.fileId) { baris = i + 1; break; } }
       const komen = String(data.comment || "").trim();
       if (baris !== -1) {
         sheet.getRange(baris, 8, 1, 2).setValues([[komen, 0]]);
         sheet.getRange(baris, 16, 1, 2).setValues(komen ? [[data.commentBy || data.adminName || "", new Date()]] : [["", ""]]);
       } else {
         sheet.appendRow([new Date(), data.group, data.week, data.teacherName, data.fileId, data.fileName, 0, komen, 0, "", "", "", "", "", "", komen ? (data.commentBy || data.adminName || "") : "", komen ? new Date() : ""]);
       }
       return { status: "success" };
     });
     if (hasilTulis.status !== "success") return hasilTulis;
     return { status: "success", message: "Ulasan disimpan." };
  } catch(e) { return { status: "error", message: e.toString() }; }
}




function calculateCumulativeScore(group, rawSediaAda) {
  const raw = rawSediaAda || bacaTab_(SHEET_NAME_RATINGS, 15);
  const tetapan = tetapanMarkah_();
  const reset = masaResetMarkah_();
  const final = {}, mingguGuru = {};
  for (let i = 1; i < raw.length; i++) {
    if (raw[i][1] !== group) continue;
    const masa = raw[i][0] instanceof Date ? raw[i][0] : new Date(raw[i][0]);
    if (reset && !isNaN(masa.getTime()) && masa < reset) continue;
    const t = raw[i][3];
    if (!t) continue;
    final[t] = (final[t] || 0) + pointBarisMarkah_(raw[i], tetapan);
    const kunciMinggu = t + '|' + raw[i][2];
    if (!mingguGuru[kunciMinggu]) {
      mingguGuru[kunciMinggu] = 1;
      final[t] += tetapan.konsisten;
    }
  }
  return final;
}

function backendGetLeaderboard(data) {
   return cacheBaca_('leaderboard|' + (data && data.group), 45, function() {
   try {
      let scores = calculateCumulativeScore(data.group);
      let arr = [];
      for(let k in scores) {
         arr.push({ name: k, score: parseFloat(scores[k].toFixed(2)) });
      }
      arr.sort((a, b) => b.score - a.score);
      
      return { status: "success", data: arr.slice(0, 3) };
   } catch(e) { return { status: "error", message: e.toString() }; }
   });
}

function backendGetGlobalStats() {
  return cacheBaca_('globalStats', 60, function() {
    try {
        const sheet = getSheetSafe(SHEET_NAME_RATINGS, ["Timestamp", "Group", "Week", "TeacherName", "FileID", "FileName", "Rating", "Comment"]);
        const raw = bacaTab_(SHEET_NAME_RATINGS, 15);
        let stats = {}; 
        
        for(let i=1; i<raw.length; i++) {
            let grp = raw[i][1];
            let name = raw[i][3];
            const masaGS = raw[i][0] instanceof Date ? raw[i][0] : new Date(raw[i][0]);
            if (resetGS && !isNaN(masaGS.getTime()) && masaGS < resetGS) continue;
            let key = grp + "|" + name;
            if(!stats[key]) stats[key] = 0;
            stats[key] += pointBarisMarkah_(raw[i], tetapanGS);
        }
        
        let result = [];
        for(let k in stats) {
            let parts = k.split('|');
            result.push({ group: parts[0], name: parts[1], total: stats[k] });
        }
        result.sort((a, b) => b.total - a.total);
        return { status: "success", data: result };
    } catch(e) { return { status: "error", message: e.toString() }; }
  });
}

function backendGetAllGroups() {
  return cacheBaca_('allGroups', 60, function() {
  try {
    const groupSheet = getSS().getSheetByName(SHEET_NAME_GROUPS);
    if (!groupSheet) return { status: "success", data: [] };
    const groups = bacaTab_(SHEET_NAME_GROUPS, 4);
    let result = [];
    for (let i = 1; i < groups.length; i++) {
      result.push({ groupName: groups[i][0], adminEmail: groups[i][1], members: groups[i][3] });
    }
    return { status: "success", data: result };
  } catch(e) { return { status: "error", message: e.toString() }; }
  });
}

function backendUpdateGroup(data) {
  try {
    const groupName = data.groupName;
    const semak = sahkanSenaraiKumpulan_(data.adminEmail, data.memberEmailsStr);
    if (semak.ralat) return { status: "error", message: semak.ralat };
    const newAdminEmail = semak.admin;
    const newMembersStr = semak.ahli;
    
    const groupSheet = getSS().getSheetByName(SHEET_NAME_GROUPS);

    const groupData = groupSheet.getDataRange().getValues();
    let groupRow = -1;
    for(let i = 1; i < groupData.length; i++) {
      if(groupData[i][0] === groupName) { groupRow = i + 1; break; }
    }
    if(groupRow === -1) return { status: "error", message: "Kumpulan tidak dijumpai." };
    
    groupSheet.getRange(groupRow, 2).setValue(newAdminEmail);
    groupSheet.getRange(groupRow, 4).setValue(newMembersStr);
    
    return { status: "success", message: "Kumpulan berjaya dikemaskini!" };
  } catch(e) { return { status: "error", message: e.toString() }; }
}

function backendDeleteGroup(groupName) {
  try {
    const groupSheet = getSS().getSheetByName(SHEET_NAME_GROUPS);
    const groupData = groupSheet.getDataRange().getValues();
    for(let i = groupData.length - 1; i >= 1; i--) {
      if(groupData[i][0] === groupName) { groupSheet.deleteRow(i + 1); break; }
    }
    
    return { status: "success", message: "Kumpulan berjaya dipadam!" };
  } catch(e) { return { status: "error", message: e.toString() }; }
}

function backendGetAllUsers() {
  return cacheBaca_('allUsers', 60, function() {
  try {
    const sheet = getSS().getSheetByName(SHEET_NAME_USER);
    const data = bacaTab_(SHEET_NAME_USER, 9);
    let users = [];
    for(let i=1; i<data.length; i++) {
      users.push({
        name: data[i][1],
        email: data[i][2],
        password: data[i][3],
        group: data[i][5],
        status: statusPenggunaBaris_(data[i]),
        tarikhDaftar: data[i][0] instanceof Date
          ? data[i][0].toISOString() : String(data[i][0] || "")
      });
    }
    return { status: "success", data: users };
  } catch(e) { return { status: "error", message: e.toString() }; }
  });
}

// Satu panggilan untuk seluruh panel Master (dulu 4 panggilan berasingan).
function backendGetMasterData() {
  const groups = backendGetAllGroups();
  const users = backendGetAllUsers();
  const stats = backendGetGlobalStats();
  return {
    status: "success",
    groups: groups.data || [],
    users: users.data || [],
    stats: stats.data || []
  };
}

function backendResetPassword(email) {
  try {
    const sheet = getSS().getSheetByName(SHEET_NAME_USER);
    const data = sheet.getDataRange().getValues();
    let row = -1;
    for(let i=1; i<data.length; i++) {
      if(data[i][2].toString().trim().toLowerCase() === String(email || "").trim().toLowerCase()) {
        row = i + 1;
        break;
      }
    }
    if(row !== -1) {
      const sementara = "eRPH" + Math.floor(1000 + Math.random() * 9000);
      sheet.getRange(row, 4).setValue(sementara);
      return { status: "success", message: "Kata laluan telah direset kepada: " + sementara };
    }
    return { status: "error", message: "Pengguna tidak dijumpai" };
  } catch(e) { return { status: "error", message: e.toString() }; }
}

function backendChangePassword(email, newPass) {
  try {
    const sheet = getSheetSafe(SHEET_NAME_USER);
    const data = sheet.getDataRange().getValues();
    let row = -1;
    for(let i=1; i<data.length; i++) {
      if(data[i][2].toString().trim().toLowerCase() === String(email || "").trim().toLowerCase()) {
        row = i + 1;
        break;
      }
    }
    if(row !== -1) {
      sheet.getRange(row, 4).setValue(newPass);
      return { status: "success", message: "Kata laluan berjaya ditukar" };
    }
    return { status: "error", message: "Pengguna tidak dijumpai" };
  } catch(e) { return { status: "error", message: e.toString() }; }
}

function backendDeleteUser(email) {
  const userSheet = getSS().getSheetByName(SHEET_NAME_USER);
  const uData = userSheet.getDataRange().getValues();
  let deleted = false;
  for(let i=uData.length-1; i>=1; i--) {
     if(String(uData[i][2]).trim().toLowerCase() === String(email || "").trim().toLowerCase()) {
       userSheet.deleteRow(i+1);
       deleted = true;
       break; 
     }
  }

  if(deleted) {
     const groupSheet = getSS().getSheetByName(SHEET_NAME_GROUPS);
     if(groupSheet) {
         const gData = groupSheet.getDataRange().getValues();
         for(let i=1; i<gData.length; i++) {
            let members = String(gData[i][3]).split(',').map(s=>s.trim());
            if(members.map(s => s.toLowerCase()).includes(String(email || "").trim().toLowerCase())) {
                let newM = members.filter(s => s.toLowerCase() !== String(email || "").trim().toLowerCase()).join(', ');
                groupSheet.getRange(i+1, 4).setValue(newM);
            }
         }
     }
     return { status: 'success', message: 'Pengguna berjaya dipadam.' };
  }
  return { status: 'error', message: 'Emel tidak dijumpai.' };
}

// ============================================================
// FUNGSI BAHARU (2026-12-18) — 8 action yang frontend panggil
// tetapi sebelum ini tiada dalam router: googleLogin,
// reorderWeeks, getPDFContent, updatePDF, renameWeek,
// deleteWeek, deleteFile, saveReflection.
// ============================================================

function senaraiKumpulanUntuk_(email) {
  const groupSheet = getSS().getSheetByName(SHEET_NAME_GROUPS);
  const groupData = bacaTab_(SHEET_NAME_GROUPS, 4);
  let accessList = [];
  for (let i = 1; i < groupData.length; i++) {
    let gName = groupData[i][0];
    let admins = String(groupData[i][1] || "").toLowerCase().split(',').map(s => s.trim()).filter(Boolean);
    let members = String(groupData[i][3] || "").toLowerCase().split(',').map(s => s.trim()).filter(Boolean);
    if (admins.includes(email)) accessList.push({ group: gName, role: "ADMIN_KUMPULAN" });
    else if (members.includes(email)) accessList.push({ group: gName, role: "GURU" });
  }
  return accessList;
}

// Semak semula kumpulan pengguna yang sudah log masuk (cth baru daftar
// dan Admin baru sahaja tag emelnya) tanpa perlu log keluar/masuk semula.
function backendGetMyGroups(data) {
  try {
    const email = String((data && data.email) || "").trim().toLowerCase();
    if (!emelSah_(email)) return { status: "error", message: "Emel tidak sah." };
    const userSheet = getSS().getSheetByName(SHEET_NAME_USER);
    const userData = bacaTab_(SHEET_NAME_USER, 9);
    let nama = "";
    let statusPg = "";
    for (let i = 1; i < userData.length; i++) {
      if (String(userData[i][2] || "").trim().toLowerCase() === email) {
        nama = String(userData[i][1] || "").trim();
        statusPg = statusPenggunaBaris_(userData[i]);
        break;
      }
    }
    const groups = statusPg === "AKTIF" ? senaraiKumpulanUntuk_(email) : [];
    if (!nama && groups.length === 0 && !statusPg) {
      return { status: "error", message: "Emel ini belum berdaftar dalam sistem." };
    }
    return { status: "success", name: nama || email, email: email,
      statusPengguna: statusPg || "AKTIF", groups: groups };
  } catch (err) {
    return { status: "error", message: "Kumpulan tidak dapat disemak buat masa ini. Cuba semula sebentar lagi." };
  }
}

function normalNamaPenuh_(nilai) {
  return String(nilai || "").trim().replace(/\s+/g, " ");
}
function namaPenuhSah_(nilai) {
  const nama = normalNamaPenuh_(nilai);
  return nama.length >= 5 && nama.length <= 100 &&
    !/[<>]/.test(nama) && /[A-Za-z]/.test(nama) ? nama : "";
}
function sahkanTokenGoogle_(email, credential) {
  const res = UrlFetchApp.fetch(
    "https://oauth2.googleapis.com/tokeninfo?id_token=" + encodeURIComponent(credential),
    { muteHttpExceptions: true });
  if (res.getResponseCode() !== 200) return "Token Google tidak sah atau telah tamat. Sila log masuk semula.";
  const info = JSON.parse(res.getContentText());
  if (info.aud !== GOOGLE_CLIENT_ID) return "Token Google bukan untuk aplikasi ini.";
  if (String(info.email || "").trim().toLowerCase() !== email)
    return "Emel Google tidak sepadan dengan token. Sila log masuk semula.";
  if (String(info.email_verified) !== "true") return "Emel Google belum disahkan oleh Google.";
  return "";
}
function backendKemasKiniNamaPenuh(data) {
  try {
    const email = String((data && data.email) || "").trim().toLowerCase();
    const nama = namaPenuhSah_(data && data.namaPenuh);
    if (!emelSah_(email)) return { status: "error", message: "Emel tidak sah." };
    if (!nama) return { status: "error", message: "Nama penuh sekurang-kurangnya 5 aksara." };
    const credential = String((data && data.credential) || "").trim();
    if (!credential) return { status: "error", message: "Sesi Google tidak lengkap. Sila log masuk semula." };
    const ralatToken = sahkanTokenGoogle_(email, credential);
    if (ralatToken) return { status: "error", message: ralatToken };
    const sheet = getSS().getSheetByName(SHEET_NAME_USER);
    const rows = sheet ? sheet.getDataRange().getValues() : [];
    for (let i = 1; i < rows.length; i++) {
      if (String(rows[i][2] || "").trim().toLowerCase() === email) {
        sheet.getRange(i + 1, 2).setValue(nama);
        return { status: "success", name: nama, email: email };
      }
    }
    return { status: "error", message: "Pengguna tidak dijumpai." };
  } catch (err) {
    return { status: "error", message: "Nama penuh tidak dapat disimpan. Cuba semula." };
  }
}
function backendEditNamaPengguna(data) {
  try {
    const kod = String((data && data.masterCode) || "").trim();
    if (!kod || kod !== String(KONTEKS_SEKOLAH.rekod.kodMaster || ""))
      return { status: "error", message: "Akses Master Admin diperlukan." };
    const email = String((data && data.email) || "").trim().toLowerCase();
    const nama = namaPenuhSah_(data && data.namaPenuh);
    if (!emelSah_(email)) return { status: "error", message: "Emel pengguna tidak sah." };
    if (!nama) return { status: "error", message: "Nama penuh sekurang-kurangnya 5 aksara." };
    const sheet = getSS().getSheetByName(SHEET_NAME_USER);
    const rows = sheet ? sheet.getDataRange().getValues() : [];
    for (let i = 1; i < rows.length; i++) {
      if (String(rows[i][2] || "").trim().toLowerCase() === email) {
        sheet.getRange(i + 1, 2).setValue(nama);
        return { status: "success", name: nama, email: email };
      }
    }
    return { status: "error", message: "Pengguna tidak dijumpai." };
  } catch (err) {
    return { status: "error", message: "Nama pengguna tidak dapat disimpan. Cuba semula." };
  }
}


// ============================================================
// KELULUSAN PENDAFTARAN (satu guru satu emel)
// Kolum H tab user = Status: MENUNGGU / AKTIF / DITOLAK.
// Kosong = pengguna lama sebelum kemas kini ini = AKTIF.
// Kolum G kekal AiUrl. Pendaftaran baharu masuk MENUNGGU dan
// hanya Master Admin sekolah boleh lulus/tolak. Tiada auto
// gabung dan tiada auto tag kumpulan.
// ============================================================
var MASA_KELULUSAN_WAJIB = new Date("2026-12-21T06:30:00Z").getTime();
function statusPenggunaBaris_(baris) {
  const v = String((baris && baris[7]) || "").trim().toUpperCase();
  if (v === "MENUNGGU" || v === "DITOLAK") return v;
  // Rekod dicipta selepas kelulusan diwajibkan tetapi tiada cap
  // masa diluluskan (kolum I) dianggap MENUNGGU — termasuk rekod
  // yang terlepas aktif kerana emel ditag awal / backend lama.
  const dicipta = baris && baris[0] ? new Date(baris[0]).getTime() : 0;
  const diluluskan = baris && baris[8] ? new Date(baris[8]).getTime() : 0;
  if (dicipta > MASA_KELULUSAN_WAJIB && !diluluskan) return "MENUNGGU";
  return "AKTIF";
}
function pastikanKolumStatus_(sheet) {
  try {
    if (sheet && String(sheet.getRange(1, 8).getValue() || "").trim() === "")
      sheet.getRange(1, 8).setValue("Status");
    if (sheet && String(sheet.getRange(1, 9).getValue() || "").trim() === "")
      sheet.getRange(1, 9).setValue("DiluluskanPada");
  } catch (e) {}
}
function cariBarisPengguna_(rows, email) {
  for (let i = 1; i < rows.length; i++) {
    if (String(rows[i][2] || "").trim().toLowerCase() === email) return i;
  }
  return -1;
}
function sahkanMasterData_(data) {
  const kod = String((data && data.masterCode) || "").trim();
  return !!kod && !!KONTEKS_SEKOLAH && !!KONTEKS_SEKOLAH.rekod &&
    kod === String(KONTEKS_SEKOLAH.rekod.kodMaster || "");
}
function infoStatusPengguna_(obj) {
  const email = String((obj && obj.email) || "").trim().toLowerCase();
  const nama = String((obj && obj.userName) || "").trim().toLowerCase();
  if (!email && !nama) return { status: "AKTIF", wujud: false };
  return cacheBaca_('statusPengguna|' + (email || ('nama:' + nama)), 45, function () {
    try {
      const rows = bacaTab_(SHEET_NAME_USER, 9);
      for (let i = 1; i < rows.length; i++) {
        const emelBaris = String(rows[i][2] || "").trim().toLowerCase();
        const namaBaris = String(rows[i][1] || "").trim().toLowerCase();
        if ((email && emelBaris === email) || (!email && nama && namaBaris === nama))
          return { status: statusPenggunaBaris_(rows[i]), wujud: true };
      }
    } catch (e) {}
    return { status: "AKTIF", wujud: false };
  });
}
function statusPenggunaUntukUpload_(obj) {
  return infoStatusPengguna_(obj).status;
}
function backendLuluskanPengguna(data) {
  try {
    if (!sahkanMasterData_(data))
      return { status: "error", message: "Akses Master Admin diperlukan." };
    const email = String((data && data.email) || "").trim().toLowerCase();
    const sheet = getSS().getSheetByName(SHEET_NAME_USER);
    const rows = sheet ? sheet.getDataRange().getValues() : [];
    const i = cariBarisPengguna_(rows, email);
    if (i < 0) return { status: "error", message: "Pengguna tidak dijumpai." };
    pastikanKolumStatus_(sheet);
    sheet.getRange(i + 1, 8).setValue("AKTIF");
    sheet.getRange(i + 1, 9).setValue(new Date());
    naikkanVersiCache_();
    return { status: "success", email: email,
      name: String(rows[i][1] || ""),
      message: "Pendaftaran diluluskan. Guru ini kini boleh log masuk dan ditag ke kumpulan." };
  } catch (err) {
    return { status: "error", message: "Pendaftaran tidak dapat diluluskan. Cuba semula." };
  }
}
function backendTolakPengguna(data) {
  try {
    if (!sahkanMasterData_(data))
      return { status: "error", message: "Akses Master Admin diperlukan." };
    const email = String((data && data.email) || "").trim().toLowerCase();
    const sheet = getSS().getSheetByName(SHEET_NAME_USER);
    const rows = sheet ? sheet.getDataRange().getValues() : [];
    const i = cariBarisPengguna_(rows, email);
    if (i < 0) return { status: "error", message: "Pengguna tidak dijumpai." };
    pastikanKolumStatus_(sheet);
    sheet.getRange(i + 1, 8).setValue("DITOLAK");
    naikkanVersiCache_();
    return { status: "success", email: email,
      name: String(rows[i][1] || ""),
      message: "Pendaftaran ditolak. Guru ini tidak boleh log masuk atau menghantar RPH." };
  } catch (err) {
    return { status: "error", message: "Pendaftaran tidak dapat ditolak. Cuba semula." };
  }
}
// Ganti emel lama kepada emel baharu dalam senarai admin/ahli semua
// kumpulan (nyahpendua). Pulangkan bilangan kumpulan disentuh.
function gantiEmelDalamKumpulan_(emelLama, emelBaharu) {
  const sheet = getSS().getSheetByName(SHEET_NAME_GROUPS);
  if (!sheet) return 0;
  const rows = sheet.getDataRange().getValues();
  let disentuh = 0;
  const gantiSenarai = function (nilai) {
    const asal = String(nilai || "").split(",").map(s => s.trim()).filter(Boolean);
    let berubah = false;
    const hasil = [];
    asal.forEach(function (e) {
      const g = e.toLowerCase() === emelLama ? emelBaharu : e.toLowerCase();
      if (g !== e.toLowerCase()) berubah = true;
      if (!hasil.includes(g)) hasil.push(g);
      else berubah = true;
    });
    return { teks: hasil.join(", "), berubah: berubah };
  };
  for (let i = 1; i < rows.length; i++) {
    const admin = gantiSenarai(rows[i][1]);
    const ahli = gantiSenarai(rows[i][3]);
    if (admin.berubah) sheet.getRange(i + 1, 2).setValue(admin.teks);
    if (ahli.berubah) sheet.getRange(i + 1, 4).setValue(ahli.teks);
    if (admin.berubah || ahli.berubah) disentuh++;
  }
  return disentuh;
}
function backendTukarEmelPengguna(data) {
  try {
    if (!sahkanMasterData_(data))
      return { status: "error", message: "Akses Master Admin diperlukan." };
    const lama = String((data && data.emailLama) || "").trim().toLowerCase();
    const baharu = String((data && data.emailBaharu) || "").trim().toLowerCase();
    if (!emelSah_(lama) || !emelSah_(baharu))
      return { status: "error", message: "Emel lama atau emel baharu tidak sah." };
    if (lama === baharu)
      return { status: "error", message: "Emel baharu sama dengan emel semasa." };
    const sheet = getSS().getSheetByName(SHEET_NAME_USER);
    const rows = sheet ? sheet.getDataRange().getValues() : [];
    const iLama = cariBarisPengguna_(rows, lama);
    if (iLama < 0) return { status: "error", message: "Pengguna tidak dijumpai." };
    const iBaharu = cariBarisPengguna_(rows, baharu);
    if (iBaharu >= 0) return { status: "error", kod: "EMEL_SUDAH_ADA",
      namaSediaAda: String(rows[iBaharu][1] || ""),
      message: "Emel baharu itu sudah ada akaun lain (" +
        String(rows[iBaharu][1] || baharu) + "). Gabungkan akaun pendua itu " +
        "ke akaun utama ini, atau guna emel lain." };
    sheet.getRange(iLama + 1, 3).setValue(baharu);
    const kumpulan = gantiEmelDalamKumpulan_(lama, baharu);
    naikkanVersiCache_();
    return { status: "success", emailLama: lama, emailBaharu: baharu,
      name: String(rows[iLama][1] || ""), kumpulanDisentuh: kumpulan,
      message: "Emel berjaya ditukar. Rekod, markah, fail dan kumpulan kekal " +
        "pada akaun yang sama. Guru ini mesti log masuk dengan emel baharu." };
  } catch (err) {
    return { status: "error", message: "Emel tidak dapat ditukar. Cuba semula." };
  }
}
// Gabung akaun pendua ke akaun utama: kumpulan pendua dipindah
// (emel diganti emel utama), rekod Ratings atas nama pendua ditukar
// kepada nama utama supaya markah/fail bersatu, baris pendua dibuang.
// Fail Drive kekal di folder minggu yang sama.
function backendGabungAkaun(data) {
  try {
    if (!sahkanMasterData_(data))
      return { status: "error", message: "Akses Master Admin diperlukan." };
    const utama = String((data && data.emailUtama) || "").trim().toLowerCase();
    const pendua = String((data && data.emailPendua) || "").trim().toLowerCase();
    if (!emelSah_(utama) || !emelSah_(pendua) || utama === pendua)
      return { status: "error", message: "Akaun utama dan akaun pendua mesti dua emel berbeza yang sah." };
    const sheet = getSS().getSheetByName(SHEET_NAME_USER);
    const rows = sheet ? sheet.getDataRange().getValues() : [];
    const iUtama = cariBarisPengguna_(rows, utama);
    const iPendua = cariBarisPengguna_(rows, pendua);
    if (iUtama < 0 || iPendua < 0)
      return { status: "error", message: "Akaun utama atau akaun pendua tidak dijumpai." };
    const namaUtama = String(rows[iUtama][1] || "").trim();
    const namaPendua = String(rows[iPendua][1] || "").trim();
    // Kekalkan status paling longgar: jika salah satu AKTIF, utama AKTIF.
    const statusUtama = statusPenggunaBaris_(rows[iUtama]);
    const statusPendua = statusPenggunaBaris_(rows[iPendua]);
    pastikanKolumStatus_(sheet);
    if (statusUtama !== "AKTIF" && statusPendua === "AKTIF") {
      sheet.getRange(iUtama + 1, 8).setValue("AKTIF");
      sheet.getRange(iUtama + 1, 9).setValue(rows[iPendua][8] || new Date(2025, 0, 1));
    }
    // AiUrl pendua dipindah jika utama tiada.
    if (!String(rows[iUtama][6] || "").trim() && String(rows[iPendua][6] || "").trim())
      sheet.getRange(iUtama + 1, 7).setValue(String(rows[iPendua][6]).trim());
    const kumpulan = gantiEmelDalamKumpulan_(pendua, utama);
    let rekodDipindah = 0;
    if (namaPendua && namaUtama && namaPendua !== namaUtama) {
      const rateSheet = getSS().getSheetByName(SHEET_NAME_RATINGS);
      if (rateSheet) {
        const rate = rateSheet.getDataRange().getValues();
        for (let i = 1; i < rate.length; i++) {
          if (String(rate[i][3] || "").trim() === namaPendua) {
            rateSheet.getRange(i + 1, 4).setValue(namaUtama);
            rekodDipindah++;
          }
        }
      }
    }
    sheet.deleteRow(iPendua + 1);
    naikkanVersiCache_();
    return { status: "success", emailUtama: utama, emailPendua: pendua,
      name: namaUtama, kumpulanDisentuh: kumpulan, rekodDipindah: rekodDipindah,
      message: "Akaun pendua berjaya digabungkan ke akaun utama. Markah, fail " +
        "dan kumpulan kini bersatu pada satu emel sahaja." };
  } catch (err) {
    return { status: "error", message: "Akaun tidak dapat digabungkan. Cuba semula." };
  }
}

// Log masuk Google: sahkan token Google di pelayan, kemudian
// semak emel wujud dalam tab user ATAU senarai admin/ahli kumpulan.
// Pendaftaran baharu (tab DAFTAR + nama penuh) masuk MENUNGGU
// kelulusan pentadbir. Log masuk terus emel belum berdaftar
// diarahkan daftar, tidak auto-cipta akaun aktif senyap.
// Tagging kumpulan BUKAN kelulusan: emel ditag awal pun tetap
// MENUNGGU sehingga Master Admin sekolah meluluskan.
function backendGoogleLogin(data) {
  try {
    const email = String((data && data.email) || "").trim().toLowerCase();
    const namaGoogle = String((data && data.name) || "").trim();
    const namaPenuhMentah = String((data && data.namaPenuh) || "").trim();
    const namaPenuh = namaPenuhMentah ? namaPenuhSah_(namaPenuhMentah) : "";
    if (namaPenuhMentah && !namaPenuh) {
      return { found: false, message: "Nama penuh sekurang-kurangnya 5 aksara. Sila semak nama penuh anda." };
    }
    const credential = String((data && data.credential) || "").trim();
    if (!email) return { found: false, message: "Emel Google tidak diterima. Sila cuba log masuk semula." };
    if (!credential) return { found: false, message: "Sesi Google tidak lengkap. Sila hard refresh (Ctrl+Shift+R) dan log masuk semula." };

    // Sahkan token ID Google (aud mesti Client ID app ini, emel mesti sepadan)
    const res = UrlFetchApp.fetch(
      "https://oauth2.googleapis.com/tokeninfo?id_token=" + encodeURIComponent(credential),
      { muteHttpExceptions: true }
    );
    if (res.getResponseCode() !== 200) {
      return { found: false, message: "Token Google tidak sah atau telah tamat. Sila log masuk semula." };
    }
    const info = JSON.parse(res.getContentText());
    if (info.aud !== GOOGLE_CLIENT_ID) {
      return { found: false, message: "Token Google bukan untuk aplikasi ini." };
    }
    if (String(info.email || "").trim().toLowerCase() !== email) {
      return { found: false, message: "Emel Google tidak sepadan dengan token. Sila log masuk semula." };
    }
    if (String(info.email_verified) !== "true") {
      return { found: false, message: "Emel Google belum disahkan oleh Google." };
    }

    // Cari dalam tab user (kolum C = Email, kolum H = Status)
    const userSheet = getSS().getSheetByName(SHEET_NAME_USER);
    const userData = userSheet ? userSheet.getDataRange().getValues() : [];
    let namaDaftar = "";
    let barisPengguna = -1;
    let statusPg = "";
    for (let i = 1; i < userData.length; i++) {
      if (String(userData[i][2] || "").trim().toLowerCase() === email) {
        namaDaftar = String(userData[i][1] || "").trim();
        barisPengguna = i + 1;
        statusPg = statusPenggunaBaris_(userData[i]);
        break;
      }
    }
    const groups = senaraiKumpulanUntuk_(email);

    if (barisPengguna < 0) {
      // Emel belum berdaftar.
      if (!namaPenuh) {
        // Log masuk terus tanpa daftar: arah ke pendaftaran nama
        // penuh, jangan auto-cipta akaun aktif senyap.
        return { found: false, belumDaftar: true, email: email,
          name: namaGoogle || "",
          message: "Emel ini belum berdaftar. Sila daftar dahulu melalui " +
            "tab DAFTAR dengan nama penuh anda. Guna SATU emel sahaja " +
            "untuk portal ini." };
      }
      // Daftar melalui tab DAFTAR SENTIASA masuk MENUNGGU kelulusan
      // pentadbir, walaupun emel sudah ditag dalam kumpulan.
      const sheetUser = getSheetSafe(SHEET_NAME_USER,
        ["Timestamp", "Nama", "Email", "Password", "Role", "Group", "AiUrl", "Status"]);
      pastikanKolumStatus_(sheetUser);
      const statusBaharu = "MENUNGGU";
      sheetUser.appendRow([new Date(), namaPenuh || namaGoogle || email,
        email, "", "GURU", "PENDING", "", statusBaharu]);
      naikkanVersiCache_();
      const namaBaharu = namaPenuh || namaGoogle || email;
      if (statusBaharu === "MENUNGGU") {
        return { found: true, baruDaftar: true, menunggu: true,
          statusPengguna: "MENUNGGU", name: namaBaharu, email: email,
          groups: [],
          telefonAdmin: telefonAdminSemasa_(),
          namaSekolah: (rekodSemasa_() || {}).namaSekolah || "",
          message: "Terima kasih. Pendaftaran anda telah diterima dan menunggu pengesahan admin portal eRPH sekolah anda." };
      }
    }

    // Pengguna sedia ada.
    if (statusPg === "MENUNGGU") {
      return { found: true, menunggu: true, statusPengguna: "MENUNGGU",
        name: namaDaftar || namaGoogle || email, email: email, groups: [],
        telefonAdmin: telefonAdminSemasa_(),
      namaSekolah: (rekodSemasa_() || {}).namaSekolah || "",
      message: "Terima kasih. Pendaftaran anda telah diterima dan menunggu pengesahan admin portal eRPH sekolah anda." };
    }
    if (statusPg === "DITOLAK") {
      return { found: true, ditolak: true, statusPengguna: "DITOLAK",
        name: namaDaftar || namaGoogle || email, email: email, groups: [],
        telefonAdmin: telefonAdminSemasa_(),
        namaSekolah: (rekodSemasa_() || {}).namaSekolah || "",
        message: "Pendaftaran anda telah ditolak oleh pentadbir sekolah. " +
          "Sila hubungi pentadbir sekolah." };
    }
    // AKTIF (termasuk pengguna lama kolum Status kosong).
    if (namaPenuh && namaPenuh !== namaDaftar) {
      userSheet.getRange(barisPengguna, 2).setValue(namaPenuh);
      namaDaftar = namaPenuh;
    }
    const namaAkhir = namaDaftar || namaGoogle || email;
    return {
      found: true,
      baruDaftar: false,
      statusPengguna: "AKTIF",
      perluNamaPenuh: !namaDaftar || namaDaftar.toLowerCase() === email,
      name: namaAkhir,
      email: email,
      groups: groups
    };
  } catch (err) {
    return { found: false, message: "Log masuk tidak berjaya. Cuba semula sebentar lagi." };
  }
}

// Susun semula minggu: frontend hantar susunan paparan; getAvailableWeeks
// membaca baris tab Folders secara terbalik, jadi baris kumpulan ini
// ditulis semula dalam susunan songsang supaya paparan kekal seperti disusun.
function backendReorderWeeks(data) {
  try {
    const group = data.group;
    const order = (data.order || []).map(String);
    if (!group || order.length === 0) return { status: "error", message: "Susunan minggu kosong." };

    const sheet = getSS().getSheetByName(SHEET_NAME_FOLDERS);
    if (!sheet) return { status: "error", message: "Rekod folder belum tersedia." };
    const rows = sheet.getDataRange().getValues();

    const posisi = [];
    const barisKumpulan = [];
    for (let i = 1; i < rows.length; i++) {
      if (rows[i][3] === group) { posisi.push(i); barisKumpulan.push(rows[i]); }
    }
    if (barisKumpulan.length === 0) return { status: "error", message: "Kumpulan tidak dijumpai." };

    const songsang = order.slice().reverse();
    barisKumpulan.sort((a, b) => {
      let ia = songsang.indexOf(String(a[0])); if (ia === -1) ia = 9999;
      let ib = songsang.indexOf(String(b[0])); if (ib === -1) ib = 9999;
      return ia - ib;
    });
    posisi.forEach((rowIdx, k) => {
      sheet.getRange(rowIdx + 1, 1, 1, 4).setValues([barisKumpulan[k].slice(0, 4)]);
    });
    return { status: "success", message: "Susunan minggu disimpan." };
  } catch (e) { return { status: "error", message: e.toString() }; }
}

function backendGetPDFContent(data) {
  try {
    const file = DriveApp.getFileById(data.fileId);
    const blob = file.getBlob();
    const bytes = blob.getBytes();
    if (bytes.length > 20 * 1024 * 1024) {
      return { status: "error", message: "Fail PDF terlalu besar untuk dibuka dalam app (melebihi 20MB). Sila buka di tab baru." };
    }
    return {
      status: "success",
      data: Utilities.base64Encode(bytes),
      name: file.getName(),
      mimeType: blob.getContentType()
    };
  } catch (e) { return { status: "error", message: "Gagal muat turun PDF: " + e.toString() }; }
}

// Simpan PDF yang disunting tanpa tukar ID fail (rekod rating kekal terikat).
function backendUpdatePDF(data) {
  try {
    const bytes = Utilities.base64Decode(data.data);
    const res = UrlFetchApp.fetch(
      "https://www.googleapis.com/upload/drive/v3/files/" + encodeURIComponent(data.fileId) + "?uploadType=media",
      {
        method: "patch",
        contentType: "application/pdf",
        headers: { Authorization: "Bearer " + ScriptApp.getOAuthToken() },
        payload: bytes,
        muteHttpExceptions: true
      }
    );
    if (res.getResponseCode() !== 200) {
      return { status: "error", message: "Gagal simpan PDF (kod " + res.getResponseCode() + "): " + res.getContentText().substring(0, 200) };
    }
    // Fail Word/gambar yang disunting disimpan sebagai PDF: tukar nama
    // fail (ID sama) dan kemas kini nama dalam rekod Ratings.
    if (data.newName) {
      try {
        const fail = DriveApp.getFileById(data.fileId);
        if (fail.getName() !== data.newName) {
          fail.setName(data.newName);
          const rateSheet = getSheetSafe(SHEET_NAME_RATINGS, ["Timestamp", "Group", "Week", "TeacherName", "FileID", "FileName", "Rating", "Comment", "AIRating", "Reflection"]);
          const rate = rateSheet.getDataRange().getValues();
          for (let i = 1; i < rate.length; i++) {
            if (rate[i][4] === data.fileId) rateSheet.getRange(i + 1, 6).setValue(data.newName);
          }
          naikkanVersiCache_();
        }
      } catch (e2) { /* nama gagal tukar tidak batalkan simpanan */ }
    }
    // Rekod siapa yang edit (ketua kumpulan / guru sendiri) + nota pelekat ketua.
    try {
      if (data.editedBy || (data.stickyNotes && data.stickyNotes.length)) {
        const b = barisRatingsFail_(data);
        if (data.editedBy) b.sheet.getRange(b.row, 11, 1, 2).setValues([[data.editedBy, new Date()]]);
        if (data.stickyNotes && data.stickyNotes.length) {
          b.sheet.getRange(b.row, 13, 1, 3).setValues([[
            data.stickyNotes.join("\n"), data.editedBy || "", new Date()]]);
        }
      }
    } catch (e3) { /* rekod gagal tidak batalkan simpanan fail */ }
    return { status: "success", message: "PDF berjaya disimpan." };
  } catch (e) { return { status: "error", message: "Gagal simpan PDF: " + e.toString() }; }
}

function cariBarisFolder_(sheet, weekName, groupName) {
  const rows = sheet.getDataRange().getValues();
  for (let i = 1; i < rows.length; i++) {
    if (rows[i][0] === weekName && rows[i][3] === groupName) return { row: i + 1, id: rows[i][1] };
  }
  return null;
}

function backendRenameWeek(data) {
  try {
    const oldName = String(data.oldName || "").trim();
    const newName = normalNamaMinggu_(data.newName);
    const group = data.group;
    if (!oldName || !newName) return { status: "error", message: "Nama minggu tidak lengkap." };
    if (!namaMingguSah_(newName)) return { status: "error", message: MESEJ_FORMAT_MINGGU };

    const sheet = getSS().getSheetByName(SHEET_NAME_FOLDERS);
    if (!sheet) return { status: "error", message: "Rekod folder belum tersedia." };
    if (cariBarisFolder_(sheet, newName, group)) {
      return { status: "error", message: "Folder '" + newName + "' sudah wujud dalam kumpulan ini." };
    }
    const jumpa = cariBarisFolder_(sheet, oldName, group);
    if (!jumpa) return { status: "error", message: "Folder '" + oldName + "' tidak dijumpai." };

    DriveApp.getFolderById(jumpa.id).setName(newName);
    sheet.getRange(jumpa.row, 1).setValue(newName);

    // Kemas kini rekod rating minggu lama
    const rateSheet = getSheetSafe(SHEET_NAME_RATINGS, ["Timestamp", "Group", "Week", "TeacherName", "FileID", "FileName", "Rating", "Comment", "AIRating", "Reflection"]);
    const rate = rateSheet.getDataRange().getValues();
    for (let i = 1; i < rate.length; i++) {
      if (rate[i][1] === group && rate[i][2] === oldName) rateSheet.getRange(i + 1, 3).setValue(newName);
    }
    return { status: "success", message: "Folder ditukar nama kepada '" + newName + "'." };
  } catch (e) { return { status: "error", message: e.toString() }; }
}

function backendDeleteWeek(data) {
  try {
    const weekName = String(data.weekName || "").trim();
    const group = data.group;
    if (weekName === "MAKLUMAT UTAMA") {
      return { status: "error", message: "Folder MAKLUMAT UTAMA dilindungi dan tidak boleh dipadam." };
    }
    const sheet = getSS().getSheetByName(SHEET_NAME_FOLDERS);
    if (!sheet) return { status: "error", message: "Rekod folder belum tersedia." };
    const jumpa = cariBarisFolder_(sheet, weekName, group);
    if (!jumpa) return { status: "error", message: "Folder '" + weekName + "' tidak dijumpai." };

    DriveApp.getFolderById(jumpa.id).setTrashed(true);
    sheet.deleteRow(jumpa.row);

    // Buang rekod rating minggu ini
    const rateSheet = getSheetSafe(SHEET_NAME_RATINGS, ["Timestamp", "Group", "Week", "TeacherName", "FileID", "FileName", "Rating", "Comment", "AIRating", "Reflection"]);
    const rate = rateSheet.getDataRange().getValues();
    for (let i = rate.length - 1; i >= 1; i--) {
      if (rate[i][1] === group && rate[i][2] === weekName) rateSheet.deleteRow(i + 1);
    }
    return { status: "success", message: "Folder '" + weekName + "' berjaya dipadam." };
  } catch (e) { return { status: "error", message: e.toString() }; }
}

function backendDeleteFile(data) {
  try {
    DriveApp.getFileById(data.fileId).setTrashed(true);
    const rateSheet = getSheetSafe(SHEET_NAME_RATINGS, ["Timestamp", "Group", "Week", "TeacherName", "FileID", "FileName", "Rating", "Comment", "AIRating", "Reflection"]);
    const rate = rateSheet.getDataRange().getValues();
    for (let i = rate.length - 1; i >= 1; i--) {
      if (rate[i][4] === data.fileId) rateSheet.deleteRow(i + 1);
    }
    return { status: "success", message: "Fail berjaya dipadam." };
  } catch (e) { return { status: "error", message: "Gagal padam fail: " + e.toString() }; }
}

// Refleksi guru disimpan di kolum J (Reflection) tab Ratings.
function backendSaveReflection(data) {
  try {
    const sheet = getSheetSafe(SHEET_NAME_RATINGS, ["Timestamp", "Group", "Week", "TeacherName", "FileID", "FileName", "Rating", "Comment", "AIRating", "Reflection"]);
    if (!sheet.getRange(1, 10).getValue()) sheet.getRange(1, 10).setValue("Reflection");
    const raw = sheet.getDataRange().getValues();
    for (let i = 1; i < raw.length; i++) {
      if (raw[i][4] === data.fileId) {
        sheet.getRange(i + 1, 10).setValue(data.reflection || "");
        return { status: "success", message: "Refleksi disimpan." };
      }
    }
    return { status: "error", message: "Rekod fail tidak dijumpai untuk refleksi." };
  } catch (e) { return { status: "error", message: e.toString() }; }
}


// ============================================================
// PAPAN PENDAHULU AWAM (paparan hadapan sebelum log masuk)
// Tapisan: kumpulan / keseluruhan + minggu ini / bulan ini /
// sepanjang tahun (ikut tarikh rekod RPH, zon Asia/Kuala_Lumpur).
// Semua pengguna berdaftar dipaparkan, termasuk 0 bintang.
// ============================================================
function backendGetPublicLeaderboard(data) {
  const kumpulan = String((data && data.group) || "");
  const tempoh = ["minggu", "bulan", "tahun"].indexOf(data && data.tempoh) !== -1 ? data.tempoh : "tahun";
  return cacheBaca_('leaderboardAwam|' + kumpulan + '|' + tempoh, 60, function() {
    try {
      const zon = "Asia/Kuala_Lumpur";
      const kini = new Date();
      const bahagian = Utilities.formatDate(kini, zon, "yyyy-MM-dd").split("-").map(Number);
      const hariIni = new Date(bahagian[0], bahagian[1] - 1, bahagian[2]);
      let mula, label;
      if (tempoh === "minggu") {
        const offsetIsnin = (hariIni.getDay() + 6) % 7;
        mula = new Date(hariIni); mula.setDate(hariIni.getDate() - offsetIsnin);
        label = "Minggu Ini";
      } else if (tempoh === "bulan") {
        mula = new Date(bahagian[0], bahagian[1] - 1, 1);
        label = "Bulan Ini";
      } else {
        mula = new Date(bahagian[0], 0, 1);
        label = "Sepanjang Tahun " + bahagian[0];
      }
      const akhir = new Date(hariIni); akhir.setDate(hariIni.getDate() + 1);

      const kumpulanData = bacaTab_(SHEET_NAME_GROUPS, 4);
      const senaraiKumpulan = [];
      const ahliKumpulan = {};
      for (let i = 1; i < kumpulanData.length; i++) {
        const namaK = String(kumpulanData[i][0] || "").trim();
        if (!namaK) continue;
        senaraiKumpulan.push(namaK);
        ahliKumpulan[namaK] = pecahSenaraiEmel_(String(kumpulanData[i][1] || "") + "," + String(kumpulanData[i][3] || "")).sah;
      }

      const penggunaData = bacaTab_(SHEET_NAME_USER, 6);
      const peta = {};
      for (let i = 1; i < penggunaData.length; i++) {
        const nama = String(penggunaData[i][1] || "").trim();
        const emel = String(penggunaData[i][2] || "").trim().toLowerCase();
        if (!nama || !emelSah_(emel)) continue;
        const kumpulanPengguna = senaraiKumpulan.filter(k => ahliKumpulan[k].indexOf(emel) !== -1);
        if (kumpulan && kumpulanPengguna.indexOf(kumpulan) === -1) continue;
        peta[nama.toLowerCase()] = {
          name: nama,
          group: kumpulan || kumpulanPengguna[0] || "",
          total: 0, files: 0, rated: 0
        };
      }

      const rekod = bacaTab_(SHEET_NAME_RATINGS, 15);
      const tetapanLB = tetapanMarkah_();
      const resetLB = masaResetMarkah_();
      const mingguLB = {};
      for (let i = 1; i < rekod.length; i++) {
        const r = rekod[i];
        if (kumpulan && String(r[1]) !== kumpulan) continue;
        const masa = r[0] instanceof Date ? r[0] : new Date(r[0]);
        if (isNaN(masa.getTime())) continue;
        const masaKL = new Date(Utilities.formatDate(masa, zon, "yyyy-MM-dd'T'HH:mm:ss"));
        if (masaKL < mula || masaKL >= akhir) continue;
        if (resetLB && masa < resetLB) continue;
        const nama = String(r[3] || "").trim();
        if (!nama) continue;
        const kunci = nama.toLowerCase();
        if (!peta[kunci]) {
          if (kumpulan && String(r[1]) !== kumpulan) continue;
          peta[kunci] = { name: nama, group: String(r[1] || ""), total: 0, files: 0, rated: 0 };
        }
        const bintang = parseInt(r[6]) || 0;
        peta[kunci].total += pointBarisMarkah_(r, tetapanLB);
        const kunciMingguLB = kunci + '|' + r[2];
        if (!mingguLB[kunciMingguLB]) { mingguLB[kunciMingguLB] = 1; peta[kunci].total += tetapanLB.konsisten; }
        peta[kunci].files++;
        if (bintang > 0) peta[kunci].rated++;
      }

      const senarai = Object.keys(peta).map(k => peta[k])
        .sort((a, b) => (b.total - a.total) || (b.rated - a.rated) || a.name.localeCompare(b.name));
      return { status: "success", group: kumpulan, tempoh: tempoh, label: label,
               groups: senaraiKumpulan, data: senarai };
    } catch (e) { return { status: "error", message: e.toString() }; }
  });
}

// ============================================================
// DASHBOARD SENARAI SEMAK HANTARAN RPH (paparan hadapan)
// Siapa sudah hantar / belum hantar RPH pada minggu dipilih,
// mengikut kumpulan. Lalai: kumpulan pertama + minggu terkini.
// ============================================================
function backendGetPublicChecklist(data) {
  const kumpulanDiminta = String((data && data.group) || "");
  const mingguDiminta = normalNamaMinggu_(data && data.week);
  return cacheBaca_('checklistAwam|' + kumpulanDiminta + '|' + mingguDiminta, 60, function() {
    try {
      const kumpulanData = bacaTab_(SHEET_NAME_GROUPS, 4);
      const senaraiKumpulan = [];
      const emelAhli = {};
      for (let i = 1; i < kumpulanData.length; i++) {
        const namaK = String(kumpulanData[i][0] || "").trim();
        if (!namaK) continue;
        senaraiKumpulan.push(namaK);
        emelAhli[namaK] = pecahSenaraiEmel_(String(kumpulanData[i][3] || "")).sah;
      }
      const kumpulan = senaraiKumpulan.indexOf(kumpulanDiminta) !== -1
        ? kumpulanDiminta : (senaraiKumpulan[0] || "");

      const folderData = bacaTab_(SHEET_NAME_FOLDERS, 4);
      const mingguKumpulan = [];
      for (let i = 1; i < folderData.length; i++) {
        if (folderData[i][3] === kumpulan) mingguKumpulan.push(String(folderData[i][0]));
      }
      const mingguSah = mingguKumpulan.filter(m => /^MINGGU \d+$/.test(normalNamaMinggu_(m)))
        .sort((a, b) => parseInt(a.replace(/\D/g, ""), 10) - parseInt(b.replace(/\D/g, ""), 10));
      const minggu = mingguKumpulan.indexOf(mingguDiminta) !== -1
        ? mingguDiminta : (mingguSah[mingguSah.length - 1] || mingguKumpulan[mingguKumpulan.length - 1] || "");

      const penggunaData = bacaTab_(SHEET_NAME_USER, 6);
      const namaIkutEmel = {};
      for (let i = 1; i < penggunaData.length; i++) {
        const emel = String(penggunaData[i][2] || "").trim().toLowerCase();
        if (emel) namaIkutEmel[emel] = String(penggunaData[i][1] || "").trim();
      }

      const hantaran = {};
      const rekod = bacaTab_(SHEET_NAME_RATINGS, 7);
      for (let i = 1; i < rekod.length; i++) {
        if (String(rekod[i][1]) !== kumpulan || String(rekod[i][2]) !== minggu) continue;
        const nama = String(rekod[i][3] || "").trim();
        if (!nama) continue;
        const kunci = nama.toLowerCase();
        if (!hantaran[kunci]) hantaran[kunci] = { files: 0, total: 0, reviewed: 0, pendingReview: 0 };
        const bintang = parseInt(rekod[i][6]) || 0;
        hantaran[kunci].files++;
        hantaran[kunci].total += bintang;
        // Disemak ketua kumpulan = sudah diberi bintang; 0 bintang = belum disemak.
        if (bintang > 0) hantaran[kunci].reviewed++;
        else hantaran[kunci].pendingReview++;
      }

      const ahli = (emelAhli[kumpulan] || []).map(emel => {
        const nama = namaIkutEmel[emel] || emel;
        const h = hantaran[nama.toLowerCase()] || { files: 0, total: 0, reviewed: 0, pendingReview: 0 };
        return { name: nama, email: emel, submitted: h.files > 0, files: h.files, total: h.total,
                 reviewed: h.reviewed, pendingReview: h.pendingReview,
                 fullyReviewed: h.files > 0 && h.pendingReview === 0 };
      }).sort((a, b) => (b.submitted - a.submitted) || a.name.localeCompare(b.name));

      const sudah = ahli.filter(a => a.submitted).length;
      const failBelumSemak = ahli.reduce((j, a) => j + a.pendingReview, 0);
      const guruBelumSemak = ahli.filter(a => a.pendingReview > 0).length;
      return { status: "success", groups: senaraiKumpulan, group: kumpulan,
               weeks: mingguKumpulan.slice().reverse(), week: minggu,
               data: ahli, submitted: sudah, totalMembers: ahli.length,
               pendingReviewFiles: failBelumSemak, pendingReviewTeachers: guruBelumSemak,
               percent: ahli.length ? Math.round(sudah / ahli.length * 100) : 0 };
    } catch (e) { return { status: "error", message: e.toString() }; }
  });
}

// ============================================================
// MATRIK HANTARAN RPH: baris guru x lajur MINGGU 1 hingga
// minggu terkini kumpulan dipilih. Sel: sudah disemak /
// belum disemak ketua / belum hantar / tiada folder minggu.
// ============================================================
function backendGetPublicMatrix(data) {
  const kumpulanDiminta = String((data && data.group) || "");
  return cacheBaca_('matrikAwam|' + kumpulanDiminta, 60, function() {
    try {
      const kumpulanData = bacaTab_(SHEET_NAME_GROUPS, 4);
      const senaraiKumpulan = [];
      const emelAhli = {};
      for (let i = 1; i < kumpulanData.length; i++) {
        const namaK = String(kumpulanData[i][0] || "").trim();
        if (!namaK) continue;
        senaraiKumpulan.push(namaK);
        emelAhli[namaK] = pecahSenaraiEmel_(String(kumpulanData[i][3] || "")).sah;
      }
      const kumpulan = senaraiKumpulan.indexOf(kumpulanDiminta) !== -1
        ? kumpulanDiminta : (senaraiKumpulan[0] || "");

      const folderData = bacaTab_(SHEET_NAME_FOLDERS, 4);
      const folderMinggu = {};
      let mingguTerkini = 0;
      for (let i = 1; i < folderData.length; i++) {
        if (folderData[i][3] !== kumpulan) continue;
        const m = normalNamaMinggu_(folderData[i][0]).match(/^MINGGU (\d+)$/);
        if (!m) continue;
        const n = parseInt(m[1], 10);
        if (n >= 1 && n <= 44) { folderMinggu[n] = true; if (n > mingguTerkini) mingguTerkini = n; }
      }

      const penggunaData = bacaTab_(SHEET_NAME_USER, 6);
      const namaIkutEmel = {};
      for (let i = 1; i < penggunaData.length; i++) {
        const emel = String(penggunaData[i][2] || "").trim().toLowerCase();
        if (emel) namaIkutEmel[emel] = String(penggunaData[i][1] || "").trim();
      }

      // sel[nama kecil][nombor minggu] = {files, reviewed, pendingReview, total}
      const sel = {};
      const rekod = bacaTab_(SHEET_NAME_RATINGS, 7);
      for (let i = 1; i < rekod.length; i++) {
        if (String(rekod[i][1]) !== kumpulan) continue;
        const m = normalNamaMinggu_(rekod[i][2]).match(/^MINGGU (\d+)$/);
        if (!m) continue;
        const n = parseInt(m[1], 10);
        const nama = String(rekod[i][3] || "").trim().toLowerCase();
        if (!nama) continue;
        if (!sel[nama]) sel[nama] = {};
        if (!sel[nama][n]) sel[nama][n] = { files: 0, reviewed: 0, pendingReview: 0, total: 0 };
        const bintang = parseInt(rekod[i][6]) || 0;
        sel[nama][n].files++;
        sel[nama][n].total += bintang;
        if (bintang > 0) sel[nama][n].reviewed++; else sel[nama][n].pendingReview++;
      }

      const ahli = (emelAhli[kumpulan] || []).map(emel => {
        const nama = namaIkutEmel[emel] || emel;
        const selGuru = sel[nama.toLowerCase()] || {};
        const cells = [];
        let jumlahHantar = 0, jumlahSemak = 0;
        for (let n = 1; n <= mingguTerkini; n++) {
          const c = selGuru[n] || { files: 0, reviewed: 0, pendingReview: 0, total: 0 };
          cells.push({ week: n, exists: !!folderMinggu[n], files: c.files,
                       reviewed: c.reviewed, pendingReview: c.pendingReview, total: c.total });
          if (folderMinggu[n] && c.files > 0) jumlahHantar++;
          if (folderMinggu[n] && c.files > 0 && c.pendingReview === 0) jumlahSemak++;
        }
        return { name: nama, email: emel, cells: cells,
                 submittedWeeks: jumlahHantar, reviewedWeeks: jumlahSemak };
      }).sort((a, b) => a.name.localeCompare(b.name));

      const ringkasanMinggu = [];
      for (let n = 1; n <= mingguTerkini; n++) {
        let hantar = 0, belumSemak = 0;
        ahli.forEach(a => {
          const c = a.cells[n - 1];
          if (c.files > 0) hantar++;
          belumSemak += c.pendingReview;
        });
        ringkasanMinggu.push({ week: n, exists: !!folderMinggu[n], submitted: hantar,
          pendingReviewFiles: belumSemak,
          percent: ahli.length && folderMinggu[n] ? Math.round(hantar / ahli.length * 100) : 0 });
      }
      const terkini = ringkasanMinggu[ringkasanMinggu.length - 1] ||
        { week: 0, exists: false, submitted: 0, pendingReviewFiles: 0, percent: 0 };

      return { status: "success", groups: senaraiKumpulan, group: kumpulan,
               maxWeek: mingguTerkini, data: ahli, weekSummary: ringkasanMinggu,
               submitted: terkini.submitted, totalMembers: ahli.length,
               pendingReviewFiles: terkini.pendingReviewFiles, percent: terkini.percent };
    } catch (e) { return { status: "error", message: e.toString() }; }
  });
}

/* Thumbnail muka pertama fail untuk kad Sejarah Hantaran / panel ketua.
   DriveApp.getThumbnail() kerap pulang kosong untuk PDF/DOCX, jadi guna
   thumbnailLink Drive API v3 (token skrip sendiri) dan ambil imejnya;
   getThumbnail kekal sebagai sandaran. Cache 6 jam ikut masa kemas kini. */
function backendGetThumbnails(data) {
  const ids = (data && data.ids) || [];
  const thumbnails = {};
  const cache = CacheService.getScriptCache();
  const token = ScriptApp.getOAuthToken();
  const kepala = { Authorization: 'Bearer ' + token };
  ids.slice(0, 24).forEach(function(id) {
    try {
      const fail = DriveApp.getFileById(String(id));
      const kunci = 'thumb3_' + kodSemasa_() + '_' + id + '_' + fail.getLastUpdated().getTime();
      let url = cache.get(kunci);
      if (!url) {
        // 1) thumbnailLink rasmi Drive API
        try {
          const meta = UrlFetchApp.fetch(
            'https://www.googleapis.com/drive/v3/files/' + encodeURIComponent(id) +
            '?fields=thumbnailLink,hasThumbnail',
            { headers: kepala, muteHttpExceptions: true });
          if (meta.getResponseCode() === 200) {
            const info = JSON.parse(meta.getContentText());
            if (info.thumbnailLink) {
              const pautan = info.thumbnailLink.replace(/=s\d+$/, '=s320');
              const imej = UrlFetchApp.fetch(pautan,
                { headers: kepala, muteHttpExceptions: true });
              if (imej.getResponseCode() === 200) {
                const blob = imej.getBlob();
                url = 'data:' + (blob.getContentType() || 'image/png') + ';base64,' +
                      Utilities.base64Encode(blob.getBytes());
              }
            }
          }
        } catch (e) {}
        // 2) Sandaran: thumbnail terbina DriveApp
        if (!url) {
          const blob2 = fail.getThumbnail();
          if (blob2) {
            url = 'data:' + (blob2.getContentType() || 'image/png') + ';base64,' +
                  Utilities.base64Encode(blob2.getBytes());
          }
        }
        if (!url) { thumbnails[id] = null; return; }
        try { cache.put(kunci, url, 21600); } catch (e) {}
      }
      thumbnails[id] = url;
    } catch (e) { thumbnails[id] = null; }
  });
  return { status: "success", thumbnails: thumbnails };
}

/* ============================================================
   PENGIRAAN MARKAH (point) — tetapan Master Admin + reset
   Aspek dinilai (point boleh diedit Master Admin):
   1. hantar    — setiap fail RPH dihantar
   2. bintang   — setiap bintang penilaian ketua (1-5)
   3. refleksi  — refleksi guru ditulis pada fail
   4. konsisten — bonus setiap minggu yang ada hantaran
   5. awal      — bonus hantar awal minggu (Isnin-Selasa)
   Reset: rekod sebelum masa reset tidak dikira lagi
   (fail dan bintang asal tidak dipadam).
   ============================================================ */
const MARKAH_LALAI = { hantar: 10, bintang: 5, refleksi: 5, konsisten: 5, awal: 3 };
function bacaTetapanDb_(kunci) {
  try {
    const sheet = getSheetSafe(SHEET_NAME_API, ["Kunci", "Nilai"]);
    const rows = sheet.getLastRow();
    if (rows < 2) return "";
    const nilai = sheet.getRange(2, 1, rows - 1, 2).getValues();
    for (let i = 0; i < nilai.length; i++) {
      if (String(nilai[i][0]) === kunci) return String(nilai[i][1] || "");
    }
  } catch (e) {}
  return "";
}
function simpanTetapanDb_(kunci, nilai) {
  _tetapanMemo = null; _tabMemo = {};
  const sheet = getSheetSafe(SHEET_NAME_API, ["Kunci", "Nilai"]);
  const rows = sheet.getLastRow();
  if (rows >= 2) {
    const sedia = sheet.getRange(2, 1, rows - 1, 2).getValues();
    for (let i = 0; i < sedia.length; i++) {
      if (String(sedia[i][0]) === kunci) {
        sheet.getRange(i + 2, 2).setValue(nilai);
        return;
      }
    }
  }
  sheet.appendRow([kunci, nilai]);
}
function tetapanMarkah_() {
  if (_tetapanMemo && _tetapanMemo.markah) return _tetapanMemo.markah;
  try {
    const simpanan = bacaTetapanDb_('MARKAH_TETAPAN');
    if (simpanan) {
      const t = JSON.parse(simpanan), hasil = {};
      Object.keys(MARKAH_LALAI).forEach(k => {
        const v = Number(t[k]);
        hasil[k] = isFinite(v) && v >= 0 ? v : MARKAH_LALAI[k];
      });
      _tetapanMemo = _tetapanMemo || {}; _tetapanMemo.markah = hasil;
      return hasil;
    }
  } catch (e) {}
  const lalai = Object.assign({}, MARKAH_LALAI);
  _tetapanMemo = _tetapanMemo || {}; _tetapanMemo.markah = lalai;
  return lalai;
}
function masaResetMarkah_() {
  if (_tetapanMemo && 'reset' in _tetapanMemo) return _tetapanMemo.reset;
  const v = bacaTetapanDb_('MARKAH_RESET_PADA');
  const masa = v ? new Date(v) : null;
  const hasil = masa && !isNaN(masa.getTime()) ? masa : null;
  _tetapanMemo = _tetapanMemo || {}; _tetapanMemo.reset = hasil;
  return hasil;
}
function pointBarisMarkah_(r, tetapan) {
  // r: baris Ratings (A masa, G bintang, I AI, J refleksi)
  let point = tetapan.hantar;
  point += (parseInt(r[6]) || 0) * tetapan.bintang;
  if (String(r[9] || '').trim()) point += tetapan.refleksi;
  const masa = r[0] instanceof Date ? r[0] : new Date(r[0]);
  if (!isNaN(masa.getTime())) {
    try {
      const hari = Number(Utilities.formatDate(masa, 'Asia/Kuala_Lumpur', 'u')); // 1 Isnin .. 7 Ahad
      if (hari <= 2) point += tetapan.awal;
    } catch (e) {}
  }
  return point;
}
function backendGetMarkahTetapan() {
  const reset = masaResetMarkah_();
  return { status: 'success', tetapan: tetapanMarkah_(),
           resetPada: reset ? reset.toISOString() : '' };
}
function backendSetMarkahTetapan(data) {
  if (!data || !kodMasterSah_(data.masterCode)) {
    return { status: 'error', message: 'Kata laluan Master Admin salah.' };
  }
  const masuk = data.tetapan || {}, bersih = {};
  for (const k of Object.keys(MARKAH_LALAI)) {
    const v = Number(masuk[k]);
    if (!isFinite(v) || v < 0 || v > 1000) {
      return { status: 'error', message: 'Point ' + k + ' mesti nombor 0 hingga 1000.' };
    }
    bersih[k] = v;
  }
  simpanTetapanDb_('MARKAH_TETAPAN', JSON.stringify(bersih));
  return { status: 'success', tetapan: bersih, message: 'Tetapan markah disimpan.' };
}
function backendResetMarkah(data) {
  if (!data || !kodMasterSah_(data.masterCode)) {
    return { status: 'error', message: 'Kata laluan Master Admin salah. Markah TIDAK direset.' };
  }
  const kini = new Date();
  simpanTetapanDb_('MARKAH_RESET_PADA', kini.toISOString());
  return { status: 'success', resetPada: kini.toISOString(),
           message: 'Semua markah direset kepada kosong.' };
}


// ============================================================
// TETAPAN SEKOLAH (komersial): nama, kod, logo, warna tema.
// Disimpan dalam Script Properties sekolah ini sendiri.
// ============================================================
// ============================================================
// TETAPAN DATABASE DARI PANEL PEMILIK (komersial):
// Pemilik ejas ID Sheet + ID folder Drive sekolah dalam panel
// kawalan pemilik, kemudian hantar ke pelayan ini. Nilai
// disimpan dalam Script Properties dan berkuat kuasa serta-merta
// tanpa deploy semula. Pengesahan guna kunci lesen sekolah;
// hantaran pertama menetapkan kunci itu (dibuat pemilik sendiri
// semasa setup sekolah).
// ============================================================
function ekstrakIdGoogle_(nilai) {
  let teks = String(nilai || "").trim();
  if (!teks) return "";
  // Terima ID terus atau URL penuh yang ditampal.
  let m = teks.match(/\/spreadsheets\/d\/([A-Za-z0-9_-]+)/) ||
          teks.match(/\/folders\/([A-Za-z0-9_-]+)/) ||
          teks.match(/[?&]id=([A-Za-z0-9_-]+)/);
  if (m) teks = m[1];
  return teks;
}
function formatIdSah_(id) { return /^[A-Za-z0-9_-]{10,}$/.test(String(id || "")); }

// ============================================================
// KATA LALUAN MASTER ADMIN SEKOLAH (unik setiap sekolah)
// - sahkanKodMaster: log masuk Master disemak di
//   script tunggal ini, bukan kod tertanam dalam frontend.
// - tukarKodMaster: Master Admin sekolah tukar sendiri.
// ============================================================
function backendSahkanKodMaster(data) {
  try {
    const kod = String((data && data.kod) || "");
    if (!dapatkanKodMaster_()) {
      return { status: "error", message: MESEJ_SETUP_MASTER };
    }
    if (!kodMasterSah_(kod)) {
      return { status: "error", message: "Kod Master Admin tidak sah." };
    }
    return { status: "success", message: "Kod Master Admin sah." };
  } catch (e) { return { status: "error", message: e.toString() }; }
}

function backendTukarKodMaster(data) {
  try {
    data = data || {};
    const kodSemasa = String(data.kodSemasa || "");
    const kodBaharu = String(data.kodBaharu || "").trim();
    if (!dapatkanKodMaster_()) {
      return { status: "error", message: MESEJ_SETUP_MASTER };
    }
    if (!kodMasterSah_(kodSemasa)) {
      return { status: "error", message: "Kata laluan Master Admin semasa tidak sah. Kata laluan TIDAK ditukar." };
    }
    if (kodBaharu.length < 6) {
      return { status: "error", message: "Kata laluan Master Admin baharu mesti sekurang-kurangnya 6 aksara." };
    }
    if (kodMasterDigunakanSekolahLain_(kodBaharu, kodSemasa_())) {
      return { status: "error", message: "Kata laluan Master Admin itu sudah digunakan oleh sekolah lain. Kata laluan TIDAK ditukar." };
    }
    rekodSemasa_().kodMaster = kodBaharu;
    rekodSemasa_().dikemasKiniPada = masaSekarang_();
    tulisRekodPadaBaris_(KONTEKS_SEKOLAH.baris, rekodSemasa_());
    rekodAudit_("tukarKodMaster", kodSemasa_(),
      "Master Admin " + rekodSemasa_().namaSekolah + " menukar kata laluan Master.");
    return { status: "success", message: "Kata laluan Master Admin berjaya ditukar." };
  } catch (e) { return { status: "error", message: e.toString() }; }
}

function backendGetTetapanSekolah() {
  const r = rekodSemasa_() || {};
  return { status: "success", tetapan: {
    namaSekolah: r.namaSekolah || "",
    kodSekolah: r.kodSekolah || "",
    logoUrl: r.logoUrl || "",
    warnaTema: r.warnaTema || "",
    telefonAdmin: normalTelefonAdmin_(r.telefon) || ""
  } };
}
function backendSimpanTetapanSekolah(data) {
  try {
    if (!data || !kodMasterSah_(data.masterCode)) {
      return { status: "error", message: "Kod Master Admin tidak sah." };
    }
    const t = data.tetapan || {};
    const namaSekolah = String(t.namaSekolah || "").trim();
    if (!namaSekolah) return { status: "error", message: "Nama sekolah wajib diisi." };
    const warnaTema = String(t.warnaTema || "").trim();
    if (warnaTema && !/^#[0-9a-fA-F]{6}$/.test(warnaTema)) {
      return { status: "error", message: "Format warna tema tidak sah. Guna #RRGGBB." };
    }
    const telefonAdmin = normalTelefonAdmin_(t.telefonAdmin);
    if (telefonAdmin === null) {
      return { status: "error", message: "Format No. Telefon Admin tidak sah. Contoh: 011-1066 1077 atau +601110661077." };
    }
    const rekod = rekodSemasa_();
    const logoUrlLama = rekod.logoUrl || "";
    let logoBaharu;
    try { logoBaharu = prosesLogoUntukSimpan_(t.logoUrl, rekod.kodSekolah); }
    catch (eLogo) { return { status: "error", message: eLogo.message }; }
    rekod.namaSekolah = namaSekolah;
    rekod.logoUrl = logoBaharu;
    rekod.warnaTema = warnaTema;
    rekod.telefon = telefonAdmin;
    rekod.dikemasKiniPada = masaSekarang_();
    tulisRekodPadaBaris_(KONTEKS_SEKOLAH.baris, rekod);
    buangLogoDriveLama_(logoUrlLama, rekod.logoUrl);
    return { status: "success", message: "Tetapan sekolah disimpan.", tetapan: {
      namaSekolah: rekod.namaSekolah, kodSekolah: rekod.kodSekolah,
      logoUrl: rekod.logoUrl, warnaTema: rekod.warnaTema,
      telefonAdmin: rekod.telefon || "" } };
  } catch (e) {
    return { status: "error", message:
      "Tetapan sekolah tidak dapat disimpan. Cuba semula; jika berterusan, hubungi pemilik sistem." };
  }
}


// ============================================================
// ANALISIS LAPORAN PENGHANTARAN RPH (cetak profesional)
// Master Admin: semua kumpulan sekolah sendiri / kumpulan tertentu.
// Ketua kumpulan: kumpulan sendiri sahaja — pelayan semak emel
// ketua memang admin kumpulan yang diminta. Guru biasa ditolak.
// Data dari rekod sedia ada sahaja; kosong kekal kosong.
// ============================================================
function backendGetAnalisisLaporan(data) {
  try {
    data = data || {};
    const ialahMaster = sahkanMasterData_(data);
    const emelKetua = String(data.email || "").trim().toLowerCase();
    const kumpulanDiminta = String(data.group || "").trim();
    let mula = parseInt(data.mingguMula, 10); if (!(mula >= 1 && mula <= 44)) mula = 1;
    let akhir = parseInt(data.mingguAkhir, 10); if (!(akhir >= 1 && akhir <= 44)) akhir = 44;
    if (akhir < mula) { const t = mula; mula = akhir; akhir = t; }
    const bilanganMinggu = akhir - mula + 1;

    const kumpulanData = bacaTab_(SHEET_NAME_GROUPS, 4);
    const semuaKumpulan = [];
    for (let i = 1; i < kumpulanData.length; i++) {
      const namaK = String(kumpulanData[i][0] || "").trim();
      if (!namaK) continue;
      semuaKumpulan.push({
        nama: namaK,
        admin: pecahSenaraiEmel_(String(kumpulanData[i][1] || "")).sah,
        ahli: pecahSenaraiEmel_(String(kumpulanData[i][3] || "")).sah
      });
    }
    let kumpulanDipilih;
    if (ialahMaster) {
      kumpulanDipilih = kumpulanDiminta
        ? semuaKumpulan.filter(k => k.nama === kumpulanDiminta) : semuaKumpulan;
      if (kumpulanDiminta && !kumpulanDipilih.length)
        return { status: "error", message: "Kumpulan tidak dijumpai dalam sekolah ini." };
    } else {
      if (!emelKetua || !kumpulanDiminta)
        return { status: "error", message: "Akses laporan hanya untuk Master Admin dan ketua kumpulan." };
      const k = semuaKumpulan.filter(x => x.nama === kumpulanDiminta)[0];
      if (!k || k.admin.indexOf(emelKetua) === -1)
        return { status: "error", message: "Anda bukan ketua kumpulan ini. Laporan kumpulan lain tidak boleh dibuka." };
      kumpulanDipilih = [k];
    }
    const namaDipilih = {};
    kumpulanDipilih.forEach(k => { namaDipilih[k.nama] = k; });

    const penggunaData = bacaTab_(SHEET_NAME_USER, 9);
    const namaIkutEmel = {};
    for (let i = 1; i < penggunaData.length; i++) {
      const emel = String(penggunaData[i][2] || "").trim().toLowerCase();
      if (emel) namaIkutEmel[emel] = String(penggunaData[i][1] || "").trim();
    }

    // Baris guru: satu baris setiap keahlian guru dalam kumpulan dipilih.
    const barisGuru = {}; // kunci kumpulan|emel atau kumpulan|nama:xxx
    const senaraiBaris = [];
    kumpulanDipilih.forEach(k => {
      k.ahli.forEach(emel => {
        const nama = namaIkutEmel[emel] || emel;
        const b = { nama: nama, emel: emel, kumpulan: k.nama, hantaran: 0,
          mingguSet: {}, bintang: 0, failBerbintang: 0, refleksi: 0, point: 0 };
        barisGuru[k.nama + "|" + emel] = b;
        barisGuru[k.nama + "|nama:" + nama.toLowerCase()] = b;
        senaraiBaris.push(b);
      });
    });

    // Fail unik ikut FileID supaya rekod pendua tidak dikira dua kali.
    const rekod = bacaTab_(SHEET_NAME_RATINGS, 17);
    const failUnik = {};
    for (let i = 1; i < rekod.length; i++) {
      const r = rekod[i];
      const kumpulan = String(r[1] || "").trim();
      if (!namaDipilih[kumpulan]) continue;
      const m = normalNamaMinggu_(r[2]).match(/^MINGGU (\d+)$/);
      if (!m) continue;
      const minggu = parseInt(m[1], 10);
      if (minggu < mula || minggu > akhir) continue;
      const nama = String(r[3] || "").trim();
      if (!nama) continue;
      const kunciFail = String(r[4] || "").trim() || ("baris" + i);
      const sedia = failUnik[kunciFail];
      if (!sedia) { failUnik[kunciFail] = r; continue; }
      // Gabung: bintang tertinggi dan refleksi yang ada dikekalkan.
      const gabung = sedia.slice();
      if ((parseInt(r[6]) || 0) > (parseInt(gabung[6]) || 0)) gabung[6] = r[6];
      if (!String(gabung[9] || "").trim() && String(r[9] || "").trim()) gabung[9] = r[9];
      failUnik[kunciFail] = gabung;
    }

    const tetapan = tetapanMarkah_();
    const ikutMinggu = {};
    for (let n = mula; n <= akhir; n++)
      ikutMinggu[n] = { minggu: n, hantaran: 0, guruSet: {} };
    let jumlahHantaran = 0, jumlahBintang = 0, failBerbintang = 0, jumlahRefleksi = 0;
    Object.keys(failUnik).forEach(kunciFail => {
      const r = failUnik[kunciFail];
      const kumpulan = String(r[1] || "").trim();
      const minggu = parseInt(normalNamaMinggu_(r[2]).match(/^MINGGU (\d+)$/)[1], 10);
      const nama = String(r[3] || "").trim();
      let b = barisGuru[kumpulan + "|nama:" + nama.toLowerCase()];
      if (!b) {
        b = { nama: nama, emel: "", kumpulan: kumpulan, hantaran: 0,
          mingguSet: {}, bintang: 0, failBerbintang: 0, refleksi: 0, point: 0 };
        barisGuru[kumpulan + "|nama:" + nama.toLowerCase()] = b;
        senaraiBaris.push(b);
      }
      const bintang = parseInt(r[6]) || 0;
      b.hantaran++; jumlahHantaran++;
      if (!b.mingguSet[minggu]) { b.mingguSet[minggu] = 1; b.point += tetapan.konsisten; }
      b.bintang += bintang; jumlahBintang += bintang;
      if (bintang > 0) { b.failBerbintang++; failBerbintang++; }
      if (String(r[9] || "").trim()) { b.refleksi++; jumlahRefleksi++; }
      b.point += pointBarisMarkah_(r, tetapan);
      ikutMinggu[minggu].hantaran++;
      ikutMinggu[minggu].guruSet[kumpulan + "|" + (b.emel || nama.toLowerCase())] = 1;
    });

    const keahlian = kumpulanDipilih.reduce((j, k) => j + k.ahli.length, 0);
    const emelUnik = {};
    kumpulanDipilih.forEach(k => k.ahli.forEach(e => { emelUnik[e] = 1; }));
    const slotSepatutnya = keahlian * bilanganMinggu;
    let slotHantar = 0;
    senaraiBaris.forEach(b => { slotHantar += Object.keys(b.mingguSet).length; });
    const guru = senaraiBaris.map(b => {
      const mingguLengkap = Object.keys(b.mingguSet).length;
      return { nama: b.nama, emel: b.emel, kumpulan: b.kumpulan,
        hantaran: b.hantaran, mingguLengkap: mingguLengkap,
        bintang: b.bintang,
        purataBintang: b.failBerbintang ? Math.round(b.bintang / b.failBerbintang * 100) / 100 : 0,
        refleksi: b.refleksi, point: Math.round(b.point * 100) / 100,
        status: b.hantaran === 0 ? "Belum hantar"
          : (mingguLengkap >= bilanganMinggu ? "Lengkap" : "Sebahagian") };
    }).sort((a, b) => (b.point - a.point) || a.nama.localeCompare(b.nama));
    const belumHantar = guru.filter(g => g.hantaran === 0)
      .map(g => ({ nama: g.nama, emel: g.emel, kumpulan: g.kumpulan }));
    const mingguSenarai = [];
    for (let n = mula; n <= akhir; n++) {
      const guruHantar = Object.keys(ikutMinggu[n].guruSet).length;
      mingguSenarai.push({ minggu: n, hantaran: ikutMinggu[n].hantaran,
        guruHantar: guruHantar,
        peratus: keahlian ? Math.round(guruHantar / keahlian * 100) : 0 });
    }
    const rekodSekolah = rekodSemasa_() || {};
    return { status: "success",
      sekolah: { nama: rekodSekolah.namaSekolah || "", kod: rekodSekolah.kodSekolah || "",
        logoUrl: rekodSekolah.logoUrl || "", warnaTema: rekodSekolah.warnaTema || "" },
      kumpulan: kumpulanDiminta || "Semua Kumpulan",
      senaraiKumpulan: ialahMaster ? semuaKumpulan.map(k => k.nama) : [kumpulanDiminta],
      tempoh: { mingguMula: mula, mingguAkhir: akhir, bilanganMinggu: bilanganMinggu },
      kpi: { jumlahGuru: Object.keys(emelUnik).length, keahlian: keahlian,
        jumlahHantaran: jumlahHantaran,
        peratusPenghantaran: slotSepatutnya ? Math.round(slotHantar / slotSepatutnya * 100) : 0,
        slotHantar: slotHantar, slotSepatutnya: slotSepatutnya,
        purataBintang: failBerbintang ? Math.round(jumlahBintang / failBerbintang * 100) / 100 : 0,
        jumlahBintang: jumlahBintang, failBerbintang: failBerbintang,
        jumlahRefleksi: jumlahRefleksi,
        peratusRefleksi: jumlahHantaran ? Math.round(jumlahRefleksi / jumlahHantaran * 100) : 0,
        guruBelumHantar: belumHantar.length },
      ikutMinggu: mingguSenarai, guru: guru, belumHantar: belumHantar,
      penyedia: { nama: ialahMaster ? "Master Admin" : (namaIkutEmel[emelKetua] || emelKetua),
        peranan: ialahMaster ? "Master Admin Sekolah" : "Ketua Kumpulan " + kumpulanDiminta },
      dijanaPada: new Date().toISOString() };
  } catch (e) {
    return { status: "error",
      message: "Analisis laporan tidak dapat dijana. Cuba semula sebentar lagi." };
  }
}

// ============================================================
// ROUTER TUNGGAL: lesen/pemilik + semua sekolah
// ============================================================
function doGet() {
  return responJson_({
    status: "ok",
    perkhidmatan: "eRPH Komersial — pelayan portal semua sekolah",
    mesej: "Pelayan berfungsi.",
    masa: masaSekarang_()
  });
}

const TINDAKAN_PEMILIK = ["senaraiSekolah", "daftarSekolah", "kemasKiniSekolah",
  "lanjutLesen", "sekatSekolah", "nyahsekatSekolah", "padamSekolah",
  "rekodAudit", "lihatDatabase", "resetKodMaster", "tukarKataLaluanPemilik"];
const TINDAKAN_SEKOLAH = ["login", "signup", "getWeeks", "createWeek", "ciptaSemuaFolderMinggu", "upload",
  "saveGroup", "getAdminSubmissionsData", "getTeacherFiles", "rateStar",
  "saveComment", "getLeaderboard", "getGlobalStats", "getAllGroups",
  "updateGroup", "deleteGroup", "getAllUsers", "resetUserPassword",
  "changePassword", "deleteUser", "googleLogin", "reorderWeeks",
  "getPDFContent", "getThumbnails", "updatePDF", "renameWeek", "deleteWeek",
  "deleteFile", "saveReflection", "getMasterData", "getPublicLeaderboard",
  "getPublicChecklist", "getPublicMatrix", "saveStickyNote",
  "clearStickyNote", "getMyGroups", "getMyAiUrl", "setMyAiUrl",
  "getMarkahTetapan", "setMarkahTetapan", "resetMarkah",
  "getTetapanSekolah", "simpanTetapanSekolah", "sahkanKodMaster", "kemasKiniNamaPenuh", "editNamaPengguna", "getAnalisisLaporan",
  "luluskanPengguna", "tolakPengguna", "tukarEmelPengguna", "gabungAkaun",
  "tukarKodMaster"];
const TINDAKAN_TULIS_SEKOLAH = ["signup", "createWeek", "ciptaSemuaFolderMinggu", "saveGroup",
  "updateGroup", "deleteGroup", "resetUserPassword", "changePassword",
  "deleteUser", "reorderWeeks", "renameWeek", "deleteWeek", "deleteFile",
  "rateStar", "saveComment", "upload", "saveReflection", "updatePDF",
  "saveStickyNote", "clearStickyNote", "setMyAiUrl", "setMarkahTetapan",
  "resetMarkah", "simpanTetapanSekolah", "tukarKodMaster", "kemasKiniNamaPenuh", "editNamaPengguna", "googleLogin",
  "luluskanPengguna", "tolakPengguna", "tukarEmelPengguna", "gabungAkaun"];

function doPost(e) {
  let req;
  try {
    req = JSON.parse((e && e.postData && e.postData.contents) || "{}");
  } catch (ralatParse) {
    return responJson_({ status: "error", mesej: "Badan permintaan bukan JSON yang sah." });
  }
  const action = String(req.action || "").trim();
  const data = req.data || {};
  try {
    if (action === "semakLesen") return responJson_(semakLesen_(data));
    if (TINDAKAN_PEMILIK.indexOf(action) !== -1) {
      sahkanPemilik_(data, action);
      return responJson_(jalankanTindakanPemilik_(action, data));
    }
    if (TINDAKAN_SEKOLAH.indexOf(action) !== -1) {
      return responJson_(jalankanTindakanSekolah_(action, data, req));
    }
    return responJson_({ status: "error",
      mesej: "Tindakan tidak dikenali: " + (action || "(kosong)") });
  } catch (ralat) {
    var mesejRalat = (ralat && ralat.message) ? String(ralat.message) : "";
    // Jangan papar ralat mentah Inggeris pelayan kepada pengguna.
    if (!mesejRalat || /50000 characters|maximum of|Exception|Error:|undefined|null|Google|Sheet|Drive|Apps Script|Spreadsheet|database/i.test(mesejRalat)) {
      mesejRalat = "Maklumat tidak dapat disimpan. Cuba semula; " +
        "jika berterusan, semak tetapan sistem atau hubungi pemilik sistem.";
    }
    return responJson_({ status: "error", mesej: mesejRalat });
  }
}

function jalankanTindakanPemilik_(action, data) {
  switch (action) {
    case "senaraiSekolah": return senaraiSekolah_();
    case "daftarSekolah": return daftarSekolah_(data);
    case "kemasKiniSekolah": return kemasKiniSekolah_(data);
    case "lanjutLesen": return lanjutLesen_(data);
    case "sekatSekolah": return tukarStatusSekolah_(data, STATUS_SEKAT, "sekatSekolah");
    case "nyahsekatSekolah": return tukarStatusSekolah_(data, STATUS_AKTIF, "nyahsekatSekolah");
    case "padamSekolah": return padamSekolah_(data);
    case "rekodAudit": return senaraiAudit_(data);
    case "lihatDatabase": return lihatDatabase_(data);
    case "resetKodMaster": return resetKodMaster_(data);
    case "tukarKataLaluanPemilik": return tukarKataLaluanPemilik_(data);
  }
  throw new Error("Tindakan pemilik tidak dikenali: " + action);
}

const TINDAKAN_GURU_SEKAT_MENUNGGU = ["upload", "createWeek", "ciptaSemuaFolderMinggu",
  "saveGroup", "getAdminSubmissionsData", "getTeacherFiles", "rateStar",
  "saveComment", "updateGroup", "deleteGroup", "reorderWeeks", "getPDFContent",
  "updatePDF", "renameWeek", "deleteWeek", "deleteFile", "saveReflection",
  "saveStickyNote", "clearStickyNote", "getMyGroups", "getMyAiUrl", "setMyAiUrl",
  "getWeeks", "getThumbnails", "getAnalisisLaporan"];
function sekatanPenggunaMenunggu_(action, data) {
  if (TINDAKAN_GURU_SEKAT_MENUNGGU.indexOf(action) === -1) return null;
  if (sahkanMasterData_(data)) return null;
  const email = String((data && (data.email || data.userEmail || data.teacherEmail ||
    data.adminEmail)) || "").trim().toLowerCase();
  if (!email && !(data && data.userName)) return null;
  const infoStatus = infoStatusPengguna_({ email: email, userName: data && data.userName });
  const status = infoStatus.status;
  const wujud = infoStatus.wujud;
  if (!wujud || status === "AKTIF") return null;
  return { status: "error", menunggu: status === "MENUNGGU", ditolak: status === "DITOLAK",
    statusPengguna: status, telefonAdmin: telefonAdminSemasa_(),
    namaSekolah: (rekodSemasa_() || {}).namaSekolah || "",
    message: status === "DITOLAK"
      ? "Pendaftaran anda telah ditolak oleh pentadbir sekolah. Sila hubungi admin portal eRPH sekolah anda."
      : "Terima kasih. Pendaftaran anda masih menunggu pengesahan admin portal eRPH sekolah anda. Akaun akan aktif selepas diluluskan." };
}
function jalankanTindakanSekolah_(action, data, req) {
  const kod = normalKod_(data.kodSekolah || data.kod || (req && req.kodSekolah));
  if (!kod) return { status: "error", message: "Kod sekolah tidak diberi." };
  const jumpa = cariSekolah_(kod);
  if (!jumpa) return { status: "error", message: "Kod sekolah tidak didaftarkan." };
  pastikanKodMaster_(jumpa);
  if (!kiraStatusLesen_(jumpa.rekod).aktif) {
    return { status: "error", message: MESEJ_LESEN_TAMAT };
  }
  KONTEKS_SEKOLAH = jumpa;
  _ssCache = null; _ssCacheId = ""; _tabMemo = {}; _tetapanMemo = null;
  try {
    if (!databaseSudahSetup_()) {
      return { status: "error", message: MESEJ_SETUP_DATABASE };
    }
    const sekatan = sekatanPenggunaMenunggu_(action, data);
    if (sekatan) return sekatan;
    const jalankan = function () { return hantarTindakanSekolah_(action, data); };
    // Kunci global hanya untuk tulisan pendek. Kerja berat Drive (muat
    // naik fail, cipta 45 folder, edit PDF, log masuk Google) berjalan
    // selari merentas sekolah; bahagian tulis Sheet kritikalnya dikunci
    // berasingan dalam fungsi masing-masing (cth append Ratings).
    const TINDAKAN_BERAT_TANPA_KUNCI = ["upload", "saveGroup", "createWeek",
      "ciptaSemuaFolderMinggu", "googleLogin", "updatePDF", "deleteWeek", "deleteFile"];
    const hasil = (TINDAKAN_TULIS_SEKOLAH.indexOf(action) !== -1 &&
        TINDAKAN_BERAT_TANPA_KUNCI.indexOf(action) === -1)
      ? denganKunci_(jalankan) : jalankan();
    if (TINDAKAN_TULIS_SEKOLAH.indexOf(action) !== -1) naikkanVersiCache_();
    return hasil;
  } finally {
    KONTEKS_SEKOLAH = null;
    _ssCache = null; _ssCacheId = "";
  }
}

function hantarTindakanSekolah_(action, data) {
  switch (action) {
    case "login": return verifyUserLogin(data.email || data.ic, data.password);
    case "signup": return registerUserToDrive(data);
    case "getWeeks": return getAvailableWeeks(data.group, data.role, data.userName);
    case "createWeek": return backendCreateFolder(data.weekName, data.group);
    case "ciptaSemuaFolderMinggu": return backendCiptaSemuaFolderMinggu(data.group);
    case "upload": return backendUpload(data);
    case "saveGroup": return saveGroup(data.groupName, data.adminEmail, data.memberEmailsStr);
    case "getAdminSubmissionsData": return getAdminSubmissionsData(data.group, data.week);
    case "getTeacherFiles": return getTeacherFiles(data.group, data.week, data.userName);
    case "rateStar": return backendRateStar(data);
    case "saveComment": return backendSaveComment(data);
    case "getLeaderboard": return backendGetLeaderboard(data);
    case "getGlobalStats": return backendGetGlobalStats();
    case "getAllGroups": return backendGetAllGroups();
    case "updateGroup": return backendUpdateGroup(data);
    case "deleteGroup": return backendDeleteGroup(data.groupName);
    case "getAllUsers": return backendGetAllUsers();
    case "resetUserPassword": return backendResetPassword(data.email || data.ic);
    case "changePassword": return backendChangePassword(data.email || data.ic, data.newPass);
    case "deleteUser": return backendDeleteUser(data.email || data.ic);
    case "googleLogin": return backendGoogleLogin(data);
    case "kemasKiniNamaPenuh": return backendKemasKiniNamaPenuh(data);
    case "editNamaPengguna": return backendEditNamaPengguna(data);
    case "luluskanPengguna": return backendLuluskanPengguna(data);
    case "tolakPengguna": return backendTolakPengguna(data);
    case "tukarEmelPengguna": return backendTukarEmelPengguna(data);
    case "gabungAkaun": return backendGabungAkaun(data);
    case "reorderWeeks": return backendReorderWeeks(data);
    case "getPDFContent": return backendGetPDFContent(data);
    case "getThumbnails": return backendGetThumbnails(data);
    case "updatePDF": return backendUpdatePDF(data);
    case "renameWeek": return backendRenameWeek(data);
    case "deleteWeek": return backendDeleteWeek(data);
    case "deleteFile": return backendDeleteFile(data);
    case "saveReflection": return backendSaveReflection(data);
    case "getMasterData": return backendGetMasterData();
    case "getPublicLeaderboard": return backendGetPublicLeaderboard(data);
    case "getPublicChecklist": return backendGetPublicChecklist(data);
    case "getPublicMatrix": return backendGetPublicMatrix(data);
    case "saveStickyNote": return backendSaveStickyNote(data);
    case "clearStickyNote": return backendClearStickyNote(data);
    case "getMyGroups": return backendGetMyGroups(data);
    case "getMyAiUrl": return backendGetMyAiUrl(data);
    case "setMyAiUrl": return backendSetMyAiUrl(data);
    case "getMarkahTetapan": return backendGetMarkahTetapan();
    case "setMarkahTetapan": return backendSetMarkahTetapan(data);
    case "resetMarkah": return backendResetMarkah(data);
    case "getTetapanSekolah": return backendGetTetapanSekolah();
    case "simpanTetapanSekolah": return backendSimpanTetapanSekolah(data);
    case "sahkanKodMaster": return backendSahkanKodMaster(data);
    case "tukarKodMaster": return backendTukarKodMaster(data);
    case "getAnalisisLaporan": return backendGetAnalisisLaporan(data);
  }
  return { status: "error", message: "Action tidak dikenali: " + action };
}

/** Sah ID yang diberi sekolah boleh diakses akaun pemilik. */
function sahkanIdDatabaseDiberi_(rekod) {
  if (rekod.sheetId) {
    if (!formatIdSah_(rekod.sheetId)) {
      throw new Error("Format ID rekod tidak sah. Semak ID rekod dalam panel pemilik.");
    }
    try { SpreadsheetApp.openById(rekod.sheetId).getName(); }
    catch (e) {
      throw new Error("ID rekod tidak boleh diakses oleh akaun pemilik. " +
        "Pastikan rekod itu dikongsi akses edit kepada akaun pemilik. Rekod TIDAK disimpan.");
    }
  }
  if (rekod.driveFolderId) {
    if (!formatIdSah_(rekod.driveFolderId)) {
      throw new Error("Format ID storan tidak sah. Semak ID storan dalam panel pemilik.");
    }
    try { DriveApp.getFolderById(rekod.driveFolderId).getName(); }
    catch (e) {
      throw new Error("ID storan tidak boleh diakses oleh akaun pemilik. " +
        "Pastikan storan itu dikongsi akses edit kepada akaun pemilik. Rekod TIDAK disimpan.");
    }
  }
}

/** Pemilik lihat ringkasan database sekolah terus dari rekodnya. */
function lihatDatabase_(data) {
  var kod = normalKod_(data.kodSekolah || data.kod);
  if (!kod) throw new Error("Kod sekolah wajib diisi untuk lihat rekod sekolah.");
  var jumpa = cariSekolah_(kod);
  if (!jumpa) throw new Error("Sekolah dengan kod " + kod + " tidak dijumpai.");
  var rekod = jumpa.rekod;
  KONTEKS_SEKOLAH = jumpa;
  _ssCache = null; _ssCacheId = "";
  try {
    if (!databaseSudahSetup_()) throw new Error(MESEJ_SETUP_DATABASE);
    var master = backendGetMasterData();
    var statistik = null;
    try { statistik = backendGetGlobalStats(); } catch (e) {}
    var ringkasan = {
      kodSekolah: rekod.kodSekolah,
      namaSekolah: rekod.namaSekolah,
      bilanganKumpulan: (master.groups || []).length,
      bilanganPengguna: (master.users || []).length,
      statistik: statistik ? (statistik.data || statistik) : null
    };
    rekodAudit_("lihatDatabase", kod,
      "Pemilik melihat ringkasan rekod sekolah " + rekod.namaSekolah +
      " (kumpulan: " + ringkasan.bilanganKumpulan +
      ", pengguna: " + ringkasan.bilanganPengguna + ").");
    return { status: "ok", ringkasan: ringkasan,
      mesej: "Ringkasan rekod sekolah " + rekod.namaSekolah + " berjaya dimuatkan." };
  } catch (ralat) {
    var mesejRalat = (ralat && ralat.message) ? ralat.message : String(ralat);
    rekodAudit_("lihatDatabase", kod,
      "Gagal lihat rekod sekolah " + rekod.namaSekolah + ": " + mesejRalat);
    throw new Error("Tidak dapat membaca rekod sekolah " + rekod.namaSekolah +
      ". Pastikan ID rekod dan ID storan dikongsi akses edit kepada akaun pemilik.");
  } finally {
    KONTEKS_SEKOLAH = null;
    _ssCache = null; _ssCacheId = "";
  }
}

/** Pemilik reset kata laluan Master: terus berkuat kuasa. */
function resetKodMaster_(data) {
  return denganKunciTulis_(function () {
    var kod = normalKod_(data.kodSekolah || data.kod);
    if (!kod) throw new Error("Kod sekolah wajib diisi untuk reset kata laluan Master.");
    var jumpa = cariSekolah_(kod);
    if (!jumpa) throw new Error("Sekolah dengan kod " + kod + " tidak dijumpai.");
    var kodBaharu = String(data.kodMasterBaharu || "").trim() || janaKodMasterUnik_();
    if (kodBaharu.length < 6) {
      throw new Error("Kata laluan Master Admin baharu mesti sekurang-kurangnya 6 aksara, atau kosongkan untuk dijana automatik.");
    }
    if (kodMasterDigunakanSekolahLain_(kodBaharu, kod)) {
      throw new Error("Kata laluan Master Admin itu sudah digunakan oleh sekolah lain.");
    }
    jumpa.rekod.kodMaster = kodBaharu;
    jumpa.rekod.dikemasKiniPada = masaSekarang_();
    tulisRekodPadaBaris_(jumpa.baris, jumpa.rekod);
    rekodAudit_("resetKodMaster", kod,
      "Pemilik mereset kata laluan Master Admin " + jumpa.rekod.namaSekolah + ".");
    return {
      status: "ok",
      sekolah: bentukRekodUntukPemilik_(jumpa.rekod),
      kodMasterBaharu: kodBaharu,
      mesej: "Kata laluan Master Admin " + jumpa.rekod.namaSekolah +
        " berjaya direset dan terus berkuat kuasa. Beri kata laluan baharu ini kepada pentadbir sekolah."
    };
  });
}
