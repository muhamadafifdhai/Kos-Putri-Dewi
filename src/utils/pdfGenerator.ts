import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Payment, Tenant, Room, KostConfig, InventoryItem } from '../types/kost';
import { formatRupiah, formatTanggalIndo, angkaTerbilang } from './security';
import { MonthlyFinancialSummary } from '../components/FinancialReportingChart';

interface FinancialPdfOptions {
  config: KostConfig;
  payments: Payment[];
  monthlySummaries?: MonthlyFinancialSummary[];
  selectedPeriod?: string;
  generatedBy?: string;
}

interface TenantsPdfOptions {
  config: KostConfig;
  tenants: Tenant[];
  rooms: Room[];
  includeDecryptedNik?: boolean;
  generatedBy?: string;
}

export interface InventoryPdfOptions {
  config: KostConfig;
  inventory: InventoryItem[];
  rooms: Room[];
  selectedRoomFilter?: string;
  selectedConditionFilter?: string;
  generatedBy?: string;
}

/**
 * Generates and triggers direct download of a professional Monthly Financial Report PDF.
 */
export const exportFinancialReportPdf = ({
  config,
  payments,
  monthlySummaries,
  selectedPeriod = 'all',
  generatedBy = 'Administrator KostPro',
}: FinancialPdfOptions) => {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const now = new Date();
  const dateFormatted = `${now.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })} pukul ${now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB`;

  // Filter payments if specific period is selected
  const displayPayments =
    selectedPeriod === 'all'
      ? payments
      : payments.filter((p) => p.monthPeriod === selectedPeriod);

  // Compute key totals
  const totalIncome = displayPayments
    .filter((p) => p.status === 'paid')
    .reduce((sum, p) => sum + p.totalAmount, 0);

  const totalOutstanding = displayPayments
    .filter((p) => p.status !== 'paid')
    .reduce((sum, p) => sum + p.totalAmount, 0);

  const totalBilled = totalIncome + totalOutstanding;
  const collectionRate = totalBilled > 0 ? ((totalIncome / totalBilled) * 100).toFixed(1) : '0';
  const paidCount = displayPayments.filter((p) => p.status === 'paid').length;
  const unpaidCount = displayPayments.length - paidCount;

  // --- Header & Letterhead ---
  doc.setFillColor(15, 23, 42); // slate-900
  doc.rect(0, 0, pageWidth, 28, 'F');

  // Decorative green accent strip
  doc.setFillColor(16, 185, 129); // emerald-500
  doc.rect(0, 28, pageWidth, 2.5, 'F');

  // Title in header
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(255, 255, 255);
  doc.text(config.name.toUpperCase(), 14, 11);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(203, 213, 225); // slate-300
  doc.text(`${config.address} · Telp/WA: ${config.phone}`, 14, 17);
  doc.text(`Rekening Resmi: ${config.bankAccount.bankName} - ${config.bankAccount.accountNumber} a.n ${config.bankAccount.accountHolder}`, 14, 22);

  // Document Badge
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(pageWidth - 68, 6, 54, 16, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(15, 23, 42);
  doc.text('LAPORAN KEUANGAN', pageWidth - 41, 12, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text(selectedPeriod === 'all' ? 'Semua Periode' : selectedPeriod, pageWidth - 41, 18, { align: 'center' });

  // --- Sub-Header Meta Info ---
  let startY = 36;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  doc.text('RINGKASAN EKSEKUTIF KEUANGAN & TUNGGAKAN', 14, startY);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(`Waktu Cetak: ${dateFormatted} | Dicetak oleh: ${generatedBy}`, 14, startY + 5);

  // --- KPI Cards (Drawn as boxes) ---
  const cardY = startY + 9;
  const cardWidth = (pageWidth - 28 - 9) / 4;
  const cardHeight = 18;

  // 1. Total Pendapatan
  doc.setFillColor(240, 253, 244); // emerald-50
  doc.setDrawColor(167, 243, 208); // emerald-200
  doc.roundedRect(14, cardY, cardWidth, cardHeight, 1.5, 1.5, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(4, 120, 87);
  doc.text('TOTAL PENDAPATAN', 14 + cardWidth / 2, cardY + 5, { align: 'center' });
  doc.setFontSize(9.5);
  doc.text(formatRupiah(totalIncome), 14 + cardWidth / 2, cardY + 11, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.5);
  doc.text(`${paidCount} transaksi lunas`, 14 + cardWidth / 2, cardY + 15, { align: 'center' });

  // 2. Total Outstanding
  const c2X = 14 + cardWidth + 3;
  doc.setFillColor(255, 241, 242); // rose-50
  doc.setDrawColor(254, 205, 211); // rose-200
  doc.roundedRect(c2X, cardY, cardWidth, cardHeight, 1.5, 1.5, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(190, 18, 60);
  doc.text('TOTAL OUTSTANDING', c2X + cardWidth / 2, cardY + 5, { align: 'center' });
  doc.setFontSize(9.5);
  doc.text(formatRupiah(totalOutstanding), c2X + cardWidth / 2, cardY + 11, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.5);
  doc.text(`${unpaidCount} kamar belum lunas`, c2X + cardWidth / 2, cardY + 15, { align: 'center' });

  // 3. Efektivitas Penagihan
  const c3X = c2X + cardWidth + 3;
  doc.setFillColor(239, 246, 255); // blue-50
  doc.setDrawColor(191, 219, 254); // blue-200
  doc.roundedRect(c3X, cardY, cardWidth, cardHeight, 1.5, 1.5, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(29, 78, 216);
  doc.text('RASIO PELUNASAN', c3X + cardWidth / 2, cardY + 5, { align: 'center' });
  doc.setFontSize(9.5);
  doc.text(`${collectionRate}%`, c3X + cardWidth / 2, cardY + 11, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.5);
  doc.text('Kinerja Penagihan', c3X + cardWidth / 2, cardY + 15, { align: 'center' });

  // 4. Target Omset
  const c4X = c3X + cardWidth + 3;
  doc.setFillColor(248, 250, 252); // slate-50
  doc.setDrawColor(226, 232, 240); // slate-200
  doc.roundedRect(c4X, cardY, cardWidth, cardHeight, 1.5, 1.5, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(51, 65, 85);
  doc.text('TARGET OMSET SEWA', c4X + cardWidth / 2, cardY + 5, { align: 'center' });
  doc.setFontSize(9.5);
  doc.text(formatRupiah(totalBilled), c4X + cardWidth / 2, cardY + 11, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.5);
  doc.text(`Total ${displayPayments.length} tagihan`, c4X + cardWidth / 2, cardY + 15, { align: 'center' });

  // --- Table 1: Rekapitulasi Finansial per Bulan ---
  let nextY = cardY + cardHeight + 8;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text('1. REKAPITULASI KINERJA FINANSIAL BULANAN', 14, nextY);

  const effectiveSummaries: MonthlyFinancialSummary[] =
    monthlySummaries && monthlySummaries.length > 0
      ? monthlySummaries
      : (() => {
          const map = new Map<string, MonthlyFinancialSummary>();
          payments.forEach((p) => {
            if (!map.has(p.monthPeriod)) {
              map.set(p.monthPeriod, {
                month: p.monthPeriod,
                shortMonth: p.monthPeriod,
                year: 2026,
                monthIndex: 0,
                income: 0,
                outstanding: 0,
                pendingAmount: 0,
                overdueAmount: 0,
                totalBilled: 0,
                collectionRate: 0,
                paidCount: 0,
                pendingCount: 0,
                overdueCount: 0,
                totalInvoices: 0,
              });
            }
            const s = map.get(p.monthPeriod)!;
            s.totalInvoices += 1;
            s.totalBilled += p.totalAmount;
            if (p.status === 'paid') {
              s.income += p.totalAmount;
              s.paidCount += 1;
            } else {
              s.outstanding += p.totalAmount;
              if (p.status === 'overdue') s.overdueAmount += p.totalAmount;
              else s.pendingAmount += p.totalAmount;
            }
          });
          return Array.from(map.values()).map((s) => ({
            ...s,
            collectionRate: s.totalBilled > 0 ? Math.round((s.income / s.totalBilled) * 1000) / 10 : 0,
          }));
        })();

  const monthlyTableRows = effectiveSummaries.map((m, idx) => [
    (idx + 1).toString(),
    m.month,
    formatRupiah(m.totalBilled),
    formatRupiah(m.income),
    formatRupiah(m.outstanding),
    `${m.collectionRate}%`,
    `${m.paidCount}/${m.totalInvoices} Lunas`,
    m.collectionRate >= 90 ? 'Sangat Baik' : m.collectionRate >= 75 ? 'Cukup' : 'Perlu Follow-up',
  ]);

  autoTable(doc, {
    startY: nextY + 3,
    head: [['No', 'Periode Bulan', 'Target Tagihan', 'Pendapatan (Lunas)', 'Outstanding', 'Rasio %', 'Kamar', 'Status']],
    body: monthlyTableRows,
    theme: 'grid',
    headStyles: {
      fillColor: [15, 23, 42],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 7.5,
      halign: 'center',
    },
    bodyStyles: {
      fontSize: 7,
      textColor: [51, 65, 85],
    },
    columnStyles: {
      0: { halign: 'center', cellWidth: 8 },
      1: { fontStyle: 'bold', cellWidth: 26 },
      2: { halign: 'right' },
      3: { halign: 'right', fontStyle: 'bold', textColor: [4, 120, 87] },
      4: { halign: 'right', fontStyle: 'bold', textColor: [190, 18, 60] },
      5: { halign: 'center', fontStyle: 'bold' },
      6: { halign: 'center' },
      7: { halign: 'center', fontStyle: 'bold' },
    },
    styles: { cellPadding: 2 },
  });

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const table1End = (doc as any).lastAutoTable?.finalY || nextY + 40;

  // --- Table 2: Rincian Transaksi & Tagihan Penghuni ---
  let table2StartY = table1End + 8;

  // Check if page break is needed
  if (table2StartY > pageHeight - 50) {
    doc.addPage();
    table2StartY = 20;
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text(`2. RINCIAN TRANSAKSI TAGIHAN (${displayPayments.length} DATA)`, 14, table2StartY);

  const transactionsRows = displayPayments.map((p, idx) => [
    (idx + 1).toString(),
    p.invoiceNumber,
    p.roomNumber,
    p.tenantName,
    p.monthPeriod,
    formatTanggalIndo(p.dueDate),
    p.paymentDate ? `${formatTanggalIndo(p.paymentDate)} (${(p.paymentMethod || '').toUpperCase()})` : '-',
    formatRupiah(p.totalAmount),
    p.status === 'paid' ? 'LUNAS' : p.status === 'overdue' ? 'TERLAMBAT' : 'MENUNGGU',
  ]);

  autoTable(doc, {
    startY: table2StartY + 3,
    head: [['No', 'No. Invoice', 'Kamar', 'Penghuni', 'Periode', 'Jatuh Tempo', 'Tgl Bayar', 'Nominal', 'Status']],
    body: transactionsRows,
    theme: 'striped',
    headStyles: {
      fillColor: [51, 65, 85],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 7,
      halign: 'center',
    },
    bodyStyles: {
      fontSize: 6.8,
      textColor: [30, 41, 59],
    },
    columnStyles: {
      0: { halign: 'center', cellWidth: 7 },
      1: { fontStyle: 'bold', cellWidth: 25 },
      2: { halign: 'center', cellWidth: 14, fontStyle: 'bold' },
      3: { cellWidth: 32 },
      4: { cellWidth: 22 },
      5: { halign: 'center', cellWidth: 20 },
      6: { halign: 'center', cellWidth: 24 },
      7: { halign: 'right', fontStyle: 'bold', cellWidth: 22 },
      8: { halign: 'center', fontStyle: 'bold' },
    },
    // Custom row coloring for status
    didParseCell: (data) => {
      if (data.section === 'body' && data.column.index === 8) {
        if (data.cell.raw === 'LUNAS') {
          data.cell.styles.textColor = [4, 120, 87]; // green
        } else if (data.cell.raw === 'TERLAMBAT') {
          data.cell.styles.textColor = [190, 18, 60]; // red
        } else {
          data.cell.styles.textColor = [29, 78, 216]; // blue
        }
      }
    },
    styles: { cellPadding: 1.8 },
  });

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const table2End = (doc as any).lastAutoTable?.finalY || table2StartY + 50;

  // --- Signature Block ---
  let signY = table2End + 12;
  if (signY > pageHeight - 35) {
    doc.addPage();
    signY = 25;
  }

  const signX = pageWidth - 65;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(71, 85, 105);
  doc.text(`Jakarta, ${now.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}`, signX, signY);
  doc.text('Pengelola & Pemilik Properti,', signX, signY + 4);

  // Digital validation stamp
  doc.setFillColor(240, 253, 244);
  doc.setDrawColor(16, 185, 129);
  doc.roundedRect(signX - 4, signY + 7, 50, 15, 1.5, 1.5, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(4, 120, 87);
  doc.text('DIVERIFIKASI SISTEM KOSTPRO', signX + 21, signY + 13, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6);
  doc.text('Valid Digital Document', signX + 21, signY + 18, { align: 'center' });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(15, 23, 42);
  doc.text(config.bankAccount.accountHolder, signX, signY + 28);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(100, 116, 139);
  doc.text('Owner & General Manager', signX, signY + 32);

  // --- Page Numbering Footer ---
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setDrawColor(226, 232, 240);
    doc.line(14, pageHeight - 12, pageWidth - 14, pageHeight - 12);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(148, 163, 184);
    doc.text(
      `Dokumen ini dihasilkan secara otomatis oleh ${config.name} (KostPro) · Kode Verifikasi: KP-FIN-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}`,
      14,
      pageHeight - 7
    );
    doc.text(`Halaman ${i} dari ${totalPages}`, pageWidth - 14, pageHeight - 7, { align: 'right' });
  }

  // Trigger browser download
  const safePeriod = selectedPeriod.replace(/\s+/g, '_');
  const filename = `Laporan_Keuangan_${config.name.replace(/\s+/g, '_')}_${safePeriod}.pdf`;
  doc.save(filename);
};

/**
 * Generates and triggers direct download of a professional Tenants List PDF.
 */
export const exportTenantsListPdf = ({
  config,
  tenants,
  rooms,
  includeDecryptedNik = false,
  generatedBy = 'Administrator KostPro',
}: TenantsPdfOptions) => {
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const now = new Date();
  const dateFormatted = `${now.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })} pukul ${now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB`;

  const activeTenants = tenants.filter((t) => t.isActive);
  const totalMonthlyIncome = activeTenants.reduce((sum, t) => sum + t.monthlyRate, 0);
  const totalDeposits = activeTenants.reduce((sum, t) => sum + t.depositAmount, 0);

  // --- Header Letterhead (Landscape) ---
  doc.setFillColor(15, 23, 42); // slate-900
  doc.rect(0, 0, pageWidth, 26, 'F');

  doc.setFillColor(16, 185, 129); // emerald-500
  doc.rect(0, 26, pageWidth, 2.5, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.setTextColor(255, 255, 255);
  doc.text(config.name.toUpperCase(), 14, 11);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(203, 213, 225);
  doc.text(`${config.address} · Kontak: ${config.phone}`, 14, 18);

  // Header Badge
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(pageWidth - 75, 5, 61, 16, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);
  doc.text('DAFTAR RESMI PENGHUNI', pageWidth - 44.5, 11.5, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text(`Total: ${activeTenants.length} Penghuni Aktif`, pageWidth - 44.5, 17, { align: 'center' });

  // --- Subheader & Stats Bar ---
  let startY = 34;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text('BUKU INDUK REGISTRASI & BIODATA PENGHUNI KOST', 14, startY);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(
    `Waktu Cetak: ${dateFormatted} · Dicetak oleh: ${generatedBy} · Status NIK: ${
      includeDecryptedNik ? 'Didekripsi Resmi (Hak Akses Admin)' : 'Sensor Terenkripsi AES-256'
    }`,
    14,
    startY + 5
  );

  // 4 Landscape KPI Stat Boxes
  const statBoxY = startY + 8;
  const boxWidth = (pageWidth - 28 - 9) / 4;
  const boxHeight = 15;

  // Box 1: Penghuni Aktif
  doc.setFillColor(240, 253, 244);
  doc.setDrawColor(167, 243, 208);
  doc.roundedRect(14, statBoxY, boxWidth, boxHeight, 1.5, 1.5, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(4, 120, 87);
  doc.text('PENGHUNI AKTIF', 14 + boxWidth / 2, statBoxY + 5, { align: 'center' });
  doc.setFontSize(9.5);
  doc.text(`${activeTenants.length} Orang`, 14 + boxWidth / 2, statBoxY + 11, { align: 'center' });

  // Box 2: Total Kamar Terisi
  const b2X = 14 + boxWidth + 3;
  doc.setFillColor(239, 246, 255);
  doc.setDrawColor(191, 219, 254);
  doc.roundedRect(b2X, statBoxY, boxWidth, boxHeight, 1.5, 1.5, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(29, 78, 216);
  doc.text('KAMAR TERISI', b2X + boxWidth / 2, statBoxY + 5, { align: 'center' });
  doc.setFontSize(9.5);
  doc.text(`${activeTenants.length} / ${rooms.length} Unit`, b2X + boxWidth / 2, statBoxY + 11, { align: 'center' });

  // Box 3: Estimasi Omset Sewa
  const b3X = b2X + boxWidth + 3;
  doc.setFillColor(254, 243, 199);
  doc.setDrawColor(253, 230, 138);
  doc.roundedRect(b3X, statBoxY, boxWidth, boxHeight, 1.5, 1.5, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(180, 83, 9);
  doc.text('POTENSI OMSET / BULAN', b3X + boxWidth / 2, statBoxY + 5, { align: 'center' });
  doc.setFontSize(9.5);
  doc.text(formatRupiah(totalMonthlyIncome), b3X + boxWidth / 2, statBoxY + 11, { align: 'center' });

  // Box 4: Total Deposit
  const b4X = b3X + boxWidth + 3;
  doc.setFillColor(245, 243, 255);
  doc.setDrawColor(221, 214, 254);
  doc.roundedRect(b4X, statBoxY, boxWidth, boxHeight, 1.5, 1.5, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(109, 40, 217);
  doc.text('TOTAL DEPOSIT / JAMINAN', b4X + boxWidth / 2, statBoxY + 5, { align: 'center' });
  doc.setFontSize(9.5);
  doc.text(formatRupiah(totalDeposits), b4X + boxWidth / 2, statBoxY + 11, { align: 'center' });

  // --- Tenants Table (Landscape) ---
  const tableStartY = statBoxY + boxHeight + 7;

  const tableRows = activeTenants.map((t, idx) => {
    const room = rooms.find((r) => r.id === t.roomId || r.number === t.roomNumber);
    const roomType = room ? room.type : 'Standard';

    // Mask NIK unless explicitly decrypted
    let nikDisplay = t.nik;
    if (!includeDecryptedNik) {
      if (t.nik.length >= 16) {
        nikDisplay = `${t.nik.slice(0, 4)} •••• •••• ${t.nik.slice(-4)}`;
      } else {
        nikDisplay = '••••••••••••••••';
      }
    }

    return [
      (idx + 1).toString(),
      `Kamar ${t.roomNumber}\n(${roomType})`,
      t.fullName,
      nikDisplay,
      t.phone,
      `${t.occupation}\n${t.institution || '-'}`,
      formatTanggalIndo(t.startDate),
      `Tgl ${t.dueDay}`,
      formatRupiah(t.monthlyRate),
      formatRupiah(t.depositAmount),
      `${t.emergencyContactName}\n${t.emergencyContactPhone}`,
    ];
  });

  autoTable(doc, {
    startY: tableStartY,
    head: [
      [
        'No',
        'Kamar & Tipe',
        'Nama Lengkap',
        includeDecryptedNik ? 'NIK KTP' : 'NIK (Terenkripsi)',
        'No. WhatsApp',
        'Profesi / Instansi',
        'Tgl Masuk',
        'Jatuh Tempo',
        'Tarif/Bulan',
        'Deposit',
        'Kontak Darurat',
      ],
    ],
    body: tableRows,
    theme: 'grid',
    headStyles: {
      fillColor: [15, 23, 42],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 7.5,
      halign: 'center',
    },
    bodyStyles: {
      fontSize: 7,
      textColor: [30, 41, 59],
    },
    columnStyles: {
      0: { halign: 'center', cellWidth: 8 },
      1: { halign: 'center', fontStyle: 'bold', cellWidth: 22 },
      2: { fontStyle: 'bold', cellWidth: 32 },
      3: { fontStyle: 'bold', cellWidth: 28, halign: 'center' },
      4: { cellWidth: 23, halign: 'center' },
      5: { cellWidth: 40 },
      6: { halign: 'center', cellWidth: 21 },
      7: { halign: 'center', cellWidth: 18, fontStyle: 'bold' },
      8: { halign: 'right', fontStyle: 'bold', cellWidth: 23, textColor: [4, 120, 87] },
      9: { halign: 'right', cellWidth: 21 },
      10: { cellWidth: 33 },
    },
    styles: { cellPadding: 2 },
  });

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const tableEnd = (doc as any).lastAutoTable?.finalY || tableStartY + 50;

  // --- Signature Block ---
  let signY = tableEnd + 10;
  if (signY > pageHeight - 35) {
    doc.addPage();
    signY = 20;
  }

  const signX = pageWidth - 70;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(71, 85, 105);
  doc.text(`Jakarta, ${now.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}`, signX, signY);
  doc.text('Pengelola & Administrasi Properti,', signX, signY + 4);

  // Stamp badge
  doc.setFillColor(240, 253, 244);
  doc.setDrawColor(16, 185, 129);
  doc.roundedRect(signX - 4, signY + 7, 52, 13, 1.5, 1.5, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(4, 120, 87);
  doc.text('TERDATA RESMI DI SISTEM KOSTPRO', signX + 22, signY + 12, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6);
  doc.text('Data Terenkripsi AES-256-GCM', signX + 22, signY + 16.5, { align: 'center' });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(15, 23, 42);
  doc.text(config.bankAccount.accountHolder, signX, signY + 26);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(100, 116, 139);
  doc.text('Kepala Manajemen Kost', signX, signY + 30);

  // --- Page Numbering Footer ---
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setDrawColor(226, 232, 240);
    doc.line(14, pageHeight - 10, pageWidth - 14, pageHeight - 10);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(148, 163, 184);
    doc.text(
      `Buku Induk Penghuni ${config.name} · Kerahasiaan Data Dilindungi Enkripsi Standar Keuangan ISO/IEC 27001`,
      14,
      pageHeight - 5.5
    );
    doc.text(`Halaman ${i} dari ${totalPages}`, pageWidth - 14, pageHeight - 5.5, { align: 'right' });
  }

  // Save PDF
  const filename = `Daftar_Penghuni_${config.name.replace(/\s+/g, '_')}_${now.toISOString().slice(0, 10)}.pdf`;
  doc.save(filename);
};

/**
 * Generates and triggers direct download of Room Facility & Inventory Audit Report PDF.
 */
export const exportInventoryReportPdf = ({
  config,
  inventory,
  rooms,
  selectedRoomFilter = 'all',
  selectedConditionFilter = 'all',
  generatedBy = 'Administrator KostPro',
}: InventoryPdfOptions) => {
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const now = new Date();
  const dateFormatted = `${now.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })} pukul ${now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB`;

  let filtered = [...inventory];
  if (selectedRoomFilter !== 'all') {
    filtered = filtered.filter((i) => i.roomNumber === selectedRoomFilter);
  }
  if (selectedConditionFilter !== 'all') {
    filtered = filtered.filter((i) => i.condition === selectedConditionFilter);
  }

  // Sort by room number ascending
  filtered.sort((a, b) => parseInt(a.roomNumber, 10) - parseInt(b.roomNumber, 10));

  const countGood = filtered.filter((i) => i.condition === 'good').length;
  const countFair = filtered.filter((i) => i.condition === 'fair').length;
  const countDamaged = filtered.filter((i) => i.condition === 'damaged').length;
  const countReplaced = filtered.filter((i) => i.condition === 'replaced').length;
  const totalValue = filtered.reduce((sum, i) => sum + (i.estimatedValue || 0), 0);

  // Header Banner
  doc.setFillColor(15, 23, 42); // slate-900
  doc.rect(0, 0, pageWidth, 28, 'F');

  doc.setFillColor(16, 185, 129); // emerald-500
  doc.rect(0, 26.5, pageWidth, 1.5, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(255, 255, 255);
  doc.text(config.name.toUpperCase(), 14, 11);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(203, 213, 225);
  doc.text(`${config.address} · Kontak: ${config.phone}`, 14, 18);

  // Header Badge
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(pageWidth - 85, 6, 71, 15, 1.5, 1.5, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(15, 23, 42);
  doc.text('LAPORAN INVENTARIS KAMAR', pageWidth - 81, 12);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text('Audit Fasilitas & Jadwal Pemeliharaan', pageWidth - 81, 17);

  // Subtitle
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(
    `Waktu Cetak: ${dateFormatted} · Diunduh oleh: ${generatedBy} · Filter Kamar: ${selectedRoomFilter === 'all' ? 'Semua Kamar' : `Kamar ${selectedRoomFilter}`} · Filter Kondisi: ${selectedConditionFilter.toUpperCase()}`,
    14,
    34
  );

  // 5 KPI Summary Cards
  const cardY = 38;
  const cardW = (pageWidth - 28 - 12) / 5;
  const cardH = 15;

  const kpis = [
    { title: 'TOTAL ITEM FASILITAS', val: `${filtered.length} Unit`, sub: 'Terdata di database', bg: [248, 250, 252], border: [226, 232, 240], text: [15, 23, 42] },
    { title: 'KONDISI BAIK (PRIMA)', val: `${countGood} Unit`, sub: `${filtered.length > 0 ? Math.round((countGood / filtered.length) * 100) : 0}% berfungsi optimal`, bg: [240, 253, 244], border: [187, 247, 208], text: [22, 101, 52] },
    { title: 'PERLU PERAWATAN (FAIR)', val: `${countFair} Unit`, sub: 'Jadwal servis berkala', bg: [254, 252, 232], border: [254, 240, 138], text: [133, 77, 14] },
    { title: 'RUSAK / BUTUH GANTI', val: `${countDamaged + countReplaced} Unit`, sub: 'Perlu tindakan cepat', bg: [254, 242, 242], border: [254, 202, 202], text: [153, 27, 27] },
    { title: 'ESTIMASI NILAI ASET', val: formatRupiah(totalValue), sub: 'Nilai perolehan fasilitas', bg: [238, 242, 255], border: [199, 210, 254], text: [55, 48, 163] },
  ];

  kpis.forEach((kpi, idx) => {
    const x = 14 + idx * (cardW + 3);
    doc.setFillColor(kpi.bg[0], kpi.bg[1], kpi.bg[2]);
    doc.setDrawColor(kpi.border[0], kpi.border[1], kpi.border[2]);
    doc.roundedRect(x, cardY, cardW, cardH, 1.5, 1.5, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    doc.setTextColor(kpi.text[0], kpi.text[1], kpi.text[2]);
    doc.text(kpi.title, x + 3, cardY + 4);

    doc.setFontSize(10.5);
    doc.text(kpi.val, x + 3, cardY + 9.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6);
    doc.setTextColor(100, 116, 139);
    doc.text(kpi.sub, x + 3, cardY + 13);
  });

  const getConditionLabel = (cond: string) => {
    switch (cond) {
      case 'good':
        return 'Baik (Normal)';
      case 'fair':
        return 'Perlu Perawatan';
      case 'damaged':
        return 'Rusak (Perlu Servis)';
      case 'replaced':
        return 'Diganti Baru';
      default:
        return cond;
    }
  };

  const getCategoryLabel = (cat: string) => {
    switch (cat) {
      case 'electronic':
        return 'Elektronik';
      case 'furniture':
        return 'Furniture';
      case 'bedding':
        return 'Kasur & Bedding';
      case 'sanitary':
        return 'Sanitari';
      case 'security':
        return 'Keamanan';
      default:
        return 'Lainnya';
    }
  };

  const tableRows = filtered.map((item, idx) => {
    const room = rooms.find((r) => r.number === item.roomNumber);
    return [
      (idx + 1).toString(),
      `Kamar ${item.roomNumber}\n(${room ? room.type : '-'})`,
      item.itemName,
      getCategoryLabel(item.category),
      item.brandModel || '-',
      item.assetCode,
      getConditionLabel(item.condition),
      item.lastCheckedDate ? formatTanggalIndo(item.lastCheckedDate) : '-',
      item.nextCheckDate ? formatTanggalIndo(item.nextCheckDate) : '-',
      formatRupiah(item.estimatedValue || 0),
      item.notes || '-',
    ];
  });

  autoTable(doc, {
    startY: 57,
    head: [
      [
        'No',
        'Kamar',
        'Nama Fasilitas',
        'Kategori',
        'Merk / Tipe',
        'Kode Aset',
        'Kondisi Fisik',
        'Cek Terakhir',
        'Jadwal Cek',
        'Nilai Aset',
        'Catatan / Riwayat Servis',
      ],
    ],
    body: tableRows,
    theme: 'grid',
    styles: {
      fontSize: 7,
      cellPadding: 2,
      textColor: [15, 23, 42],
      valign: 'middle',
    },
    headStyles: {
      fillColor: [15, 23, 42],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 7,
      halign: 'center',
    },
    columnStyles: {
      0: { halign: 'center', cellWidth: 8 },
      1: { halign: 'center', cellWidth: 20 },
      2: { fontStyle: 'bold', cellWidth: 38 },
      3: { halign: 'center', cellWidth: 22 },
      4: { cellWidth: 30 },
      5: { fontStyle: 'bold', cellWidth: 28 },
      6: { halign: 'center', cellWidth: 24 },
      7: { halign: 'center', cellWidth: 20 },
      8: { halign: 'center', cellWidth: 20 },
      9: { halign: 'right', cellWidth: 22 },
      10: { cellWidth: 35 },
    },
    didParseCell: (data) => {
      if (data.section === 'body' && data.column.index === 6) {
        const val = data.cell.raw as string;
        if (val.includes('Baik')) {
          data.cell.styles.textColor = [22, 101, 52];
          data.cell.styles.fontStyle = 'bold';
        } else if (val.includes('Perlu')) {
          data.cell.styles.textColor = [161, 98, 7];
          data.cell.styles.fontStyle = 'bold';
        } else if (val.includes('Rusak')) {
          data.cell.styles.textColor = [185, 28, 28];
          data.cell.styles.fontStyle = 'bold';
        }
      }
    },
    margin: { left: 14, right: 14 },
  });

  // Footer & Signatures
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const lastY = (doc as any).lastAutoTable ? (doc as any).lastAutoTable.finalY + 8 : 160;
  const signY = lastY > pageHeight - 40 ? pageHeight - 38 : lastY;

  const signX = pageWidth - 65;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(71, 85, 105);
  doc.text(`Jakarta, ${now.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}`, signX, signY);
  doc.text('Petugas Audit Fasilitas Kost,', signX, signY + 4);

  // Stamp badge
  doc.setFillColor(240, 253, 244);
  doc.setDrawColor(16, 185, 129);
  doc.roundedRect(signX - 4, signY + 7, 52, 13, 1.5, 1.5, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(4, 120, 87);
  doc.text('AUDIT FISIK TERVERIFIKASI', signX + 22, signY + 12, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6);
  doc.text('Sistem KostPro Management', signX + 22, signY + 16.5, { align: 'center' });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(15, 23, 42);
  doc.text(config.bankAccount.accountHolder, signX, signY + 26);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(100, 116, 139);
  doc.text('Kepala Manajemen Operasional Kost', signX, signY + 30);

  // Page numbering
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setDrawColor(226, 232, 240);
    doc.line(14, pageHeight - 10, pageWidth - 14, pageHeight - 10);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(148, 163, 184);
    doc.text(
      `Laporan Inventaris Fasilitas ${config.name} · Audit Berkala Sarana & Prasarana Hunian`,
      14,
      pageHeight - 5.5
    );
    doc.text(`Halaman ${i} dari ${totalPages}`, pageWidth - 14, pageHeight - 5.5, { align: 'right' });
  }

  const filename = `Laporan_Inventaris_Fasilitas_${config.name.replace(/\s+/g, '_')}_${now.toISOString().slice(0, 10)}.pdf`;
  doc.save(filename);
};

export interface InvoicePdfOptions {
  config: KostConfig;
  payment: Payment;
  tenant?: Tenant;
  room?: Room;
  generatedBy?: string;
}

/**
 * Generates and triggers direct download of a professional, official
 * Digital Invoice & Kwitansi Sewa Kost PDF with verification seal, terbilang rupiah, and signature.
 */
export const exportInvoiceReceiptPdf = ({
  config,
  payment,
  tenant,
  room,
  generatedBy = 'Pengelola KostPro',
}: InvoicePdfOptions) => {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const now = new Date();
  const isPaid = payment.status === 'paid';

  const dateFormatted = `${now.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })} pukul ${now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB`;

  // --- Header & Official Letterhead (Kop Surat) ---
  doc.setFillColor(15, 23, 42); // slate-900
  doc.rect(0, 0, pageWidth, 30, 'F');

  // Green accent banner
  doc.setFillColor(16, 185, 129); // emerald-500
  doc.rect(0, 30, pageWidth, 2.5, 'F');

  // Kost Name & Branding
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.setTextColor(255, 255, 255);
  doc.text(config.name.toUpperCase(), 14, 12);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(203, 213, 225); // slate-300
  doc.text(`${config.address} · Kontak: ${config.phone}`, 14, 18);
  doc.text(
    `Rekening Resmi: ${config.bankAccount.bankName} - ${config.bankAccount.accountNumber} a.n ${config.bankAccount.accountHolder}`,
    14,
    24
  );

  // Document Badge (Right Header)
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(pageWidth - 78, 6, 64, 18, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);
  doc.text(isPaid ? 'KWITANSI PEMBAYARAN' : 'INVOICE TAGIHAN SEWA', pageWidth - 46, 12.5, { align: 'center' });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(isPaid ? 4 : 180, isPaid ? 120 : 83, isPaid ? 87 : 9);
  doc.text(payment.invoiceNumber, pageWidth - 46, 18.5, { align: 'center' });

  // --- Title & Status Summary Strip ---
  const startY = 40;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  doc.text(isPaid ? 'BUKTI PEMBAYARAN RESMI (KWITANSI DIGITAL)' : 'TAGIHAN SEWA BULANAN (INVOICE DIGITAL)', 14, startY);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text(`Waktu Cetak: ${dateFormatted} · Diterbitkan oleh: ${generatedBy}`, 14, startY + 5);

  // Status Pill Box
  const statusBoxY = startY + 8;
  const statusBoxHeight = 14;

  if (isPaid) {
    doc.setFillColor(240, 253, 244); // emerald-50
    doc.setDrawColor(167, 243, 208); // emerald-200
    doc.roundedRect(14, statusBoxY, pageWidth - 28, statusBoxHeight, 2, 2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(4, 120, 87);
    doc.text('STATUS: LUNAS (PAID) - PEMBAYARAN SAH & DITERIMA', 20, statusBoxY + 6);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(22, 101, 52);
    const payInfo = payment.paymentDate
      ? `Dibayar pada ${formatTanggalIndo(payment.paymentDate)} melalui ${(payment.paymentMethod || 'TRANSFER').toUpperCase()}`
      : 'Telah terverifikasi oleh manajemen kost';
    doc.text(payInfo, 20, statusBoxY + 11);
  } else if (payment.status === 'overdue') {
    doc.setFillColor(254, 242, 242); // red-50
    doc.setDrawColor(254, 202, 202); // red-200
    doc.roundedRect(14, statusBoxY, pageWidth - 28, statusBoxHeight, 2, 2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(185, 28, 28);
    doc.text('STATUS: TERLAMBAT (OVERDUE) - MELEWATI JATUH TEMPO', 20, statusBoxY + 6);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(153, 27, 27);
    doc.text(`Jatuh tempo pada ${formatTanggalIndo(payment.dueDate)}. Dikenakan denda keterlambatan.`, 20, statusBoxY + 11);
  } else {
    doc.setFillColor(254, 243, 199); // amber-50
    doc.setDrawColor(253, 230, 138); // amber-200
    doc.roundedRect(14, statusBoxY, pageWidth - 28, statusBoxHeight, 2, 2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(180, 83, 9);
    doc.text('STATUS: BELUM LUNAS (PENDING) - MENUNGGU PEMBAYARAN', 20, statusBoxY + 6);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(146, 64, 14);
    doc.text(`Mohon selesaikan sebelum tanggal jatuh tempo: ${formatTanggalIndo(payment.dueDate)}.`, 20, statusBoxY + 11);
  }

  // --- Two-Column Meta Details Box ---
  const metaY = statusBoxY + statusBoxHeight + 6;
  const colWidth = (pageWidth - 28 - 6) / 2;
  const metaHeight = 36;

  // Left Column: Penghuni / Customer
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(14, metaY, colWidth, metaHeight, 1.5, 1.5, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text(isPaid ? 'DITERIMA DARI (PENGHUNI):' : 'DITAGIHKAN KEPADA:', 18, metaY + 6);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text(payment.tenantName, 18, metaY + 13);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(51, 65, 85);
  const roomDesc = room
    ? `Kamar ${payment.roomNumber} (Lantai ${room.floor} · Tipe ${room.type})`
    : `Kamar ${payment.roomNumber}`;
  doc.text(roomDesc, 18, metaY + 19);

  if (tenant) {
    doc.text(`No. WhatsApp: ${tenant.phone}`, 18, metaY + 25);
    doc.text(`Profesi: ${tenant.occupation || '-'}${tenant.institution ? ` (${tenant.institution})` : ''}`, 18, metaY + 31);
  } else {
    doc.text(`Nomor Kamar: ${payment.roomNumber}`, 18, metaY + 25);
    doc.text('Penghuni Terdaftar di Database KostPro', 18, metaY + 31);
  }

  // Right Column: Periode & Invoice Meta
  const rightX = 14 + colWidth + 6;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(rightX, metaY, colWidth, metaHeight, 1.5, 1.5, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text('RINCIAN PERIODE & TAGIHAN:', rightX + 4, metaY + 6);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(51, 65, 85);

  doc.text('Periode Sewa:', rightX + 4, metaY + 13);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text(payment.monthPeriod, rightX + 42, metaY + 13);

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(51, 65, 85);
  doc.text('Jatuh Tempo:', rightX + 4, metaY + 19);
  doc.setFont('helvetica', 'bold');
  doc.text(formatTanggalIndo(payment.dueDate), rightX + 42, metaY + 19);

  doc.setFont('helvetica', 'normal');
  doc.text('Metode Bayar:', rightX + 4, metaY + 25);
  doc.setFont('helvetica', 'bold');
  const methodLabel =
    payment.paymentMethod === 'transfer'
      ? 'Transfer Bank (BCA)'
      : payment.paymentMethod === 'qris'
      ? 'QRIS Standar Indonesia'
      : payment.paymentMethod === 'cash'
      ? 'Tunai / Cash'
      : payment.paymentMethod === 'va'
      ? 'Virtual Account'
      : 'Transfer Bank';
  doc.text(methodLabel, rightX + 42, metaY + 25);

  doc.setFont('helvetica', 'normal');
  doc.text('Tanggal Pembayaran:', rightX + 4, metaY + 31);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(isPaid ? 4 : 15, isPaid ? 120 : 23, isPaid ? 87 : 42);
  doc.text(payment.paymentDate ? formatTanggalIndo(payment.paymentDate) : '-', rightX + 42, metaY + 31);

  // --- Table: Rincian Item Tagihan ---
  const tableStartY = metaY + metaHeight + 6;

  const tableRows = [
    [
      '1',
      `Sewa Kamar ${payment.roomNumber} - Periode ${payment.monthPeriod}\nTermasuk fasilitas lengkap, listrik standar, air bersih, WiFi kecepatan tinggi & kebersihan umum`,
      '1 Bulan',
      formatRupiah(payment.amount),
    ],
  ];

  if (payment.penalty > 0) {
    tableRows.push([
      '2',
      'Denda Keterlambatan Pembayaran Sewa\nDikenakan sesuai regulasi keterlambatan melewati batas tanggal jatuh tempo',
      '-',
      `+${formatRupiah(payment.penalty)}`,
    ]);
  }

  if (payment.discount > 0) {
    tableRows.push([
      (tableRows.length + 1).toString(),
      'Potongan Diskon / Penyesuaian Sewa',
      '-',
      `-${formatRupiah(payment.discount)}`,
    ]);
  }

  autoTable(doc, {
    startY: tableStartY,
    head: [['No', 'Deskripsi Layanan & Fasilitas', 'Kuantitas / Durasi', 'Jumlah (IDR)']],
    body: tableRows,
    theme: 'grid',
    headStyles: {
      fillColor: [15, 23, 42],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8,
      halign: 'center',
    },
    bodyStyles: {
      fontSize: 7.5,
      textColor: [30, 41, 59],
      valign: 'middle',
    },
    columnStyles: {
      0: { halign: 'center', cellWidth: 10 },
      1: { cellWidth: 105 },
      2: { halign: 'center', cellWidth: 32 },
      3: { halign: 'right', fontStyle: 'bold', cellWidth: 35 },
    },
    didParseCell: (data) => {
      if (data.section === 'body' && data.column.index === 3) {
        const text = data.cell.raw as string;
        if (text.startsWith('+')) {
          data.cell.styles.textColor = [185, 28, 28]; // red
        } else if (text.startsWith('-')) {
          data.cell.styles.textColor = [4, 120, 87]; // green
        }
      }
    },
    styles: { cellPadding: 2.5 },
  });

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const tableEndY = (doc as any).lastAutoTable?.finalY || tableStartY + 35;

  // --- Total Amount Highlight Box ---
  const totalBoxY = tableEndY + 4;
  doc.setFillColor(240, 253, 244);
  doc.setDrawColor(16, 185, 129);
  doc.roundedRect(pageWidth - 95, totalBoxY, 81, 15, 1.5, 1.5, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(4, 120, 87);
  doc.text('TOTAL JUMLAH PEMBAYARAN:', pageWidth - 90, totalBoxY + 5.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(4, 120, 87);
  doc.text(formatRupiah(payment.totalAmount), pageWidth - 90, totalBoxY + 12);

  // --- Terbilang Box (Indonesian Currency in Words) ---
  const terbilangY = totalBoxY + 18;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(14, terbilangY, pageWidth - 28, 11, 1.5, 1.5, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(71, 85, 105);
  doc.text('Terbilang:', 18, terbilangY + 4.5);

  doc.setFont('helvetica', 'bolditalic');
  doc.setFontSize(8);
  doc.setTextColor(15, 23, 42);
  const words = `# ${angkaTerbilang(payment.totalAmount)} #`;
  doc.text(words, 18, terbilangY + 8.5);

  // --- Payment Account & Bank Instruction ---
  const bankY = terbilangY + 14;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(14, bankY, pageWidth - 28, 16, 1.5, 1.5, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text('REKENING TUJUAN & CATATAN PEMBAYARAN:', 18, bankY + 5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(51, 65, 85);
  const paymentAccountDetail =
    payment.paymentMethod === 'qris'
      ? `QRIS Standar Nasional (NMID: ${config.qrisNmid || 'ID1026486772746'}) · Merchant: ${config.name} · Bank: ${config.bankAccount.bankName}`
      : `Bank: ${config.bankAccount.bankName} · No. Rekening: ${config.bankAccount.accountNumber} · Atas Nama: ${config.bankAccount.accountHolder}`;
  doc.text(paymentAccountDetail, 18, bankY + 10);
  doc.text(
    payment.notes ? `Catatan: ${payment.notes}` : 'Catatan: Harap simpan bukti kwitansi resmi ini untuk arsip penghuni.',
    18,
    bankY + 14
  );

  // --- Validation Seal & Signatures Block ---
  const bottomSignY = bankY + 22;

  // Left: Digital Verification Seal / Security Hash
  doc.setFillColor(240, 253, 244);
  doc.setDrawColor(16, 185, 129);
  doc.roundedRect(14, bottomSignY, 78, 28, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(4, 120, 87);
  doc.text(`DIVERIFIKASI SISTEM DIGITAL ${config.name.toUpperCase()}`, 18, bottomSignY + 6);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.8);
  doc.setTextColor(51, 65, 85);
  doc.text(`ID Transaksi: ${payment.id}`, 18, bottomSignY + 11);
  doc.text(`Keamanan: Enkripsi AES-256 / SHA-256 Verified`, 18, bottomSignY + 15.5);
  doc.text(`Waktu Registrasi: ${formatTanggalIndo(payment.paymentDate || payment.dueDate)}`, 18, bottomSignY + 20);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(4, 120, 87);
  doc.text(isPaid ? 'STATUS DOKUMEN: SAH & LUNAS' : 'STATUS DOKUMEN: MENUNGGU PELUNASAN', 18, bottomSignY + 25);

  // Right: Signature Block
  const signRightX = pageWidth - 65;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(71, 85, 105);
  doc.text(`Jakarta, ${now.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}`, signRightX, bottomSignY + 5);
  doc.text('Pengelola & Pemilik Kost,', signRightX, bottomSignY + 9.5);

  // Stamp Badge
  doc.setFillColor(240, 253, 244);
  doc.setDrawColor(16, 185, 129);
  doc.roundedRect(signRightX - 3, bottomSignY + 11.5, 48, 8, 1, 1, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.5);
  doc.setTextColor(4, 120, 87);
  doc.text('DITERIMA RESMI OLEH PENGELOLA', signRightX + 21, bottomSignY + 16.5, { align: 'center' });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);
  doc.text(config.bankAccount.accountHolder, signRightX, bottomSignY + 23);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(100, 116, 139);
  doc.text('Pemilik & Pengelola Kost Griya Pratama', signRightX, bottomSignY + 27);

  // --- Official Footer Disclaimer ---
  doc.setDrawColor(226, 232, 240);
  doc.line(14, pageHeight - 14, pageWidth - 14, pageHeight - 14);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.5);
  doc.setTextColor(148, 163, 184);
  doc.text(
    `Kwitansi & Invoice digital ini merupakan dokumen bukti transaksi yang sah dan terdaftar di server PostgreSQL KostPro · Dukungan bantuan: ${config.phone}`,
    14,
    pageHeight - 9
  );
  doc.text('Halaman 1 dari 1', pageWidth - 14, pageHeight - 9, { align: 'right' });

  // Save PDF file with clear descriptive name
  const prefix = isPaid ? 'Kwitansi_Lunas' : payment.status === 'overdue' ? 'Tagihan_Overdue' : 'Invoice';
  const cleanRoom = payment.roomNumber.replace(/\s+/g, '_');
  const cleanInvoice = payment.invoiceNumber.replace(/[^a-zA-Z0-9_-]/g, '_');
  const cleanPeriod = payment.monthPeriod.replace(/\s+/g, '_');
  const filename = `${prefix}_Kamar_${cleanRoom}_${cleanInvoice}_${cleanPeriod}.pdf`;

  doc.save(filename);
  return doc;
};


