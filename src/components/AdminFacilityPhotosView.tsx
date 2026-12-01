import React, { useState, useRef } from 'react';
import { useKost } from '../context/KostContext';
import { ProofPhoto, ProofPhotoCategory } from '../types/kost';
import {
  Camera,
  Upload,
  Trash2,
  Edit2,
  Plus,
  CheckCircle2,
  Sparkles,
  BedDouble,
  Utensils,
  Car,
  Armchair,
  ShowerHead,
  Search,
  Filter,
  Image as ImageIcon,
  Maximize2,
  X,
  AlertTriangle,
  Check,
  Building2,
  ShieldCheck,
} from 'lucide-react';

const CATEGORIES: { id: ProofPhotoCategory | 'all'; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'all', label: 'Semua Kategori', icon: Sparkles },
  { id: 'kitchen', label: 'Dapur, Kulkas & Dispenser', icon: Utensils },
  { id: 'parking', label: 'Area Parkiran', icon: Car },
  { id: 'bathroom', label: 'Toilet & Kamar Mandi', icon: ShowerHead },
  { id: 'living', label: 'Ruang Tamu', icon: Armchair },
  { id: 'room', label: 'Kamar Tidur (Lt 1 & 2)', icon: BedDouble },
  { id: 'other', label: 'Jemuran & Lainnya', icon: Building2 },
];

