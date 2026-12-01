import React, { useMemo } from 'react';
import { useKost } from '../context/KostContext';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { formatRupiah, formatTanggalIndo } from '../utils/security';
import { THEME_PRESETS } from '../utils/themeStyles';
import { exportInventoryReportPdf } from '../utils/pdfGenerator';
import {
  AlertTriangle,
  CheckCircle2,
  Wrench,
  Boxes,
  Layers,
  FileDown,
  Building,
  Tv,
  Bed,
  DoorClosed,
  ShowerHead,
  ShieldAlert,
  Flame,
  Clock,
  Sparkles,
  Info,
} from 'lucide-react';
import { InventoryCondition, InventoryCategory } from '../types/kost';

const CONDITION_COLORS: Record<InventoryCondition, string> = {
  good: '#10B981',     // emerald-500
  fair: '#F59E0B',     // amber-500
  damaged: '#EF4444',  // rose-500
  replaced: '#6366F1', // indigo-500
};

const CONDITION_LABELS: Record<InventoryCondition, string> = {
  good: 'Baik (Prima)',
  fair: 'Rusak Ringan (Perawatan)',
  damaged: 'Rusak Berat (Perlu Diganti/Servis)',
  replaced: 'Sudah Diganti Baru',
};

const CATEGORY_NAMES: Record<InventoryCategory, string> = {
  electronic: 'Elektronik & AC',
  furniture: 'Furnitur & Lemari',
  bedding: 'Kasur & Ranjang',
  sanitary: 'Sanitari & Kamar Mandi',
  security: 'Keamanan & CCTV',
  other: 'Fasilitas Lainnya',
};

