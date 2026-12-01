import React, { useState, useMemo } from 'react';
import { useKost } from '../context/KostContext';
import { Payment, PaymentMethod, PaymentStatus } from '../types/kost';
import { formatRupiah, formatTanggalIndo } from '../utils/security';
import { THEME_PRESETS } from '../utils/themeStyles';
import { InvoiceModal } from './InvoiceModal';
import { FinancialReportingChart } from './FinancialReportingChart';
import { AdminQrisManagerModal } from './AdminQrisManagerModal';
import { exportFinancialReportPdf, exportInvoiceReceiptPdf } from '../utils/pdfGenerator';
import {
  Search,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Send,
  Printer,
  DollarSign,
  Download,
  CreditCard,
  X,
  FileText,
  BarChart3,
  ChevronDown,
  ChevronUp,
  FileDown,
  QrCode,
  Upload,
  RotateCcw,
  Check,
  Copy,
  ExternalLink,
} from 'lucide-react';

interface PaymentsViewProps {
  initialFilterStatus?: PaymentStatus | 'all';
  onOpenTenantLogin?: () => void;
}

export const PaymentsView: React.FC<PaymentsViewProps> = ({
  initialFilterStatus = 'all',
  onOpenTenantLogin,
}) => {
  const { payments, tenants, config, recordPayment, createManualPayment, themeTemplate, currentUser, updateKostConfig } = useKost();
  const theme = THEME_PRESETS[themeTemplate];

  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<PaymentStatus | 'all'>(initialFilterStatus);
  const [selectedMonth, setSelectedMonth] = useState('September 2026');
  const [showFinancialReport, setShowFinancialReport] = useState(true);

  // Manual Invoice Modal States
  const [isCreateInvoiceOpen, setIsCreateInvoiceOpen] = useState(false);
  const [invoiceTenantId, setInvoiceTenantId] = useState('');
  const [invoiceMonthPeriod, setInvoiceMonthPeriod] = useState('Oktober 2026');
  const [invoiceDueDate, setInvoiceDueDate] = useState('2026-10-05');
  const [invoiceAmount, setInvoiceAmount] = useState(1000000);
  const [invoicePenalty, setInvoicePenalty] = useState(0);
  const [invoiceDiscount, setInvoiceDiscount] = useState(0);
  const [invoiceNotes, setInvoiceNotes] = useState('');
  const [invoiceSuccess, setInvoiceSuccess] = useState<string | null>(null);
  const [invoiceError, setInvoiceError] = useState<string | null>(null);

  const activeTenants = useMemo(() => {
    return tenants.filter((t) => t.isActive);
  }, [tenants]);

  const handleOpenCreateInvoice = () => {
    const firstTenant = activeTenants[0];
    if (firstTenant) {
      setInvoiceTenantId(firstTenant.id);
      setInvoiceAmount(firstTenant.monthlyRate);
    } else {
      setInvoiceTenantId('');
      setInvoiceAmount(1000000);
    }
    setInvoiceMonthPeriod('Oktober 2026');
    setInvoiceDueDate('2026-10-05');
    setInvoicePenalty(0);
    setInvoiceDiscount(0);
    setInvoiceNotes('Tagihan sewa bulanan');
    setInvoiceError(null);
    setInvoiceSuccess(null);
    setIsCreateInvoiceOpen(true);
  };

  const handleSelectTenantForInvoice = (tId: string) => {
    setInvoiceTenantId(tId);
    const found = tenants.find((t) => t.id === tId);
    if (found) {
      setInvoiceAmount(found.monthlyRate);
    }
  };

  const handleCreateInvoiceSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setInvoiceError(null);

    const targetTenant = tenants.find((t) => t.id === invoiceTenantId);
    if (!targetTenant) {
      setInvoiceError('Pilih penghuni kost tujuan.');
      return;
    }

    if (invoiceAmount <= 0) {
      setInvoiceError('Jumlah tagihan harus lebih dari Rp 0.');
      return;
    }

    const total = Math.max(0, invoiceAmount + invoicePenalty - invoiceDiscount);

    createManualPayment({
      tenantId: targetTenant.id,
      tenantName: targetTenant.fullName,
      roomId: targetTenant.roomId,
      roomNumber: targetTenant.roomNumber,
      monthPeriod: invoiceMonthPeriod.trim(),
      amount: invoiceAmount,
      penalty: invoicePenalty,
      discount: invoiceDiscount,
      totalAmount: total,
      dueDate: invoiceDueDate,
      status: 'pending',
      notes: invoiceNotes.trim() || undefined,
    });

    setInvoiceSuccess(`Tagihan periode ${invoiceMonthPeriod} untuk ${targetTenant.fullName} (Kamar ${targetTenant.roomNumber}) berhasil dibuat!`);
    setTimeout(() => {
      setIsCreateInvoiceOpen(false);
      setInvoiceSuccess(null);
    }, 1500);
  };

  // QRIS Management States
  const [showQrisManager, setShowQrisManager] = useState(false);
  const [copiedNmid, setCopiedNmid] = useState(false);
  const [customNmid, setCustomNmid] = useState(config.qrisNmid || 'ID1026486772746');
  const [isEditingNmid, setIsEditingNmid] = useState(false);

  const handleUploadNewQris = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const result = event.target?.result as string;
        if (result) {
          updateKostConfig({ qrisImageUrl: result, qrisNmid: 'ID1026486772746' });
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleResetQrisDefault = () => {
    updateKostConfig({
      qrisImageUrl: '/qris.svg',
      qrisNmid: 'ID1026486772746',
    });
    setCustomNmid('ID1026486772746');
    setIsEditingNmid(false);
  };

  const handleSaveNmid = () => {
    updateKostConfig({ qrisNmid: customNmid.trim() });
    setIsEditingNmid(false);
  };

  const handleCopyNmid = () => {
    navigator.clipboard.writeText(config.qrisNmid || 'ID1026486772746');
    setCopiedNmid(true);
    setTimeout(() => setCopiedNmid(false), 2000);
  };

  // Dynamic available months from dataset
  const availableMonths = useMemo(() => {
    const set = new Set<string>();
    payments.forEach((p) => set.add(p.monthPeriod));
    const list = Array.from(set);
    const monthOrder: Record<string, number> = {
      Januari: 1,
      Februari: 2,
      Maret: 3,
      April: 4,
      Mei: 5,
      Juni: 6,
      Juli: 7,
      Agustus: 8,
      September: 9,
      Oktober: 10,
      November: 11,
      Desember: 12,
    };
    return list.sort((a, b) => {
      const [mA, yA] = a.split(' ');
      const [mB, yB] = b.split(' ');
      const yearDiff = parseInt(yB || '0', 10) - parseInt(yA || '0', 10);
      if (yearDiff !== 0) return yearDiff;
      return (monthOrder[mB] || 0) - (monthOrder[mA] || 0);
    });
  }, [payments]);

  // Modal states
  const [selectedInvoice, setSelectedInvoice] = useState<Payment | null>(null);
  const [paymentToRecord, setPaymentToRecord] = useState<Payment | null>(null);
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod>('transfer');
  const [paymentNotes, setPaymentNotes] = useState('');

  // Financial calculations
  const filteredPayments = payments.filter((p) => {
    const matchQuery =
      p.tenantName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.roomNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.invoiceNumber.toLowerCase().includes(searchQuery.toLowerCase());
    const matchStatus = filterStatus === 'all' || p.status === filterStatus;
    const matchMonth = selectedMonth === 'all' || p.monthPeriod === selectedMonth;
    return matchQuery && matchStatus && matchMonth;
  });

  const totalPaid = payments
    .filter((p) => p.status === 'paid' && (selectedMonth === 'all' || p.monthPeriod === selectedMonth))
    .reduce((sum, p) => sum + p.totalAmount, 0);

  const totalPending = payments
    .filter((p) => p.status === 'pending' && (selectedMonth === 'all' || p.monthPeriod === selectedMonth))
    .reduce((sum, p) => sum + p.totalAmount, 0);

  const totalOverdue = payments
    .filter((p) => p.status === 'overdue' && (selectedMonth === 'all' || p.monthPeriod === selectedMonth))
    .reduce((sum, p) => sum + p.totalAmount, 0);

  // WhatsApp Reminder Link Generator
  const generateWaReminder = (p: Payment) => {
    const tenant = tenants.find((t) => t.id === p.tenantId);
    if (!tenant) return '#';
    let clean = tenant.phone.replace(/\D/g, '');
    if (clean.startsWith('0')) {
      clean = '62' + clean.slice(1);
    }

    const message = `Halo Kak ${p.tenantName}, kami dari Pengelola ${config.name}.

Mengingatkan tagihan sewa kamar ${p.roomNumber} untuk periode *${p.monthPeriod}* sebesar *${formatRupiah(p.totalAmount)}* dengan tanggal jatuh tempo *${formatTanggalIndo(p.dueDate)}*.

Pembayaran dapat ditransfer ke rekening resmi:
🏦 *${config.bankAccount.bankName}*
🔢 *${config.bankAccount.accountNumber}*
👤 a.n. *${config.bankAccount.accountHolder}*

Mohon konfirmasi setelah transfer dengan mengirimkan bukti bayar ya Kak. Terimakasih banyak! 🙏`;

    return `https://wa.me/${clean}?text=${encodeURIComponent(message)}`;
  };

  const handleRecordPaymentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentToRecord) return;
    recordPayment(paymentToRecord.id, selectedMethod, paymentNotes);
    setPaymentToRecord(null);
    setPaymentNotes('');
  };

  const handleExportCsv = () => {
    const headers = ['Nomor Invoice', 'Nama Penghuni', 'Kamar', 'Periode', 'Jatuh Tempo', 'Jumlah (Rp)', 'Status', 'Metode Bayar', 'Tanggal Bayar'];
    const rows = filteredPayments.map((p) => [
      p.invoiceNumber,
      `"${p.tenantName}"`,
      p.roomNumber,
      p.monthPeriod,
      p.dueDate,
      p.totalAmount,
      p.status.toUpperCase(),
      p.paymentMethod || '-',
      p.paymentDate || '-',
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Laporan_Pembayaran_Kost_${selectedMonth.replace(' ', '_')}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleExportPdf = () => {
    exportFinancialReportPdf({
      config,
      payments,
      selectedPeriod: selectedMonth,
      generatedBy: currentUser ? `${currentUser.name} (${currentUser.role.toUpperCase()})` : 'Administrator KostPro',
    });
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className={`text-xl font-bold ${theme.textPrimary} flex items-center gap-2`}>
            <CreditCard className="w-5 h-5 text-emerald-600" />
            Tagihan &amp; Pembayaran
          </h1>
          <p className="text-xs text-slate-500">
            Pencatatan status sewa bulanan dan cetak kwitansi resmi.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Toggle Financial Chart Button */}
          <button
            onClick={() => setShowFinancialReport(!showFinancialReport)}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-all flex items-center gap-1.5 shadow-xs ${
              showFinancialReport
                ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5 text-emerald-600" />
            <span>{showFinancialReport ? 'Tutup Grafik' : 'Grafik Keuangan'}</span>
            {showFinancialReport ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
          </button>

          {/* Button Buat Tagihan Baru */}
          <button
            type="button"
            onClick={handleOpenCreateInvoice}
            className="px-3.5 py-1.5 text-xs font-bold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white flex items-center gap-1.5 shadow-xs transition-all active:scale-95 cursor-pointer"
          >
            <CreditCard className="w-3.5 h-3.5" />
            <span>+ Buat Tagihan</span>
          </button>

          {/* QRIS Kost Button */}
          <button
            onClick={() => setShowQrisManager(true)}
            className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-colors flex items-center gap-1.5 shadow-2xs cursor-pointer"
          >
            <QrCode className="w-3.5 h-3.5 text-slate-600" />
            <span>QRIS Kost</span>
          </button>

          {/* Export PDF Button */}
          <button
            onClick={handleExportPdf}
            className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-colors flex items-center gap-1.5 shadow-2xs cursor-pointer"
          >
            <FileDown className="w-3.5 h-3.5 text-slate-600" />
            <span>Unduh PDF</span>
          </button>

          {/* Export CSV Button */}
          <button
            onClick={handleExportCsv}
            className="px-3.5 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-colors flex items-center gap-1.5 shadow-xs"
            title="Download file CSV untuk pembukuan Excel"
          >
            <Download className="w-4 h-4" />
            <span>Ekspor CSV</span>
          </button>

          {/* Open Tenant Portal Button */}
          {onOpenTenantLogin && (
            <button
              onClick={onOpenTenantLogin}
              className="px-3.5 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-colors flex items-center gap-1.5 shadow-2xs cursor-pointer"
              title="Masuk sebagai penghuni untuk membayar tagihan melalui portal QRIS mandiri"
            >
              <CreditCard className="w-4 h-4 text-slate-600" />
              <span>Simulasi Bayar Mandiri (Portal Penghuni)</span>
            </button>
          )}
        </div>
      </div>

      {/* Financial Reporting Feature: Recharts Monthly Summary Chart */}
      {showFinancialReport && (
        <FinancialReportingChart
          payments={payments}
          selectedMonth={selectedMonth}
          onSelectMonth={(month) => {
            setSelectedMonth(month);
            document.getElementById('payments-table-section')?.scrollIntoView({ behavior: 'smooth' });
          }}
        />
      )}

      {/* Financial Summary KPIs for Current Filter */}
      <div id="payments-table-section" className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className={`p-4 rounded-xl border ${theme.cardBorder} ${theme.cardBg} shadow-xs`}>
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span>Sudah Lunas ({selectedMonth === 'all' ? 'Semua Periode' : selectedMonth})</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-xl font-bold font-mono tabular-nums text-emerald-700">
            {formatRupiah(totalPaid)}
          </p>
          <p className="text-[11px] text-slate-400 mt-1">
            {payments.filter((p) => p.status === 'paid' && (selectedMonth === 'all' || p.monthPeriod === selectedMonth)).length} transaksi berhasil
          </p>
        </div>

        <div className={`p-4 rounded-xl border ${theme.cardBorder} ${theme.cardBg} shadow-xs`}>
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span>Menunggu Pembayaran</span>
            <Clock className="w-4 h-4 text-blue-600" />
          </div>
          <p className="text-xl font-bold font-mono tabular-nums text-blue-700">
            {formatRupiah(totalPending)}
          </p>
          <p className="text-[11px] text-slate-400 mt-1">
            {payments.filter((p) => p.status === 'pending' && (selectedMonth === 'all' || p.monthPeriod === selectedMonth)).length} kamar dalam tempo
          </p>
        </div>

        <div className={`p-4 rounded-xl border ${theme.cardBorder} ${theme.cardBg} shadow-xs`}>
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span>Terlambat / Overdue</span>
            <AlertTriangle className="w-4 h-4 text-red-600" />
          </div>
          <p className="text-xl font-bold font-mono tabular-nums text-red-700">
            {formatRupiah(totalOverdue)}
          </p>
          <p className="text-[11px] text-slate-400 mt-1">
            {payments.filter((p) => p.status === 'overdue' && (selectedMonth === 'all' || p.monthPeriod === selectedMonth)).length} kamar butuh follow-up
          </p>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className={`p-3.5 rounded-xl border ${theme.cardBorder} ${theme.cardBg} flex flex-col md:flex-row items-center justify-between gap-3 shadow-xs`}>
        <div className="flex flex-col sm:flex-row items-center gap-2 w-full md:w-auto">
          {/* Search */}
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Cari penghuni, kamar, invoice..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full text-xs pl-9 pr-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-1 focus:ring-emerald-500 bg-slate-50/50"
            />
          </div>

          {/* Month Selector */}
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="w-full sm:w-auto text-xs p-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-1 focus:ring-emerald-500 bg-white"
          >
            <option value="all">Semua Periode</option>
            {availableMonths.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>

        {/* Status Filter Tabs */}
        <div className="flex items-center gap-1 w-full md:w-auto overflow-x-auto">
          {(['all', 'paid', 'pending', 'overdue'] as (PaymentStatus | 'all')[]).map((st) => {
            const isSelected = filterStatus === st;
            const labels: Record<string, string> = {
              all: 'Semua Status',
              paid: 'Lunas',
              pending: 'Menunggu',
              overdue: 'Terlambat',
            };
            return (
              <button
                key={st}
                onClick={() => setFilterStatus(st)}
                className={`px-3 py-1.5 text-xs rounded-lg font-medium transition-colors whitespace-nowrap ${
                  isSelected ? `${theme.accentBg} text-white` : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {labels[st]}
              </button>
            );
          })}
        </div>
      </div>

      {/* Payments Table */}
      <div className={`rounded-xl border ${theme.cardBorder} ${theme.cardBg} overflow-hidden shadow-xs`}>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-slate-500 font-semibold uppercase text-[11px] tracking-wider">
                <th className="py-3 px-4">Invoice & Kamar</th>
                <th className="py-3 px-4">Penghuni</th>
                <th className="py-3 px-4">Periode & Jatuh Tempo</th>
                <th className="py-3 px-4 text-right">Total Tagihan</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredPayments.map((p) => {
                return (
                  <tr key={p.id} className="hover:bg-slate-50/70 transition-colors">
                    {/* Invoice & Kamar */}
                    <td className="py-3.5 px-4 font-mono">
                      <p className="font-bold text-slate-900 text-xs">{p.invoiceNumber}</p>
                      <span className="text-[10px] text-slate-500 font-sans font-medium px-1.5 py-0.5 rounded bg-slate-100 inline-block mt-0.5">
                        Kamar {p.roomNumber}
                      </span>
                    </td>

                    {/* Penghuni */}
                    <td className="py-3.5 px-4">
                      <p className="font-bold text-slate-900 text-xs">{p.tenantName}</p>
                      {p.notes && (
                        <p className="text-[10px] text-slate-400 italic line-clamp-1 max-w-[200px]">
                          {p.notes}
                        </p>
                      )}
                    </td>

                    {/* Periode & Tanggal */}
                    <td className="py-3.5 px-4 text-slate-600">
                      <p className="font-medium text-slate-800">{p.monthPeriod}</p>
                      <p className="text-[11px] text-slate-500">
                        Jatuh tempo: {formatTanggalIndo(p.dueDate)}
                      </p>
                      {p.paymentDate && (
                        <p className="text-[10px] text-emerald-700 font-medium">
                          Dibayar: {formatTanggalIndo(p.paymentDate)} ({p.paymentMethod?.toUpperCase()})
                        </p>
                      )}
                    </td>

                    {/* Total Tagihan */}
                    <td className="py-3.5 px-4 text-right font-mono">
                      <span className="font-bold text-slate-900 text-xs tabular-nums block">
                        {formatRupiah(p.totalAmount)}
                      </span>
                      {p.penalty > 0 && (
                        <span className="text-[10px] text-red-600 block">
                          Termasuk denda: {formatRupiah(p.penalty)}
                        </span>
                      )}
                    </td>

                    {/* Status */}
                    <td className="py-3.5 px-4 text-center">
                      {p.status === 'paid' ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                          <CheckCircle2 className="w-3 h-3" /> Lunas
                        </span>
                      ) : p.status === 'overdue' ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-red-700 bg-red-50 px-2 py-0.5 rounded-full border border-red-200">
                          <AlertTriangle className="w-3 h-3" /> Terlambat
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full border border-blue-200">
                          <Clock className="w-3 h-3" /> Belum Bayar
                        </span>
                      )}
                    </td>

                    {/* Aksi */}
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {/* Tombol Catat Lunas */}
                        {p.status !== 'paid' && (
                          <button
                            onClick={() => setPaymentToRecord(p)}
                            className="px-2.5 py-1 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg transition-colors"
                            title="Tandai Pembayaran Lunas"
                          >
                            Catat Lunas
                          </button>
                        )}

                        {/* Tombol Kirim WA Pengingat */}
                        {p.status !== 'paid' && (
                          <a
                            href={generateWaReminder(p)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
                            title="Kirim Pesan Tagihan via WhatsApp"
                          >
                            <Send className="w-4 h-4" />
                          </a>
                        )}

                        {/* Tombol Unduh Langsung PDF */}
                        <button
                          type="button"
                          onClick={() => {
                            const currentTenant = tenants.find(
                              (t) => t.id === p.tenantId || t.fullName === p.tenantName
                            );
                            exportInvoiceReceiptPdf({
                              config,
                              payment: p,
                              tenant: currentTenant,
                              generatedBy: 'Manajemen Keuangan Kost Putri Dewi',
                            });
                          }}
                          className="p-1.5 text-emerald-700 hover:bg-emerald-50 rounded-lg transition-colors cursor-pointer"
                          title="Unduh Kwitansi PDF Langsung"
                        >
                          <FileDown className="w-4 h-4" />
                        </button>

                        {/* Tombol Lihat & Cetak Kwitansi */}
                        <button
                          type="button"
                          onClick={() => setSelectedInvoice(p)}
                          className="p-1.5 text-slate-700 hover:bg-slate-100 rounded-lg transition-colors flex items-center gap-1 cursor-pointer"
                          title="Buka Pratinjau & Cetak Kwitansi Resmi"
                        >
                          <Printer className="w-4 h-4" />
                          <span className="hidden sm:inline text-xs font-semibold">Kwitansi</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {filteredPayments.length === 0 && (
          <div className="text-center py-12">
            <FileText className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-semibold text-slate-700">Tidak ada data tagihan yang sesuai</p>
            <p className="text-xs text-slate-500 mt-1">Coba ubah kata kunci atau filter status.</p>
          </div>
        )}
      </div>

      {/* Modal Catat Pembayaran Lunas */}
      {paymentToRecord && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 shadow-2xl border border-slate-100 space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Konfirmasi Pembayaran Lunas
                </h3>
                <p className="text-xs text-slate-500">
                  {paymentToRecord.invoiceNumber} · {paymentToRecord.tenantName} (Kamar {paymentToRecord.roomNumber})
                </p>
              </div>
              <button
                onClick={() => setPaymentToRecord(null)}
                className="p-1 text-slate-400 hover:text-slate-700 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleRecordPaymentSubmit} className="space-y-3.5 text-xs">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <span className="text-slate-500 block text-[11px]">Total Nominal Diterima:</span>
                <p className="text-xl font-bold font-mono text-emerald-700">
                  {formatRupiah(paymentToRecord.totalAmount)}
                </p>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  Metode Pembayaran
                </label>
                <select
                  value={selectedMethod}
                  onChange={(e) => setSelectedMethod(e.target.value as PaymentMethod)}
                  className="w-full p-2.5 rounded-lg border border-slate-300 bg-white"
                >
                  <option value="transfer">Transfer Bank (BCA / Mandiri / BNI)</option>
                  <option value="qris">QRIS Standar Indonesia</option>
                  <option value="cash">Tunai / Titip Pengelola</option>
                  <option value="va">Virtual Account</option>
                </select>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  Catatan Pembayaran (Opsional)
                </label>
                <input
                  type="text"
                  placeholder="Contoh: Diterima via m-BCA ref 81928..."
                  value={paymentNotes}
                  onChange={(e) => setPaymentNotes(e.target.value)}
                  className="w-full p-2.5 rounded-lg border border-slate-300 bg-white"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setPaymentToRecord(null)}
                  className="px-3.5 py-2 font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className={`px-4 py-2 font-semibold text-white rounded-lg ${theme.accentBg} ${theme.accentHover} shadow-xs flex items-center gap-1.5`}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Simpan Status Lunas</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Invoice Modal */}
      {selectedInvoice && (
        <InvoiceModal
          payment={selectedInvoice}
          onClose={() => setSelectedInvoice(null)}
        />
      )}

      {/* QRIS Kost Manager & Display Modal */}
      <AdminQrisManagerModal
        isOpen={showQrisManager}
        onClose={() => setShowQrisManager(false)}
      />

      {/* Modal Buat Tagihan Baru */}
      {isCreateInvoiceOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 sm:p-6 shadow-2xl border border-slate-200 space-y-4 my-8">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                  <CreditCard className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Buat Tagihan Baru
                  </h3>
                  <p className="text-xs text-slate-500">
                    Terbitkan invoice sewa bulanan atau tagihan tambahan penghuni
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsCreateInvoiceOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {invoiceError && (
              <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{invoiceError}</span>
              </div>
            )}

            {invoiceSuccess && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold rounded-xl flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                <span>{invoiceSuccess}</span>
              </div>
            )}

            <form onSubmit={handleCreateInvoiceSubmit} className="space-y-3.5">
              {/* Pilih Penghuni */}
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Pilih Penghuni Kost <span className="text-red-500">*</span>
                </label>
                {activeTenants.length === 0 ? (
                  <p className="text-xs text-slate-400">Belum ada penghuni aktif.</p>
                ) : (
                  <select
                    value={invoiceTenantId}
                    onChange={(e) => handleSelectTenantForInvoice(e.target.value)}
                    required
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    {activeTenants.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.fullName} (Kamar {t.roomNumber}) — {formatRupiah(t.monthlyRate)}/bln
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {/* Periode & Jatuh Tempo */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    Periode Bulan <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={invoiceMonthPeriod}
                    onChange={(e) => setInvoiceMonthPeriod(e.target.value)}
                    placeholder="Contoh: Oktober 2026"
                    required
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    Jatuh Tempo <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="date"
                    value={invoiceDueDate}
                    onChange={(e) => setInvoiceDueDate(e.target.value)}
                    required
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-mono"
                  />
                </div>
              </div>

              {/* Jumlah Pokok Sewa */}
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Jumlah Pokok (Rp) <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  value={invoiceAmount}
                  onChange={(e) => setInvoiceAmount(parseInt(e.target.value, 10) || 0)}
                  required
                  min={1}
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-mono"
                />
              </div>

              {/* Denda & Diskon */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    Denda Terlambat (Rp)
                  </label>
                  <input
                    type="number"
                    value={invoicePenalty}
                    onChange={(e) => setInvoicePenalty(parseInt(e.target.value, 10) || 0)}
                    min={0}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-mono"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    Potongan / Diskon (Rp)
                  </label>
                  <input
                    type="number"
                    value={invoiceDiscount}
                    onChange={(e) => setInvoiceDiscount(parseInt(e.target.value, 10) || 0)}
                    min={0}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-mono"
                  />
                </div>
              </div>

              {/* Total Summary */}
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-700">Total Tagihan:</span>
                <span className="font-bold font-mono text-base text-emerald-700">
                  {formatRupiah(Math.max(0, invoiceAmount + invoicePenalty - invoiceDiscount))}
                </span>
              </div>

              {/* Catatan */}
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Catatan / Keterangan Tagihan
                </label>
                <input
                  type="text"
                  value={invoiceNotes}
                  onChange={(e) => setInvoiceNotes(e.target.value)}
                  placeholder="Misal: Sewa bulanan, atau biaya tambahan listrik AC"
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsCreateInvoiceOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={activeTenants.length === 0}
                  className="px-5 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-xs transition-all active:scale-95 cursor-pointer disabled:opacity-50"
                >
                  Terbitkan Tagihan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
