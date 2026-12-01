import React, { useState, useMemo } from 'react';
import { useKost } from '../context/KostContext';
import { THEME_PRESETS } from '../utils/themeStyles';
import { formatRupiah } from '../utils/security';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ComposedChart,
  Line,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import {
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
  DollarSign,
  BarChart3,
  Calendar,
  Layers,
  ArrowUpRight,
  ShieldAlert,
  Wrench,
  Megaphone,
  Package,
  Sparkles,
  PieChart as PieIcon,
  Building2,
  FileText,
  Clock,
  Send,
  HelpCircle,
} from 'lucide-react';

interface OwnerExecutiveDashboardProps {
  onGoToAnnouncements: () => void;
}

export const OwnerExecutiveDashboard: React.FC<OwnerExecutiveDashboardProps> = ({
  onGoToAnnouncements,
}) => {
  const { payments, inventory, rooms, announcements, themeTemplate, config } = useKost();
  const theme = THEME_PRESETS[themeTemplate];

  const [paymentChartType, setPaymentChartType] = useState<'bar' | 'composed'>('composed');
  const [selectedDamageCategory, setSelectedDamageCategory] = useState<string>('all');

  // --- 1. KALKULASI DATA PEMBAYARAN (FINANSIAL) ---
  const financialSummary = useMemo(() => {
    // Current month: September 2026
    const currentMonth = 'September 2026';
    const septPayments = payments.filter((p) => p.monthPeriod === currentMonth);

    const totalIncomeSept = septPayments
      .filter((p) => p.status === 'paid')
      .reduce((sum, p) => sum + p.totalAmount, 0);

    const totalOverdueSept = septPayments
      .filter((p) => p.status === 'overdue' || p.status === 'pending')
      .reduce((sum, p) => sum + p.totalAmount, 0);

    const totalBilledSept = totalIncomeSept + totalOverdueSept;
    const collectionRate = totalBilledSept > 0 ? (totalIncomeSept / totalBilledSept) * 100 : 0;

    // Breakdown per Metode Bayar
    const methodBreakdown = septPayments.reduce(
      (acc, p) => {
        if (p.status === 'paid') {
          const m = p.paymentMethod || 'transfer';
          acc[m] = (acc[m] || 0) + p.totalAmount;
        }
        return acc;
      },
      { transfer: 0, qris: 0, cash: 0, va: 0 } as Record<string, number>
    );

    // Multi-month trend for Charts (Mei, Juni, Juli, Agustus, September, Oktober)
    const monthsOrder = [
      'Mei 2026',
      'Juni 2026',
      'Juli 2026',
      'Agustus 2026',
      'September 2026',
      'Oktober 2026',
    ];

    const monthlyTrends = monthsOrder.map((m) => {
      const monthPays = payments.filter((p) => p.monthPeriod === m);
      const paid = monthPays
        .filter((p) => p.status === 'paid')
        .reduce((sum, p) => sum + p.totalAmount, 0);
      const overdue = monthPays
        .filter((p) => p.status === 'overdue' || p.status === 'pending')
        .reduce((sum, p) => sum + p.totalAmount, 0);
      const total = paid + overdue;
      const rate = total > 0 ? Math.round((paid / total) * 100) : 0;

      return {
        month: m.replace(' 2026', ''),
        fullMonth: m,
        PendapatanLunas: paid,
        Tunggakan: overdue,
        TotalTertagih: total,
        TingkatPenagihan: rate,
      };
    });

    // Per Lantai (Lt 1: Rp 1.000.000 vs Lt 2: Rp 1.500.000)
    const floor1Income = septPayments
      .filter((p) => p.status === 'paid' && p.roomNumber.startsWith('1'))
      .reduce((sum, p) => sum + p.totalAmount, 0);

    const floor2Income = septPayments
      .filter((p) => p.status === 'paid' && p.roomNumber.startsWith('2'))
      .reduce((sum, p) => sum + p.totalAmount, 0);

    return {
      totalIncomeSept,
      totalOverdueSept,
      totalBilledSept,
      collectionRate,
      methodBreakdown,
      monthlyTrends,
      floor1Income,
      floor2Income,
    };
  }, [payments]);

  // --- 2. KALKULASI DATA KERUSAKAN & STATUS INVENTARIS ---
  const inventorySummary = useMemo(() => {
    const totalItems = inventory.length;
    const goodItems = inventory.filter((i) => i.condition === 'good');
    const fairItems = inventory.filter((i) => i.condition === 'fair');
    const damagedItems = inventory.filter((i) => i.condition === 'damaged');
    const replacedItems = inventory.filter((i) => i.condition === 'replaced');

    // Estimasi biaya perbaikan / pergantian aset yang rusak & perlu perbaikan
    const totalRepairEstimate = [...fairItems, ...damagedItems].reduce((sum, i) => {
      const lastCost =
        i.maintenanceHistory && i.maintenanceHistory.length > 0
          ? i.maintenanceHistory[i.maintenanceHistory.length - 1].cost
          : 0;
      return sum + (lastCost > 0 ? lastCost : Math.round(i.estimatedValue * 0.35));
    }, 0);

    // Kategori Breakdown
    const categories: Record<string, { good: number; fair: number; damaged: number; total: number }> = {};
    inventory.forEach((i) => {
      const catKey = i.category || 'other';
      if (!categories[catKey]) {
        categories[catKey] = { good: 0, fair: 0, damaged: 0, total: 0 };
      }
      categories[catKey].total += 1;
      if (i.condition === 'good') categories[catKey].good += 1;
      else if (i.condition === 'fair') categories[catKey].fair += 1;
      else if (i.condition === 'damaged' || i.condition === 'replaced') categories[catKey].damaged += 1;
    });

    const categoryChartData = Object.entries(categories).map(([cat, val]) => {
      const labelMap: Record<string, string> = {
        electronic: 'Elektronik (AC/Kulkas)',
        furniture: 'Perabot (Lemari/Meja)',
        bedding: 'Kasur & Ranjang',
        sanitary: 'Sanitasi Kamar Mandi',
        security: 'Keamanan / Gerbang',
        other: 'Lainnya / Bersama',
      };
      return {
        category: labelMap[cat] || cat,
        Baik: val.good,
        PerluPerbaikan: val.fair,
        Rusak: val.damaged,
        Total: val.total,
      };
    });

    // Kondisi Pie Data
    const conditionPieData = [
      { name: 'Kondisi Baik', value: goodItems.length, color: '#10b981' },
      { name: 'Perlu Servis (Fair)', value: fairItems.length, color: '#f59e0b' },
      { name: 'Rusak (Damaged)', value: damagedItems.length, color: '#ef4444' },
      { name: 'Sudah Diganti', value: replacedItems.length, color: '#6366f1' },
    ].filter((item) => item.value > 0);

    // Filtered damaged list for Owner inspection
    const damagedList = inventory.filter((i) => {
      if (selectedDamageCategory === 'all') {
        return i.condition === 'damaged' || i.condition === 'fair';
      }
      return i.condition === selectedDamageCategory;
    });

    return {
      totalItems,
      goodCount: goodItems.length,
      fairCount: fairItems.length,
      damagedCount: damagedItems.length,
      replacedCount: replacedItems.length,
      totalRepairEstimate,
      categoryChartData,
      conditionPieData,
      damagedList,
    };
  }, [inventory, selectedDamageCategory]);

  return (
    <div className="space-y-8 animate-in fade-in-50 duration-300">
      {/* Executive Welcome Banner Khusus Pemilik Kost (Pak Memed) */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-slate-950 via-slate-900 to-emerald-950 text-white p-6 sm:p-8 shadow-xl border border-white/10">
        <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Portal Eksekutif Pemilik Kost</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Selamat Datang, Pak Memed
            </h1>
            <p className="text-sm text-slate-300 max-w-2xl leading-relaxed">
              Ringkasan eksklusif finansial pendapatan sewa, grafik realisasi kas, serta pengawasan kerusakan inventaris dan aset <span className="font-semibold text-white">{config.name}</span>.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <button
              type="button"
              onClick={onGoToAnnouncements}
              className="py-3 px-5 rounded-2xl bg-emerald-600 hover:bg-emerald-500 active:scale-[0.98] text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-emerald-900/30 transition-all cursor-pointer"
            >
              <Megaphone className="w-4 h-4" />
              <span>Pusat Pengumuman & Broadcast</span>
              <ArrowUpRight className="w-4 h-4 text-emerald-200" />
            </button>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* BAGIAN 1: GRAFIK PEMBAYARAN & ANALISIS FINANSIAL SEWA                      */}
      {/* ========================================================================= */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-200">
          <div>
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <DollarSign className="w-5 h-5 text-emerald-600" />
              Dashboard Grafik Pembayaran & Realisasi Pendapatan Sewa
            </h2>
            <p className="text-xs text-slate-500">
              Laporan berkala penerimaan sewa kamar, tunggakan aktif, dan performa penagihan bulanan.
            </p>
          </div>

          {/* Chart View Toggle */}
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs font-semibold">
            <button
              onClick={() => setPaymentChartType('composed')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                paymentChartType === 'composed'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Grafik Komposisi & Tren
            </button>
            <button
              onClick={() => setPaymentChartType('bar')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                paymentChartType === 'bar'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Batang Lunas vs Tunggakan
            </button>
          </div>
        </div>

        {/* 4 Financial KPI Stat Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Penerimaan September 2026
              </span>
              <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <CheckCircle2 className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-bold font-mono text-emerald-700 mt-2">
              {formatRupiah(financialSummary.totalIncomeSept)}
            </p>
            <p className="text-[11px] text-slate-500 mt-1 flex items-center gap-1">
              <span className="text-emerald-600 font-bold">Lunas Terverifikasi</span> dari penghuni
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Sisa Tunggakan Belum Bayar
              </span>
              <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                <AlertTriangle className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-bold font-mono text-amber-700 mt-2">
              {formatRupiah(financialSummary.totalOverdueSept)}
            </p>
            <p className="text-[11px] text-slate-500 mt-1">
              Tagihan jatuh tempo yang belum disetor ke rekening
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Tingkat Kolektibilitas
              </span>
              <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                <TrendingUp className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-bold font-mono text-blue-700 mt-2">
              {financialSummary.collectionRate.toFixed(1)}%
            </p>
            <div className="w-full bg-slate-100 rounded-full h-1.5 mt-2 overflow-hidden">
              <div
                className="bg-blue-600 h-1.5 rounded-full transition-all duration-500"
                style={{ width: `${financialSummary.collectionRate}%` }}
              />
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Perbandingan Lantai 1 vs 2
              </span>
              <div className="w-8 h-8 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
                <Layers className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-2 space-y-1 text-xs font-mono">
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Lt 1 (Rp 1 jt):</span>
                <span className="font-bold text-slate-800">{formatRupiah(financialSummary.floor1Income)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Lt 2 (Rp 1.5 jt):</span>
                <span className="font-bold text-slate-800">{formatRupiah(financialSummary.floor2Income)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Recharts Container: Payment Trend Chart */}
        <div className="p-5 rounded-3xl bg-white border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <BarChart3 className="w-4 h-4 text-emerald-600" />
                Tren Pendapatan Sewa & Kolektibilitas (Mei - Oktober 2026)
              </h3>
              <p className="text-xs text-slate-500">
                Perbandingan total penerimaan kas lunas versus tunggakan tagihan per bulan.
              </p>
            </div>

            <div className="flex items-center gap-4 text-xs">
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-md bg-emerald-600" />
                <span className="text-slate-600 font-medium">Lunas</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-md bg-amber-500" />
                <span className="text-slate-600 font-medium">Tunggakan</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-0.5 bg-blue-600" />
                <span className="text-slate-600 font-medium">% Penagihan</span>
              </div>
            </div>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              {paymentChartType === 'composed' ? (
                <ComposedChart data={financialSummary.monthlyTrends} margin={{ top: 10, right: 20, left: 10, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                  <XAxis dataKey="month" stroke="#94a3b8" tick={{ fontSize: 11 }} />
                  <YAxis
                    yAxisId="left"
                    stroke="#94a3b8"
                    tick={{ fontSize: 11 }}
                    tickFormatter={(val) => `Rp ${(val / 1000000).toFixed(0)}jt`}
                  />
                  <YAxis
                    yAxisId="right"
                    orientation="right"
                    domain={[0, 100]}
                    stroke="#94a3b8"
                    tick={{ fontSize: 11 }}
                    tickFormatter={(val) => `${val}%`}
                  />
                  <Tooltip
                    formatter={(value: any, name: any) => {
                      if (name === 'TingkatPenagihan') return [`${value}%`, 'Efektivitas Penagihan'];
                      return [formatRupiah(Number(value) || 0), name === 'PendapatanLunas' ? 'Lunas' : 'Tunggakan'];
                    }}
                    contentStyle={{ borderRadius: '1rem', border: '1px solid #e2e8f0', fontSize: '12px' }}
                  />
                  <Bar yAxisId="left" dataKey="PendapatanLunas" fill="#059669" radius={[6, 6, 0, 0]} maxBarSize={45} />
                  <Bar yAxisId="left" dataKey="Tunggakan" fill="#f59e0b" radius={[6, 6, 0, 0]} maxBarSize={45} />
                  <Line yAxisId="right" type="monotone" dataKey="TingkatPenagihan" stroke="#2563eb" strokeWidth={3} dot={{ r: 4 }} />
                </ComposedChart>
              ) : (
                <BarChart data={financialSummary.monthlyTrends} margin={{ top: 10, right: 20, left: 10, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                  <XAxis dataKey="month" stroke="#94a3b8" tick={{ fontSize: 11 }} />
                  <YAxis stroke="#94a3b8" tick={{ fontSize: 11 }} tickFormatter={(val) => `Rp ${(val / 1000000).toFixed(0)}jt`} />
                  <Tooltip
                    formatter={(value: any, name: any) => [
                      formatRupiah(Number(value) || 0),
                      name === 'PendapatanLunas' ? 'Lunas' : 'Tunggakan',
                    ]}
                    contentStyle={{ borderRadius: '1rem', border: '1px solid #e2e8f0', fontSize: '12px' }}
                  />
                  <Bar dataKey="PendapatanLunas" fill="#059669" radius={[6, 6, 0, 0]} maxBarSize={45} />
                  <Bar dataKey="Tunggakan" fill="#f59e0b" radius={[6, 6, 0, 0]} maxBarSize={45} />
                </BarChart>
              )}
            </ResponsiveContainer>
          </div>

          {/* Payment Method Distribution Bar */}
          <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="text-slate-600 font-medium">Distribusi Kanal Masuk September 2026:</div>
            <div className="flex flex-wrap items-center gap-4 font-mono">
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-blue-500" />
                <span className="text-slate-500">Transfer BCA:</span>
                <span className="font-bold text-slate-800">{formatRupiah(financialSummary.methodBreakdown.transfer)}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                <span className="text-slate-500">QRIS Statis/Dinamis:</span>
                <span className="font-bold text-slate-800">{formatRupiah(financialSummary.methodBreakdown.qris)}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                <span className="text-slate-500">Titip Tunai ke Staf:</span>
                <span className="font-bold text-slate-800">{formatRupiah(financialSummary.methodBreakdown.cash)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* BAGIAN 2: GRAFIK KERUSAKAN INVENTARIS & STATUS ASET                       */}
      {/* ========================================================================= */}
      <div className="space-y-4 pt-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-200">
          <div>
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Wrench className="w-5 h-5 text-red-600" />
              Dashboard Grafik Kerusakan Inventaris & Status Aset Kost
            </h2>
            <p className="text-xs text-slate-500">
              Monitoring kondisi fisik fasilitas per kamar & fasilitas bersama untuk estimasi biaya perawatan Pak Memed.
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-500">Pemeriksa Resmi:</span>
            <span className="font-bold text-slate-800 bg-slate-100 px-2.5 py-1 rounded-lg border border-slate-200">
              Pak Memed &amp; Staf Supartono
            </span>
          </div>
        </div>

        {/* 4 Inventory Damage KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Total Aset Terdaftar
              </span>
              <div className="w-8 h-8 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center">
                <Package className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-bold font-mono text-slate-900 mt-2">
              {inventorySummary.totalItems} Unit
            </p>
            <p className="text-[11px] text-slate-500 mt-1">
              Tersebar di 10 Kamar + Area Bersama
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Kondisi Baik & Prima
              </span>
              <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <CheckCircle2 className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-bold font-mono text-emerald-700 mt-2">
              {inventorySummary.goodCount} Unit
            </p>
            <p className="text-[11px] text-emerald-600 font-semibold mt-1">
              {((inventorySummary.goodCount / inventorySummary.totalItems) * 100).toFixed(1)}% Fasilitas Berfungsi Normal
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Perlu Servis &amp; Rusak
              </span>
              <div className="w-8 h-8 rounded-xl bg-red-50 text-red-600 flex items-center justify-center">
                <AlertTriangle className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-bold font-mono text-red-700 mt-2">
              {inventorySummary.fairCount + inventorySummary.damagedCount} Unit
            </p>
            <p className="text-[11px] text-red-600 font-semibold mt-1">
              {inventorySummary.damagedCount} Rusak Berat · {inventorySummary.fairCount} Butuh Servis Rutin
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Estimasi Biaya Perbaikan
              </span>
              <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                <DollarSign className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-bold font-mono text-amber-700 mt-2">
              {formatRupiah(inventorySummary.totalRepairEstimate)}
            </p>
            <p className="text-[11px] text-slate-500 mt-1">
              Alokasi biaya servis AC & perbaikan perabot
            </p>
          </div>
        </div>

        {/* 2 Charts Grid: Category Damage Breakdown & Condition Donut */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Chart A: Kerusakan per Kategori (2 Cols) */}
          <div className="lg:col-span-2 p-5 rounded-3xl bg-white border border-slate-200/80 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                  <BarChart3 className="w-4 h-4 text-red-600" />
                  Grafik Kondisi & Kerusakan per Kategori Fasilitas
                </h3>
                <p className="text-xs text-slate-500">
                  Perbandingan aset kondisi Baik vs Butuh Servis vs Rusak pada setiap kelompok barang.
                </p>
              </div>

              <div className="flex items-center gap-3 text-xs">
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-sm bg-emerald-600" />
                  <span className="text-slate-600">Baik</span>
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-sm bg-amber-500" />
                  <span className="text-slate-600">Perlu Servis</span>
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-sm bg-red-600" />
                  <span className="text-slate-600">Rusak</span>
                </span>
              </div>
            </div>

            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={inventorySummary.categoryChartData} margin={{ top: 10, right: 10, left: -10, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f8fafc" vertical={false} />
                  <XAxis dataKey="category" stroke="#94a3b8" tick={{ fontSize: 10 }} interval={0} angle={-15} textAnchor="end" />
                  <YAxis stroke="#94a3b8" tick={{ fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{ borderRadius: '1rem', border: '1px solid #e2e8f0', fontSize: '12px' }}
                    formatter={(val: any, name: any) => [`${val} Unit`, name]}
                  />
                  <Bar dataKey="Baik" fill="#059669" stackId="a" radius={[0, 0, 0, 0]} maxBarSize={36} />
                  <Bar dataKey="PerluPerbaikan" fill="#f59e0b" stackId="a" radius={[0, 0, 0, 0]} maxBarSize={36} />
                  <Bar dataKey="Rusak" fill="#dc2626" stackId="a" radius={[4, 4, 0, 0]} maxBarSize={36} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Chart B: Proporsi Kondisi Aset (1 Col Pie) */}
          <div className="p-5 rounded-3xl bg-white border border-slate-200/80 shadow-xs flex flex-col justify-between">
            <div className="pb-3 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <PieIcon className="w-4 h-4 text-emerald-600" />
                Persentase Kondisi Fasilitas
              </h3>
              <p className="text-xs text-slate-500">
                Rasio kelayakan seluruh inventaris aktif.
              </p>
            </div>

            <div className="h-44 w-full my-2">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={inventorySummary.conditionPieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={45}
                    outerRadius={68}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {inventorySummary.conditionPieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(val: any, name: any) => [`${val} Unit`, name]}
                    contentStyle={{ borderRadius: '0.75rem', fontSize: '12px' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="space-y-1.5 pt-2 border-t border-slate-100 text-xs">
              {inventorySummary.conditionPieData.map((item, idx) => (
                <div key={idx} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                    <span className="text-slate-600">{item.name}</span>
                  </div>
                  <span className="font-bold font-mono text-slate-800">{item.value} unit</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Tabel Rekapitulasi Aset Rusak / Butuh Tindakan Pemilik */}
        <div className="p-5 rounded-3xl bg-white border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-red-600" />
                Daftar Aset Butuh Servis / Rusak untuk Persetujuan Pemilik (Pak Memed)
              </h3>
              <p className="text-xs text-slate-500">
                Rincian barang yang memerlukan perbaikan dari staf atau panggilan teknisi luar.
              </p>
            </div>

            <div className="flex items-center gap-1.5 text-xs">
              <button
                onClick={() => setSelectedDamageCategory('all')}
                className={`px-3 py-1 rounded-lg font-medium transition-all ${
                  selectedDamageCategory === 'all'
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                Semua Butuh Perhatian ({inventorySummary.fairCount + inventorySummary.damagedCount})
              </button>
              <button
                onClick={() => setSelectedDamageCategory('damaged')}
                className={`px-3 py-1 rounded-lg font-medium transition-all ${
                  selectedDamageCategory === 'damaged'
                    ? 'bg-red-600 text-white'
                    : 'bg-red-50 text-red-700 hover:bg-red-100'
                }`}
              >
                Rusak Berat ({inventorySummary.damagedCount})
              </button>
              <button
                onClick={() => setSelectedDamageCategory('fair')}
                className={`px-3 py-1 rounded-lg font-medium transition-all ${
                  selectedDamageCategory === 'fair'
                    ? 'bg-amber-600 text-white'
                    : 'bg-amber-50 text-amber-700 hover:bg-amber-100'
                }`}
              >
                Perlu Servis ({inventorySummary.fairCount})
              </button>
            </div>
          </div>

          {inventorySummary.damagedList.length === 0 ? (
            <div className="py-10 text-center text-slate-500 text-xs">
              <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
              <p className="font-semibold text-slate-700">Semua Aset dalam Kondisi Baik</p>
              <p className="text-slate-400 mt-0.5">Tidak ada laporan barang rusak yang memerlukan penanganan saat ini.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-slate-600 font-semibold uppercase text-[10px] tracking-wider">
                    <th className="py-2.5 px-3">Kode Aset &amp; Nama Barang</th>
                    <th className="py-2.5 px-3">Lokasi / Kamar</th>
                    <th className="py-2.5 px-3">Kondisi Fisik</th>
                    <th className="py-2.5 px-3">Catatan / Kendala Kerusakan</th>
                    <th className="py-2.5 px-3">Pemeriksa Terakhir</th>
                    <th className="py-2.5 px-3 text-right">Estimasi Biaya Servis</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {inventorySummary.damagedList.map((item) => {
                    const isDamaged = item.condition === 'damaged';
                    const lastMaintenance =
                      item.maintenanceHistory && item.maintenanceHistory.length > 0
                        ? item.maintenanceHistory[item.maintenanceHistory.length - 1]
                        : null;

                    return (
                      <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3 px-3">
                          <p className="font-bold text-slate-800">{item.itemName}</p>
                          <p className="font-mono text-[10px] text-slate-400">{item.assetCode} · {item.brandModel || 'Standar Kost'}</p>
                        </td>
                        <td className="py-3 px-3">
                          <span className="font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded text-[11px]">
                            {item.roomNumber ? `Kamar ${item.roomNumber}` : 'Area Bersama'}
                          </span>
                        </td>
                        <td className="py-3 px-3">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                              isDamaged
                                ? 'bg-red-100 text-red-800 border border-red-200'
                                : 'bg-amber-100 text-amber-800 border border-amber-200'
                            }`}
                          >
                            {isDamaged ? 'RUSAK (DAMAGED)' : 'PERLU SERVIS (FAIR)'}
                          </span>
                        </td>
                        <td className="py-3 px-3 max-w-xs">
                          <p className="text-slate-600 text-[11px] leading-relaxed">
                            {item.notes || lastMaintenance?.notes || 'Perlu pengecekan & pembersihan teknis.'}
                          </p>
                        </td>
                        <td className="py-3 px-3 text-[11px] text-slate-500">
                          <p className="font-medium text-slate-700">{item.inspectorName || 'Pak Memed'}</p>
                          <p className="text-[10px] text-slate-400">{item.lastCheckedDate}</p>
                        </td>
                        <td className="py-3 px-3 text-right font-mono font-bold text-slate-800">
                          {formatRupiah(lastMaintenance?.cost || Math.round(item.estimatedValue * 0.35))}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* BAGIAN 3: PUSAT PENGUMUMAN & BROADCAST PEMILIK (PREVIEW & JUMP)            */}
      {/* ========================================================================= */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-emerald-950 via-slate-900 to-slate-950 text-white shadow-xl border border-white/10 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-emerald-400 text-xs font-semibold">
            <Megaphone className="w-4 h-4" />
            <span>Pusat Pengumuman &amp; Siaran Penghuni Kost</span>
          </div>
          <h3 className="text-lg font-bold text-white">
            Kelola Broadcast &amp; Surat Pengumuman Resmi Seluruh Kamar
          </h3>
          <p className="text-xs text-slate-300 max-w-xl leading-relaxed">
            Pak Memed dapat menyiarkan informasi jam malam, sterilisasi tandon air, jadwal kuras bersama, atau tagihan sewa bulanan langsung ke portal seluruh penghuni kost putri.
          </p>
          <div className="flex items-center gap-2 text-xs text-emerald-300 pt-1">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>{announcements.length} Pengumuman Aktif Terbit</span>
          </div>
        </div>

        <button
          type="button"
          onClick={onGoToAnnouncements}
          className="py-3.5 px-6 rounded-2xl bg-white hover:bg-slate-100 text-slate-950 font-bold text-xs flex items-center justify-center gap-2 shadow-lg transition-all cursor-pointer whitespace-nowrap active:scale-[0.98]"
        >
          <Megaphone className="w-4 h-4 text-emerald-600" />
          <span>Buka Pusat Pengumuman &amp; Broadcast</span>
          <ArrowUpRight className="w-4 h-4 text-slate-400" />
        </button>
      </div>
    </div>
  );
};
