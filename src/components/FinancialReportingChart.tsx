import React, { useState, useMemo } from 'react';
import { useKost } from '../context/KostContext';
import { exportFinancialReportPdf } from '../utils/pdfGenerator';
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
} from 'recharts';
import { Payment } from '../types/kost';
import { formatRupiah } from '../utils/security';
import {
  TrendingUp,
  AlertCircle,
  CheckCircle2,
  DollarSign,
  BarChart3,
  Calendar,
  Layers,
  ArrowUpRight,
  Printer,
  Download,
  Percent,
  Filter,
  FileDown,
} from 'lucide-react';

interface FinancialReportingProps {
  payments: Payment[];
  selectedMonth?: string;
  onSelectMonth?: (month: string) => void;
  accentColorClass?: string;
}

export interface MonthlyFinancialSummary {
  month: string;
  shortMonth: string;
  year: number;
  monthIndex: number;
  income: number;
  outstanding: number;
  pendingAmount: number;
  overdueAmount: number;
  totalBilled: number;
  collectionRate: number;
  paidCount: number;
  pendingCount: number;
  overdueCount: number;
  totalInvoices: number;
}

const INDO_MONTHS: Record<string, number> = {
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

const SHORT_MONTHS: Record<string, string> = {
  Januari: 'Jan',
  Februari: 'Feb',
  Maret: 'Mar',
  April: 'Apr',
  Mei: 'Mei',
  Juni: 'Jun',
  Juli: 'Jul',
  Agustus: 'Agt',
  September: 'Sep',
  Oktober: 'Okt',
  November: 'Nov',
  Desember: 'Des',
};

export const FinancialReportingChart: React.FC<FinancialReportingProps> = ({
  payments,
  selectedMonth,
  onSelectMonth,
}) => {
  const { config, currentUser } = useKost();
  const [chartType, setChartType] = useState<'bar' | 'stacked' | 'composed'>('bar');
  const [timeframe, setTimeframe] = useState<'all' | '6m' | '3m'>('6m');
  const [isBreakdownOpen, setIsBreakdownOpen] = useState(false);

  // Group and aggregate payments by month
  const monthlyData = useMemo(() => {
    const map = new Map<string, MonthlyFinancialSummary>();

    payments.forEach((p) => {
      const period = p.monthPeriod;
      if (!map.has(period)) {
        const parts = period.split(' ');
        const monthName = parts[0] || '';
        const year = parseInt(parts[1] || '2026', 10);
        const monthIndex = INDO_MONTHS[monthName] || 0;
        const short = `${SHORT_MONTHS[monthName] || monthName} '${String(year).slice(-2)}`;

        map.set(period, {
          month: period,
          shortMonth: short,
          year,
          monthIndex,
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

      const summary = map.get(period)!;
      summary.totalInvoices += 1;
      summary.totalBilled += p.totalAmount;

      if (p.status === 'paid') {
        summary.income += p.totalAmount;
        summary.paidCount += 1;
      } else {
        summary.outstanding += p.totalAmount;
        if (p.status === 'pending') {
          summary.pendingAmount += p.totalAmount;
          summary.pendingCount += 1;
        } else if (p.status === 'overdue') {
          summary.overdueAmount += p.totalAmount;
          summary.overdueCount += 1;
        }
      }
    });

    // Calculate collection rate and sort chronologically
    const summaries = Array.from(map.values()).map((item) => {
      const rate = item.totalBilled > 0 ? (item.income / item.totalBilled) * 100 : 0;
      return {
        ...item,
        collectionRate: Math.round(rate * 10) / 10,
      };
    });

    summaries.sort((a, b) => {
      if (a.year !== b.year) return a.year - b.year;
      return a.monthIndex - b.monthIndex;
    });

    return summaries;
  }, [payments]);

  // Filter based on timeframe
  const displayData = useMemo(() => {
    if (timeframe === '3m') {
      return monthlyData.slice(-3);
    }
    if (timeframe === '6m') {
      return monthlyData.slice(-6);
    }
    return monthlyData;
  }, [monthlyData, timeframe]);

  // Aggregate totals across displayed months
  const totals = useMemo(() => {
    let income = 0;
    let outstanding = 0;
    let totalBilled = 0;

    displayData.forEach((d) => {
      income += d.income;
      outstanding += d.outstanding;
      totalBilled += d.totalBilled;
    });

    const avgRate = totalBilled > 0 ? (income / totalBilled) * 100 : 0;

    return {
      income,
      outstanding,
      totalBilled,
      collectionRate: Math.round(avgRate * 10) / 10,
    };
  }, [displayData]);

  // Best month & alert month
  const highlights = useMemo(() => {
    if (displayData.length === 0) return null;
    let best = displayData[0];
    let mostOverdue = displayData[0];

    displayData.forEach((d) => {
      if (d.income > best.income) best = d;
      if (d.outstanding > mostOverdue.outstanding) mostOverdue = d;
    });

    return { best, mostOverdue };
  }, [displayData]);

  // Export Financial Summary to CSV
  const handleExportSummaryCsv = () => {
    const headers = [
      'Periode',
      'Target Tagihan (Rp)',
      'Total Pendapatan Lunas (Rp)',
      'Total Tunggakan Outstanding (Rp)',
      'Tertunda Pending (Rp)',
      'Terlambat Overdue (Rp)',
      'Tingkat Pelunasan (%)',
      'Kamar Lunas',
      'Kamar Belum Lunas',
      'Total Tagihan',
    ];

    const rows = displayData.map((d) => [
      `"${d.month}"`,
      d.totalBilled,
      d.income,
      d.outstanding,
      d.pendingAmount,
      d.overdueAmount,
      d.collectionRate,
      d.paidCount,
      d.pendingCount + d.overdueCount,
      d.totalInvoices,
    ]);

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Laporan_Keuangan_KostPro_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePrint = () => {
    window.print();
  };

  const handleExportPdf = () => {
    exportFinancialReportPdf({
      config,
      payments,
      monthlySummaries: displayData,
      selectedPeriod: selectedMonth || 'all',
      generatedBy: currentUser ? `${currentUser.name} (${currentUser.role.toUpperCase()})` : 'Administrator KostPro',
    });
  };

  // Custom Recharts Tooltip Component
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0]?.payload as MonthlyFinancialSummary;
      if (!data) return null;

      return (
        <div className="bg-slate-900/95 text-white p-3.5 rounded-xl shadow-xl border border-slate-700/80 backdrop-blur-md text-xs min-w-[240px]">
          <div className="flex items-center justify-between border-b border-slate-700/60 pb-2 mb-2.5">
            <span className="font-bold text-sm text-slate-100 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-emerald-400" />
              {data.month}
            </span>
            <span className="text-[10px] bg-slate-800 text-slate-300 px-2 py-0.5 rounded-full font-mono">
              {label}
            </span>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-emerald-400 flex items-center gap-1.5 font-medium">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" />
                Pendapatan (Lunas):
              </span>
              <span className="font-bold font-mono text-emerald-300">
                {formatRupiah(data.income)}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-rose-400 flex items-center gap-1.5 font-medium">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500 inline-block" />
                Outstanding (Tunggakan):
              </span>
              <span className="font-bold font-mono text-rose-300">
                {formatRupiah(data.outstanding)}
              </span>
            </div>

            <div className="border-t border-slate-800 pt-2 flex items-center justify-between text-slate-300">
              <span className="text-slate-400">Total Target Tagihan:</span>
              <span className="font-bold font-mono text-white">
                {formatRupiah(data.totalBilled)}
              </span>
            </div>

            <div className="pt-1">
              <div className="flex items-center justify-between text-[11px] mb-1">
                <span className="text-slate-400">Rasio Pelunasan:</span>
                <span
                  className={`font-bold font-mono ${
                    data.collectionRate >= 90
                      ? 'text-emerald-400'
                      : data.collectionRate >= 75
                      ? 'text-amber-400'
                      : 'text-rose-400'
                  }`}
                >
                  {data.collectionRate}%
                </span>
              </div>
              <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    data.collectionRate >= 90
                      ? 'bg-emerald-500'
                      : data.collectionRate >= 75
                      ? 'bg-amber-500'
                      : 'bg-rose-500'
                  }`}
                  style={{ width: `${Math.min(data.collectionRate, 100)}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[10px] text-slate-400 mt-1">
                <span>{data.paidCount} lunas</span>
                <span>{data.pendingCount + data.overdueCount} belum bayar</span>
              </div>
            </div>
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden transition-all duration-200">
      {/* Header Panel */}
      <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-r from-slate-50/70 via-white to-slate-50/40">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-emerald-50 border border-emerald-200/70 text-emerald-700 shadow-xs">
              <BarChart3 className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                Laporan Finansial Bulanan
                <span className="text-[11px] font-semibold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
                  Recharts Analytics
                </span>
              </h2>
              <p className="text-xs text-slate-500">
                Visualisasi tren pendapatan sewa diterima vs tagihan tertunggak (outstanding)
              </p>
            </div>
          </div>
        </div>

        {/* Toolbar Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Timeframe Filter */}
          <div className="flex items-center bg-slate-100/90 p-1 rounded-xl border border-slate-200/80 text-xs">
            <button
              onClick={() => setTimeframe('3m')}
              className={`px-2.5 py-1 rounded-lg font-medium transition-all ${
                timeframe === '3m'
                  ? 'bg-white text-slate-900 shadow-xs font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              3 Bulan
            </button>
            <button
              onClick={() => setTimeframe('6m')}
              className={`px-2.5 py-1 rounded-lg font-medium transition-all ${
                timeframe === '6m'
                  ? 'bg-white text-slate-900 shadow-xs font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              6 Bulan
            </button>
            <button
              onClick={() => setTimeframe('all')}
              className={`px-2.5 py-1 rounded-lg font-medium transition-all ${
                timeframe === 'all'
                  ? 'bg-white text-slate-900 shadow-xs font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Semua
            </button>
          </div>

          {/* Chart Style Toggle */}
          <div className="flex items-center bg-slate-100/90 p-1 rounded-xl border border-slate-200/80 text-xs">
            <button
              onClick={() => setChartType('bar')}
              className={`px-2.5 py-1 rounded-lg font-medium transition-all ${
                chartType === 'bar'
                  ? 'bg-white text-slate-900 shadow-xs font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
              title="Grafik Batang Bersebelahan"
            >
              Batang
            </button>
            <button
              onClick={() => setChartType('stacked')}
              className={`px-2.5 py-1 rounded-lg font-medium transition-all ${
                chartType === 'stacked'
                  ? 'bg-white text-slate-900 shadow-xs font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
              title="Batang Bertumpuk (Stacked)"
            >
              Tumpuk
            </button>
            <button
              onClick={() => setChartType('composed')}
              className={`px-2.5 py-1 rounded-lg font-medium transition-all ${
                chartType === 'composed'
                  ? 'bg-white text-slate-900 shadow-xs font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
              title="Kombinasi Batang & Garis Rasio %"
            >
              Kombinasi %
            </button>
          </div>

          {/* Export & Print */}
          <div className="flex items-center gap-1.5">
            <button
              onClick={handleExportPdf}
              className="px-2.5 py-1 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200/80 rounded-xl transition-all shadow-2xs flex items-center gap-1"
              title="Unduh Dokumen Resmi Laporan Keuangan Bulanan format PDF"
            >
              <FileDown className="w-3.5 h-3.5 text-rose-600" />
              <span>Unduh PDF</span>
            </button>
            <button
              onClick={handleExportSummaryCsv}
              className="p-1.5 text-xs text-slate-600 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl transition-colors shadow-2xs"
              title="Unduh CSV Ringkasan Finansial"
            >
              <Download className="w-4 h-4" />
            </button>
            <button
              onClick={handlePrint}
              className="p-1.5 text-xs text-slate-600 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl transition-colors shadow-2xs"
              title="Cetak Laporan Keuangan"
            >
              <Printer className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* KPI Cards Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 p-4 sm:p-5 bg-slate-50/40 border-b border-slate-100">
        {/* Income Card */}
        <div className="bg-white p-3.5 rounded-xl border border-emerald-100/90 shadow-2xs">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
              Total Pendapatan
            </span>
            <span className="p-1 rounded-md bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="w-3.5 h-3.5" />
            </span>
          </div>
          <p className="text-lg font-bold font-mono text-emerald-700 tabular-nums">
            {formatRupiah(totals.income)}
          </p>
          <span className="text-[10px] text-emerald-600 font-medium flex items-center gap-0.5 mt-0.5">
            <ArrowUpRight className="w-3 h-3" /> Dana sewa berhasil diterima
          </span>
        </div>

        {/* Outstanding Card */}
        <div className="bg-white p-3.5 rounded-xl border border-rose-100/90 shadow-2xs">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
              Total Outstanding
            </span>
            <span className="p-1 rounded-md bg-rose-50 text-rose-600">
              <AlertCircle className="w-3.5 h-3.5" />
            </span>
          </div>
          <p className="text-lg font-bold font-mono text-rose-700 tabular-nums">
            {formatRupiah(totals.outstanding)}
          </p>
          <span className="text-[10px] text-rose-600 font-medium flex items-center gap-0.5 mt-0.5">
            Tunggakan & belum tertagih
          </span>
        </div>

        {/* Collection Efficiency */}
        <div className="bg-white p-3.5 rounded-xl border border-blue-100/90 shadow-2xs">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
              Rasio Efektivitas
            </span>
            <span className="p-1 rounded-md bg-blue-50 text-blue-600">
              <Percent className="w-3.5 h-3.5" />
            </span>
          </div>
          <div className="flex items-baseline gap-2">
            <p className="text-lg font-bold font-mono text-blue-700 tabular-nums">
              {totals.collectionRate}%
            </p>
            <span className="text-[10px] text-slate-400 font-mono">
              rata-rata
            </span>
          </div>
          {/* Progress Mini Bar */}
          <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden mt-1.5">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                totals.collectionRate >= 90
                  ? 'bg-emerald-500'
                  : totals.collectionRate >= 75
                  ? 'bg-blue-500'
                  : 'bg-rose-500'
              }`}
              style={{ width: `${Math.min(totals.collectionRate, 100)}%` }}
            />
          </div>
        </div>

        {/* Target Billed Card */}
        <div className="bg-white p-3.5 rounded-xl border border-slate-200/80 shadow-2xs">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
              Potensi Omset
            </span>
            <span className="p-1 rounded-md bg-slate-100 text-slate-600">
              <DollarSign className="w-3.5 h-3.5" />
            </span>
          </div>
          <p className="text-lg font-bold font-mono text-slate-800 tabular-nums">
            {formatRupiah(totals.totalBilled)}
          </p>
          <span className="text-[10px] text-slate-500 mt-0.5 block">
            Akumulasi {displayData.length} bulan terpilih
          </span>
        </div>
      </div>

      {/* Main Chart Area */}
      <div className="p-4 sm:p-5">
        {/* Chart Legend & Legend Info */}
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs mb-3 pb-2 border-b border-slate-100">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-xs bg-emerald-500 inline-block shadow-2xs" />
              <span className="text-slate-700 font-medium">Pendapatan Diterima (Lunas)</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-xs bg-rose-500 inline-block shadow-2xs" />
              <span className="text-slate-700 font-medium">Outstanding (Belum Lunas)</span>
            </div>
            {chartType === 'composed' && (
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-1 bg-indigo-600 inline-block rounded-full" />
                <span className="text-slate-700 font-medium">Tingkat Pelunasan (%)</span>
              </div>
            )}
          </div>

          <div className="text-[11px] text-slate-400 font-mono">
            Satuan: Rupiah (Juta)
          </div>
        </div>

        {/* Recharts Canvas */}
        <div className="w-full h-72 sm:h-80">
          <ResponsiveContainer width="100%" height="100%">
            {chartType === 'composed' ? (
              <ComposedChart
                data={displayData}
                margin={{ top: 10, right: 20, left: 10, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis
                  dataKey="shortMonth"
                  tick={{ fill: '#64748b', fontSize: 11, fontWeight: 500 }}
                  axisLine={{ stroke: '#e2e8f0' }}
                  tickLine={false}
                />
                <YAxis
                  yAxisId="left"
                  tickFormatter={(val: number) => `Rp ${(val / 1000000).toFixed(0)} Jt`}
                  tick={{ fill: '#64748b', fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                  domain={[0, 'auto']}
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  tickFormatter={(val: number) => `${val}%`}
                  tick={{ fill: '#6366f1', fontSize: 10, fontWeight: 600 }}
                  axisLine={false}
                  tickLine={false}
                  domain={[0, 100]}
                />
                <Tooltip content={<CustomTooltip />} />
                <Bar
                  yAxisId="left"
                  dataKey="income"
                  name="Pendapatan (Lunas)"
                  fill="#10b981"
                  radius={[4, 4, 0, 0]}
                  barSize={24}
                />
                <Bar
                  yAxisId="left"
                  dataKey="outstanding"
                  name="Outstanding"
                  fill="#f43f5e"
                  radius={[4, 4, 0, 0]}
                  barSize={24}
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="collectionRate"
                  name="Rasio Pelunasan (%)"
                  stroke="#6366f1"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: '#6366f1', stroke: '#ffffff', strokeWidth: 2 }}
                  activeDot={{ r: 6, fill: '#4f46e5' }}
                />
              </ComposedChart>
            ) : (
              <BarChart
                data={displayData}
                margin={{ top: 10, right: 20, left: 10, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis
                  dataKey="shortMonth"
                  tick={{ fill: '#64748b', fontSize: 11, fontWeight: 500 }}
                  axisLine={{ stroke: '#e2e8f0' }}
                  tickLine={false}
                />
                <YAxis
                  tickFormatter={(val: number) => `Rp ${(val / 1000000).toFixed(0)} Jt`}
                  tick={{ fill: '#64748b', fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                  domain={[0, 'auto']}
                />
                <Tooltip content={<CustomTooltip />} />
                <Bar
                  dataKey="income"
                  name="Pendapatan Lunas"
                  fill="#10b981"
                  stackId={chartType === 'stacked' ? 'a' : undefined}
                  radius={chartType === 'stacked' ? [0, 0, 0, 0] : [4, 4, 0, 0]}
                  barSize={chartType === 'stacked' ? 28 : 22}
                />
                <Bar
                  dataKey="outstanding"
                  name="Tunggakan / Belum Bayar"
                  fill="#f43f5e"
                  stackId={chartType === 'stacked' ? 'a' : undefined}
                  radius={[4, 4, 0, 0]}
                  barSize={chartType === 'stacked' ? 28 : 22}
                />
              </BarChart>
            )}
          </ResponsiveContainer>
        </div>

        {/* Insight Highlights Pill */}
        {highlights && (
          <div className="mt-4 pt-3 border-t border-slate-100 grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
            <div className="flex items-center gap-2 p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-200/60 text-emerald-900">
              <TrendingUp className="w-4 h-4 text-emerald-600 shrink-0" />
              <div>
                <span className="font-semibold">Bulan Pendapatan Tertinggi: </span>
                <span className="font-bold">{highlights.best.month}</span> ({formatRupiah(highlights.best.income)})
              </div>
            </div>

            <div className="flex items-center gap-2 p-2.5 rounded-xl bg-amber-50/70 border border-amber-200/60 text-amber-900">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
              <div>
                <span className="font-semibold">Fokus Penagihan: </span>
                <span className="font-bold">{highlights.mostOverdue.month}</span> memiliki outstanding {formatRupiah(highlights.mostOverdue.outstanding)}
              </div>
            </div>
          </div>
        )}

        {/* Expandable Monthly Breakdown Table */}
        <div className="mt-4 pt-3 border-t border-slate-100">
          <button
            onClick={() => setIsBreakdownOpen(!isBreakdownOpen)}
            className="flex items-center justify-between w-full py-2 text-xs font-semibold text-slate-700 hover:text-slate-900 transition-colors"
          >
            <span className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-slate-500" />
              Rincian Tabel Finansial per Bulan ({displayData.length} Periode)
            </span>
            <span className="text-emerald-700 text-[11px] hover:underline">
              {isBreakdownOpen ? 'Sembunyikan Tabel' : 'Tampilkan Rincian Tabel'}
            </span>
          </button>

          {isBreakdownOpen && (
            <div className="mt-2 overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                    <th className="py-2.5 px-3">Periode</th>
                    <th className="py-2.5 px-3 text-right">Target Tagihan</th>
                    <th className="py-2.5 px-3 text-right">Pendapatan (Lunas)</th>
                    <th className="py-2.5 px-3 text-right">Outstanding</th>
                    <th className="py-2.5 px-3 text-center">Pelunasan (%)</th>
                    <th className="py-2.5 px-3 text-center">Status Kamar</th>
                    {onSelectMonth && (
                      <th className="py-2.5 px-3 text-right">Aksi</th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {displayData.map((d) => {
                    const isSelected = selectedMonth === d.month;
                    return (
                      <tr
                        key={d.month}
                        className={`hover:bg-slate-50/80 transition-colors ${
                          isSelected ? 'bg-emerald-50/50 font-medium' : ''
                        }`}
                      >
                        <td className="py-2.5 px-3 font-semibold text-slate-900">
                          {d.month}
                          {isSelected && (
                            <span className="ml-1.5 text-[10px] bg-emerald-200 text-emerald-900 px-1.5 py-0.2 rounded-sm font-normal">
                              Dipilih
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-slate-700">
                          {formatRupiah(d.totalBilled)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold text-emerald-700">
                          {formatRupiah(d.income)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold text-rose-600">
                          {formatRupiah(d.outstanding)}
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          <span
                            className={`inline-block px-2 py-0.5 rounded-full font-mono text-[11px] font-semibold ${
                              d.collectionRate >= 90
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : d.collectionRate >= 75
                                ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                : 'bg-rose-50 text-rose-700 border border-rose-200'
                            }`}
                          >
                            {d.collectionRate}%
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-center text-slate-500 font-mono text-[11px]">
                          {d.paidCount} / {d.totalInvoices} lunas
                        </td>
                        {onSelectMonth && (
                          <td className="py-2.5 px-3 text-right">
                            <button
                              onClick={() => onSelectMonth(d.month)}
                              className="px-2.5 py-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg transition-colors"
                            >
                              Filter Tagihan
                            </button>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
