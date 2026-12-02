
const db = require('../config/database');
const ExcelJS = require('exceljs');
const PDFDocument = require('pdfkit');

// Validasi filter tanggal
function validasiTanggal(tanggal_mulai, tanggal_selesai) {
  if (
    (tanggal_mulai && !tanggal_selesai) ||
    (!tanggal_mulai && tanggal_selesai)
  ) {
    return 'Tanggal mulai dan tanggal selesai harus diisi bersamaan.';
  }

  if (
    tanggal_mulai &&
    (
      !/^\d{4}-\d{2}-\d{2}$/.test(tanggal_mulai) ||
      !/^\d{4}-\d{2}-\d{2}$/.test(tanggal_selesai) ||
      tanggal_mulai > tanggal_selesai
    )
  ) {
    return 'Rentang tanggal tidak valid.';
  }

  return null;
}

// Membuat kondisi query laporan
function buatKondisiTanggal(tanggal_mulai, tanggal_selesai) {
  const kondisi = [
    "b.status IN ('dikonfirmasi', 'selesai')",
  ];

  const params = [];

  if (tanggal_mulai && tanggal_selesai) {
    kondisi.push('b.tanggal BETWEEN ? AND ?');
    params.push(tanggal_mulai, tanggal_selesai);
  }

  return {
    where: `WHERE ${kondisi.join(' AND ')}`,
    params,
  };
}

// Mengambil detail booking untuk ekspor
async function ambilDetailPendapatan(where, params) {
  const [rows] = await db.execute(
    `SELECT
       b.id AS booking_id,
       DATE_FORMAT(b.tanggal, '%Y-%m-%d') AS tanggal,
       u.nama AS nama_penyewa,
       l.nama AS nama_lapangan,
       b.jam_mulai,
       b.jam_selesai,
       b.durasi_jam,
       b.total_biaya,
       b.status
     FROM booking b
     JOIN users u ON b.user_id = u.id
     JOIN lapangan l ON b.lapangan_id = l.id
     ${where}
     ORDER BY b.tanggal DESC, b.jam_mulai ASC`,
    params
  );

  return rows;
}

// Mencatat aktivitas ekspor
async function catatEkspor(userId) {
  await db.execute(
    `INSERT INTO audit_log (user_id, aksi, booking_id, waktu)
     VALUES (?, 'ekspor', NULL, NOW())`,
    [userId]
  );
}

// Format Rupiah
function formatRupiah(nilai) {
  return 'Rp ' + Number(nilai || 0).toLocaleString('id-ID');
}

// Format tanggal
function formatTanggal(tanggal) {
  if (!tanggal) return '-';

  const nilai = String(tanggal).slice(0, 10);
  const [tahun, bulan, hari] = nilai.split('-');

  return `${hari}-${bulan}-${tahun}`;
}

// GET /api/laporan/pendapatan
// Menampilkan rekap pendapatan
exports.getPendapatan = async (req, res) => {
  try {
    const { tanggal_mulai, tanggal_selesai } = req.query;

    const pesanError = validasiTanggal(
      tanggal_mulai,
      tanggal_selesai
    );

    if (pesanError) {
      return res.status(400).json({
        success: false,
        message: pesanError,
      });
    }

    const { where, params } = buatKondisiTanggal(
      tanggal_mulai,
      tanggal_selesai
    );

    const [ringkasan] = await db.execute(
      `SELECT
         COUNT(*) AS jumlah_booking,
         COALESCE(SUM(b.total_biaya), 0) AS total_pendapatan
       FROM booking b
       ${where}`,
      params
    );

    const [perLapangan] = await db.execute(
      `SELECT
         l.id AS lapangan_id,
         l.nama AS nama_lapangan,
         COUNT(b.id) AS jumlah_booking,
         COALESCE(SUM(b.total_biaya), 0) AS total_pendapatan
       FROM booking b
       JOIN lapangan l ON b.lapangan_id = l.id
       ${where}
       GROUP BY l.id, l.nama
       ORDER BY total_pendapatan DESC`,
      params
    );

    const [perHari] = await db.execute(
      `SELECT
         DATE_FORMAT(b.tanggal, '%Y-%m-%d') AS tanggal,
         COUNT(b.id) AS jumlah_booking,
         COALESCE(SUM(b.total_biaya), 0) AS total_pendapatan
       FROM booking b
       ${where}
       GROUP BY b.tanggal
       ORDER BY b.tanggal DESC`,
      params
    );

    return res.json({
      success: true,
      data: {
        ringkasan: ringkasan[0],
        per_lapangan: perLapangan,
        per_hari: perHari,
      },
    });
  } catch (error) {
    console.error('Get laporan pendapatan error:', error);

    return res.status(500).json({
      success: false,
      message: 'Gagal mengambil laporan pendapatan.',
    });
  }
};

