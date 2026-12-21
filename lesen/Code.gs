/**
 * ============================================================
 * PELAYAN LESEN PUSAT eRPH KOMERSIAL
 * ============================================================
 * Fail ini berdiri sendiri untuk Google Apps Script.
 *
 * CARA PASANG (ringkas):
 * 1. Buka script.google.com, cipta projek baharu, tampal fail ini
 *    sebagai Code.gs.
 * 2. TUKAR kata laluan pemilik di bawah (KATA_LALUAN_PEMILIK)
 *    kepada kata laluan rahsia anda sendiri. ATAU tetapkan
 *    Script Properties bernama KATA_LALUAN_PEMILIK — nilai dalam
 *    Script Properties akan mengatasi pemalar di bawah.
 * 3. Deploy > New deployment > Web app.
 *    - Execute as: Me
 *    - Who has access: Anyone
 * 4. Salin URL Web App dan tampal ke dalam panel-pemilik.html
 *    (LICENSE_API_URL) serta ke dalam app eRPH sekolah.
 *
 * Spreadsheet lesen akan dicipta secara automatik pada panggilan
 * pertama dan ID-nya disimpan dalam Script Properties.
 * ============================================================
 */

// ------------------------------------------------------------
// PEMALAR — SEMAK DAN TUKAR SEBELUM GUNA
// ------------------------------------------------------------

// WAJIB TUKAR: kata laluan pemilik untuk panel pemilik.
// Jika Script Properties "KATA_LALUAN_PEMILIK" ditetapkan, nilai
// itu mengatasi pemalar ini (cara yang lebih selamat).
var KATA_LALUAN_PEMILIK = "TUKAR-KATA-LALUAN-INI";

// Nama spreadsheet yang dicipta automatik jika belum wujud.
var NAMA_SHEET_LESEN = "eRPH Lesen Pusat";

// Nama tab dalam spreadsheet lesen.
var NAMA_TAB_SEKOLAH = "SEKOLAH";
var NAMA_TAB_AUDIT = "AUDIT";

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
  "kodMaster"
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

/**
 * Pemeriksaan kesihatan pelayan (GET).
 * Pulangkan JSON ringkas supaya pemilik boleh sahkan pelayan hidup.
 */
function doGet(e) {
  return responJson_({
    status: "ok",
    perkhidmatan: "Pelayan Lesen Pusat eRPH",
    mesej: "Pelayan lesen berfungsi.",
    masa: masaSekarang_()
  });
}

/**
 * Semua tindakan dihantar melalui POST dengan badan JSON:
 *   { "action": "semakLesen", "data": { "kod": "KBA1008" } }
 * Respon sentiasa JSON.
 */
function doPost(e) {
  var permintaan;
  try {
    var isi = (e && e.postData && e.postData.contents) ? e.postData.contents : "{}";
    permintaan = JSON.parse(isi);
  } catch (ralatParse) {
    return responJson_({
      status: "error",
      mesej: "Badan permintaan bukan JSON yang sah."
    });
  }

  var action = String(permintaan.action || "").trim();
  var data = permintaan.data || {};

  try {
    switch (action) {
      // Tindakan awam (app sekolah semak lesen sendiri).
      case "semakLesen":
        return responJson_(semakLesen_(data));
      // Sekolah kemas kini rekod kod Master selepas Master Admin
      // sekolah menukar kata laluan sendiri (disahkan kod semasa).
      case "kemasKiniKodMasterDariSekolah":
        return responJson_(kemasKiniKodMasterDariSekolah_(data));

      // Tindakan pemilik — semua wajib kata laluan pemilik.
      case "senaraiSekolah":
        sahkanPemilik_(data, action);
        return responJson_(senaraiSekolah_());
      case "daftarSekolah":
        sahkanPemilik_(data, action);
        return responJson_(daftarSekolah_(data));
      case "kemasKiniSekolah":
        sahkanPemilik_(data, action);
        return responJson_(kemasKiniSekolah_(data));
      case "lanjutLesen":
        sahkanPemilik_(data, action);
        return responJson_(lanjutLesen_(data));
      case "sekatSekolah":
        sahkanPemilik_(data, action);
        return responJson_(tukarStatusSekolah_(data, STATUS_SEKAT, "sekatSekolah"));
      case "nyahsekatSekolah":
        sahkanPemilik_(data, action);
        return responJson_(tukarStatusSekolah_(data, STATUS_AKTIF, "nyahsekatSekolah"));
      case "padamSekolah":
        sahkanPemilik_(data, action);
        return responJson_(padamSekolah_(data));
      case "rekodAudit":
        sahkanPemilik_(data, action);
        return responJson_(senaraiAudit_(data));
      case "lihatDatabase":
        sahkanPemilik_(data, action);
        return responJson_(lihatDatabase_(data));
      case "hantarTetapanDatabase":
        sahkanPemilik_(data, action);
        return responJson_(hantarTetapanDatabase_(data));
      case "resetKodMaster":
        sahkanPemilik_(data, action);
        return responJson_(resetKodMaster_(data));

      default:
        return responJson_({
          status: "error",
          mesej: "Tindakan tidak dikenali: " + (action || "(kosong)")
        });
    }
  } catch (ralat) {
    return responJson_({
      status: "error",
      mesej: (ralat && ralat.message) ? ralat.message : "Ralat tidak dijangka di pelayan lesen."
    });
  }
}

