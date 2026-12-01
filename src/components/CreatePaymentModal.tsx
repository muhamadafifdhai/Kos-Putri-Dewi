import React, { useState } from 'react';
import { useKost } from '../context/KostContext';
import { formatRupiah } from '../utils/security';
import {
  X,
  CreditCard,
  Calendar,
  Layers,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  DollarSign,
  Plus,
  Users,
} from 'lucide-react';

interface CreatePaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export const CreatePaymentModal: React.FC<CreatePaymentModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const { tenants, rooms, payments, createManualPayment, generateMonthlyInvoices } = useKost();

  const [activeTab, setActiveTab] = useState<'batch' | 'single'>('batch');

  // Batch states
  const [batchMonth, setBatchMonth] = useState('Oktober 2026');
  const [batchResult, setBatchResult] = useState<{ created: number; skipped: number } | null>(null);

  // Single states
  const activeTenants = tenants.filter((t) => t.isActive);
  const [selectedTenantId, setSelectedTenantId] = useState<string>(activeTenants[0]?.id || '');
  const [singleMonth, setSingleMonth] = useState('Oktober 2026');
  const [baseAmount, setBaseAmount] = useState<number>(1000000);
  const [addonAmount, setAddonAmount] = useState<number>(0);
  const [addonNotes, setAddonNotes] = useState('');
  const [dueDate, setDueDate] = useState('2026-10-05');
  const [singleNotes, setSingleNotes] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  // Selected tenant data
  const selectedTenant = tenants.find((t) => t.id === selectedTenantId);

  // When tenant changes, update default base amount
  const handleTenantChange = (tenantId: string) => {
    setSelectedTenantId(tenantId);
    const t = tenants.find((item) => item.id === tenantId);
    if (t) {
      setBaseAmount(t.monthlyRate);
      const dueDayFormatted = String(t.dueDay || 5).padStart(2, '0');
      setDueDate(`2026-10-${dueDayFormatted}`);
    }
  };

  const handleGenerateBatch = () => {
    setErrorMessage(null);
    const res = generateMonthlyInvoices(batchMonth);
    setBatchResult(res);
    onSuccess?.();
  };

  const handleCreateSingle = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!selectedTenant) {
      setErrorMessage('Pilih penghuni terlebih dahulu.');
      return;
    }

    const total = Number(baseAmount) + Number(addonAmount);
    if (total <= 0) {
      setErrorMessage('Nominal tagihan harus lebih dari Rp 0.');
      return;
    }

    const fullNotes = [
      singleNotes.trim(),
      addonAmount > 0 && addonNotes ? `Tambahan: ${addonNotes} (${formatRupiah(addonAmount)})` : '',
    ]
      .filter(Boolean)
      .join(' · ');

    createManualPayment({
      tenantId: selectedTenant.id,
      tenantName: selectedTenant.fullName,
      roomId: selectedTenant.roomId,
      roomNumber: selectedTenant.roomNumber,
      monthPeriod: singleMonth,
      dueDate,
      amount: total,
      penalty: 0,
      discount: 0,
      totalAmount: total,
      status: 'pending',
      notes: fullNotes || `Tagihan sewa ${singleMonth} - Kamar ${selectedTenant.roomNumber}`,
    });

    onSuccess?.();
    onClose();
  };

  // Calculate unbilled count for batch preview
  const unbilledCount = activeTenants.filter(
    (t) => !payments.some((p) => p.tenantId === t.id && p.monthPeriod.toLowerCase() === batchMonth.toLowerCase())
  ).length;

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-xl w-full p-6 space-y-5 shadow-2xl border border-slate-200 animate-in fade-in-50">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold">
              <CreditCard className="w-5 h-5 text-emerald-600" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Penerbitan Tagihan Sewa Baru
              </h2>
              <p className="text-xs text-slate-500">
                Buat invoice sewa bulanan otomatis secara massal atau perorangan
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Selector */}
        <div className="flex items-center p-1 bg-slate-100 rounded-xl text-xs font-semibold">
          <button
            type="button"
            onClick={() => setActiveTab('batch')}
            className={`flex-1 py-2 rounded-lg transition-all flex items-center justify-center gap-1.5 ${
              activeTab === 'batch'
                ? 'bg-white text-slate-900 shadow-xs font-bold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Users className="w-4 h-4 text-emerald-600" />
            <span>Generate Massal (Batch Otomatis)</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('single')}
            className={`flex-1 py-2 rounded-lg transition-all flex items-center justify-center gap-1.5 ${
              activeTab === 'single'
                ? 'bg-white text-slate-900 shadow-xs font-bold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Plus className="w-4 h-4 text-emerald-600" />
            <span>Tagihan Satuan / Add-on</span>
          </button>
        </div>

        {errorMessage && (
          <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Tab 1: Batch Invoicing */}
        {activeTab === 'batch' && (
          <div className="space-y-4">
            <div className="p-4 bg-emerald-50/70 border border-emerald-200/80 rounded-xl space-y-2">
              <span className="text-xs font-bold text-emerald-950 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-emerald-600" />
                Penerbitan Invoice Rutin Bulanan
              </span>
              <p className="text-xs text-emerald-900 leading-relaxed">
                Sistem akan membuat tagihan sewa otomatis untuk semua penghuni aktif Kost Putri Dewi sesuai tarif kamar dan tanggal jatuh tempo masing-masing.
              </p>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">
                Pilih Periode Bulan Tagihan
              </label>
              <select
                value={batchMonth}
                onChange={(e) => {
                  setBatchMonth(e.target.value);
                  setBatchResult(null);
                }}
                className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600 bg-white text-slate-900 font-semibold"
              >
                <option value="Oktober 2026">Oktober 2026</option>
                <option value="November 2026">November 2026</option>
                <option value="Desember 2026">Desember 2026</option>
                <option value="Januari 2027">Januari 2027</option>
                <option value="September 2026">September 2026</option>
              </select>
            </div>

            {/* Status Preview */}
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between text-xs">
              <span className="text-slate-600">Penghuni aktif yang belum ditagih:</span>
              <span className="font-bold text-slate-900 font-mono">
                {unbilledCount} dari {activeTenants.length} penghuni
              </span>
            </div>

            {batchResult && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>
                  Berhasil membuat <b>{batchResult.created} tagihan baru</b> untuk {batchMonth} ({batchResult.skipped} penghuni sudah memiliki tagihan).
                </span>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                Tutup
              </button>
              <button
                type="button"
                onClick={handleGenerateBatch}
                className="px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 active:scale-[0.99] shadow-md flex items-center gap-1.5 transition-all cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>Terbitkan Tagihan {batchMonth} ({unbilledCount})</span>
              </button>
            </div>
          </div>
        )}

        {/* Tab 2: Single Invoicing */}
        {activeTab === 'single' && (
          <form onSubmit={handleCreateSingle} className="space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Pilih Penghuni Kost *
                </label>
                <select
                  value={selectedTenantId}
                  onChange={(e) => handleTenantChange(e.target.value)}
                  required
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600 bg-white text-slate-900"
                >
                  {activeTenants.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.fullName} · Kmr {t.roomNumber} ({formatRupiah(t.monthlyRate)})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Periode Bulan Tagihan *
                </label>
                <input
                  type="text"
                  value={singleMonth}
                  onChange={(e) => setSingleMonth(e.target.value)}
                  placeholder="Contoh: Oktober 2026"
                  required
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600 bg-white text-slate-900 font-medium"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Tarif Sewa Kamar Dasar (Rp) *
                </label>
                <input
                  type="number"
                  value={baseAmount}
                  onChange={(e) => setBaseAmount(Number(e.target.value))}
                  required
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600 bg-white font-mono font-bold text-slate-900"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Tanggal Batas Jatuh Tempo *
                </label>
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  required
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600 bg-white font-mono text-slate-900"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Biaya Tambahan / Add-on (Rp)
                </label>
                <input
                  type="number"
                  value={addonAmount}
                  onChange={(e) => setAddonAmount(Number(e.target.value))}
                  placeholder="0"
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600 bg-white font-mono text-slate-900"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Keterangan Biaya Tambahan
                </label>
                <input
                  type="text"
                  value={addonNotes}
                  onChange={(e) => setAddonNotes(e.target.value)}
                  placeholder="Contoh: Dispenser + Setrika"
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600 bg-white text-slate-900"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">
                Catatan Tagihan
              </label>
              <input
                type="text"
                value={singleNotes}
                onChange={(e) => setSingleNotes(e.target.value)}
                placeholder="Catatan pada invoice / kwitansi"
                className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600 bg-white text-slate-900"
              />
            </div>

            {/* Total Ringkasan */}
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-700">Total Nominal Tagihan:</span>
              <span className="text-base font-bold text-emerald-700 font-mono">
                {formatRupiah(Number(baseAmount) + Number(addonAmount))}
              </span>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 active:scale-[0.99] shadow-md flex items-center gap-1.5 transition-all cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>Terbitkan Tagihan Ini</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