// GET /api/laporan/pendapatan/export
// Mengekspor laporan pendapatan ke Excel
exports.exportPendapatan = async (req, res) => {
  try {
    const { tanggal_mulai, tanggal_selesai } = req.query;

    const pesanError = validasiTanggal(
      tanggal_mulai,
      tanggal_selesai
    );

    if (pesanError) {
      return res.status(400).json({
        success: false,
        message: pesanError,
      });
    }

    const { where, params } = buatKondisiTanggal(
      tanggal_mulai,
      tanggal_selesai
    );

    const rows = await ambilDetailPendapatan(where, params);

    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'LapanganKu';
    workbook.created = new Date();

    const worksheet = workbook.addWorksheet('Laporan Pendapatan');

    worksheet.mergeCells('A1:I1');
    worksheet.getCell('A1').value = 'LAPORAN PENDAPATAN LAPANGANKU';
    worksheet.getCell('A1').font = {
      bold: true,
      size: 16,
    };
    worksheet.getCell('A1').alignment = {
      horizontal: 'center',
    };

    worksheet.mergeCells('A2:I2');
    worksheet.getCell('A2').value =
      tanggal_mulai && tanggal_selesai
        ? `Periode: ${tanggal_mulai} sampai ${tanggal_selesai}`
        : 'Periode: Seluruh tanggal';

    worksheet.getCell('A2').alignment = {
      horizontal: 'center',
    };

    worksheet.addRow([]);

    worksheet.addRow([
      'ID Booking',
      'Tanggal',
      'Nama Penyewa',
      'Nama Lapangan',
      'Jam Mulai',
      'Jam Selesai',
      'Durasi (Jam)',
      'Total Biaya',
      'Status',
    ]);

    const header = worksheet.getRow(4);
    header.font = { bold: true };
    header.alignment = { horizontal: 'center' };

    for (const item of rows) {
      worksheet.addRow([
        item.booking_id,
        item.tanggal,
        item.nama_penyewa,
        item.nama_lapangan,
        String(item.jam_mulai).slice(0, 5),
        String(item.jam_selesai).slice(0, 5),
        Number(item.durasi_jam),
        Number(item.total_biaya),
        item.status,
      ]);
    }

    const totalPendapatan = rows.reduce(
      (total, item) => total + Number(item.total_biaya),
      0
    );

    worksheet.addRow([]);

    const totalRow = worksheet.addRow([
      '',
      '',
      '',
      '',
      '',
      '',
      'TOTAL PENDAPATAN',
      totalPendapatan,
      '',
    ]);

    totalRow.font = { bold: true };

    worksheet.columns = [
      { width: 14 },
      { width: 16 },
      { width: 24 },
      { width: 24 },
      { width: 14 },
      { width: 14 },
      { width: 16 },
      { width: 20 },
      { width: 22 },
    ];

    worksheet.getColumn(8).numFmt = '"Rp" #,##0';

    await catatEkspor(req.user.id);

    const namaFile = `laporan-pendapatan-${Date.now()}.xlsx`;

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );

    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${namaFile}"`
    );

    await workbook.xlsx.write(res);
    res.end();
  } catch (error) {
    console.error('Export laporan Excel error:', error);

    if (!res.headersSent) {
      return res.status(500).json({
        success: false,
        message: 'Gagal mengekspor laporan Excel.',
      });
    }
  }
};

