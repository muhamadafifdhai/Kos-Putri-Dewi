import React, { useState } from 'react';
import { useKost } from '../context/KostContext';
import { THEME_PRESETS } from '../utils/themeStyles';
import {
  BookOpen,
  Sparkles,
  CloudRain,
  GraduationCap,
  Moon,
  Wrench,
  CheckCircle2,
  AlertCircle,
  Plus,
  Trash2,
  Edit2,
  ArrowUp,
  ArrowDown,
  Save,
  RotateCcw,
  Megaphone,
  ShieldCheck,
  Check,
  X,
  Clock,
  Eye,
} from 'lucide-react';

interface SituationalPreset {
  id: string;
  name: string;
  icon: React.ComponentType<{ className?: string }>;
  tagline: string;
  color: string;
  badgeColor: string;
  notice: string;
  rules: string[];
}

const SITUATIONAL_PRESETS: SituationalPreset[] = [
  {
    id: 'normal',
    name: 'Suasana Normal / Standar',
    icon: Sparkles,
    tagline: 'Tata tertib harian operasional umum Kost Putri Dewi',
    color: 'from-emerald-50 to-teal-50 border-emerald-200 text-emerald-950',
    badgeColor: 'bg-emerald-100 text-emerald-800 border-emerald-300',
    notice: 'Tata tertib hunian berlaku standar harian. Jaga ketenangan, kebersihan bersama, dan keamanan gerbang.',
    rules: [
      'Khusus putri / mahasiswi & karyawati (tamu pria dilarang masuk lorong/kamar, hanya diterima di ruang tamu bersama hingga pukul 21:00 WIB).',
      'Jam malam gerbang ditutup pukul 23:00 WIB (akses kunci gerbang/kartu mandiri tersedia bagi penghuni lembur/shift malam).',
      'Parkiran luas gratis dan aman untuk motor serta mobil seluruh penghuni di bawah kanopi Alderon.',
      'Dapur bersama dijaga kebersihan, kerapian, dan keamanannya setelah digunakan (kompor dimatikan, piring dicuci).',
      'Dilarang merokok, membawa miras/narkoba di seluruh area kamar, lorong, dan fasilitas kost.',
      'Menjaga ketenangan dan kenyamanan bersama sesama penghuni putri (volume audio/laptop wajar).',
      'Pembayaran sewa maksimal tanggal 5 setiap bulannya melalui rekening BCA Pak Memed atau QRIS resmi.',
    ],
  },
  {
    id: 'exam',
    name: 'Minggu Ujian Kampus (UTS / UAS)',
    icon: GraduationCap,
    tagline: 'Ketenangan ekstra untuk konsentrasi belajar & istirahat mahasiswi',
    color: 'from-blue-50 to-indigo-50 border-blue-200 text-blue-950',
    badgeColor: 'bg-blue-100 text-blue-800 border-blue-300',
    notice: 'Mengingat sedang berlangsung Minggu Ujian Kampus (UTS/UAS), jam tenang diberlakukan lebih awal mulai pukul 20:00 WIB. Mohon saling menjaga keheningan untuk mendukung teman-teman yang sedang belajar.',
    rules: [
      'Jam tenang belajar diberlakukan mulai pukul 20:00 WIB (tidak ada suara keras/musik tanpa earphone di kamar & lorong).',
      'Tamu luar maksimal diterima di ruang tamu hingga pukul 20:00 WIB demi ketenangan penghuni lain yang sedang belajar.',
      'Ruang tamu dan teras dapat digunakan untuk belajar kelompok mahasiswi dengan tetap menjaga volume suara tenang.',
      'Khusus putri (tamu pria tetap dilarang masuk area lorong maupun kamar kost dalam kondisi apa pun).',
      'Akses WiFi internet fiber optic diprioritaskan untuk kebutuhan studi kuliah dan pengerjaan tugas ujian.',
      'Dapur bersama tetap dapat digunakan kapan pun untuk menyeduh kopi/teh malam dengan tenang.',
      'Pintu kamar harap selalu dikunci saat istirahat tidur malam.',
    ],
  },
  {
    id: 'rainy',
    name: 'Musim Hujan Lebat / Siaga Cuaca',
    icon: CloudRain,
    tagline: 'Penataan jemuran beratap, perlindungan kendaraan, & kebersihan lantai',
    color: 'from-sky-50 to-cyan-50 border-sky-200 text-sky-950',
    badgeColor: 'bg-sky-100 text-sky-800 border-sky-300',
    notice: 'Perhatian Cuaca Ekstrem: Musim hujan lebat disertai angin sedang berlangsung. Harap pastikan jemuran pakaian berada di area jemuran beratap dan kendaraan diparkir lebih ke dalam di bawah kanopi Alderon.',
    rules: [
      'Parkir kendaraan mobil & motor dimajukan ke bagian dalam kanopi Alderon agar terlindung dari tempias hujan lebat.',
      'Jemuran pakaian wajib ditaruh di area jemuran beratap; dilarang meninggalkan jemuran di area terbuka tanpa atap saat bepergian.',
      'Tutup rapat jendela kamar dan matikan AC/alat elektronik yang tidak digunakan saat meninggalkan kamar.',
      'Gunakan keset pembersih di pintu teras masuk utama; jangan berjalan dengan sandal basah di lantai keramik lorong.',
      'Pastikan pintu gerbang utama selalu tertutup rapat setelah keluar/masuk agar angin kencang tidak merusak engsel.',
      'Laporkan segera ke pengelola jika terdapat kebocoran tempias atau genangan di sekitar area umum.',
      'Ketentuan tamu dan jam malam tetap berlaku seperti biasa.',
    ],
  },
  {
    id: 'ramadhan',
    name: 'Bulan Suci Ramadhan',
    icon: Moon,
    tagline: 'Penyesuaian jam dapur sahur subuh & ketenangan ibadah malam',
    color: 'from-amber-50 to-orange-50 border-amber-200 text-amber-950',
    badgeColor: 'bg-amber-100 text-amber-800 border-amber-300',
    notice: 'Marhaban Ya Ramadhan: Dapur bersama dibuka aktif lebih awal mulai pukul 03:00 WIB untuk persiapan sahur. Mari saling bertoleransi dan menjaga keheningan saat waktu ibadah malam dan waktu istirahat.',
    rules: [
      'Dapur bersama aktif dibuka mulai pukul 03:00 WIB untuk keperluan sahur bersama para penghuni yang berpuasa.',
      'Harap memberi label nama pada makanan/takjil yang disimpan di dalam kulkas 2 pintu bersama.',
      'Menjaga ketenangan dan keheningan pada waktu istirahat malam dan setelah sahur pukul 04:30 - 07:00 WIB.',
      'Ruang tamu dapat digunakan untuk buka puasa bersama sesama penghuni putri dengan izin pengelola.',
      'Tamu pria tetap dilarang masuk ke area lorong dan kamar dalam suasana apa pun.',
      'Selalu bersihkan kompor, wastafel, dan rapikan kembali peralatan dapur setelah sahur maupun buka puasa.',
      'Pintu gerbang ditutup malam pukul 23:00 WIB; kunci mandiri tersedia bagi yang mengikuti ibadah malam.',
    ],
  },
  {
    id: 'renovation',
    name: 'Renovasi / Perbaikan Fasilitas',
    icon: Wrench,
    tagline: 'Pemberitahuan teknisi resmi masuk area umum & jam kerja perbaikan',
    color: 'from-purple-50 to-pink-50 border-purple-200 text-purple-950',
    badgeColor: 'bg-purple-100 text-purple-800 border-purple-300',
    notice: 'Pemberitahuan Perbaikan: Sedang dilakukan maintenance/perbaikan fasilitas kost di area umum oleh teknisi resmi didampingi staf Pak Supartono pada pukul 09:00 - 16:00 WIB. Mohon maaf atas ketidaknyamanan suara.',
    rules: [
      'Pekerjaan teknisi hanya dilakukan pada jam kerja siang (09:00 - 16:00 WIB) dan selalu didampingi oleh staf pengelola.',
      'Penghuni wajib mengunci pintu kamar masing-masing saat keluar atau saat berada di dalam kamar.',
      'Fasilitas yang sedang dalam tahap perbaikan bertanda [Dalam Perbaikan] dilarang digunakan sementara waktu.',
      'Barang-barang pribadi di lorong atau area umum harap dimasukkan ke dalam kamar masing-masing.',
      'Teknisi dilarang memasuki kamar pribadi penghuni kecuali dengan izin dan kehadiran langsung dari penghuni kamar.',
      'Pengelola menjamin keamanan seluruh barang dan area kost selama proses perbaikan berlangsung.',
    ],
  },
];

