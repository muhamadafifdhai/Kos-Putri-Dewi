import React, { useState } from 'react';
import { useKost } from '../context/KostContext';
import { THEME_PRESETS } from '../utils/themeStyles';
import { GuestRelationship } from '../types/kost';
import {
  ShieldCheck,
  UserCheck,
  Clock,
  AlertTriangle,
  CheckCircle2,
  Lock,
  DoorOpen,
  Calendar,
  LogOut,
  Plus,
  Trash2,
  Users,
  Search,
  Filter,
  Eye,
  KeyRound,
  Shield,
  FileText,
  AlertCircle,
  Phone,
} from 'lucide-react';
import { maskNik, decryptSensitiveData, MASTER_AES_KEY } from '../utils/security';

export const SecurityView: React.FC = () => {
  const {
    currentUser,
    guests,
    addGuestEntry,
    checkOutGuest,
    deleteGuestEntry,
    nightChecks,
    addNightCheck,
    tenants,
    rooms,
    themeTemplate,
    config,
  } = useKost();

  const theme = THEME_PRESETS[themeTemplate];

  const [activeTab, setActiveTab] = useState<'guestbook' | 'nightcheck' | 'privacy'>('guestbook');
  const [searchGuest, setSearchGuest] = useState('');
  const [filterGuestStatus, setFilterGuestStatus] = useState<'all' | 'active' | 'checked_out'>('all');

  // Form states for adding a new guest
  const [isAddGuestModalOpen, setIsAddGuestModalOpen] = useState(false);
  const [guestName, setGuestName] = useState('');
  const [guestGender, setGuestGender] = useState<'Pria' | 'Wanita'>('Pria');
  const [guestPhone, setGuestPhone] = useState('');
  const [selectedTenantId, setSelectedTenantId] = useState<string>(tenants.find((t) => t.isActive)?.id || '');
  const [relationship, setRelationship] = useState<GuestRelationship>('Teman');
  const [purpose, setPurpose] = useState('');
  const [guestNotes, setGuestNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  // Form states for Night Check
  const [gateLocked, setGateLocked] = useState(true);
  const [corridorLightsOk, setCorridorLightsOk] = useState(true);
  const [cctvActive, setCctvActive] = useState(true);
  const [noUnknownVehicles, setNoUnknownVehicles] = useState(true);
  const [nightNotes, setNightNotes] = useState('');
  const [nightSuccessMsg, setNightSuccessMsg] = useState(false);

  // Active guests currently inside
  const activeGuests = guests.filter((g) => g.status === 'active');
  const activeCount = activeGuests.length;

  const activeTenants = tenants.filter((t) => t.isActive);
  const selectedTenant = tenants.find((t) => t.id === selectedTenantId);

  // Filtered guest list
  const filteredGuests = guests.filter((g) => {
    const matchQuery =
      g.guestName.toLowerCase().includes(searchGuest.toLowerCase()) ||
      g.roomNumber.toLowerCase().includes(searchGuest.toLowerCase()) ||
      g.tenantName.toLowerCase().includes(searchGuest.toLowerCase());
    const matchStatus = filterGuestStatus === 'all' || g.status === filterGuestStatus;
    return matchQuery && matchStatus;
  });

  const handleCreateGuest = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!guestName.trim()) {
      setFormError('Nama tamu wajib diisi.');
      return;
    }
    if (!selectedTenant) {
      setFormError('Pilih penghuni yang dikunjungi.');
      return;
    }

    addGuestEntry({
      guestName: guestName.trim(),
      guestGender,
      guestPhone: guestPhone.trim() || undefined,
      roomNumber: selectedTenant.roomNumber,
      tenantName: selectedTenant.fullName,
      relationship,
      purpose: purpose.trim() || 'Bertamu / Keperluan Pribadi',
      notes:
        guestGender === 'Pria'
          ? `Tamu Pria bertamu di ruang tamu lt. 1. ${guestNotes.trim()}`
          : guestNotes.trim() || undefined,
      recordedBy: currentUser ? `${currentUser.name} (${currentUser.role})` : 'Petugas Keamanan',
    });

    // Reset form
    setGuestName('');
    setGuestPhone('');
    setPurpose('');
    setGuestNotes('');
    setIsAddGuestModalOpen(false);
  };

  const handleSaveNightCheck = (e: React.FormEvent) => {
    e.preventDefault();
    const today = new Date().toISOString().split('T')[0];
    addNightCheck({
      date: today,
      gateLocked,
      corridorLightsOk,
      cctvActive,
      noUnknownVehicles,
      officerName: currentUser?.name || 'Pak Supartono (Staf)',
      notes: nightNotes.trim() || 'Kondisi lingkungan kost aman dan tertib.',
    });
    setNightNotes('');
    setNightSuccessMsg(true);
    setTimeout(() => setNightSuccessMsg(false), 3000);
  };

  return (
    <div className="space-y-6">
      {/* Top Header Card */}
      <div className={`p-5 rounded-2xl border ${theme.cardBorder} ${theme.cardBg} shadow-xs`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h1 className={`text-xl font-bold ${theme.textPrimary}`}>
              Buku Tamu &amp; Keamanan
            </h1>
            <p className="text-xs text-slate-500">
              Catatan kunjungan tamu, batas jam malam (22:00 WIB), dan kontrol gerbang malam.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsAddGuestModalOpen(true)}
              className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4 text-emerald-400" />
              <span>+ Catat Tamu</span>
            </button>
          </div>
        </div>
      </div>

      {/* Quick Metrics Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Active Guests */}
        <div className={`p-4 rounded-xl border ${theme.cardBorder} ${theme.cardBg} shadow-xs`}>
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span>Tamu Aktif Saat Ini</span>
            <Users className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono text-slate-900 tabular-nums">
              {activeCount}
            </span>
            <span className="text-xs text-slate-500">orang di kost</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-2">
            {activeCount > 0 ? 'Sedang berada di area kost/ruang tamu' : 'Tidak ada tamu di dalam kost'}
          </p>
        </div>

        {/* Batas Jam Bertamu */}
        <div className={`p-4 rounded-xl border ${theme.cardBorder} ${theme.cardBg} shadow-xs`}>
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span>Batas Jam Bertamu</span>
            <Clock className="w-4 h-4 text-amber-600" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono text-slate-900">
              22:00 WIB
            </span>
          </div>
          <p className="text-[11px] text-slate-400 mt-2">
            Kunjungan berakhir maksimal pukul 22.00
          </p>
        </div>

        {/* Kunci Gerbang Malam */}
        <div className={`p-4 rounded-xl border ${theme.cardBorder} ${theme.cardBg} shadow-xs`}>
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span>Gembok Gerbang Utama</span>
            <Lock className="w-4 h-4 text-blue-600" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono text-slate-900">
              23:00 WIB
            </span>
          </div>
          <p className="text-[11px] text-slate-400 mt-2">
            Akses mandiri bagi penghuni lembur
          </p>
        </div>

        {/* Tata Tertib Tamu Pria */}
        <div className={`p-4 rounded-xl border ${theme.cardBorder} ${theme.cardBg} shadow-xs`}>
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span>Aturan Tamu Pria</span>
            <ShieldCheck className="w-4 h-4 text-rose-600" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-sm font-bold text-slate-900 leading-tight">
              Ruang Tamu Lt. 1
            </span>
          </div>
          <p className="text-[11px] text-slate-400 mt-2">
            Dilarang masuk kamar / lorong tidur
          </p>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="flex items-center p-1 bg-slate-100 rounded-xl text-xs font-semibold w-full sm:w-fit">
        <button
          type="button"
          onClick={() => setActiveTab('guestbook')}
          className={`px-4 py-2 rounded-lg transition-all flex items-center gap-1.5 ${
            activeTab === 'guestbook'
              ? 'bg-white text-slate-900 shadow-xs font-bold'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <UserCheck className="w-4 h-4 text-emerald-600" />
          <span>Buku Tamu Kunjungan ({guests.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('nightcheck')}
          className={`px-4 py-2 rounded-lg transition-all flex items-center gap-1.5 ${
            activeTab === 'nightcheck'
              ? 'bg-white text-slate-900 shadow-xs font-bold'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Lock className="w-4 h-4 text-emerald-600" />
          <span>Pemeriksaan Keamanan Malam ({nightChecks.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('privacy')}
          className={`px-4 py-2 rounded-lg transition-all flex items-center gap-1.5 ${
            activeTab === 'privacy'
              ? 'bg-white text-slate-900 shadow-xs font-bold'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Shield className="w-4 h-4 text-emerald-600" />
          <span>Privasi Data &amp; Kriptografi KTP</span>
        </button>
      </div>

      {/* TAB 1: BUKU TAMU */}
      {activeTab === 'guestbook' && (
        <div className={`p-5 rounded-2xl border ${theme.cardBorder} ${theme.cardBg} shadow-xs space-y-4`}>
          {/* Active Guest Alert if any */}
          {activeCount > 0 && (
            <div className="p-3.5 bg-amber-50/80 border border-amber-200/90 rounded-xl flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                <span className="text-amber-900 font-medium">
                  Saat ini ada <b>{activeCount} tamu sedang berkunjung</b> di Kost Putri Dewi. Pastikan mematuhi batas jam berkunjung maksimal pukul 22:00 WIB.
                </span>
              </div>
            </div>
          )}

          {/* Filters & Search */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchGuest}
                onChange={(e) => setSearchGuest(e.target.value)}
                placeholder="Cari nama tamu, kamar, atau penghuni..."
                className="w-full text-xs pl-9 pr-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-600 bg-white"
              />
            </div>

            <div className="flex items-center gap-1.5 text-xs">
              <span className="text-slate-500 font-medium mr-1">Status:</span>
              <button
                type="button"
                onClick={() => setFilterGuestStatus('all')}
                className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${
                  filterGuestStatus === 'all'
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:text-slate-900'
                }`}
              >
                Semua ({guests.length})
              </button>
              <button
                type="button"
                onClick={() => setFilterGuestStatus('active')}
                className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${
                  filterGuestStatus === 'active'
                    ? 'bg-amber-600 text-white font-semibold'
                    : 'bg-amber-50 text-amber-800 hover:bg-amber-100'
                }`}
              >
                Aktif di Kost ({activeCount})
              </button>
              <button
                type="button"
                onClick={() => setFilterGuestStatus('checked_out')}
                className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${
                  filterGuestStatus === 'checked_out'
                    ? 'bg-emerald-700 text-white'
                    : 'bg-slate-100 text-slate-600 hover:text-slate-900'
                }`}
              >
                Sudah Pulang
              </button>
            </div>
          </div>

          {/* Guest Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase tracking-wider text-[11px] font-semibold">
                <tr>
                  <th className="py-3 px-3">Tamu</th>
                  <th className="py-3 px-3">Gender &amp; No. HP</th>
                  <th className="py-3 px-3">Tujuan Kunjungan</th>
                  <th className="py-3 px-3">Waktu Masuk / Keluar</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredGuests.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-400">
                      Tidak ada catatan tamu yang sesuai pencarian.
                    </td>
                  </tr>
                ) : (
                  filteredGuests.map((g) => (
                    <tr key={g.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-3 px-3">
                        <span className="font-bold text-slate-900 block">{g.guestName}</span>
                        <span className="text-[11px] text-slate-500">Hubungan: {g.relationship}</span>
                      </td>

                      <td className="py-3 px-3">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`text-[10px] font-semibold px-2 py-0.5 rounded ${
                              g.guestGender === 'Pria'
                                ? 'bg-blue-50 text-blue-700 border border-blue-200'
                                : 'bg-rose-50 text-rose-700 border border-rose-200'
                            }`}
                          >
                            {g.guestGender}
                          </span>
                          <span className="font-mono text-slate-600 text-[11px]">{g.guestPhone || '-'}</span>
                        </div>
                      </td>

                      <td className="py-3 px-3">
                        <span className="font-semibold text-slate-800 block">
                          Kamar {g.roomNumber} · {g.tenantName}
                        </span>
                        <span className="text-[11px] text-slate-500 block truncate max-w-xs">{g.purpose}</span>
                        {g.notes && (
                          <span className="text-[10px] text-slate-400 italic block">{g.notes}</span>
                        )}
                      </td>

                      <td className="py-3 px-3 font-mono text-[11px]">
                        <div className="text-slate-800">Masuk: {g.checkInTime}</div>
                        {g.checkOutTime ? (
                          <div className="text-slate-500">Keluar: {g.checkOutTime}</div>
                        ) : (
                          <div className="text-amber-600 font-semibold flex items-center gap-1">
                            <Clock className="w-3 h-3" /> Sedang di Kost
                          </div>
                        )}
                      </td>

                      <td className="py-3 px-3">
                        {g.status === 'active' ? (
                          <span className="text-[10px] font-bold px-2.5 py-1 rounded bg-amber-100 text-amber-900 border border-amber-300 flex items-center gap-1 w-fit">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-600 animate-pulse" />
                            Aktif Bertamu
                          </span>
                        ) : (
                          <span className="text-[10px] font-medium px-2 py-0.5 rounded bg-slate-100 text-slate-600 flex items-center gap-1 w-fit">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                            Selesai Pulang
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {g.status === 'active' && (
                            <button
                              type="button"
                              onClick={() => checkOutGuest(g.id)}
                              className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold transition-colors flex items-center gap-1 cursor-pointer shadow-2xs"
                              title="Tandai tamu sudah keluar / pulang dari kost"
                            >
                              <LogOut className="w-3 h-3" />
                              <span>Check-out</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              if (window.confirm(`Hapus catatan tamu ${g.guestName}?`)) {
                                deleteGuestEntry(g.id);
                              }
                            }}
                            className="p-1 text-slate-400 hover:text-red-600 rounded transition-colors cursor-pointer"
                            title="Hapus catatan"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: NIGHT CHECK (KONTROL KEAMANAN MALAM) */}
      {activeTab === 'nightcheck' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Form Piket Malam */}
          <div className={`p-5 rounded-2xl border ${theme.cardBorder} ${theme.cardBg} shadow-xs space-y-4 lg:col-span-1`}>
            <div className="pb-2 border-b border-slate-100">
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Lock className="w-4 h-4 text-emerald-600" />
                <span>Form Pemeriksaan Malam (Pukul 23:00)</span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Pencatatan kepatuhan gembok gerbang dan keamanan rutin malam hari
              </p>
            </div>

            {nightSuccessMsg && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Laporan pemeriksaan malam berhasil disimpan.</span>
              </div>
            )}

            <form onSubmit={handleSaveNightCheck} className="space-y-3.5">
              <div className="space-y-2.5 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={gateLocked}
                    onChange={(e) => setGateLocked(e.target.checked)}
                    className="mt-0.5 rounded text-emerald-600 focus:ring-emerald-500"
                  />
                  <div>
                    <span className="font-semibold block text-slate-900">Gembok Gerbang Utama</span>
                    <span className="text-[11px] text-slate-500">
                      Rantai gembok terpasang rapat tepat pukul 23:00 WIB
                    </span>
                  </div>
                </label>

                <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={corridorLightsOk}
                    onChange={(e) => setCorridorLightsOk(e.target.checked)}
                    className="mt-0.5 rounded text-emerald-600 focus:ring-emerald-500"
                  />
                  <div>
                    <span className="font-semibold block text-slate-900">Penerangan Koridor &amp; Teras</span>
                    <span className="text-[11px] text-slate-500">
                      Lampu lantai 1 &amp; 2 serta area carport menyala baik
                    </span>
                  </div>
                </label>

                <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={cctvActive}
                    onChange={(e) => setCctvActive(e.target.checked)}
                    className="mt-0.5 rounded text-emerald-600 focus:ring-emerald-500"
                  />
                  <div>
                    <span className="font-semibold block text-slate-900">Kamera Pengawas (CCTV)</span>
                    <span className="text-[11px] text-slate-500">
                      Sistem CCTV area gerbang dan lorong online 24 jam
                    </span>
                  </div>
                </label>

                <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={noUnknownVehicles}
                    onChange={(e) => setNoUnknownVehicles(e.target.checked)}
                    className="mt-0.5 rounded text-emerald-600 focus:ring-emerald-500"
                  />
                  <div>
                    <span className="font-semibold block text-slate-900">Kendaraan Carport Terdata</span>
                    <span className="text-[11px] text-slate-500">
                      Seluruh motor milik penghuni putri, tidak ada kendaraan tak dikenal
                    </span>
                  </div>
                </label>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Catatan Ronda / Situasi Lingkungan
                </label>
                <textarea
                  rows={2}
                  value={nightNotes}
                  onChange={(e) => setNightNotes(e.target.value)}
                  placeholder="Contoh: Seluruh penghuni sudah berada di kost, kondisi aman terkendali."
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600 bg-white"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 rounded-xl text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 shadow-md flex items-center justify-center gap-1.5 transition-all cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>Simpan Laporan Piket Malam</span>
              </button>
            </form>
          </div>

          {/* Riwayat Pemeriksaan Malam */}
          <div className={`p-5 rounded-2xl border ${theme.cardBorder} ${theme.cardBg} shadow-xs space-y-4 lg:col-span-2`}>
            <div className="pb-2 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Log Riwayat Kontrol Keamanan Malam
                </h2>
                <p className="text-xs text-slate-500">
                  Catatan audit fisik harian oleh petugas keamanan dan pengelola
                </p>
              </div>
            </div>

            <div className="space-y-3">
              {nightChecks.map((chk) => (
                <div
                  key={chk.id}
                  className="p-3.5 rounded-xl border border-slate-200/90 bg-slate-50/50 space-y-2 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900 flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-emerald-600" />
                      {chk.date}
                    </span>
                    <span className="font-mono text-slate-500 text-[11px]">{chk.timestamp}</span>
                  </div>

                  <div className="flex flex-wrap gap-2 text-[11px]">
                    <span
                      className={`px-2 py-0.5 rounded font-semibold ${
                        chk.gateLocked ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'
                      }`}
                    >
                      Gerbang: {chk.gateLocked ? 'Terkunci 23:00' : 'Terbuka'}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded font-semibold ${
                        chk.corridorLightsOk ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      Lampu: {chk.corridorLightsOk ? 'Menyala Normal' : 'Ada yang Mati'}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded font-semibold ${
                        chk.cctvActive ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'
                      }`}
                    >
                      CCTV: {chk.cctvActive ? 'Online' : 'Offline'}
                    </span>
                  </div>

                  {chk.notes && (
                    <p className="text-slate-600 bg-white p-2 rounded-lg border border-slate-200/70 text-[11px]">
                      &ldquo;{chk.notes}&rdquo;
                    </p>
                  )}

                  <div className="text-[10px] text-slate-400 font-mono">
                    Petugas: {chk.officerName}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: PRIVASI DATA PENGHUNI (AES-256) */}
      {activeTab === 'privacy' && (
        <div className={`p-6 rounded-2xl border ${theme.cardBorder} ${theme.cardBg} shadow-xs space-y-4`}>
          <div className="space-y-1 pb-3 border-b border-slate-100">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-emerald-600" />
              <span>Perlindungan Privasi Identitas Penghuni Kost Putri</span>
            </h2>
            <p className="text-xs text-slate-500 max-w-2xl leading-relaxed">
              Sebagai kost khusus putri yang mengutamakan privasi, nomor KTP/NIK dan data pribadi sensitif seluruh penghuni dienkripsi menggunakan algoritma standar AES-256.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2 text-xs">
              <span className="font-bold text-slate-900 block">Status Kriptografi Data:</span>
              <ul className="space-y-1 text-slate-600 list-disc list-inside text-[11px]">
                <li>Algoritma: AES-256 (Advanced Encryption Standard)</li>
                <li>Masking NIK otomatis pada tampilan umum (hanya 4 digit akhir terlihat)</li>
                <li>Hanya Admin resmi (Pak Memed) yang berhak mendekripsi NIK lengkap</li>
                <li>Mencegah kebocoran data KTP penghuni wanita</li>
              </ul>
            </div>

            <div className="p-4 bg-emerald-50/70 border border-emerald-200/80 rounded-xl space-y-2 text-xs text-emerald-950">
              <span className="font-bold block">Pemberitahuan kepada Seluruh Penghuni:</span>
              <p className="text-[11px] leading-relaxed text-emerald-900">
                Data identitas Anda aman dan hanya digunakan untuk keperluan resmi pelaporan RT/RW dan pengamanan hunian Kost Putri Dewi.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: INPUT TAMU BARU */}
      {isAddGuestModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl border border-slate-200 animate-in fade-in-50">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-emerald-600" />
                <span>Pencatatan Buku Tamu Datang</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsAddGuestModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                ✕
              </button>
            </div>

            {formError && (
              <div className="p-2.5 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleCreateGuest} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    Nama Lengkap Tamu *
                  </label>
                  <input
                    type="text"
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                    placeholder="Contoh: Ibu Rahmawati"
                    required
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    Jenis Kelamin Tamu *
                  </label>
                  <select
                    value={guestGender}
                    onChange={(e) => setGuestGender(e.target.value as 'Pria' | 'Wanita')}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600 bg-white"
                  >
                    <option value="Pria">Pria (Wajib di Ruang Tamu Lt. 1)</option>
                    <option value="Wanita">Wanita</option>
                  </select>
                </div>
              </div>

              {guestGender === 'Pria' && (
                <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-xl text-[11px] text-rose-800 flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>
                    <b>Tata Tertib Kost Putri:</b> Tamu pria hanya diizinkan bertamu di ruang tamu bersama lt. 1 hingga maksimal pukul 21:00 WIB.
                  </span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    No. HP / WhatsApp Tamu
                  </label>
                  <input
                    type="tel"
                    value={guestPhone}
                    onChange={(e) => setGuestPhone(e.target.value)}
                    placeholder="081xxxxxxxxx"
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600 font-mono"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    Penghuni yang Dikunjungi *
                  </label>
                  <select
                    value={selectedTenantId}
                    onChange={(e) => setSelectedTenantId(e.target.value)}
                    required
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600 bg-white font-medium"
                  >
                    {activeTenants.map((t) => (
                      <option key={t.id} value={t.id}>
                        Kamar {t.roomNumber} - {t.fullName}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    Hubungan / Relasi
                  </label>
                  <select
                    value={relationship}
                    onChange={(e) => setRelationship(e.target.value as GuestRelationship)}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600 bg-white"
                  >
                    <option value="Keluarga/Orang Tua">Keluarga / Orang Tua</option>
                    <option value="Saudara Kandung">Saudara Kandung</option>
                    <option value="Teman">Teman Kuliah / Kantor</option>
                    <option value="Kurir Paket">Kurir Paket / Pengantar Barang</option>
                    <option value="Teknisi/Tukang">Teknisi / Tukang Servis</option>
                    <option value="Lainnya">Lainnya</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    Tujuan Kunjungan
                  </label>
                  <input
                    type="text"
                    value={purpose}
                    onChange={(e) => setPurpose(e.target.value)}
                    placeholder="Contoh: Mengantar dokumen / menjenguk"
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Catatan Tambahan
                </label>
                <input
                  type="text"
                  value={guestNotes}
                  onChange={(e) => setGuestNotes(e.target.value)}
                  placeholder="Catatan keamanan atau plat nomor kendaraan tamu"
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddGuestModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 shadow-md flex items-center gap-1.5 cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>Simpan Buku Tamu</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