// GET /api/laporan/pendapatan/export/pdf
// Mengekspor laporan pendapatan ke PDF
exports.exportPendapatanPDF = async (req, res) => {
  try {
    const { tanggal_mulai, tanggal_selesai } = req.query;

    const pesanError = validasiTanggal(
      tanggal_mulai,
      tanggal_selesai
    );

    if (pesanError) {
      return res.status(400).json({
        success: false,
        message: pesanError,
      });
    }

    const { where, params } = buatKondisiTanggal(
      tanggal_mulai,
      tanggal_selesai
    );

    const rows = await ambilDetailPendapatan(where, params);

    const totalPendapatan = rows.reduce(
      (total, item) => total + Number(item.total_biaya),
      0
    );

    await catatEkspor(req.user.id);

    const namaFile =
      `laporan-pendapatan-${Date.now()}.pdf`;

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${namaFile}"`
    );

    const doc = new PDFDocument({
      size: 'A4',
      layout: 'landscape',
      margins: {
        top: 35,
        bottom: 35,
        left: 30,
        right: 30,
      },
      bufferPages: true,
    });

    doc.pipe(res);

    const lebarHalaman = doc.page.width;
    const marginKiri = 30;
    const tinggiBaris = 28;

    const kolom = [
      { judul: 'ID', lebar: 38 },
      { judul: 'Tanggal', lebar: 72 },
      { judul: 'Penyewa', lebar: 125 },
      { judul: 'Lapangan', lebar: 125 },
      { judul: 'Jam', lebar: 85 },
      { judul: 'Durasi', lebar: 55 },
      { judul: 'Total Biaya', lebar: 105 },
      { judul: 'Status', lebar: 90 },
    ];

    const totalLebarKolom = kolom.reduce(
      (total, item) => total + item.lebar,
      0
    );

    const skala = (lebarHalaman - 60) / totalLebarKolom;

    kolom.forEach((item) => {
      item.lebar *= skala;
    });

    function teksPendek(teks, maksimal = 25) {
      const nilai = String(teks ?? '-');

      if (nilai.length <= maksimal) return nilai;

      return nilai.slice(0, maksimal - 3) + '...';
    }

    function gambarJudul() {
      doc
        .font('Helvetica-Bold')
        .fontSize(16)
        .text('LAPORANKU', marginKiri, 35, {
          align: 'center',
          width: lebarHalaman - 60,
        });

      doc
        .font('Helvetica-Bold')
        .fontSize(12)
        .text('LAPORAN PENDAPATAN', marginKiri, 57, {
          align: 'center',
          width: lebarHalaman - 60,
        });

      doc
        .font('Helvetica')
        .fontSize(9)
        .text(
          tanggal_mulai && tanggal_selesai
            ? `Periode: ${formatTanggal(tanggal_mulai)} sampai ${formatTanggal(tanggal_selesai)}`
            : 'Periode: Seluruh tanggal',
          marginKiri,
          77,
          {
            align: 'center',
            width: lebarHalaman - 60,
          }
        );

      doc
        .font('Helvetica')
        .fontSize(9)
        .text(
          `Tanggal ekspor: ${new Date().toLocaleDateString('id-ID')}`,
          marginKiri,
          92,
          {
            align: 'right',
            width: lebarHalaman - 60,
          }
        );
    }

    function gambarHeaderTabel(y) {
      let x = marginKiri;

      doc
        .rect(
          marginKiri,
          y,
          lebarHalaman - 60,
          tinggiBaris
        )
        .fill('#E8F1EC');

      doc.fillColor('#183D2B');
      doc.font('Helvetica-Bold').fontSize(8);

      kolom.forEach((item) => {
        doc.text(item.judul, x + 4, y + 9, {
          width: item.lebar - 8,
          height: 12,
          lineBreak: false,
        });

        x += item.lebar;
      });

      doc.fillColor('#222222');

      return y + tinggiBaris;
    }

    function gambarBaris(item, y, index) {
      let x = marginKiri;

      if (index % 2 === 1) {
        doc
          .rect(
            marginKiri,
            y,
            lebarHalaman - 60,
            tinggiBaris
          )
          .fill('#F7F9F8');
      }

      const nilaiKolom = [
        item.booking_id,
        formatTanggal(item.tanggal),
        teksPendek(item.nama_penyewa, 22),
        teksPendek(item.nama_lapangan, 22),
        `${String(item.jam_mulai).slice(0, 5)} - ${String(item.jam_selesai).slice(0, 5)}`,
        `${item.durasi_jam} jam`,
        formatRupiah(item.total_biaya),
        item.status,
      ];

      doc
        .font('Helvetica')
        .fontSize(8)
        .fillColor('#222222');

      nilaiKolom.forEach((nilai, i) => {
        doc.text(String(nilai ?? '-'), x + 4, y + 9, {
          width: kolom[i].lebar - 8,
          height: 12,
          lineBreak: false,
        });

        x += kolom[i].lebar;
      });

      doc
        .moveTo(marginKiri, y + tinggiBaris)
        .lineTo(lebarHalaman - marginKiri, y + tinggiBaris)
        .strokeColor('#E2E8E4')
        .lineWidth(0.5)
        .stroke();

      return y + tinggiBaris;
    }

    gambarJudul();

    let posisiY = gambarHeaderTabel(115);

    if (rows.length === 0) {
      doc
        .font('Helvetica')
        .fontSize(10)
        .fillColor('#666666')
        .text(
          'Tidak ada data pendapatan pada periode ini.',
          marginKiri,
          posisiY + 15,
          {
            width: lebarHalaman - 60,
            align: 'center',
          }
        );

      posisiY += 45;
    } else {
      rows.forEach((item, index) => {
        if (posisiY + tinggiBaris > doc.page.height - 65) {
          doc.addPage();
          posisiY = gambarHeaderTabel(40);
        }

        posisiY = gambarBaris(item, posisiY, index);
      });
    }

    if (posisiY + 45 > doc.page.height - 35) {
      doc.addPage();
      posisiY = 45;
    }

    doc
      .font('Helvetica-Bold')
      .fontSize(10)
      .fillColor('#183D2B')
      .text(
        `TOTAL BOOKING: ${rows.length}`,
        marginKiri,
        posisiY + 12
      );

    doc
      .font('Helvetica-Bold')
      .fontSize(11)
      .fillColor('#183D2B')
      .text(
        `TOTAL PENDAPATAN: ${formatRupiah(totalPendapatan)}`,
        marginKiri,
        posisiY + 29
      );

    const rentangHalaman = doc.bufferedPageRange();

    for (
      let nomorHalaman = 0;
      nomorHalaman < rentangHalaman.count;
      nomorHalaman++
    ) {
      doc.switchToPage(rentangHalaman.start + nomorHalaman);

      doc
        .font('Helvetica')
        .fontSize(8)
        .fillColor('#777777')
        .text(
          `LapanganKu | Halaman ${nomorHalaman + 1} dari ${rentangHalaman.count}`,
          marginKiri,
          doc.page.height - 25,
          {
            width: lebarHalaman - 60,
            align: 'right',
          }
        );
    }

    doc.end();
  } catch (error) {
    console.error('Export laporan PDF error:', error);

    if (!res.headersSent) {
      return res.status(500).json({
        success: false,
        message: 'Gagal mengekspor laporan PDF.',
      });
    }
  }
};