export const AdminRulesManager: React.FC = () => {
  const { config, updateKostConfig, currentUser, themeTemplate, addAuditLog } = useKost();
  const theme = THEME_PRESETS[themeTemplate];

  // Editable Rules List
  const [rulesList, setRulesList] = useState<string[]>(config.rules || []);
  const [situationalNotice, setSituationalNotice] = useState<string>(config.situationalNotice || '');
  const [currentModeName, setCurrentModeName] = useState<string>(config.situationalModeName || 'Suasana Normal / Standar');

  // Input New Rule
  const [newRuleInput, setNewRuleInput] = useState('');

  // Editing Rule Inline
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editingText, setEditingText] = useState('');

  // Success Feedback Alert
  const [saveSuccessMessage, setSaveSuccessMessage] = useState<string | null>(null);

  // Apply Situational Preset
  const handleApplyPreset = (preset: SituationalPreset) => {
    setRulesList([...preset.rules]);
    setSituationalNotice(preset.notice);
    setCurrentModeName(preset.name);
    setSaveSuccessMessage(`Preset "${preset.name}" dipilih. Klik "Simpan & Terapkan" untuk memperbarui halaman penghuni.`);
  };

  // Add Single New Rule
  const handleAddRule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRuleInput.trim()) return;
    setRulesList((prev) => [...prev, newRuleInput.trim()]);
    setNewRuleInput('');
  };

  // Delete Rule
  const handleDeleteRule = (index: number) => {
    setRulesList((prev) => prev.filter((_, idx) => idx !== index));
  };

  // Start Editing Rule Inline
  const handleStartEdit = (index: number) => {
    setEditingIndex(index);
    setEditingText(rulesList[index]);
  };

  // Save Inline Edit
  const handleSaveEdit = (index: number) => {
    if (!editingText.trim()) return;
    setRulesList((prev) => prev.map((r, idx) => (idx === index ? editingText.trim() : r)));
    setEditingIndex(null);
    setEditingText('');
  };

  // Move Rule Up / Down
  const handleMoveRule = (index: number, direction: 'up' | 'down') => {
    if (direction === 'up' && index === 0) return;
    if (direction === 'down' && index === rulesList.length - 1) return;

    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    const updated = [...rulesList];
    const temp = updated[index];
    updated[index] = updated[targetIndex];
    updated[targetIndex] = temp;
    setRulesList(updated);
  };

  // Save Everything to KostContext
  const handleSaveToSystem = () => {
    const nowStr = new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date());

    updateKostConfig({
      rules: rulesList,
      situationalNotice: situationalNotice.trim() || undefined,
      situationalModeName: currentModeName,
      rulesLastUpdated: nowStr,
    });

    addAuditLog(
      'UPDATE_RULES',
      `Pemilik [${currentUser.name}] memperbarui tata tertib hunian. Mode: [${currentModeName}]. Total ${rulesList.length} butir aturan.`,
      'PARAMETERIZED_SQL'
    );

    setSaveSuccessMessage('Tata tertib berhasil diperbarui dan telah diterapkan langsung ke portal seluruh penghuni!');
    setTimeout(() => {
      setSaveSuccessMessage(null);
    }, 4500);
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Header Banner */}
      <div className="p-5 rounded-2xl border border-slate-200 bg-white shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-emerald-600" />
            <span>Tata Tertib Kost</span>
          </h2>
          <p className="text-xs text-slate-500">
            Aturan hunian otomatis tampil di portal penghuni dan kwitansi sewa. Mode aktif: <span className="font-semibold text-emerald-700">{currentModeName}</span>
          </p>
        </div>

        <button
          type="button"
          onClick={handleSaveToSystem}
          className="py-2 px-4 rounded-xl text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 shadow-sm flex items-center gap-2 transition-colors cursor-pointer self-start md:self-auto"
        >
          <Save className="w-4 h-4 text-emerald-400" />
          <span>Simpan Perubahan</span>
        </button>
      </div>

      {/* Success Notification Alert */}
      {saveSuccessMessage && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs sm:text-sm rounded-xl flex items-start gap-3 shadow-xs animate-in fade-in-50">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          <div className="flex-1 font-semibold leading-relaxed">{saveSuccessMessage}</div>
          <button
            type="button"
            onClick={() => setSaveSuccessMessage(null)}
            className="text-emerald-700 hover:text-emerald-950 font-bold text-xs"
          >
            ✕
          </button>
        </div>
      )}

      {/* 1-CLICK SITUATIONAL PRESETS */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-emerald-600" />
              <span>Pilih Suasana / Situasi Saat Ini (Preset 1-Klik)</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Klik salah satu situasi di bawah untuk otomatis menyesuaikan butir aturan dan maklumat:
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {SITUATIONAL_PRESETS.map((preset) => {
            const Icon = preset.icon;
            const isSelected = currentModeName === preset.name;
            return (
              <div
                key={preset.id}
                onClick={() => handleApplyPreset(preset)}
                className={`p-4 rounded-2xl border-2 transition-colors cursor-pointer flex flex-col justify-between gap-3 ${
                  isSelected
                    ? 'border-emerald-600 bg-emerald-50/60 shadow-xs'
                    : 'border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="p-2 rounded-xl bg-white border border-slate-200 shadow-2xs">
                      <Icon className="w-5 h-5 text-slate-700" />
                    </div>
                    {isSelected && (
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-600 text-white">
                        Sedang Aktif
                      </span>
                    )}
                  </div>
                  <div>
                    <h4 className="text-xs sm:text-sm font-bold text-slate-900">{preset.name}</h4>
                    <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">{preset.tagline}</p>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-emerald-700 font-semibold">
                  <span>{preset.rules.length} Aturan Khusus</span>
                  <span className="hover:underline">Pilih Preset →</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* MAKLUMAT KHUSUS DARI PEMILIK (SITUATIONAL NOTICE BANNER) */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-amber-50 text-amber-700">
              <Megaphone className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Maklumat Suasana Khusus dari Pemilik</h3>
              <p className="text-xs text-slate-500">Pesan langsung dari Pak Memed yang tampil di atas tata tertib halaman penghuni</p>
            </div>
          </div>

          {situationalNotice && (
            <button
              type="button"
              onClick={() => setSituationalNotice('')}
              className="text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer transition-colors"
            >
              Hapus Maklumat
            </button>
          )}
        </div>

        <div className="space-y-2">
          <textarea
            rows={3}
            value={situationalNotice}
            onChange={(e) => setSituationalNotice(e.target.value)}
            placeholder="Tulis maklumat khusus situasi saat ini (misal: Perhatian cuaca hujan lebat, minggu ujian tenang, perbaikan fasilitas, dll)..."
            className="w-full text-xs sm:text-sm px-4 py-3 rounded-2xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-amber-500 bg-slate-50 text-slate-900 leading-relaxed font-sans"
          />
          <p className="text-[11px] text-slate-400">
            Maklumat ini akan otomatis muncul sebagai kotak pengumuman resmi bertanda kuning/emas di tab tata tertib portal penghuni.
          </p>
        </div>
      </div>

      {/* LIVE RULES LIST EDITOR */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-emerald-600" />
              <span>Daftar Butir Tata Tertib Aktif ({rulesList.length} Poin)</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Anda dapat mengedit teks, mengubah urutan (naik/turun), atau menghapus aturan:
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleSaveToSystem}
              className="py-2 px-4 rounded-xl text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <Save className="w-3.5 h-3.5 text-emerald-400" />
              <span>Simpan Perubahan</span>
            </button>
          </div>
        </div>

        {/* List of Rules */}
        <div className="space-y-2.5">
          {rulesList.map((rule, index) => {
            const isEditing = editingIndex === index;

            return (
              <div
                key={index}
                className="p-3.5 rounded-2xl border border-slate-200 bg-slate-50/80 hover:bg-white hover:border-slate-300 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 group"
              >
                <div className="flex items-start gap-3 flex-1">
                  <span className="w-6 h-6 rounded-lg bg-emerald-100 text-emerald-800 text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                    {index + 1}
                  </span>

                  {isEditing ? (
                    <div className="flex-1 space-y-2">
                      <input
                        type="text"
                        value={editingText}
                        onChange={(e) => setEditingText(e.target.value)}
                        autoFocus
                        className="w-full text-xs sm:text-sm px-3 py-2 rounded-xl border border-emerald-500 focus:outline-none bg-white text-slate-900"
                      />
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleSaveEdit(index)}
                          className="py-1 px-3 rounded-lg text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 flex items-center gap-1 cursor-pointer"
                        >
                          <Check className="w-3 h-3" />
                          <span>Simpan</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingIndex(null)}
                          className="py-1 px-3 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-200 cursor-pointer"
                        >
                          Batal
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs sm:text-sm text-slate-800 leading-relaxed flex-1">
                      {rule}
                    </p>
                  )}
                </div>

                {!isEditing && (
                  <div className="flex items-center gap-1 shrink-0 self-end sm:self-center">
                    <button
                      type="button"
                      disabled={index === 0}
                      onClick={() => handleMoveRule(index, 'up')}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-slate-800 hover:bg-slate-200 disabled:opacity-30 cursor-pointer transition-colors"
                      title="Geser Naik"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      disabled={index === rulesList.length - 1}
                      onClick={() => handleMoveRule(index, 'down')}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-slate-800 hover:bg-slate-200 disabled:opacity-30 cursor-pointer transition-colors"
                      title="Geser Turun"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleStartEdit(index)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 cursor-pointer transition-colors"
                      title="Edit Kalimat Aturan"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDeleteRule(index)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer transition-colors"
                      title="Hapus Aturan"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Form Tambah Butir Aturan Baru */}
        <form onSubmit={handleAddRule} className="pt-4 border-t border-slate-100 space-y-3">
          <label className="text-xs font-bold text-slate-700 block">
            + Tambah Poin Tata Tertib Baru:
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={newRuleInput}
              onChange={(e) => setNewRuleInput(e.target.value)}
              placeholder="Ketik butir tata tertib baru yang ingin ditambahkan..."
              className="flex-1 text-xs sm:text-sm px-4 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-slate-50 text-slate-900"
            />
            <button
              type="submit"
              className="py-2.5 px-4 rounded-xl text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah</span>
            </button>
          </div>
        </form>
      </div>

      {/* Footer Save Button */}
      <div className="p-5 rounded-3xl bg-slate-100 border border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2 text-xs text-slate-600">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>
            Setiap perubahan yang disimpan akan langsung tampak secara instan saat penghuni membuka tab peraturan kost.
          </span>
        </div>

        <button
          type="button"
          onClick={handleSaveToSystem}
          className="w-full sm:w-auto py-3 px-6 rounded-2xl text-xs sm:text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 active:scale-98 shadow-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <Save className="w-4 h-4 text-emerald-400" />
          <span>Simpan &amp; Terapkan Sekarang</span>
        </button>
      </div>
    </div>
  );
};