// ------------------------------------------------------------
// TINDAKAN AWAM: SEMAK LESEN
// ------------------------------------------------------------

/**
 * Semak lesen sesebuah sekolah berdasarkan kod sekolah.
 * data: { kod: "KBA1008" }  (kodSekolah juga diterima)
 * apiUrl HANYA diberi jika lesen aktif.
 */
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
      apiUrl: "",
      sheetId: "",
      driveFolderId: "",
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
      apiUrl: "",
      sheetId: "",
      driveFolderId: "",
      sumberDatabase: "",
      tarikhTamat: "",
      bakiHari: null,
      mesej: "Kod sekolah " + kod + " tidak didaftarkan dalam sistem lesen. Sila hubungi pentadbir sistem."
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
    logoUrl: rekod.logoUrl,
    warnaTema: rekod.warnaTema,
    // apiUrl hanya diberi jika lesen aktif — ini kunci kawalan lesen.
    apiUrl: kiraan.aktif ? rekod.apiUrl : "",
    // ID database juga hanya diberi jika lesen aktif.
    sheetId: kiraan.aktif ? (rekod.sheetId || "") : "",
    driveFolderId: kiraan.aktif ? (rekod.driveFolderId || "") : "",
    sumberDatabase: rekod.sumberDatabase || "",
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
 * Daftar sekolah baharu. Kunci lesen dijana automatik dan unik.
 * data: { kodSekolah, namaSekolah, apiUrl, logoUrl, warnaTema,
 *         tarikhMula, tarikhTamat, emelPentadbir, telefon, catatan,
 *         sheetId, driveFolderId }
 */