// GET /api/laporan/dashboard
// Ringkasan statistik khusus Dashboard Admin
exports.getDashboard = async (req, res) => {
  try {
    const [
      [users],
      [lapangan],
      [jenis],
      [booking],
    ] = await Promise.all([
      db.execute(
        `SELECT COUNT(*) AS total FROM users`
      ),
      db.execute(
        `SELECT COUNT(*) AS total FROM lapangan`
      ),
      db.execute(
        `SELECT COUNT(*) AS total FROM jenis_lapangan`
      ),
      db.execute(
        `SELECT
           COUNT(*) AS jumlah_booking,

           SUM(CASE
             WHEN status = 'menunggu_pembayaran' THEN 1
             ELSE 0
           END) AS menunggu,

           SUM(CASE
             WHEN status = 'dikonfirmasi' THEN 1
             ELSE 0
           END) AS dikonfirmasi,

           SUM(CASE
             WHEN status = 'selesai' THEN 1
             ELSE 0
           END) AS selesai,

           SUM(CASE
             WHEN status = 'dibatalkan' THEN 1
             ELSE 0
           END) AS dibatalkan,

           COALESCE(SUM(CASE
             WHEN status IN ('dikonfirmasi', 'selesai')
             THEN total_biaya
             ELSE 0
           END), 0) AS total_pendapatan,

           SUM(CASE
             WHEN status IN ('dikonfirmasi', 'selesai') THEN 1
             ELSE 0
           END) AS booking_pendapatan

         FROM booking`
      ),
    ]);

    const hasil = booking[0];

    return res.json({
      success: true,
      data: {
        total_user: Number(users[0].total || 0),
        total_lapangan: Number(lapangan[0].total || 0),
        total_jenis: Number(jenis[0].total || 0),

        total_booking: Number(hasil.jumlah_booking || 0),
        menunggu: Number(hasil.menunggu || 0),
        dikonfirmasi: Number(hasil.dikonfirmasi || 0),
        selesai: Number(hasil.selesai || 0),
        dibatalkan: Number(hasil.dibatalkan || 0),

        total_pendapatan: Number(hasil.total_pendapatan || 0),
        jumlah_booking_pendapatan: Number(
          hasil.booking_pendapatan || 0
        ),
      },
    });
  } catch (error) {
    console.error('Get dashboard laporan error:', error);

    return res.status(500).json({
      success: false,
      message: 'Gagal mengambil ringkasan dashboard.',
    });
  }
};
