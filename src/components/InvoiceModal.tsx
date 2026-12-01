import React, { useState } from 'react';
import { Payment, Tenant, Room } from '../types/kost';
import { useKost } from '../context/KostContext';
import { formatRupiah, formatTanggalIndo, angkaTerbilang } from '../utils/security';
import { exportInvoiceReceiptPdf } from '../utils/pdfGenerator';
import {
  X,
  Printer,
  Building2,
  CheckCircle2,
  QrCode,
  ShieldCheck,
  Download,
  Share2,
  FileCheck,
  Check,
  Heart,
  FileText,
} from 'lucide-react';
import { DynamicLogo } from './DynamicLogo';

interface InvoiceModalProps {
  payment: Payment | null;
  onClose: () => void;
}

export const InvoiceModal: React.FC<InvoiceModalProps> = ({ payment, onClose }) => {
  const { config, tenants, rooms } = useKost();
  const [downloadSuccess, setDownloadSuccess] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [showQrisPreview, setShowQrisPreview] = useState(false);

  if (!payment) return null;

  const currentTenant: Tenant | undefined = tenants.find(
    (t) => t.id === payment.tenantId || t.fullName === payment.tenantName
  );
  const currentRoom: Room | undefined = rooms.find(
    (r) => r.id === payment.roomId || r.number === payment.roomNumber
  );

  const isPaid = payment.status === 'paid';

  // Direct PDF Download Handler
  const handleDownloadPdf = () => {
    try {
      exportInvoiceReceiptPdf({
        config,
        payment,
        tenant: currentTenant,
        room: currentRoom,
        generatedBy: 'Sistem Billing Kost Putri Dewi',
      });
      setDownloadSuccess(true);
      setTimeout(() => setDownloadSuccess(false), 3000);
    } catch (err) {
      console.error('Gagal generate PDF:', err);
      // Fallback to window.print if pdf generation fails
      window.print();
    }
  };

  // Browser Print Handler with PDF Fallback
  const handlePrint = () => {
    try {
      window.print();
    } catch {
      handleDownloadPdf();
    }
  };

  // Share receipt via WhatsApp
  const handleShareWhatsApp = () => {
    const phone = currentTenant?.phone || '';
    const cleanPhone = phone.replace(/[^0-9]/g, '');
    const intlPhone = cleanPhone.startsWith('0') ? '62' + cleanPhone.slice(1) : cleanPhone;

    const message = `Halo Mbak ${payment.tenantName},%0A%0ABerikut informasi ${isPaid ? 'KWITANSI PEMBAYARAN LUNAS' : 'INVOICE TAGIHAN SEWA'} dari *${config.name}*:%0A- No. Invoice: *${payment.invoiceNumber}*%0A- Kamar: *${payment.roomNumber}*%0A- Periode: *${payment.monthPeriod}*%0A- Total: *${formatRupiah(payment.totalAmount)}*%0A- Status: *${isPaid ? 'LUNAS (PAID)' : 'MENUNGGU PEMBAYARAN'}*%0A%0A*Rekening Pembayaran:*%0A${config.bankAccount.bankName}: ${config.bankAccount.accountNumber}%0Aa.n ${config.bankAccount.accountHolder}%0A%0ATerima kasih.%0A*${config.name}*`;

    const url = intlPhone ? `https://wa.me/${intlPhone}?text=${message}` : `https://wa.me/?text=${message}`;
    window.open(url, '_blank');
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 printable-modal-overlay">
      <div className="w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden my-4 printable-modal-card">
        {/* Modal Action Bar (Hidden on Print) */}
        <div className="no-print p-4 bg-slate-900 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold tracking-tight text-white flex items-center gap-1.5">
              <FileCheck className="w-4 h-4 text-emerald-400" />
              <span>{isPaid ? 'Kwitansi Resmi Lunas' : 'Invoice Tagihan Sewa'}</span>
            </span>
            <span
              className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full ${
                isPaid ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
              }`}
            >
              {isPaid ? 'LUNAS / VERIFIED' : 'PENDING'}
            </span>
          </div>

          <div className="flex items-center flex-wrap gap-2">
            {/* Download PDF button (Primary) */}
            <button
              type="button"
              onClick={handleDownloadPdf}
              className="px-3.5 py-1.5 text-xs font-bold text-slate-900 bg-emerald-400 hover:bg-emerald-300 active:scale-[0.98] rounded-xl transition-all flex items-center gap-1.5 shadow-sm cursor-pointer"
              title="Unduh file PDF resmi lengkap dengan kop surat dan stempel digital"
            >
              {downloadSuccess ? (
                <>
                  <Check className="w-3.5 h-3.5 text-slate-900" />
                  <span>Berhasil Diunduh!</span>
                </>
              ) : (
                <>
                  <Download className="w-3.5 h-3.5 text-slate-900" />
                  <span>Unduh Kwitansi PDF</span>
                </>
              )}
            </button>

            {/* Print button */}
            <button
              type="button"
              onClick={handlePrint}
              className="px-3 py-1.5 text-xs font-semibold text-slate-200 hover:text-white bg-white/10 hover:bg-white/20 rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer"
              title="Cetak langsung menggunakan printer atau browser"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Cetak</span>
            </button>

            {/* Share WhatsApp */}
            <button
              type="button"
              onClick={handleShareWhatsApp}
              className="p-1.5 text-emerald-400 hover:text-emerald-300 bg-emerald-500/10 hover:bg-emerald-500/20 rounded-xl transition-colors cursor-pointer"
              title="Kirim bukti kwitansi ke WhatsApp penghuni"
            >
              <Share2 className="w-4 h-4" />
            </button>

            {/* Close button */}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white rounded-xl hover:bg-white/10 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Receipt Body */}
        <div className="p-6 sm:p-8 space-y-5 text-slate-900 bg-white" id="invoice-print-area">
          {/* Header Brand & Kop Surat */}
          <div className="flex items-start justify-between border-b-2 border-slate-900 pb-5">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <DynamicLogo size="sm" />
                <div>
                  <h1 className="text-lg font-bold tracking-tight text-slate-900 uppercase">
                    {config.name}
                  </h1>
                  <p className="text-[11px] font-semibold text-pink-700 flex items-center gap-1">
                    <Heart className="w-2.5 h-2.5 fill-pink-500 text-pink-500" />
                    <span>Hunian Nyaman, Bersih & Strategis Khusus Putri</span>
                  </p>
                </div>
              </div>
              <p className="text-xs text-slate-600 max-w-sm leading-relaxed mt-1">
                {config.address}
              </p>
              <p className="text-xs text-slate-500 font-mono mt-0.5">
                Kontak Hotline / WhatsApp: <strong className="text-slate-700">{config.phone}</strong>
              </p>
            </div>

            <div className="text-right">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">
                {isPaid ? 'KWITANSI RESMI' : 'INVOICE SEWA'}
              </span>
              <p className="text-sm font-mono font-bold text-slate-900 mt-1">
                {payment.invoiceNumber}
              </p>
              <span
                className={`inline-block mt-1.5 px-3 py-0.5 rounded-full text-[11px] font-bold ${
                  isPaid
                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                    : payment.status === 'overdue'
                    ? 'bg-red-100 text-red-800 border border-red-300'
                    : 'bg-amber-100 text-amber-800 border border-amber-300'
                }`}
              >
                {isPaid ? 'LUNAS (PAID)' : payment.status === 'overdue' ? 'TERLAMBAT' : 'BELUM LUNAS'}
              </span>
            </div>
          </div>

          {/* Invoice Meta Grid */}
          <div className="grid grid-cols-2 gap-4 text-xs bg-slate-50 p-4 rounded-2xl border border-slate-100">
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
                {isPaid ? 'Diterima Dari (Penghuni):' : 'Ditagihkan Kepada:'}
              </span>
              <p className="font-bold text-slate-900 text-sm">{payment.tenantName}</p>
              <p className="text-slate-600 font-medium mt-0.5">
                Kamar {payment.roomNumber} {currentRoom ? `(Lantai ${currentRoom.floor} · Tipe ${currentRoom.type})` : ''}
              </p>
              {currentTenant && (
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {currentTenant.occupation} · {currentTenant.institution || '-'}
                </p>
              )}
            </div>

            <div className="text-right">
              <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
                Rincian Periode & Pembayaran:
              </span>
              <p className="font-semibold text-slate-800">
                Periode Sewa: <span className="font-bold">{payment.monthPeriod}</span>
              </p>
              <p className="text-slate-500 text-[11px] mt-0.5">
                Jatuh Tempo: {formatTanggalIndo(payment.dueDate)}
              </p>
              {payment.paymentDate ? (
                <p className="text-emerald-700 font-bold text-[11px] mt-0.5">
                  Tanggal Lunas: {formatTanggalIndo(payment.paymentDate)}
                </p>
              ) : (
                <p className="text-amber-700 font-medium text-[11px] mt-0.5">
                  Status: Menunggu Pembayaran
                </p>
              )}
              <p className="text-slate-500 text-[10px] mt-0.5 uppercase">
                Metode: {payment.paymentMethod || 'TRANSFER BANK'}
              </p>
            </div>
          </div>

          {/* Billing Line Item Table */}
          <div className="border border-slate-200 rounded-xl overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-900 text-white font-semibold">
                <tr>
                  <th className="py-2.5 px-4">Deskripsi Layanan & Fasilitas</th>
                  <th className="py-2.5 px-4 text-center">Durasi</th>
                  <th className="py-2.5 px-4 text-right">Jumlah</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono">
                <tr>
                  <td className="py-3 px-4 font-sans">
                    <p className="font-bold text-slate-900">
                      Sewa Kamar {payment.roomNumber} - Periode {payment.monthPeriod}
                    </p>
                    <p className="text-[11px] text-slate-500 font-normal mt-0.5">
                      Fasilitas kamar, listrik standar, air bersih, WiFi kecepatan tinggi & kebersihan lingkungan
                    </p>
                  </td>
                  <td className="py-3 px-4 text-center text-slate-600 font-sans">1 Bulan</td>
                  <td className="py-3 px-4 text-right font-bold text-slate-900">
                    {formatRupiah(payment.amount)}
                  </td>
                </tr>

                {payment.penalty > 0 && (
                  <tr className="bg-red-50/50">
                    <td className="py-2 px-4 font-sans text-red-700">
                      <p className="font-semibold">Denda Keterlambatan Sewa</p>
                      <p className="text-[10px] text-red-500">Keterlambatan melewati batas tanggal jatuh tempo</p>
                    </td>
                    <td className="py-2 px-4 text-center text-slate-400 font-sans">-</td>
                    <td className="py-2 px-4 text-right font-bold text-red-600">
                      +{formatRupiah(payment.penalty)}
                    </td>
                  </tr>
                )}

                {payment.discount > 0 && (
                  <tr className="bg-emerald-50/50">
                    <td className="py-2 px-4 font-sans text-emerald-800">
                      <p className="font-semibold">Potongan Diskon Khusus</p>
                    </td>
                    <td className="py-2 px-4 text-center text-slate-400 font-sans">-</td>
                    <td className="py-2 px-4 text-right font-bold text-emerald-700">
                      -{formatRupiah(payment.discount)}
                    </td>
                  </tr>
                )}
              </tbody>
              <tfoot className="bg-slate-50 border-t-2 border-slate-200">
                <tr>
                  <td colSpan={2} className="py-3.5 px-4 text-right font-bold text-slate-900 font-sans text-xs">
                    TOTAL JUMLAH PEMBAYARAN:
                  </td>
                  <td className="py-3.5 px-4 text-right font-bold text-lg text-emerald-700 font-mono">
                    {formatRupiah(payment.totalAmount)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          {/* Terbilang Box */}
          <div className="p-3 bg-emerald-50/70 border border-emerald-200 rounded-xl text-xs flex items-center justify-between gap-2">
            <span className="font-semibold text-emerald-900 shrink-0">Terbilang:</span>
            <span className="font-bold italic text-emerald-800 text-right">
              # {angkaTerbilang(payment.totalAmount)} #
            </span>
          </div>

          {/* Payment Method & Bank Details */}
          <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 text-xs flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-400 block mb-0.5">
                Rekening Pembayaran Resmi Kost
              </span>
              <p className="font-bold text-slate-900">
                {config.bankAccount.bankName} - {config.bankAccount.accountNumber}
              </p>
              <p className="text-[11px] text-slate-600">
                Atas Nama: <strong className="text-slate-800">{config.bankAccount.accountHolder}</strong>
              </p>
            </div>

            <div className="flex items-center gap-3">
              <div
                className="relative group cursor-pointer"
                onClick={() => setShowQrisPreview(true)}
                title="Klik untuk memperbesar QRIS Pembayaran"
              >
                <div className="w-14 h-14 bg-white p-1 rounded-xl border border-rose-200 flex items-center justify-center shrink-0 overflow-hidden shadow-xs hover:border-rose-400 transition-colors">
                  <img
                    src={config.qrisImageUrl || '/qris.svg'}
                    alt="QRIS Pembayaran Kost"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain rounded-lg"
                  />
                </div>
                <span className="absolute -bottom-1 -right-1 bg-rose-600 text-white text-[8px] font-bold px-1 rounded-sm shadow-xs">
                  QRIS
                </span>
              </div>
              <div className="text-left text-[10px] text-slate-500 font-mono">
                <p className="font-bold text-slate-800">QRIS STANDAR RESMI</p>
                <p>NMID: {config.qrisNmid || 'ID1026486772746'}</p>
                <button
                  type="button"
                  onClick={() => setShowQrisPreview(true)}
                  className="text-rose-600 font-bold hover:underline"
                >
                  Lihat / Scan QRIS &rarr;
                </button>
              </div>
            </div>
          </div>

          {/* Signature / Validation Footer */}
          <div className="pt-4 border-t border-slate-200 flex items-end justify-between text-xs text-slate-500">
            <div>
              <p className="text-[11px] italic text-slate-600">
                * Dokumen kwitansi & invoice digital ini sah dan diterbitkan secara resmi oleh manajemen {config.name}.
              </p>
              <p className="text-[10px] font-mono text-slate-400 mt-1">
                PostgreSQL NeonDB Port 5432 · Enkripsi AES-256-GCM
              </p>
            </div>

            <div className="text-center font-sans">
              <p className="text-[11px] text-slate-500 mb-1">Jakarta, {formatTanggalIndo(new Date().toISOString().slice(0, 10))}</p>
              <p className="text-[11px] text-slate-400 mb-6">Pengelola Kost,</p>
              <p className="font-bold text-slate-900 border-b border-slate-400 pb-0.5">
                {config.bankAccount.accountHolder.split('(')[0]}
              </p>
              <p className="text-[10px] text-slate-500 mt-0.5">{config.name}</p>
            </div>
          </div>
        </div>
      </div>

      {/* QRIS Popup Modal */}
      {showQrisPreview && (
        <div
          className="fixed inset-0 z-60 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowQrisPreview(false)}
        >
          <div
            className="bg-white rounded-3xl max-w-sm w-full p-6 text-center space-y-4 shadow-2xl relative animate-in fade-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setShowQrisPreview(false)}
              className="absolute top-4 right-4 p-2 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div>
              <span className="text-[10px] font-bold tracking-wider uppercase text-rose-600 bg-rose-50 px-2.5 py-0.5 rounded-full border border-rose-200">
                QRIS Pembayaran Tagihan Sewa
              </span>
              <h3 className="text-base font-bold text-slate-900 mt-1">{config.name}</h3>
              <p className="text-xs text-slate-500 font-mono">Invoice: {payment.invoiceNumber}</p>
              <p className="text-sm font-bold text-emerald-700 font-mono mt-1">
                {formatRupiah(payment.totalAmount)}
              </p>
            </div>

            <div className="bg-white p-3 rounded-2xl border-2 border-slate-200 shadow-inner">
              <img
                src={config.qrisImageUrl || '/qris.svg'}
                alt="QRIS Pembayaran Resmi Kost"
                referrerPolicy="no-referrer"
                className="w-full h-auto object-contain rounded-xl"
              />
            </div>

            <div className="flex gap-2">
              <a
                href={config.qrisImageUrl || '/qris.svg'}
                download={`QRIS-${payment.invoiceNumber}.png`}
                className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs transition-colors cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Unduh QRIS</span>
              </a>
              <button
                type="button"
                onClick={() => setShowQrisPreview(false)}
                className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