function daftarSekolah_(data) {
  return denganKunciTulis_(function () {
    var kod = normalKod_(data.kodSekolah || data.kod);
    var nama = String(data.namaSekolah || "").trim();
    if (!kod) throw new Error("Kod sekolah wajib diisi.");
    if (!nama) throw new Error("Nama sekolah wajib diisi.");

    if (cariSekolah_(kod)) {
      throw new Error("Kod sekolah " + kod + " sudah didaftarkan. Kod pendua tidak dibenarkan.");
    }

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
      apiUrl: String(data.apiUrl || "").trim(),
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
      sheetId: String(data.sheetId || "").trim(),
      driveFolderId: String(data.driveFolderId || "").trim(),
      sumberDatabase: "",
      kodMaster: kodMasterDiberi || janaKodMasterUnik_()
    };
    // ID lengkap diberi sekolah = database sekolah; ID kosong =
    // database auto pemilik (dicipta semasa HANTAR KE SEKOLAH).
    rekod.sumberDatabase = (rekod.sheetId && rekod.driveFolderId)
      ? SUMBER_SEKOLAH : SUMBER_PEMILIK;

    var struktur = pastikanStruktur_();
    struktur.tabSekolah.appendRow(rekodKeBaris_(rekod));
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

    var kodBaharu = normalKod_(data.kodSekolahBaharu);
    if (kodBaharu && kodBaharu !== kodAsal) {
      if (cariSekolah_(kodBaharu)) {
        throw new Error("Kod sekolah " + kodBaharu + " sudah digunakan oleh sekolah lain.");
      }
      rekod.kodSekolah = kodBaharu;
    }

    var sheetIdAsal = rekod.sheetId || "";
    var folderIdAsal = rekod.driveFolderId || "";
    var medanTeks = ["namaSekolah", "apiUrl", "logoUrl", "warnaTema",
      "emelPentadbir", "telefon", "catatan", "sheetId", "driveFolderId", "kodMaster"];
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

    rekod.dikemasKiniPada = masaSekarang_();
    tulisRekodPadaBaris_(jumpa.baris, rekod);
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
 * Lihat ringkasan database sesebuah sekolah melalui apiUrl sekolah itu.
 * Memanggil action getMasterData dan getGlobalStats pada pelayan
 * sekolah, kemudian pulangkan ringkasan bilangan kumpulan,
 * bilangan pengguna dan statistik. Setiap panggilan direkod audit.
 */
function lihatDatabase_(data) {
  var kod = normalKod_(data.kodSekolah || data.kod);
  if (!kod) throw new Error("Kod sekolah wajib diisi untuk lihat database.");

  var jumpa = cariSekolah_(kod);
  if (!jumpa) throw new Error("Sekolah dengan kod " + kod + " tidak dijumpai.");

  var rekod = jumpa.rekod;
  if (!rekod.apiUrl) {
    rekodAudit_("lihatDatabase", kod,
      "Gagal lihat database " + rekod.namaSekolah + ": apiUrl sekolah kosong.");
    throw new Error("Sekolah " + rekod.namaSekolah + " tiada apiUrl. Isi apiUrl dahulu dalam maklumat sekolah.");
  }

  try {
    var master = panggilApiSekolah_(rekod.apiUrl, "getMasterData");
    var statistik = null;
    var ralatStatistik = "";
    try {
      statistik = panggilApiSekolah_(rekod.apiUrl, "getGlobalStats");
    } catch (ralatStat) {
      // Statistik gagal tidak sepatutnya menggagalkan keseluruhan ringkasan.
      ralatStatistik = (ralatStat && ralatStat.message) ? ralatStat.message : String(ralatStat);
    }

    var dataMaster = bukaBalutanData_(master);
    var dataStatistik = statistik ? bukaBalutanData_(statistik) : null;

    var bilanganKumpulan = kiraSenaraiDalamObjek_(dataMaster,
      ["kumpulan", "groups", "group", "kelas", "classes"]);
    var bilanganPengguna = kiraSenaraiDalamObjek_(dataMaster,
      ["pengguna", "users", "user", "guru", "teachers", "akaun", "accounts"]);

    var ringkasan = {
      kodSekolah: rekod.kodSekolah,
      namaSekolah: rekod.namaSekolah,
      bilanganKumpulan: bilanganKumpulan,
      bilanganPengguna: bilanganPengguna,
      kiraanSenarai: kiraSemuaSenaraiAtas_(dataMaster),
      statistik: dataStatistik,
      ralatStatistik: ralatStatistik || null
    };

    rekodAudit_("lihatDatabase", kod,
      "Pemilik melihat ringkasan database " + rekod.namaSekolah +
      " (kumpulan: " + bilanganKumpulan + ", pengguna: " + bilanganPengguna + ").");

    return {
      status: "ok",
      ringkasan: ringkasan,
      mesej: "Ringkasan database " + rekod.namaSekolah + " berjaya dimuatkan."
    };
  } catch (ralat) {
    var mesejRalat = (ralat && ralat.message) ? ralat.message : String(ralat);
    rekodAudit_("lihatDatabase", kod,
      "Gagal lihat database " + rekod.namaSekolah + ": " + mesejRalat);
    throw new Error("Tidak dapat berhubung dengan database sekolah " +
      rekod.namaSekolah + ". Semak apiUrl dan sambungan pelayan sekolah. (" + mesejRalat + ")");
  }
}

/**
 * Hantar ID Sheet + ID folder Drive sekolah (yang diejas pemilik
 * dalam panel kawalan) ke pelayan sekolah itu, supaya pelayan
 * sekolah guna database tersebut tanpa perlu edit kod ID.
 * Kunci lesen sekolah dihantar sebagai pengesahan.
 */
function hantarTetapanDatabase_(data) {
  var kod = normalKod_(data.kodSekolah || data.kod);
  if (!kod) throw new Error("Kod sekolah wajib diisi untuk hantar tetapan database.");

  var jumpa = cariSekolah_(kod);
  if (!jumpa) throw new Error("Sekolah dengan kod " + kod + " tidak dijumpai.");
  var rekod = jumpa.rekod;

  // apiUrl tetap wajib: sekolah mesti deploy pelayan sekolah
  // sekali dan beri apiUrl. Database sahaja yang auto.
  if (!rekod.apiUrl || !rekod.kunciLesen) {
    var kurang = [];
    if (!rekod.apiUrl) kurang.push("apiUrl");
    if (!rekod.kunciLesen) kurang.push("kunci lesen");
    rekodAudit_("hantarTetapanDatabase", kod,
      "Gagal hantar tetapan database " + rekod.namaSekolah +
      ": belum lengkap (" + kurang.join(", ") + ").");
    throw new Error("Maklumat sekolah " + rekod.namaSekolah +
      " belum lengkap: " + kurang.join(", ") +
      ". Sekolah tetap perlu deploy pelayan sekolah sekali dan beri apiUrl; " +
      "isi dalam panel pemilik dahulu, simpan, kemudian hantar semula.");
  }

  pastikanKodMaster_(jumpa);
  rekod = jumpa.rekod;

  // ID kosong = auto database pemilik: cipta yang kosong sahaja
  // dalam akaun pemilik, simpan ID ke rekod dahulu (elak pendua
  // jika hantaran gagal / butang ditekan semula), baru hantar.
  var autoDicipta = pastikanDatabaseAuto_(jumpa);
  rekod = jumpa.rekod;

  try {
    var hasil = panggilApiSekolah_(rekod.apiUrl, "setDatabaseIds", {
      kunciLesen: rekod.kunciLesen,
      sheetId: rekod.sheetId,
      driveFolderId: rekod.driveFolderId,
      kodMaster: rekod.kodMaster
    });
    if (!hasil || (hasil.status !== "success" && hasil.status !== "ok")) {
      var mesejSekolah = (hasil && (hasil.message || hasil.mesej)) ||
        "Pelayan sekolah menolak tetapan database.";
      rekodAudit_("hantarTetapanDatabase", kod,
        "Pelayan sekolah " + rekod.namaSekolah + " menolak tetapan database: " + mesejSekolah);
      throw new Error(mesejSekolah);
    }
    rekodAudit_("hantarTetapanDatabase", kod,
      "Tetapan database dihantar ke " + rekod.namaSekolah +
      " (Sheet: " + (hasil.namaSheet || rekod.sheetId) +
      ", folder: " + (hasil.namaFolder || rekod.driveFolderId) + ").");
    return {
      status: "ok",
      sekolah: bentukRekodUntukPemilik_(rekod),
      autoDicipta: autoDicipta,
      hasil: hasil,
      mesej: hasil.message || hasil.mesej ||
        ("Tetapan database " + rekod.namaSekolah + " berjaya dihantar dan disimpan di pelayan sekolah.")
    };
  } catch (ralat) {
    var mesejRalat = (ralat && ralat.message) ? ralat.message : String(ralat);
    // Ralat penolakan sekolah sudah diaudit di atas; audit kegagalan sambungan sahaja di sini.
    if (mesejRalat.indexOf("menolak") === -1 &&
        mesejRalat.indexOf("tidak sah") === -1 &&
        mesejRalat.indexOf("tidak boleh diakses") === -1 &&
        mesejRalat.indexOf("Kunci lesen") === -1) {
      rekodAudit_("hantarTetapanDatabase", kod,
        "Gagal hantar tetapan database " + rekod.namaSekolah + ": " + mesejRalat);
    }
    throw new Error(mesejRalat);
  }
}

/**
 * Pastikan ID Sheet + folder sekolah wujud. Yang kosong dicipta
 * automatik dalam akaun pemilik (pelayan lesen berjalan sebagai
 * pemilik) — database BERASINGAN untuk sekolah ini, BUKAN Sheet/
 * folder sekolah lain. Yang sudah ada ID tidak disentuh, jadi
 * tekan HANTAR KE SEKOLAH berulang tidak mencipta pendua.
 * Pulangkan { sheet: bool, folder: bool } apa yang baru dicipta.
 */
function pastikanDatabaseAuto_(jumpa) {
  var rekod = jumpa.rekod;
  var dicipta = { sheet: false, folder: false };
  if (rekod.sheetId && rekod.driveFolderId) return dicipta;

  return denganKunciTulis_(function () {
    // Baca semula dalam kunci supaya tidak cipta pendua serentak.
    var segar = cariSekolah_(rekod.kodSekolah);
    if (segar) { jumpa.baris = segar.baris; jumpa.rekod = segar.rekod; rekod = segar.rekod; }
    if (!rekod.sheetId) {
      rekod.sheetId = ciptaSheetDatabaseAuto_(rekod);
      dicipta.sheet = true;
    }
    if (!rekod.driveFolderId) {
      rekod.driveFolderId = ciptaFolderDatabaseAuto_(rekod);
      dicipta.folder = true;
    }
    rekod.sumberDatabase = SUMBER_PEMILIK;
    rekod.dikemasKiniPada = masaSekarang_();
    tulisRekodPadaBaris_(jumpa.baris, rekod);
    return dicipta;
  });
}

/**
 * Cipta Sheet database baharu dalam akaun pemilik dengan tab
 * templat lengkap, kongsi pautan editor (anyone with link can
 * edit) supaya akaun pelayan sekolah boleh mengaksesnya.
 * TRADEOFF mod database pemilik: sesiapa yang ada pautan boleh
 * edit — sekolah digalakkan beri ID sendiri untuk privasi penuh.
 */
function ciptaSheetDatabaseAuto_(rekod) {
  var nama = "eRPH Database - " + rekod.kodSekolah + " " + rekod.namaSekolah;
  var ss = SpreadsheetApp.create(nama);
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
  DriveApp.getFileById(ss.getId()).setSharing(
    DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.EDIT);
  rekodAudit_("ciptaDatabaseAuto", rekod.kodSekolah,
    "Sheet database auto dicipta dalam akaun pemilik: " + nama +
    " (ID " + ss.getId() + "), perkongsian pautan editor.");
  return ss.getId();
}

/** Cipta folder Drive fail baharu dalam akaun pemilik + kongsi pautan editor. */
function ciptaFolderDatabaseAuto_(rekod) {
  var nama = "eRPH Fail - " + rekod.kodSekolah + " " + rekod.namaSekolah;
  var folder = DriveApp.createFolder(nama);
  folder.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.EDIT);
  rekodAudit_("ciptaDatabaseAuto", rekod.kodSekolah,
    "Folder Drive auto dicipta dalam akaun pemilik: " + nama +
    " (ID " + folder.getId() + "), perkongsian pautan editor.");
  return folder.getId();
}

/** Panggil satu action pada apiUrl sekolah dan pulangkan JSON-nya. */
function panggilApiSekolah_(apiUrl, action, data) {
  var respon = UrlFetchApp.fetch(apiUrl, {
    method: "post",
    contentType: "application/json",
    payload: JSON.stringify({ action: action, data: data || {} }),
    muteHttpExceptions: true,
    followRedirects: true
  });
  var kodHttp = respon.getResponseCode();
  var teks = respon.getContentText();
  if (kodHttp < 200 || kodHttp >= 300) {
    throw new Error("Pelayan sekolah membalas HTTP " + kodHttp + " untuk " + action + ".");
  }
  try {
    return JSON.parse(teks);
  } catch (ralatParse) {
    throw new Error("Balasan pelayan sekolah untuk " + action + " bukan JSON yang sah.");
  }
}

/** Buka balutan {status, data:{...}} jika ada; jika tidak, pulangkan objek asal. */
function bukaBalutanData_(objek) {
  if (objek && typeof objek === "object" && objek.data !== undefined &&
      objek.data !== null && typeof objek.data === "object") {
    return objek.data;
  }
  return objek || {};
}

/**
 * Cari senarai (array) pertama yang namanya sepadan dengan senarai
 * nama kunci yang diberi, termasuk yang bersarang satu dua aras.
 * Pulangkan panjangnya, atau null jika tidak dijumpai.
 */
function kiraSenaraiDalamObjek_(objek, namaKunci, kedalaman) {
  if (!objek || typeof objek !== "object") return null;
  if (kedalaman === undefined) kedalaman = 0;
  if (kedalaman > 3) return null;

  var kunciObjek = Object.keys(objek);
  var i, j;
  // Padanan terus pada aras ini dahulu.
  for (i = 0; i < kunciObjek.length; i++) {
    var nama = String(kunciObjek[i]).toLowerCase();
    for (j = 0; j < namaKunci.length; j++) {
      if (nama === namaKunci[j] && Array.isArray(objek[kunciObjek[i]])) {
        return objek[kunciObjek[i]].length;
      }
    }
  }
  // Kemudian cari dalam objek bersarang.
  for (i = 0; i < kunciObjek.length; i++) {
    var nilai = objek[kunciObjek[i]];
    if (nilai && typeof nilai === "object" && !Array.isArray(nilai)) {
      var hasil = kiraSenaraiDalamObjek_(nilai, namaKunci, kedalaman + 1);
      if (hasil !== null) return hasil;
    }
  }
  return null;
}

/** Kira panjang semua senarai pada aras atas objek (untuk ringkasan). */
function kiraSemuaSenaraiAtas_(objek) {
  var kiraan = {};
  if (!objek || typeof objek !== "object") return kiraan;
  Object.keys(objek).forEach(function (kunci) {
    if (Array.isArray(objek[kunci])) kiraan[kunci] = objek[kunci].length;
  });
  return kiraan;
}

// ------------------------------------------------------------
// KESELAMATAN PEMILIK
// ------------------------------------------------------------

/** Kata laluan pemilik sebenar: Script Properties mengatasi pemalar. */
function dapatkanKataLaluanPemilik_() {
  try {
    var dariProperties = PropertiesService.getScriptProperties()
      .getProperty(PROP_KATA_LALUAN_PEMILIK);
    if (dariProperties) return String(dariProperties);
  } catch (ralat) {
    // Abaikan dan guna pemalar.
  }
  return String(KATA_LALUAN_PEMILIK);
}

/**
 * Sahkan kata laluan pemilik yang dihantar dalam data.
 * Jika salah, rekod audit "logMasukGagal" dan lempar ralat jelas.
 */
function sahkanPemilik_(data, namaTindakan) {
  var diberi = (data && data.kataLaluanPemilik !== undefined && data.kataLaluanPemilik !== null)
    ? String(data.kataLaluanPemilik) : "";
  if (!diberi || diberi !== dapatkanKataLaluanPemilik_()) {
    try {
      rekodAudit_("logMasukGagal", normalKod_(data && (data.kodSekolah || data.kod)),
        "Percubaan tindakan pemilik \"" + namaTindakan + "\" dengan kata laluan yang salah.");
    } catch (ralatAudit) {
      // Kegagalan audit tidak boleh menyembunyikan ralat kata laluan.
    }
    throw new Error("Kata laluan pemilik salah. Tindakan pemilik ditolak.");
  }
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
  var idSediaAda = properties.getProperty(PROP_ID_SPREADSHEET);
  var spreadsheet = null;

  if (idSediaAda) {
    try {
      spreadsheet = SpreadsheetApp.openById(idSediaAda);
    } catch (ralatBuka) {
      spreadsheet = null; // ID lama tidak sah — cipta baharu di bawah.
    }
  }
  if (!spreadsheet) {
    spreadsheet = SpreadsheetApp.create(NAMA_SHEET_LESEN);
    properties.setProperty(PROP_ID_SPREADSHEET, spreadsheet.getId());
  }

  var tabSekolah = dapatkanAtauCiptaTab_(spreadsheet, NAMA_TAB_SEKOLAH, PENGEPALA_SEKOLAH);
  var tabAudit = dapatkanAtauCiptaTab_(spreadsheet, NAMA_TAB_AUDIT, PENGEPALA_AUDIT);

  return {
    spreadsheet: spreadsheet,
    tabSekolah: tabSekolah,
    tabAudit: tabAudit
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

/** Cari sekolah ikut kod (tidak peka huruf besar/kecil). */
function cariSekolah_(kod) {
  var kodNormal = normalKod_(kod);
  if (!kodNormal) return null;
  var semua = bacaSemuaSekolah_();
  for (var i = 0; i < semua.length; i++) {
    if (normalKod_(semua[i].rekod.kodSekolah) === kodNormal) return semua[i];
  }
  return null;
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
}

/** Bentuk rekod untuk panel pemilik (termasuk status lesen yang dikira). */
function bentukRekodUntukPemilik_(rekod) {
  var kiraan = kiraStatusLesen_(rekod);
  return {
    kodSekolah: rekod.kodSekolah,
    namaSekolah: rekod.namaSekolah,
    kunciLesen: rekod.kunciLesen,
    apiUrl: rekod.apiUrl,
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
    sumberDatabase: rekod.sumberDatabase ||
      ((rekod.sheetId && rekod.driveFolderId) ? SUMBER_SEKOLAH : SUMBER_PEMILIK),
    kodMaster: rekod.kodMaster || "",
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

/**
 * Master Admin sekolah menukar kata laluan sendiri di portal
 * sekolah; portal hantar ke sini supaya rekod pemilik segerak.
 * data: { kod, kodSemasa, kodBaharu }
 */
function kemasKiniKodMasterDariSekolah_(data) {
  return denganKunciTulis_(function () {
    var kod = normalKod_(data.kod || data.kodSekolah);
    var kodSemasa = String(data.kodSemasa || "");
    var kodBaharu = String(data.kodBaharu || "").trim();
    if (!kod) throw new Error("Kod sekolah tidak diberi.");
    if (kodBaharu.length < 6) {
      throw new Error("Kata laluan Master Admin baharu mesti sekurang-kurangnya 6 aksara.");
    }
    var jumpa = cariSekolah_(kod);
    if (!jumpa) throw new Error("Sekolah dengan kod " + kod + " tidak dijumpai.");
    pastikanKodMaster_(jumpa);
    if (!kodSemasa || kodSemasa !== String(jumpa.rekod.kodMaster)) {
      rekodAudit_("kemasKiniKodMasterDariSekolah", kod,
        "Percubaan kemas kini kata laluan Master " + jumpa.rekod.namaSekolah +
        " ditolak: kata laluan semasa tidak sepadan rekod pemilik.");
      throw new Error("Kata laluan Master semasa tidak sepadan rekod pemilik. Rekod tidak dikemas kini; hubungi pemilik sistem.");
    }
    if (kodMasterDigunakanSekolahLain_(kodBaharu, kod)) {
      throw new Error("Kata laluan Master Admin itu sudah digunakan oleh sekolah lain.");
    }
    jumpa.rekod.kodMaster = kodBaharu;
    jumpa.rekod.dikemasKiniPada = masaSekarang_();
    tulisRekodPadaBaris_(jumpa.baris, jumpa.rekod);
    rekodAudit_("kemasKiniKodMasterDariSekolah", kod,
      "Master Admin " + jumpa.rekod.namaSekolah +
      " menukar kata laluan Master; rekod pemilik dikemas kini.");
    return {
      status: "ok",
      mesej: "Rekod kata laluan Master Admin " + jumpa.rekod.namaSekolah + " dikemas kini."
    };
  });
}

/**
 * Pemilik reset kata laluan Master sekolah (sekolah lupa).
 * data: { kodSekolah, kodMasterBaharu? } — kosong = jana automatik.
 * Kod baharu dihantar ke pelayan sekolah dahulu; rekod hanya
 * disimpan selepas pelayan sekolah menerima, supaya tidak
 * berlaku rekod pemilik dan sekolah tidak segerak.
 */
function resetKodMaster_(data) {
  var kod = normalKod_(data.kodSekolah || data.kod);
  if (!kod) throw new Error("Kod sekolah wajib diisi untuk reset kata laluan Master.");
  var jumpa = cariSekolah_(kod);
  if (!jumpa) throw new Error("Sekolah dengan kod " + kod + " tidak dijumpai.");
  var rekod = jumpa.rekod;
  if (!rekod.apiUrl || !rekod.kunciLesen) {
    throw new Error("Sekolah " + rekod.namaSekolah +
      " belum ada apiUrl/kunci lesen. Isi apiUrl, tekan HANTAR KE SEKOLAH dahulu, kemudian reset kata laluan Master.");
  }
  var kodBaharu = String(data.kodMasterBaharu || "").trim() || janaKodMasterUnik_();
  if (kodBaharu.length < 6) {
    throw new Error("Kata laluan Master Admin baharu mesti sekurang-kurangnya 6 aksara, atau kosongkan untuk dijana automatik.");
  }
  if (kodMasterDigunakanSekolahLain_(kodBaharu, kod)) {
    throw new Error("Kata laluan Master Admin itu sudah digunakan oleh sekolah lain.");
  }
  var hasil;
  try {
    hasil = panggilApiSekolah_(rekod.apiUrl, "setKodMaster", {
      kunciLesen: rekod.kunciLesen,
      kodMaster: kodBaharu
    });
  } catch (ralat) {
    var mesejRalat = (ralat && ralat.message) ? ralat.message : String(ralat);
    rekodAudit_("resetKodMaster", kod,
      "Gagal reset kata laluan Master " + rekod.namaSekolah + ": " + mesejRalat);
    throw new Error("Tidak dapat hantar kata laluan Master baharu ke pelayan sekolah " +
      rekod.namaSekolah + ". Kata laluan lama kekal. (" + mesejRalat + ")");
  }
  if (!hasil || (hasil.status !== "success" && hasil.status !== "ok")) {
    var mesejSekolah = (hasil && (hasil.message || hasil.mesej)) ||
      "Pelayan sekolah menolak kata laluan Master baharu.";
    rekodAudit_("resetKodMaster", kod,
      "Pelayan sekolah " + rekod.namaSekolah + " menolak reset kata laluan Master: " + mesejSekolah);
    throw new Error(mesejSekolah + " Kata laluan lama kekal.");
  }
  return denganKunciTulis_(function () {
    var segar = cariSekolah_(kod);
    if (!segar) throw new Error("Sekolah dengan kod " + kod + " tidak dijumpai.");
    segar.rekod.kodMaster = kodBaharu;
    segar.rekod.dikemasKiniPada = masaSekarang_();
    tulisRekodPadaBaris_(segar.baris, segar.rekod);
    rekodAudit_("resetKodMaster", kod,
      "Pemilik mereset kata laluan Master Admin " + segar.rekod.namaSekolah + ".");
    return {
      status: "ok",
      sekolah: bentukRekodUntukPemilik_(segar.rekod),
      kodMasterBaharu: kodBaharu,
      mesej: "Kata laluan Master Admin " + segar.rekod.namaSekolah +
        " berjaya direset dan dihantar ke pelayan sekolah. Beri kata laluan baharu ini kepada pentadbir sekolah."
    };
  });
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