export const AdminFacilityPhotosView: React.FC = () => {
  const { proofPhotos, addProofPhoto, deleteProofPhoto, updateProofPhoto, addAuditLog, config, updateKostConfig } = useKost();

  const [activeCategory, setActiveCategory] = useState<ProofPhotoCategory | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Landing Page Hero Photo State & Handlers
  const [heroSuccessMessage, setHeroSuccessMessage] = useState<string | null>(null);
  const heroFileInputRef = useRef<HTMLInputElement>(null);

  const handleHeroPhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!file.type.startsWith('image/')) {
        alert('Berkas harus berupa gambar berformat JPG, PNG, atau WebP.');
        return;
      }
      const reader = new FileReader();
      reader.onload = (event) => {
        const result = event.target?.result as string;
        if (result) {
          updateKostConfig({ heroImageUrl: result });
          try {
            localStorage.setItem('kost_custom_hero_image', result);
          } catch {}
          setHeroSuccessMessage('Foto tampak depan landing page berhasil diperbarui!');
          setTimeout(() => setHeroSuccessMessage(null), 4000);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  // Add / Edit Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPhotoId, setEditingPhotoId] = useState<string | null>(null);
  const [formTitle, setFormTitle] = useState('');
  const [formCategory, setFormCategory] = useState<ProofPhotoCategory>('kitchen');
  const [formRoomNumber, setFormRoomNumber] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formImagePreview, setFormImagePreview] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  // Delete Confirmation Modal State
  const [photoToDelete, setPhotoToDelete] = useState<ProofPhoto | null>(null);

  // Lightbox Modal State
  const [selectedLightboxPhoto, setSelectedLightboxPhoto] = useState<ProofPhoto | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const replaceFileInputRef = useRef<HTMLInputElement>(null);
  const [replaceTargetId, setReplaceTargetId] = useState<string | null>(null);

  // Filtered list
  const filteredPhotos = proofPhotos.filter((photo) => {
    const matchesCategory = activeCategory === 'all' || photo.category === activeCategory;
    const matchesSearch =
      photo.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (photo.description && photo.description.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (photo.roomNumber && photo.roomNumber.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesCategory && matchesSearch;
  });

  const handleOpenAddModal = () => {
    setEditingPhotoId(null);
    setFormTitle('');
    setFormCategory(activeCategory === 'all' ? 'kitchen' : activeCategory);
    setFormRoomNumber('');
    setFormDescription('');
    setFormImagePreview(null);
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (photo: ProofPhoto) => {
    setEditingPhotoId(photo.id);
    setFormTitle(photo.title);
    setFormCategory(photo.category);
    setFormRoomNumber(photo.roomNumber || '');
    setFormDescription(photo.description || '');
    setFormImagePreview(photo.imageUrl);
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!file.type.startsWith('image/')) {
        setFormError('Berkas harus berupa gambar berformat JPG, PNG, atau WebP.');
        return;
      }
      const reader = new FileReader();
      reader.onload = (event) => {
        const result = event.target?.result as string;
        setFormImagePreview(result);
        setFormError(null);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleQuickReplaceChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && replaceTargetId) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const result = event.target?.result as string;
        updateProofPhoto(replaceTargetId, { imageUrl: result });
        setReplaceTargetId(null);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleTriggerQuickReplace = (id: string) => {
    setReplaceTargetId(id);
    replaceFileInputRef.current?.click();
  };

  const handleSubmitPhotoForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formImagePreview) {
      setFormError('Silakan pilih foto bukti fasilitas terlebih dahulu.');
      return;
    }
    if (!formTitle.trim()) {
      setFormError('Silakan masukkan judul foto bukti.');
      return;
    }

    if (editingPhotoId) {
      // Update existing photo
      updateProofPhoto(editingPhotoId, {
        title: formTitle.trim(),
        category: formCategory,
        roomNumber: formRoomNumber.trim() || undefined,
        description: formDescription.trim() || undefined,
        imageUrl: formImagePreview,
      });
    } else {
      // Add new photo
      addProofPhoto({
        title: formTitle.trim(),
        category: formCategory,
        roomNumber: formRoomNumber.trim() || undefined,
        description: formDescription.trim() || undefined,
        imageUrl: formImagePreview,
      });
    }

    setIsModalOpen(false);
  };

  const handleConfirmDelete = () => {
    if (photoToDelete) {
      deleteProofPhoto(photoToDelete.id);
      setPhotoToDelete(null);
    }
  };

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* Hidden file input for quick replace */}
      <input
        type="file"
        ref={replaceFileInputRef}
        onChange={handleQuickReplaceChange}
        accept="image/*"
        className="hidden"
      />

      {/* Header Banner */}
      <div className="p-5 sm:p-6 rounded-2xl bg-slate-900 text-white shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4 border border-slate-800">
        <div className="space-y-1 max-w-2xl">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-300 font-mono">
              Foto Landing Page &amp; Fasilitas
            </span>
          </div>
          <h1 className="text-lg sm:text-xl font-bold text-white tracking-tight flex items-center gap-2">
            <Camera className="w-5 h-5 text-emerald-400" />
            <span>Kelola Foto Landing Page &amp; Fasilitas Kost</span>
          </h1>
          <p className="text-xs text-slate-300 leading-relaxed">
            Upload dan ganti foto tampak depan landing page serta foto asli fasilitas (dapur, kamar mandi, parkiran kanopi, dan kamar). Perubahan langsung aktif di website publik.
          </p>
        </div>

        <div className="shrink-0 flex items-center gap-2">
          <button
            type="button"
            onClick={handleOpenAddModal}
            className="py-2 px-3.5 rounded-xl text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 active:scale-98 shadow-xs flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>+ Upload Foto Fasilitas Baru</span>
          </button>
        </div>
      </div>

      {/* Kartu Khusus: Ganti Foto Tampak Depan Landing Page */}
      <div className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md">
                Foto Utama Landing Page
              </span>
            </div>
            <h2 className="text-sm sm:text-base font-bold text-slate-900 mt-1">
              Foto Depan Gedung (Tampak Depan Landing Page)
            </h2>
            <p className="text-xs text-slate-500">
              Foto depan yang langsung dilihat pengunjung website publik Kost Putri Dewi.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <input
              type="file"
              ref={heroFileInputRef}
              accept="image/*"
              onChange={handleHeroPhotoUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => heroFileInputRef.current?.click()}
              className="py-2 px-3.5 rounded-xl text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 active:scale-98 shadow-xs flex items-center gap-2 transition-all cursor-pointer"
            >
              <Upload className="w-4 h-4 text-emerald-400" />
              <span>Ganti Foto Depan Landing Page</span>
            </button>
          </div>
        </div>

        {heroSuccessMessage && (
          <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-2 text-xs text-emerald-800 font-semibold">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{heroSuccessMessage}</span>
          </div>
        )}

        <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-slate-100 h-44 sm:h-56 w-full flex items-center justify-center">
          <img
            src={config.heroImageUrl || localStorage.getItem('kost_custom_hero_image') || '/assets/aistudio/image_e86e96b6.png'}
            alt="Tampak Depan Landing Page Kost"
            className="w-full h-full object-cover object-center"
          />
          <div className="absolute bottom-2.5 left-2.5 bg-slate-900/80 backdrop-blur-md text-white text-[10px] font-semibold px-2.5 py-1 rounded-lg flex items-center gap-1.5">
            <Sparkles className="w-3 h-3 text-emerald-400" />
            <span>Foto Depan Landing Page Aktif</span>
          </div>
        </div>
      </div>

      {/* Quick Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Total Foto Aktif</span>
          <p className="text-2xl font-extrabold text-slate-900 font-mono">{proofPhotos.length}</p>
          <span className="text-[11px] text-emerald-600 flex items-center gap-1 font-semibold">
            <CheckCircle2 className="w-3 h-3" /> Terverifikasi
          </span>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Dapur, Kulkas &amp; Dispenser</span>
          <p className="text-2xl font-extrabold text-amber-600 font-mono">
            {proofPhotos.filter((p) => p.category === 'kitchen').length}
          </p>
          <span className="text-[11px] text-slate-500">Kulkas, Dispenser &amp; Kompor</span>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Area Parkiran</span>
          <p className="text-2xl font-extrabold text-blue-600 font-mono">
            {proofPhotos.filter((p) => p.category === 'parking').length}
          </p>
          <span className="text-[11px] text-slate-500">Motor &amp; Mobil Aman</span>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Toilet, Tamu &amp; Jemuran</span>
          <p className="text-2xl font-extrabold text-purple-600 font-mono">
            {proofPhotos.filter((p) => p.category === 'bathroom' || p.category === 'living' || p.category === 'other').length}
          </p>
          <span className="text-[11px] text-slate-500">Toilet, Sofa &amp; Jemuran</span>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        {/* Category Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
          {CATEGORIES.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeCategory === tab.id;
            const count = tab.id === 'all'
              ? proofPhotos.length
              : proofPhotos.filter((p) => p.category === tab.id).length;

            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveCategory(tab.id)}
                className={`py-2 px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors flex items-center gap-1.5 cursor-pointer ${
                  isActive
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded font-mono ${
                    isActive ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Search Input */}
        <div className="relative w-full md:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari foto fasilitas..."
            className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white text-xs text-slate-900"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {/* Photos Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* ADD NEW PHOTO SLOT CARD (Dedicated) */}
        <div
          onClick={handleOpenAddModal}
          className="rounded-2xl border-2 border-dashed border-slate-300 hover:border-emerald-500 bg-slate-50/70 hover:bg-emerald-50/20 p-6 flex flex-col items-center justify-center text-center gap-3 transition-colors cursor-pointer group min-h-[300px]"
        >
          <div className="w-14 h-14 rounded-xl bg-white text-emerald-600 border border-slate-200 shadow-2xs flex items-center justify-center group-hover:scale-105 transition-transform">
            <Camera className="w-7 h-7" />
          </div>
          <div className="space-y-1">
            <span className="inline-block px-2.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-slate-100 text-slate-700">
              Admin Upload Slot
            </span>
            <h3 className="text-sm font-bold text-slate-900 group-hover:text-emerald-700 transition-colors">
              + Tambah Foto Bukti Baru
            </h3>
            <p className="text-xs text-slate-500 max-w-xs leading-relaxed">
              Klik untuk memilih foto fasilitas (dapur, kanopi, kamar mandi, gazebo) langsung dari perangkat Anda.
            </p>
          </div>
          <span className="py-2 px-4 rounded-xl text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 shadow-xs transition-colors mt-2">
            Pilih &amp; Upload Foto
          </span>
        </div>

        {/* Existing Photos */}
        {filteredPhotos.map((photo) => (
          <div
            key={photo.id}
            className="bg-white rounded-2xl overflow-hidden border border-slate-200 shadow-xs hover:border-slate-300 transition-all group flex flex-col justify-between"
          >
            <div
              className="relative aspect-4/3 bg-slate-100 overflow-hidden cursor-pointer"
              onClick={() => setSelectedLightboxPhoto(photo)}
            >
              <img
                src={photo.imageUrl}
                alt={photo.title}
                className="w-full h-full object-cover group-hover:scale-102 transition-transform duration-300"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end justify-between p-4 text-white">
                <span className="text-xs font-semibold flex items-center gap-1">
                  <Maximize2 className="w-3.5 h-3.5" />
                  Klik untuk perbesar
                </span>
              </div>

              <div className="absolute top-3 left-3 flex items-center gap-1.5">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[10px] font-bold bg-emerald-600 text-white shadow-2xs">
                  <CheckCircle2 className="w-3 h-3" />
                  Bukti Nyata
                </span>
                {photo.roomNumber && (
                  <span className="inline-block px-2 py-0.5 rounded text-[10px] font-bold bg-slate-900 text-white shadow-2xs">
                    Kamar {photo.roomNumber}
                  </span>
                )}
              </div>

              <div className="absolute top-3 right-3">
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-black/60 backdrop-blur-xs text-white uppercase">
                  {photo.category}
                </span>
              </div>
            </div>

            <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-slate-900 leading-snug line-clamp-1">
                  {photo.title}
                </h3>
                <p className="text-xs text-slate-500 leading-relaxed line-clamp-2">
                  {photo.description || 'Kondisi asli fasilitas terawat bersih dan siap digunakan.'}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="text-[11px] text-slate-400">
                  Foto: {photo.uploadedAt}
                </span>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleTriggerQuickReplace(photo.id)}
                    className="py-1 px-2.5 rounded-lg text-[11px] font-semibold text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer"
                    title="Ganti foto dengan file lain"
                  >
                    Ganti
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpenEditModal(photo)}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
                    title="Edit Data Foto"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setPhotoToDelete(photo)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                    title="Hapus Foto"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {filteredPhotos.length === 0 && (
        <div className="p-12 text-center bg-white rounded-2xl border border-slate-200 space-y-3">
          <ImageIcon className="w-12 h-12 text-slate-300 mx-auto" />
          <h3 className="text-base font-bold text-slate-700">Tidak Ada Foto Ditemukan</h3>
          <p className="text-xs text-slate-400 max-w-sm mx-auto">
            Tidak ada foto yang cocok dengan kategori atau pencarian saat ini. Anda dapat menambahkan foto fasilitas baru.
          </p>
          <button
            type="button"
            onClick={handleOpenAddModal}
            className="py-2.5 px-4 rounded-xl text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700"
          >
            + Upload Foto Sekarang
          </button>
        </div>
      )}

      {/* MODAL: ADD / EDIT PHOTO */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 sm:p-7 shadow-xl border border-slate-200 space-y-4 my-8 animate-in fade-in-50 zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-slate-100 text-slate-800">
                  <Camera className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    {editingPhotoId ? 'Edit Data Foto Fasilitas' : 'Upload Foto Bukti Fasilitas Baru'}
                  </h3>
                  <p className="text-xs text-slate-500">Dikelola langsung oleh Pemilik (Admin)</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleSubmitPhotoForm} className="space-y-4 text-xs">
              {/* File Image Dropzone Preview */}
              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  File Gambar Foto Bukti:
                </label>
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  accept="image/*"
                  className="hidden"
                />

                {formImagePreview ? (
                  <div className="relative aspect-16/9 rounded-xl overflow-hidden border border-slate-300 bg-slate-100">
                    <img src={formImagePreview} alt="Preview" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="absolute bottom-3 right-3 py-1.5 px-3 rounded-lg bg-black/75 hover:bg-black text-white font-semibold text-[11px] transition-colors"
                    >
                      Pilih Foto Pengganti
                    </button>
                  </div>
                ) : (
                  <div
                    onClick={() => fileInputRef.current?.click()}
                    className="aspect-16/9 rounded-xl border-2 border-dashed border-slate-300 hover:border-emerald-500 bg-slate-50 hover:bg-emerald-50/20 flex flex-col items-center justify-center gap-2 cursor-pointer transition-colors"
                  >
                    <Upload className="w-6 h-6 text-slate-400" />
                    <p className="font-semibold text-slate-700">Klik untuk memilih foto dari galeri / kamera</p>
                    <p className="text-[11px] text-slate-400">Format: JPG, PNG, atau WebP</p>
                  </div>
                )}
              </div>

              {/* Title Input */}
              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  Nama / Judul Fasilitas:
                </label>
                <input
                  type="text"
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="Contoh: Kulkas 2 Pintu Inverter &amp; Dapur Bersama"
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-slate-50 text-slate-900"
                />
              </div>

              {/* Category & Room Number */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    Kategori Fasilitas:
                  </label>
                  <select
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value as ProofPhotoCategory)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-slate-50 text-slate-900 font-medium"
                  >
                    <option value="kitchen">Dapur Bersama</option>
                    <option value="parking">Parkiran Kanopi Alderon</option>
                    <option value="bathroom">Kamar Mandi Dalam / Luar</option>
                    <option value="living">Ruang Tamu &amp; Gazebo</option>
                    <option value="room">Kamar Tidur (Lt 1 &amp; 2)</option>
                    <option value="other">Fasilitas Lainnya</option>
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    Nomor Kamar (Opsional):
                  </label>
                  <input
                    type="text"
                    value={formRoomNumber}
                    onChange={(e) => setFormRoomNumber(e.target.value)}
                    placeholder="Contoh: 104, 201..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-slate-50 text-slate-900"
                  />
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  Deskripsi / Keterangan Kondisi:
                </label>
                <textarea
                  rows={2}
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  placeholder="Keterangan singkat mengenai fasilitas ini..."
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-slate-50 text-slate-900"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="py-2 px-4 rounded-xl text-slate-600 hover:bg-slate-100 font-medium"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="py-2 px-5 rounded-xl font-semibold text-white bg-slate-900 hover:bg-slate-800 shadow-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <Check className="w-4 h-4 text-emerald-400" />
                  <span>{editingPhotoId ? 'Simpan Perubahan' : 'Upload & Tampilkan'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {photoToDelete && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 space-y-4 animate-in fade-in-50 zoom-in-95">
            <div className="w-12 h-12 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>
            <div className="text-center space-y-1">
              <h3 className="text-base font-bold text-slate-900">Hapus Foto Fasilitas?</h3>
              <p className="text-xs text-slate-500">
                Apakah Anda yakin ingin menghapus foto <span className="font-semibold text-slate-800">"{photoToDelete.title}"</span>? Foto ini tidak akan lagi tampil di galeri publik.
              </p>
            </div>
            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPhotoToDelete(null)}
                className="flex-1 py-2.5 px-4 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 border border-slate-200"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="flex-1 py-2.5 px-4 rounded-xl text-xs font-bold text-white bg-red-600 hover:bg-red-700 shadow-sm shadow-red-600/20"
              >
                Ya, Hapus Foto
              </button>
            </div>
          </div>
        </div>
      )}

      {/* LIGHTBOX MODAL */}
      {selectedLightboxPhoto && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in-50"
          onClick={() => setSelectedLightboxPhoto(null)}
        >
          <div
            className="max-w-4xl w-full bg-slate-900 rounded-3xl overflow-hidden shadow-2xl border border-white/10"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative bg-black flex items-center justify-center max-h-[75vh]">
              <img
                src={selectedLightboxPhoto.imageUrl}
                alt={selectedLightboxPhoto.title}
                className="max-w-full max-h-[75vh] object-contain"
              />
              <button
                type="button"
                onClick={() => setSelectedLightboxPhoto(null)}
                className="absolute top-4 right-4 p-2 rounded-full bg-black/60 text-white hover:bg-black/90 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 bg-slate-900 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500 text-white">
                    Bukti Nyata Kost Putri Dewi
                  </span>
                  {selectedLightboxPhoto.roomNumber && (
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-800 text-white">
                      Kamar {selectedLightboxPhoto.roomNumber}
                    </span>
                  )}
                </div>
                <h3 className="text-base font-bold text-white">{selectedLightboxPhoto.title}</h3>
                <p className="text-xs text-slate-300 mt-0.5">{selectedLightboxPhoto.description}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    handleTriggerQuickReplace(selectedLightboxPhoto.id);
                    setSelectedLightboxPhoto(null);
                  }}
                  className="py-2 px-4 rounded-xl text-xs font-bold text-slate-900 bg-white hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
                >
                  Ganti Foto Ini
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
