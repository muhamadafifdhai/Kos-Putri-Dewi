import React, { useState } from 'react';
import { useKost } from '../context/KostContext';
import { Announcement, AnnouncementCategory, AnnouncementAudience } from '../types/kost';
import { THEME_PRESETS } from '../utils/themeStyles';
import {
  Megaphone,
  Pin,
  Plus,
  Trash2,
  AlertTriangle,
  Wrench,
  ShieldCheck,
  CreditCard,
  Info,
  Calendar,
  Send,
  Share2,
  CheckCircle2,
  X,
  Eye,
  MessageCircle,
  Users,
  Layers,
  Sparkles,
} from 'lucide-react';

export const AdminAnnouncementCenter: React.FC = () => {
  const {
    announcements,
    addAnnouncement,
    deleteAnnouncement,
    togglePinAnnouncement,
    currentUser,
    config,
    themeTemplate,
  } = useKost();
  const theme = THEME_PRESETS[themeTemplate];

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedFilter, setSelectedFilter] = useState<string>('all');
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Form State
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState<AnnouncementCategory>('general');
  const [targetAudience, setTargetAudience] = useState<AnnouncementAudience>('all');
  const [isPinned, setIsPinned] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [successToast, setSuccessToast] = useState<string | null>(null);

  // Quick Preset Templates
  const applyTemplate = (type: 'water' | 'guest' | 'rent' | 'ac' | 'fogging') => {
    switch (type) {
      case 'water':
        setTitle('Pembersihan & Kuras Tandon Air Rutin');
        setCategory('maintenance');
        setTargetAudience('all');
        setIsPinned(true);
        setContent(
          'Diberitahukan kepada seluruh penghuni Kost Putri Dewi, pada hari Sabtu mendatang pukul 09.00 - 12.00 WIB akan dilaksanakan pengurasan tandon air utama. Aliran air akan dihentikan sementara. Mohon menampung cadangan air secukupnya di kamar mandi masing-masing sebelum jam tersebut.'
        );
        break;
      case 'guest':
        setTitle('Ketertiban Tamu & Penguncian Gerbang Malam');
        setCategory('security');
        setTargetAudience('all');
        setIsPinned(true);
        setContent(
          'Demi kenyamanan dan privasi seluruh penghuni putri, tamu pria hanya diperkenankan di ruang tamu/gazebo depan maksimal hingga pukul 21.00 WIB. Gerbang utama dikunci pukul 23.00 WIB. Bagi penghuni yang pulang malam mohon mengunci kembali gembok gerbang dengan rapat.'
        );
        break;
      case 'rent':
        setTitle('Pembukaan Pembayaran Sewa Kamar Bulan Depan');
        setCategory('payment');
        setTargetAudience('all');
        setIsPinned(false);
        setContent(
          'Tagihan sewa kost bulan depan sudah dapat dilihat pada menu Tagihan di portal mandiri ini. Pembayaran dapat ditransfer via rekening Bank BCA pengelola sebelum tanggal jatuh tempo. Kwitansi resmi otomatis terbit setelah pembayaran diverifikasi.'
        );
        break;
      case 'ac':
        setTitle('Jadwal Cuci AC & Pengecekan Kelistrikan');
        setCategory('maintenance');
        setTargetAudience('all');
        setIsPinned(false);
        setContent(
          'Akan dilaksanakan servis cuci AC berkala dan pengecekan kelistrikan kamar secara bertahap pada hari Minggu mulai pukul 10.00 WIB didampingi oleh pengelola kost. Mohon penghuni merapikan area sekitar AC kamar.'
        );
        break;
      case 'fogging':
        setTitle('Penyemprotan Disinfektan & Fogging Nyamuk DBD');
        setCategory('urgent');
        setTargetAudience('all');
        setIsPinned(true);
        setContent(
          'Sebagai langkah pencegahan demam berdarah (DBD), akan diadakan fogging area lorong dan halaman kost pada hari Minggu pukul 07.30 WIB. Mohon jendela dan pintu kamar ditutup rapat selama proses pengasapan.'
        );
        break;
    }
    setErrorMsg('');
  };

  const handleOpenModal = () => {
    setTitle('');
    setContent('');
    setCategory('general');
    setTargetAudience('all');
    setIsPinned(false);
    setErrorMsg('');
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setErrorMsg('Judul pengumuman wajib diisi');
      return;
    }
    if (!content.trim()) {
      setErrorMsg('Isi pesan pengumuman wajib diisi');
      return;
    }

    const res = addAnnouncement({
      title: title.trim(),
      content: content.trim(),
      category,
      targetAudience,
      isPinned,
      author: `${currentUser.name} (${currentUser.role === 'admin' ? 'Pemilik Kost' : 'Staff'})`,
    });

    if (res.success) {
      setIsModalOpen(false);
      setSuccessToast(res.message);
      setTimeout(() => setSuccessToast(null), 3500);
    }
  };

  const handleDelete = (id: string) => {
    deleteAnnouncement(id);
    setDeleteConfirmId(null);
  };

  // Generate WhatsApp Share Link for Kost Group
  const getWhatsAppShareUrl = (ann: Announcement) => {
    const text = `📢 *PENGUMUMAN KOST PUTRI DEWI*\n` +
      `📌 *${ann.title}*\n` +
      `Kategori: ${ann.category.toUpperCase()} | Sasaran: ${ann.targetAudience === 'all' ? 'Semua Kamar' : ann.targetAudience === 'floor1' ? 'Lantai 1' : 'Lantai 2'}\n\n` +
      `${ann.content}\n\n` +
      `_Diumumkan oleh: ${ann.author} (${ann.createdAt} WIB)_\n` +
      `Silakan cek detail kwitansi & layanan di Portal Mandiri Penghuni Kost Putri Dewi.`;
    return `https://wa.me/?text=${encodeURIComponent(text)}`;
  };

  const handleCopyText = (ann: Announcement) => {
    const text = `[PENGUMUMAN KOST PUTRI DEWI]\n${ann.title}\n\n${ann.content}\n\n(${ann.author} - ${ann.createdAt})`;
    navigator.clipboard.writeText(text);
    setCopiedId(ann.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Category Helpers
  const getCategoryConfig = (cat: AnnouncementCategory) => {
    switch (cat) {
      case 'urgent':
        return {
          label: 'Mendesak / Urgent',
          icon: AlertTriangle,
          badgeBg: 'bg-red-50 text-red-700 border-red-200',
          dotBg: 'bg-red-500',
          borderColor: 'border-l-red-500',
        };
      case 'maintenance':
        return {
          label: 'Pemeliharaan Fasilitas',
          icon: Wrench,
          badgeBg: 'bg-amber-50 text-amber-800 border-amber-200',
          dotBg: 'bg-amber-500',
          borderColor: 'border-l-amber-500',
        };
      case 'security':
        return {
          label: 'Tata Tertib & Keamanan',
          icon: ShieldCheck,
          badgeBg: 'bg-purple-50 text-purple-700 border-purple-200',
          dotBg: 'bg-purple-500',
          borderColor: 'border-l-purple-500',
        };
      case 'payment':
        return {
          label: 'Info Pembayaran Sewa',
          icon: CreditCard,
          badgeBg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
          dotBg: 'bg-emerald-500',
          borderColor: 'border-l-emerald-500',
        };
      case 'event':
        return {
          label: 'Kegiatan Bersama',
          icon: Sparkles,
          badgeBg: 'bg-purple-50 text-purple-700 border-purple-200',
          dotBg: 'bg-purple-500',
          borderColor: 'border-l-purple-500',
        };
      case 'general':
      default:
        return {
          label: 'Informasi Umum',
          icon: Info,
          badgeBg: 'bg-blue-50 text-blue-700 border-blue-200',
          dotBg: 'bg-blue-500',
          borderColor: 'border-l-blue-500',
        };
    }
  };

  // Filtered announcements
  const filteredAnnouncements = announcements.filter((a) => {
    if (selectedFilter === 'all') return true;
    if (selectedFilter === 'pinned') return a.isPinned;
    return a.category === selectedFilter;
  });

  const pinnedCount = announcements.filter((a) => a.isPinned).length;

  return (
    <div className={`p-5 sm:p-6 rounded-2xl border ${theme.cardBorder} ${theme.cardBg} shadow-xs space-y-5`}>
      {/* Toast Notification */}
      {successToast && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-2xl flex items-center gap-3 border border-slate-700 animate-in fade-in slide-in-from-bottom-3">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <p className="text-xs font-medium">{successToast}</p>
        </div>
      )}

      {/* Card Header & Main Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0 shadow-xs">
            <Megaphone className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className={`text-base font-bold ${theme.textPrimary}`}>
                Pengumuman Penghuni
              </h2>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                {announcements.length} Info
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Informasi resmi yang otomatis tampil di portal seluruh kamar penghuni.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleOpenModal}
          className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center justify-center gap-1.5 shadow-xs transition-colors cursor-pointer active:scale-98 shrink-0"
        >
          <Plus className="w-4 h-4 text-emerald-400" />
          <span>+ Buat Pengumuman</span>
        </button>
      </div>

      {/* Filter Tabs & Stats Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
          <button
            type="button"
            onClick={() => setSelectedFilter('all')}
            className={`px-3 py-1.5 rounded-lg font-semibold transition-colors cursor-pointer ${
              selectedFilter === 'all'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Semua ({announcements.length})
          </button>
          <button
            type="button"
            onClick={() => setSelectedFilter('pinned')}
            className={`px-3 py-1.5 rounded-lg font-semibold transition-colors flex items-center gap-1 cursor-pointer ${
              selectedFilter === 'pinned'
                ? 'bg-white text-amber-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Pin className="w-3 h-3 fill-amber-500 text-amber-500" />
            <span>Disematkan ({pinnedCount})</span>
          </button>
          <button
            type="button"
            onClick={() => setSelectedFilter('urgent')}
            className={`px-3 py-1.5 rounded-lg font-semibold transition-colors cursor-pointer ${
              selectedFilter === 'urgent'
                ? 'bg-white text-red-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Mendesak
          </button>
          <button
            type="button"
            onClick={() => setSelectedFilter('maintenance')}
            className={`px-3 py-1.5 rounded-lg font-semibold transition-colors cursor-pointer ${
              selectedFilter === 'maintenance'
                ? 'bg-white text-amber-800 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Pemeliharaan
          </button>
          <button
            type="button"
            onClick={() => setSelectedFilter('security')}
            className={`px-3 py-1.5 rounded-lg font-semibold transition-colors cursor-pointer ${
              selectedFilter === 'security'
                ? 'bg-white text-purple-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Tata Tertib
          </button>
          <button
            type="button"
            onClick={() => setSelectedFilter('payment')}
            className={`px-3 py-1.5 rounded-lg font-semibold transition-colors cursor-pointer ${
              selectedFilter === 'payment'
                ? 'bg-white text-emerald-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Pembayaran
          </button>
        </div>

        <span className="text-[11px] text-slate-400 font-mono hidden md:inline">
          Otomatis tersinkronisasi ke portal mandiri penghuni
        </span>
      </div>

      {/* Announcements List */}
      {filteredAnnouncements.length === 0 ? (
        <div className="py-10 text-center border border-dashed border-slate-200 rounded-2xl bg-slate-50/50">
          <Megaphone className="w-10 h-10 text-slate-300 mx-auto mb-2" />
          <p className="text-xs font-semibold text-slate-600">Tidak ada pesan broadcast pada kategori ini</p>
          <p className="text-[11px] text-slate-400 mt-0.5">
            Klik tombol &quot;Buat Broadcast Baru&quot; di atas untuk menyiarkan informasi ke penghuni.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredAnnouncements.map((ann) => {
            const catConfig = getCategoryConfig(ann.category);
            const CatIcon = catConfig.icon;

            return (
              <div
                key={ann.id}
                className={`p-4 sm:p-5 rounded-xl border border-slate-200/90 bg-white hover:border-slate-300 transition-all shadow-xs border-l-4 ${catConfig.borderColor}`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1.5 flex-1">
                    {/* Badges Bar */}
                    <div className="flex flex-wrap items-center gap-2 text-[11px]">
                      {ann.isPinned && (
                        <span className="inline-flex items-center gap-1 font-bold px-2 py-0.5 rounded-md bg-amber-50 text-amber-700 border border-amber-200">
                          <Pin className="w-3 h-3 fill-amber-500 text-amber-500" />
                          <span>Disematkan</span>
                        </span>
                      )}

                      <span className={`inline-flex items-center gap-1 font-semibold px-2 py-0.5 rounded-md border ${catConfig.badgeBg}`}>
                        <CatIcon className="w-3 h-3" />
                        <span>{catConfig.label}</span>
                      </span>

                      <span className="inline-flex items-center gap-1 text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md">
                        <Users className="w-3 h-3 text-slate-500" />
                        <span>
                          Sasaran: {ann.targetAudience === 'all' ? 'Semua Kamar' : ann.targetAudience === 'floor1' ? 'Lantai 1 Saja' : 'Lantai 2 Saja'}
                        </span>
                      </span>

                      <span className="text-slate-400 font-mono text-[10px] ml-auto">
                        {ann.createdAt} WIB
                      </span>
                    </div>

                    {/* Title */}
                    <h3 className="text-sm sm:text-base font-bold text-slate-900 leading-snug">
                      {ann.title}
                    </h3>

                    {/* Content */}
                    <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-line pt-1">
                      {ann.content}
                    </p>

                    {/* Author Stamp */}
                    <div className="pt-2 flex items-center gap-1.5 text-[11px] text-slate-400">
                      <span>Diumumkan oleh:</span>
                      <span className="font-semibold text-slate-600">{ann.author}</span>
                    </div>
                  </div>

                  {/* Actions Right Side */}
                  <div className="flex items-center sm:flex-col gap-1.5 shrink-0 border-t sm:border-t-0 pt-2 sm:pt-0 border-slate-100">
                    {/* Share to WhatsApp Group */}
                    <a
                      href={getWhatsAppShareUrl(ann)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[11px] font-semibold flex items-center gap-1.5 transition-colors border border-emerald-200/80"
                      title="Kirim pesan ini ke grup WhatsApp penghuni"
                    >
                      <MessageCircle className="w-3.5 h-3.5 text-emerald-600" />
                      <span className="hidden sm:inline">Kirim ke WA</span>
                    </a>

                    {/* Copy Text */}
                    <button
                      type="button"
                      onClick={() => handleCopyText(ann)}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-600 text-[11px] font-semibold flex items-center gap-1.5 transition-colors border border-slate-200 cursor-pointer"
                      title="Salin teks pengumuman"
                    >
                      {copiedId === ann.id ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          <span className="text-emerald-600">Disalin!</span>
                        </>
                      ) : (
                        <>
                          <Share2 className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">Salin</span>
                        </>
                      )}
                    </button>

                    {/* Pin/Unpin */}
                    <button
                      type="button"
                      onClick={() => togglePinAnnouncement(ann.id)}
                      className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold flex items-center gap-1.5 transition-colors border cursor-pointer ${
                        ann.isPinned
                          ? 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100'
                          : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                      }`}
                      title={ann.isPinned ? 'Lepas sematan' : 'Sematkan di atas portal penghuni'}
                    >
                      <Pin className={`w-3.5 h-3.5 ${ann.isPinned ? 'fill-amber-500 text-amber-500' : ''}`} />
                      <span className="hidden sm:inline">{ann.isPinned ? 'Lepas Pin' : 'Sematkan'}</span>
                    </button>

                    {/* Delete */}
                    {deleteConfirmId === ann.id ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleDelete(ann.id)}
                          className="px-2 py-1 bg-red-600 text-white rounded-md text-[10px] font-bold hover:bg-red-700 cursor-pointer"
                        >
                          Hapus
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteConfirmId(null)}
                          className="px-2 py-1 bg-slate-200 text-slate-700 rounded-md text-[10px] hover:bg-slate-300 cursor-pointer"
                        >
                          Batal
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setDeleteConfirmId(ann.id)}
                        className="p-1.5 rounded-lg hover:bg-red-50 text-slate-400 hover:text-red-600 transition-colors cursor-pointer"
                        title="Hapus pengumuman ini"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal: Create Broadcast Announcement */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 my-8 animate-in fade-in zoom-in-95 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center">
                  <Megaphone className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Kirim Pesan Broadcast ke Seluruh Penghuni
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Pesan akan otomatis tampil saat penghuni membuka portal mandiri mereka.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Quick Templates Picker */}
            <div className="mb-4 bg-slate-50 p-3 rounded-xl border border-slate-200/80">
              <span className="text-[11px] font-bold text-slate-700 flex items-center gap-1 mb-2">
                <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                <span>Pilih Template Cepat (1-Klik Isi):</span>
              </span>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => applyTemplate('water')}
                  className="px-2.5 py-1 bg-white hover:bg-amber-50 hover:text-amber-800 border border-slate-200 text-slate-700 rounded-lg text-[11px] font-medium transition-colors cursor-pointer"
                >
                  💧 Kuras Tandon Air
                </button>
                <button
                  type="button"
                  onClick={() => applyTemplate('guest')}
                  className="px-2.5 py-1 bg-white hover:bg-purple-50 hover:text-purple-800 border border-slate-200 text-slate-700 rounded-lg text-[11px] font-medium transition-colors cursor-pointer"
                >
                  🛡️ Jam Malam & Tamu
                </button>
                <button
                  type="button"
                  onClick={() => applyTemplate('rent')}
                  className="px-2.5 py-1 bg-white hover:bg-emerald-50 hover:text-emerald-800 border border-slate-200 text-slate-700 rounded-lg text-[11px] font-medium transition-colors cursor-pointer"
                >
                  💳 Pembayaran Sewa
                </button>
                <button
                  type="button"
                  onClick={() => applyTemplate('ac')}
                  className="px-2.5 py-1 bg-white hover:bg-blue-50 hover:text-blue-800 border border-slate-200 text-slate-700 rounded-lg text-[11px] font-medium transition-colors cursor-pointer"
                >
                  ❄️ Servis Cuci AC
                </button>
                <button
                  type="button"
                  onClick={() => applyTemplate('fogging')}
                  className="px-2.5 py-1 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 rounded-lg text-[11px] font-medium transition-colors cursor-pointer"
                >
                  🚨 Fogging DBD
                </button>
              </div>
            </div>

            {errorMsg && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              {/* Title */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Judul Pengumuman <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Contoh: Pemadaman Air Sementara untuk Kuras Tandon"
                  className="w-full p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white font-medium text-slate-800"
                  required
                />
              </div>

              {/* Category & Audience Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Kategori Pengumuman
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as AnnouncementCategory)}
                    className="w-full p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white text-slate-800 font-medium cursor-pointer"
                  >
                    <option value="general">📢 Informasi Umum</option>
                    <option value="urgent">🚨 Mendesak / Urgent</option>
                    <option value="maintenance">🔧 Pemeliharaan Fasilitas</option>
                    <option value="security">🛡️ Tata Tertib & Keamanan</option>
                    <option value="payment">💳 Pembayaran Sewa</option>
                    <option value="event">🎉 Kegiatan Bersama</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Target Sasaran Penghuni
                  </label>
                  <select
                    value={targetAudience}
                    onChange={(e) => setTargetAudience(e.target.value as AnnouncementAudience)}
                    className="w-full p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white text-slate-800 font-medium cursor-pointer"
                  >
                    <option value="all">Semua Penghuni (Lantai 1 & 2)</option>
                    <option value="floor1">Khusus Penghuni Lantai 1</option>
                    <option value="floor2">Khusus Penghuni Lantai 2</option>
                  </select>
                </div>
              </div>

              {/* Content Textarea */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block font-bold text-slate-700">
                    Isi Pesan Broadcast <span className="text-red-500">*</span>
                  </label>
                  <span className="text-[10px] text-slate-400 font-mono">
                    {content.length} karakter
                  </span>
                </div>
                <textarea
                  rows={5}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Tuliskan detail pengumuman, waktu pelaksanaan, himbauan, dan kontak penanggung jawab..."
                  className="w-full p-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white text-slate-800 leading-relaxed font-normal"
                  required
                />
              </div>

              {/* Pin Toggle Checkbox */}
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Pin className={`w-4 h-4 ${isPinned ? 'fill-amber-500 text-amber-500' : 'text-slate-400'}`} />
                  <div>
                    <span className="font-bold text-slate-800 block">
                      Sematkan di Bagian Teratas Portal
                    </span>
                    <span className="text-[11px] text-slate-500 block">
                      Pesan akan tampil sebagai banner prioritas utama di portal penghuni.
                    </span>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={isPinned}
                  onChange={(e) => setIsPinned(e.target.checked)}
                  className="w-4 h-4 text-emerald-600 rounded-sm focus:ring-emerald-500 cursor-pointer"
                />
              </div>

              {/* Live Preview Box */}
              {title && (
                <div className="mt-3 p-3 rounded-xl bg-emerald-50/70 border border-emerald-200">
                  <span className="text-[10px] font-bold text-emerald-800 flex items-center gap-1 mb-1">
                    <Eye className="w-3 h-3 text-emerald-600" />
                    <span>Pratinjau Tampilan di Portal Penghuni:</span>
                  </span>
                  <div className="bg-white p-3 rounded-lg border border-emerald-100 shadow-2xs space-y-1">
                    <div className="flex items-center gap-1.5 text-[10px] text-slate-400">
                      {isPinned && <span className="font-bold text-amber-600">📌 Disematkan</span>}
                      <span>·</span>
                      <span className="font-semibold text-emerald-700">{category.toUpperCase()}</span>
                    </div>
                    <h4 className="font-bold text-slate-900 text-xs">{title}</h4>
                    <p className="text-[11px] text-slate-600 line-clamp-2">
                      {content || 'Isi pengumuman...'}
                    </p>
                  </div>
                </div>
              )}

              {/* Actions Footer */}
              <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 font-semibold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold flex items-center gap-2 shadow-xs transition-colors cursor-pointer active:scale-98"
                >
                  <Send className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Publikasikan &amp; Siarkan Sekarang</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