export const InventoryDamageChart: React.FC = () => {
  const { inventory, rooms, config, currentUser, themeTemplate } = useKost();
  const theme = THEME_PRESETS[themeTemplate];

  // Aggregated Stats
  const stats = useMemo(() => {
    const total = inventory.length;
    const good = inventory.filter((i) => i.condition === 'good').length;
    const fair = inventory.filter((i) => i.condition === 'fair').length;
    const damaged = inventory.filter((i) => i.condition === 'damaged').length;
    const replaced = inventory.filter((i) => i.condition === 'replaced').length;

    const totalValue = inventory.reduce((sum, i) => sum + (i.estimatedValue || 0), 0);

    // Calculate total maintenance cost ever spent
    const totalMaintenanceCost = inventory.reduce((totalSum, item) => {
      const itemCost = (item.maintenanceHistory || []).reduce((sum, m) => sum + (m.cost || 0), 0);
      return totalSum + itemCost;
    }, 0);

    const damagedAndFairItems = inventory.filter(
      (i) => i.condition === 'damaged' || i.condition === 'fair'
    );

    const goodRate = total > 0 ? Math.round((good / total) * 100) : 0;
    const damageRate = total > 0 ? Math.round(((damaged + fair) / total) * 100) : 0;

    return {
      total,
      good,
      fair,
      damaged,
      replaced,
      totalValue,
      totalMaintenanceCost,
      damagedAndFairItems,
      goodRate,
      damageRate,
    };
  }, [inventory]);

  // Donut Chart Data: Condition Distribution
  const conditionDonutData = useMemo(() => {
    return [
      { name: 'Baik (Prima)', value: stats.good, color: CONDITION_COLORS.good },
      { name: 'Rusak Ringan', value: stats.fair, color: CONDITION_COLORS.fair },
      { name: 'Rusak Berat', value: stats.damaged, color: CONDITION_COLORS.damaged },
      { name: 'Sudah Diganti', value: stats.replaced, color: CONDITION_COLORS.replaced },
    ].filter((d) => d.value > 0);
  }, [stats]);

  // Floor Breakdown Data
  const floorBreakdownData = useMemo(() => {
    const categories = [
      { key: 'Lantai 1', filter: (r: string) => r.startsWith('1') },
      { key: 'Lantai 2', filter: (r: string) => r.startsWith('2') },
      { key: 'Umum & Dapur', filter: (r: string) => !r.startsWith('1') && !r.startsWith('2') },
    ];

    return categories.map((cat) => {
      const items = inventory.filter((item) => cat.filter(item.roomNumber));
      const good = items.filter((i) => i.condition === 'good').length;
      const fair = items.filter((i) => i.condition === 'fair').length;
      const damaged = items.filter((i) => i.condition === 'damaged').length;
      return {
        location: cat.key,
        'Kondisi Baik': good,
        'Rusak Ringan': fair,
        'Rusak Berat': damaged,
        total: items.length,
      };
    });
  }, [inventory]);

  // Category Breakdown Data
  const categoryBreakdownData = useMemo(() => {
    const cats: InventoryCategory[] = ['electronic', 'furniture', 'bedding', 'sanitary', 'security'];

    return cats.map((catKey) => {
      const items = inventory.filter((item) => item.category === catKey);
      const good = items.filter((i) => i.condition === 'good').length;
      const fair = items.filter((i) => i.condition === 'fair').length;
      const damaged = items.filter((i) => i.condition === 'damaged').length;
      return {
        category: CATEGORY_NAMES[catKey],
        'Kondisi Baik': good,
        'Rusak Ringan': fair,
        'Rusak Berat': damaged,
        total: items.length,
      };
    });
  }, [inventory]);

  const handleExportPdf = () => {
    exportInventoryReportPdf({
      config,
      inventory,
      rooms,
      selectedRoomFilter: 'all',
      selectedConditionFilter: 'all',
      generatedBy: `${currentUser.name} (Pemilik Kost)`,
    });
  };

  return (
    <div className="space-y-6">
      {/* Top Banner & Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-gradient-to-r from-slate-900 via-slate-800 to-emerald-950 text-white shadow-lg">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
              Laporan Eksekutif Pemilik
            </span>
            <span className="text-xs text-slate-400">· Seluruh Inventaris Kost Putri Dewi</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white flex items-center gap-2">
            <Wrench className="w-5 h-5 text-emerald-400" />
            Grafik Kerusakan & Kondisi Inventaris
          </h2>
          <p className="text-xs text-slate-300 mt-1 max-w-2xl leading-relaxed">
            Pantau kondisi fisik 54 fasilitas kamar & area publik, tingkat kerusakan per lantai, serta perkiraan anggaran perbaikan untuk menjaga kenyamanan hunian para penghuni.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportPdf}
          className="self-start sm:self-center shrink-0 py-2.5 px-4 rounded-xl text-xs font-bold text-slate-900 bg-white hover:bg-slate-100 shadow-md flex items-center gap-2 transition-all cursor-pointer active:scale-98"
        >
          <FileDown className="w-4 h-4 text-emerald-600" />
          <span>Download Laporan PDF</span>
        </button>
      </div>

      {/* KPI Cards Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Assets */}
        <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Total Aset Kost</span>
            <div className="p-2 rounded-xl bg-slate-100 text-slate-700">
              <Boxes className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2">{stats.total} Unit</p>
          <p className="text-[11px] text-slate-500 mt-0.5 truncate">
            Estimasi Nilai: <strong className="text-slate-700">{formatRupiah(stats.totalValue)}</strong>
          </p>
        </div>

        {/* Good Condition */}
        <div className="p-4 rounded-2xl bg-white border border-emerald-200/80 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-emerald-700 uppercase tracking-wider">Kondisi Prima</span>
            <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-emerald-700 mt-2">
            {stats.good} <span className="text-sm font-normal text-emerald-600">({stats.goodRate}%)</span>
          </p>
          <p className="text-[11px] text-emerald-800 mt-0.5">
            Aset berfungsi normal tanpa kendala
          </p>
        </div>

        {/* Damaged & Fair Combined */}
        <div className="p-4 rounded-2xl bg-white border border-amber-200/80 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-amber-800 uppercase tracking-wider">Perlu Servis / Rusak</span>
            <div className="p-2 rounded-xl bg-amber-50 text-amber-600">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-amber-700 mt-2">
            {stats.fair + stats.damaged}{' '}
            <span className="text-sm font-normal text-amber-600">Unit</span>
          </p>
          <p className="text-[11px] text-amber-800 mt-0.5">
            {stats.fair} rusak ringan · {stats.damaged} rusak berat
          </p>
        </div>

        {/* Maintenance Cost Spent */}
        <div className="p-4 rounded-2xl bg-white border border-blue-200/80 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-blue-700 uppercase tracking-wider">Biaya Perbaikan Selesai</span>
            <div className="p-2 rounded-xl bg-blue-50 text-blue-600">
              <Wrench className="w-4 h-4" />
            </div>
          </div>
          <p className="text-xl sm:text-2xl font-bold text-blue-800 mt-2">
            {formatRupiah(stats.totalMaintenanceCost)}
          </p>
          <p className="text-[11px] text-blue-600 mt-0.5">
            Akumulasi servis AC & pemeliharaan
          </p>
        </div>
      </div>

      {/* Main Charts: Donut Condition & Floor Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Donut Chart Distribusi Kondisi */}
        <div className="lg:col-span-5 p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-emerald-600" />
                  Rasio Distribusi Kondisi Aset
                </h3>
                <p className="text-[11px] text-slate-500">Persentase kelayakan fisik aset kost</p>
              </div>
              <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-lg border border-emerald-200">
                {stats.goodRate}% Prima
              </span>
            </div>

            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={conditionDonutData}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={85}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {conditionDonutData.map((entry, idx) => (
                      <Cell key={`cell-${idx}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value: any, name: any) => [
                      `${value} Unit (${Math.round(((value as number) / stats.total) * 100)}%)`,
                      name,
                    ]}
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      borderRadius: '12px',
                      color: '#fff',
                      fontSize: '11px',
                      border: 'none',
                      boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.3)',
                    }}
                  />
                  <Legend
                    verticalAlign="bottom"
                    iconSize={8}
                    formatter={(val) => <span className="text-[11px] text-slate-600 font-medium">{val}</span>}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 grid grid-cols-3 gap-2 text-center text-xs">
            <div className="p-2 rounded-xl bg-emerald-50 border border-emerald-200/60">
              <p className="font-bold text-emerald-800">{stats.good}</p>
              <p className="text-[10px] text-emerald-700">Baik</p>
            </div>
            <div className="p-2 rounded-xl bg-amber-50 border border-amber-200/60">
              <p className="font-bold text-amber-800">{stats.fair}</p>
              <p className="text-[10px] text-amber-700">Rusak Ringan</p>
            </div>
            <div className="p-2 rounded-xl bg-rose-50 border border-rose-200/60">
              <p className="font-bold text-rose-800">{stats.damaged}</p>
              <p className="text-[10px] text-rose-700">Rusak Berat</p>
            </div>
          </div>
        </div>

        {/* Right: Bar Chart Sebaran Kerusakan per Lantai */}
        <div className="lg:col-span-7 p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                  <Building className="w-4 h-4 text-emerald-600" />
                  Sebaran Kerusakan & Kelayakan per Lantai
                </h3>
                <p className="text-[11px] text-slate-500">Perbandingan kondisi Lantai 1, Lantai 2, & Fasilitas Umum</p>
              </div>
            </div>

            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={floorBreakdownData} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                  <XAxis dataKey="location" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      borderRadius: '12px',
                      color: '#fff',
                      fontSize: '11px',
                      border: 'none',
                    }}
                  />
                  <Legend iconSize={8} formatter={(val) => <span className="text-[11px] text-slate-600 font-medium">{val}</span>} />
                  <Bar dataKey="Kondisi Baik" stackId="a" fill="#10B981" radius={[0, 0, 0, 0]} />
                  <Bar dataKey="Rusak Ringan" stackId="a" fill="#F59E0B" radius={[0, 0, 0, 0]} />
                  <Bar dataKey="Rusak Berat" stackId="a" fill="#EF4444" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="mt-2 p-3 bg-slate-50 rounded-xl border border-slate-200/70 text-[11px] text-slate-600 flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <Info className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              Lantai 2 memiliki 1 AC Kamar 205 berstatus rusak berat yang memerlukan penggantian pipa.
            </span>
          </div>
        </div>
      </div>

      {/* Chart 3: Category Breakdown */}
      <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-emerald-600" />
              Kelayakan Inventaris Berdasarkan Kategori Aset
            </h3>
            <p className="text-[11px] text-slate-500">
              Evaluasi kondisi peralatan AC/elektronik, furnitur kasur/lemari, sanitari kamar mandi, dan keamanan
            </p>
          </div>
        </div>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={categoryBreakdownData} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
              <XAxis dataKey="category" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0f172a',
                  borderRadius: '12px',
                  color: '#fff',
                  fontSize: '11px',
                  border: 'none',
                }}
              />
              <Legend iconSize={8} formatter={(val) => <span className="text-[11px] text-slate-600 font-medium">{val}</span>} />
              <Bar dataKey="Kondisi Baik" stackId="b" fill="#10B981" />
              <Bar dataKey="Rusak Ringan" stackId="b" fill="#F59E0B" />
              <Bar dataKey="Rusak Berat" stackId="b" fill="#EF4444" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Action Table: Daftar Aset Butuh Tindakan / Perbaikan Segera */}
      <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-rose-600" />
              Daftar Fasilitas Perlu Perbaikan Segera (Action Required)
            </h3>
            <p className="text-xs text-slate-500">
              Barang yang memerlukan perhatian teknisi agar tidak mengganggu kenyamanan penghuni kost
            </p>
          </div>
          <span className="text-xs font-bold text-rose-700 bg-rose-50 border border-rose-200 px-3 py-1 rounded-full self-start">
            {stats.damagedAndFairItems.length} Item Menunggu Tindakan
          </span>
        </div>

        {stats.damagedAndFairItems.length === 0 ? (
          <div className="p-8 text-center bg-emerald-50/50 rounded-xl border border-emerald-100 text-xs text-emerald-800">
            <CheckCircle2 className="w-6 h-6 text-emerald-600 mx-auto mb-1.5" />
            <p className="font-bold">Seluruh Inventaris dalam Kondisi Prima</p>
            <p className="text-emerald-700 mt-0.5">Tidak ada kerusakan aset yang memerlukan penanganan saat ini.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-600 font-bold border-y border-slate-200/80">
                  <th className="py-3 px-3.5">Nama Aset &amp; Kode</th>
                  <th className="py-3 px-3">Lokasi</th>
                  <th className="py-3 px-3">Kategori</th>
                  <th className="py-3 px-3">Status Kerusakan</th>
                  <th className="py-3 px-3.5">Catatan Teknis &amp; Rekomendasi</th>
                  <th className="py-3 px-3 text-right">Biaya Servis</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {stats.damagedAndFairItems.map((item) => {
                  const isDamaged = item.condition === 'damaged';
                  const maintenanceCost = (item.maintenanceHistory || []).reduce(
                    (s, m) => s + (m.cost || 0),
                    0
                  );

                  return (
                    <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-3.5">
                        <div className="font-bold text-slate-900">{item.itemName}</div>
                        <div className="text-[11px] font-mono text-slate-400 mt-0.5">
                          {item.assetCode} · {item.brandModel}
                        </div>
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1 font-bold text-slate-800 bg-slate-100 px-2 py-0.5 rounded-md">
                          Kamar {item.roomNumber}
                        </span>
                      </td>

                      <td className="py-3 px-3 text-slate-600 capitalize">
                        {CATEGORY_NAMES[item.category] || item.category}
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap">
                        {isDamaged ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                            <Flame className="w-3 h-3 text-rose-600" />
                            Rusak Berat
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                            <AlertTriangle className="w-3 h-3 text-amber-600" />
                            Rusak Ringan
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-3.5 text-slate-700 max-w-sm">
                        <p className="line-clamp-2 text-[11px]">
                          {item.notes || 'Perlu inspeksi ulang dan perawatan fisik.'}
                        </p>
                        <p className="text-[10px] text-slate-400 mt-0.5">
                          Inspektur: {item.inspectorName} · Terakhir cek: {formatTanggalIndo(item.lastCheckedDate)}
                        </p>
                      </td>

                      <td className="py-3 px-3 text-right font-mono font-bold text-slate-800 whitespace-nowrap">
                        {maintenanceCost > 0 ? (
                          <span className="text-blue-700">{formatRupiah(maintenanceCost)}</span>
                        ) : (
                          <span className="text-slate-400 text-[11px]">-</span>
                        )}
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
  );
};
