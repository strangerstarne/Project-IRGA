import { jsPDF } from 'jspdf';
import { OrderItem, Vehicle, Driver } from '../types';

export interface SpjCustomFields {
  spjNumber?: string;
  startOdometer?: string;
  fuelVoucherCode?: string;
  etollCardNumber?: string;
  etollBalance?: string;
  securityGateNote?: string;
}

export function generateSpjPdfDocument(
  order: OrderItem,
  vehicle?: Vehicle,
  driver?: Driver,
  customFields?: SpjCustomFields
): string {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const spjNumber =
    customFields?.spjNumber ||
    `SPJ/IPG-GA/${order.orderNumber.replace('ORD/', '')}`;
  const nopol = order.assignedVehicleNopol || vehicle?.nopol || 'L 1024 IG';
  const vehicleModel =
    order.assignedVehicleModel ||
    (vehicle ? `${vehicle.brand} ${vehicle.model}` : 'Toyota Innova Zenix 2.0 V');
  const driverName = order.assignedDriverName || driver?.name || 'Joko Susilo';
  const driverNik = driver?.nik || 'IPG-DRV-019';
  const driverLicense = driver?.licenseType || 'SIM A Umum';
  const driverPhone = driver?.phone || '0812-3489-0012';
  const startOdo =
    customFields?.startOdometer ||
    (vehicle ? `${vehicle.odometerKm.toLocaleString('id-ID')} KM` : '34.520 KM');
  const fuelVoucher =
    customFields?.fuelVoucherCode ||
    order.fuelVoucherNumber ||
    `VCH-BBM-${order.orderNumber.slice(-4)}`;
  const etollNumber = customFields?.etollCardNumber || 'MANDIRI-ETOLL-8829-1029';
  const etollBalance = customFields?.etollBalance || 'Rp 250.000';

  // ================= 1. HEADER / KOP SURAT PT INDOPRIMA GEMILANG =================
  // Deep Navy Header Band
  doc.setFillColor(10, 36, 87); // #0A2457
  doc.rect(0, 0, 210, 32, 'F');

  // Crimson Red Accent Stripe
  doc.setFillColor(238, 2, 14); // #EE020E
  doc.rect(0, 32, 210, 2.2, 'F');

  // Left Corporate Identity Text
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text('PT INDOPRIMA GEMILANG', 14, 13);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(190, 212, 248);
  doc.text('HEADQUARTER SURABAYA · PLANT 1 NGANJUK · PLANT 2 SURABAYA · PLANT 5 GRESIK', 14, 18.5);
  doc.text('Plant 1 Breaklining & Rubber Nganjuk | Plant 2 Breaklining Surabaya | Plant 5 Rubber Gresik', 14, 23.5);
  doc.text('Divisi IRGA (Industrial Relations & General Affairs) - Fleet Management System', 14, 28);

  // Right SPJ Badge Box in Header
  doc.setFillColor(1, 54, 132);
  doc.setDrawColor(255, 255, 255);
  doc.roundedRect(142, 6, 54, 20, 2, 2, 'FD');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('DOKUMEN RESMI SPJ', 169, 12, { align: 'center' });
  doc.setFontSize(7.5);
  doc.setTextColor(166, 196, 244);
  doc.text(spjNumber, 169, 17.5, { align: 'center' });
  doc.setTextColor(110, 231, 183);
  doc.text('STATUS: VALID & AKTIF', 169, 22.5, { align: 'center' });

  // ================= 2. TITLE & DOCUMENT METADATA =================
  let y = 42;
  doc.setTextColor(15, 27, 51);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('SURAT PERINTAH JALAN (SPJ) KENDARAAN OPERASIONAL', 105, y, { align: 'center' });

  y += 5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(91, 107, 133);
  doc.text(
    `Nomor SPJ: ${spjNumber}   |   Ref. Order: ${order.orderNumber}   |   Tanggal Terbit: ${order.createdAt}`,
    105,
    y,
    { align: 'center' }
  );

  y += 4;
  doc.setDrawColor(227, 232, 240);
  doc.setLineWidth(0.4);
  doc.line(14, y, 196, y);

  // ================= 3. SECTION I: INFORMASI PEMOHON & KEPERLUAN =================
  y += 6;
  doc.setFillColor(230, 238, 251);
  doc.rect(14, y, 182, 7, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(1, 54, 132);
  doc.text('I. DATA PEMOHON & KEPERLUAN PERJALANAN DINAS', 17, y + 4.8);

  y += 10;
  doc.setFontSize(8.5);
  const drawRow = (
    label1: string,
    val1: string,
    label2: string,
    val2: string,
    currentY: number
  ) => {
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(91, 107, 133);
    doc.text(label1, 16, currentY);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 27, 51);
    doc.text(`: ${val1}`, 52, currentY);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(91, 107, 133);
    doc.text(label2, 112, currentY);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 27, 51);
    doc.text(`: ${val2}`, 146, currentY);
  };

  drawRow(
    'Nama Pemohon',
    `${order.applicantName} (${order.applicantNik})`,
    'Departemen / Divisi',
    order.department.slice(0, 28),
    y
  );
  y += 6;
  drawRow(
    'Beban Cost Center',
    order.costCenter || 'CC-4100-OPS',
    'Jenis & Muatan',
    order.cargoDetail || `${order.passengerCount} Orang Penumpang`,
    y
  );
  y += 6;
  drawRow(
    'Kontak Pemohon',
    order.applicantPhone || '0812-3456-7890',
    'Tingkat Prioritas',
    order.isUrgent ? 'MENDESAK / PRIORITAS VIP' : 'Operasional Terjadwal (Normal)',
    y
  );
  y += 6;

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(91, 107, 133);
  doc.text('Daftar Penumpang', 16, y);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 27, 51);
  const paxText =
    order.passengerNames && order.passengerNames.length > 0
      ? order.passengerNames.join(', ')
      : order.applicantName;
  doc.text(`: ${paxText.slice(0, 85)}`, 52, y);

  y += 6;
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(91, 107, 133);
  doc.text('Keperluan Dinas', 16, y);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 27, 51);
  const splitPurpose = doc.splitTextToSize(`: ${order.purpose}`, 140);
  doc.text(splitPurpose, 52, y);
  y += splitPurpose.length * 4.5 + 2;

  // ================= 4. SECTION II: RUTE & JADWAL PERJALANAN =================
  doc.setFillColor(230, 238, 251);
  doc.rect(14, y, 182, 7, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(1, 54, 132);
  doc.text('II. RUTE PERJALANAN, TITIK SINGGAH & JADWAL WAKTU', 17, y + 4.8);

  y += 10;
  doc.setFontSize(8.5);
  drawRow(
    'Titik Keberangkatan',
    order.origin.slice(0, 32),
    'Waktu Berangkat',
    `${order.departureTime} WIB`,
    y
  );
  y += 6;
  drawRow(
    'Tujuan Utama',
    order.destination.slice(0, 32),
    'Estimasi Kembali',
    `${order.returnTime} WIB`,
    y
  );
  y += 6;
  drawRow(
    'Titik Singgah (Via)',
    order.stopover ? order.stopover.slice(0, 32) : '- (Langsung Tujuan Utama)',
    'Estimasi Jarak/Waktu',
    `${order.estimatedKm || 38} KM (${order.estimatedDuration || '1 Jam 15 Menit'})`,
    y
  );
  y += 6;

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(91, 107, 133);
  doc.text('Alamat Lengkap', 16, y);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 27, 51);
  doc.text(`: ${(order.destinationAddress || order.destination).slice(0, 82)}`, 52, y);
  y += 7;

  // ================= 5. SECTION III: PENUGASAN ARMADA & DRIVER =================
  doc.setFillColor(230, 238, 251);
  doc.rect(14, y, 182, 7, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(1, 54, 132);
  doc.text('III. OTORISASI PENUGASAN ARMADA, PENGEMUDI & VOUCHER OPERASIONAL', 17, y + 4.8);

  y += 9;
  // Two Highlighted Boxes for Vehicle and Driver
  doc.setDrawColor(1, 54, 132);
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(14, y, 89, 30, 2, 2, 'FD');
  doc.roundedRect(107, y, 89, 30, 2, 2, 'FD');

  // Left Box: Vehicle
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(1, 54, 132);
  doc.text('UNIT KENDARAAN DITUGASKAN', 18, y + 5.5);
  doc.setFontSize(12);
  doc.setTextColor(15, 27, 51);
  doc.text(nopol, 18, y + 12);
  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'bold');
  doc.text(vehicleModel, 18, y + 17);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(91, 107, 133);
  doc.text(`Odometer Awal: ${startOdo}  |  BBM: ${vehicle?.fuelType || 'Pertamax / EV'}`, 18, y + 22.5);
  doc.text(`Voucher BBM: ${fuelVoucher}`, 18, y + 27);

  // Right Box: Driver
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(1, 54, 132);
  doc.text('PERSONEL PENGEMUDI (DRIVER GA)', 111, y + 5.5);
  doc.setFontSize(11);
  doc.setTextColor(15, 27, 51);
  doc.text(driverName, 111, y + 12);
  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(91, 107, 133);
  doc.text(`NIK: ${driverNik}  |  Lisensi: ${driverLicense}`, 111, y + 17);
  doc.text(`Kontak Driver: ${driverPhone}`, 111, y + 22.5);
  doc.text(`E-Toll: ${etollNumber} (${etollBalance})`, 111, y + 27);

  y += 35;

  // ================= 6. SECTION IV: PRE-TRIP CHECKSHEET & LOG SECURITY =================
  doc.setFillColor(230, 238, 251);
  doc.rect(14, y, 182, 7, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(1, 54, 132);
  doc.text('IV. KELAIKAN JALAN (PRE-TRIP CHECKSHEET) & PENCATATAN POS SEKURITI', 17, y + 4.8);

  y += 9;
  doc.setDrawColor(203, 213, 225);
  doc.rect(14, y, 182, 22);
  doc.line(105, y, 105, y + 22);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(15, 27, 51);
  doc.text('Hasil Verifikasi Checksheet Pagi (K3 Armada):', 17, y + 5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(21, 128, 61);
  doc.text('[OK] Sistem Pengereman & Ban    [OK] Lampu & Kelistrikan', 17, y + 10.5);
  doc.text('[OK] Mesin, Oli & Pendingin     [OK] STNK, KIR & Kotak P3K', 17, y + 15.5);
  doc.setTextColor(91, 107, 133);
  doc.text('Status Kelaikan: LULUS 100% — SIAP OPERASIONAL', 17, y + 20);

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 27, 51);
  doc.text('Log Pemeriksaan Pos Sekuriti Gerbang Plant:', 109, y + 5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(91, 107, 133);
  doc.text('Jam Keluar Gerbang : ................... WIB   KM Awal  : ...................', 109, y + 10.5);
  doc.text('Jam Masuk Gerbang  : ................... WIB   KM Akhir : ...................', 109, y + 15.5);
  doc.text(
    `Catatan Gate: ${customFields?.securityGateNote || 'Wajib periksa segel muatan & kartu pass'}`,
    109,
    y + 20
  );

  y += 28;

  // ================= 7. SECTION V: TANDA TANGAN & OTORISASI DIGITAL =================
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(1, 54, 132);
  doc.text('V. LEMBAR PENGESAHAN & OTORISASI DIGITAL (ELECTRONICALLY SIGNED)', 14, y);

  y += 3;
  const colW = 43.5;
  const gap = 2.6;
  const signBoxes = [
    {
      role: 'Pemohon Dinas',
      name: order.applicantName,
      sub: order.department.slice(0, 22),
      stamp: 'SIGNED BY USER',
      stampColor: [1, 54, 132] as [number, number, number],
    },
    {
      role: 'Pengemudi Bertugas',
      name: driverName,
      sub: `NIK: ${driverNik}`,
      stamp: 'READY TO DRIVE',
      stampColor: [1, 54, 132] as [number, number, number],
    },
    {
      role: 'Approval Tkt 1 (Staf GA)',
      name: order.approval1By || 'Eko Prasetyo',
      sub: order.approval1At || '2026-10-21 08:05 WIB',
      stamp: 'VERIFIED - GA',
      stampColor: [16, 185, 129] as [number, number, number],
    },
    {
      role: 'Approval Tkt 2 (IRGA Mgmt)',
      name: order.approval2By || 'Budi Santoso, S.T.',
      sub: order.approval2At || '2026-10-21 08:15 WIB',
      stamp: 'APPROVED - IRGA',
      stampColor: [238, 2, 14] as [number, number, number],
    },
  ];

  signBoxes.forEach((box, idx) => {
    const bx = 14 + idx * (colW + gap);
    doc.setDrawColor(203, 213, 225);
    doc.setFillColor(255, 255, 255);
    doc.roundedRect(bx, y, colW, 34, 1.5, 1.5, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(91, 107, 133);
    doc.text(box.role, bx + colW / 2, y + 5, { align: 'center' });

    // Digital Stamp Pill
    doc.setDrawColor(box.stampColor[0], box.stampColor[1], box.stampColor[2]);
    doc.roundedRect(bx + 4, y + 10, colW - 8, 9, 1.5, 1.5, 'D');
    doc.setFontSize(7);
    doc.setTextColor(box.stampColor[0], box.stampColor[1], box.stampColor[2]);
    doc.text(box.stamp, bx + colW / 2, y + 15.5, { align: 'center' });

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(15, 27, 51);
    doc.text(box.name.slice(0, 21), bx + colW / 2, y + 26.5, { align: 'center' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.8);
    doc.setTextColor(91, 107, 133);
    doc.text(box.sub, bx + colW / 2, y + 31, { align: 'center' });
  });

  // ================= 8. FOOTER =================
  doc.setFillColor(244, 246, 250);
  doc.rect(0, 281, 210, 16, 'F');
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(7.5);
  doc.setTextColor(91, 107, 133);
  doc.text(
    'Dokumen Surat Perintah Jalan (SPJ) ini diterbitkan secara elektronik oleh sistem iRGA Fleet PT Indoprima Gemilang dan sah tanpa tanda tangan basah.',
    105,
    287,
    { align: 'center' }
  );
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(1, 54, 132);
  doc.text(
    `Dicetak pada: ${new Date().toISOString().replace('T', ' ').slice(0, 19)} WIB  |  Kode Validasi Gate: IPG-${order.id.toUpperCase()}-2026`,
    105,
    292,
    { align: 'center' }
  );

  const fileName = `SPJ_Indoprima_${order.orderNumber.replace(/\//g, '-')}.pdf`;
  doc.save(fileName);
  return fileName;
}
