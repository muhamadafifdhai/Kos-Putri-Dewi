import React, { useState, useRef } from 'react';
import { useKost } from '../context/KostContext';
import { ProofPhoto, ProofPhotoCategory } from '../types/kost';
import {
  Camera,
  Upload,
  Plus,
  CheckCircle2,
  Trash2,
  Maximize2,
  X,
  Sparkles,
  BedDouble,
  Utensils,
  Car,
  Armchair,
  ShowerHead,
  HelpCircle,
  Image as ImageIcon,
  RotateCcw,
  Check,
  ShieldCheck,
  Info,
} from 'lucide-react';

interface ProofGallerySectionProps {
  allowUpload?: boolean;
}

const CATEGORY_TABS: { id: ProofPhotoCategory | 'all'; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'all', label: 'Semua Bukti Nyata', icon: Sparkles },
  { id: 'room', label: 'Kamar Tidur (Lt 1 & 2)', icon: BedDouble },
  { id: 'kitchen', label: 'Dapur, Kulkas & Dispenser', icon: Utensils },
  { id: 'parking', label: 'Area Parkiran', icon: Car },
  { id: 'bathroom', label: 'Toilet & Kamar Mandi', icon: ShowerHead },
  { id: 'living', label: 'Ruang Tamu', icon: Armchair },
  { id: 'other', label: 'Jemuran & Lainnya', icon: Sparkles },
];

export const ProofGallerySection: React.FC<ProofGallerySectionProps> = ({ allowUpload }) => {
  const { proofPhotos, addProofPhoto, deleteProofPhoto, updateProofPhoto, currentUser, isAuthenticated } = useKost();

  const isAdmin = Boolean(isAuthenticated && currentUser && currentUser.role === 'admin');
  const canUpload = (allowUpload !== undefined ? allowUpload : true) && isAdmin;

  const [activeCategory, setActiveCategory] = useState<ProofPhotoCategory | 'all'>('all');
  const [selectedLightboxPhoto, setSelectedLightboxPhoto] = useState<ProofPhoto | null>(null);

  // Upload Modal State
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState<ProofPhotoCategory>('room');
  const [newRoomNumber, setNewRoomNumber] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newImagePreview, setNewImagePreview] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const replaceFileInputRef = useRef<HTMLInputElement>(null);
  const [replaceTargetId, setReplaceTargetId] = useState<string | null>(null);

  // Filtered Photos
  const filteredPhotos = activeCategory === 'all'
    ? proofPhotos
    : proofPhotos.filter((p) => p.category === activeCategory);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!file.type.startsWith('image/')) {
        setUploadError('File harus berupa format gambar (JPG/PNG/WebP).');
        return;
      }
      const reader = new FileReader();
      reader.onload = (event) => {
        const result = event.target?.result as string;
        setNewImagePreview(result);
        setUploadError(null);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleReplaceFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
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

  const handleTriggerReplace = (photoId: string) => {
    setReplaceTargetId(photoId);
    replaceFileInputRef.current?.click();
  };

  const handleSubmitNewPhoto = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newImagePreview) {
      setUploadError('Silakan pilih foto terlebih dahulu.');
      return;
    }
    if (!newTitle.trim()) {
      setUploadError('Silakan isi judul foto bukti.');
      return;
    }

    addProofPhoto({
      title: newTitle.trim(),
      category: newCategory,
      imageUrl: newImagePreview,
      description: newDescription.trim() || undefined,
      roomNumber: newRoomNumber.trim() || undefined,
    });

    // Reset Form
    setIsUploadModalOpen(false);
    setNewTitle('');
    setNewCategory('room');
    setNewRoomNumber('');
    setNewDescription('');
    setNewImagePreview(null);
    setUploadError(null);
  };

  return (
    <section id="section-galeri" className="py-16 bg-slate-100 border-b border-slate-200/80">
      {/* Hidden file input for quick replace */}
      <input
        type="file"
        ref={replaceFileInputRef}
        onChange={handleReplaceFileChange}
        accept="image/*"
        className="hidden"
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              <span>Bukti Nyata Transparan Tanpa Tipu-Tipu</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Galeri Foto Bukti Nyata Kamar &amp; Fasilitas
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Seluruh foto di bawah merupakan dokumentasi asli di lokasi (fasad, kamar tidur ber-AC, kamar mandi dalam, dapur bersama, parkiran kanopi, dan ruang tamu). <b>Klik pada foto mana saja untuk membaca penjelasan fasilitas &amp; spesifikasinya secara lengkap.</b>
            </p>
          </div>

          {canUpload ? (
            <button
              type="button"
              onClick={() => {
                setIsUploadModalOpen(true);
                setNewCategory(activeCategory === 'all' ? 'room' : activeCategory);
              }}
              className="py-2.5 px-4 rounded-xl text-xs sm:text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 shadow-xs flex items-center gap-2 transition-colors cursor-pointer self-start md:self-auto active:scale-98"
            >
              <Upload className="w-4 h-4 text-emerald-400" />
              <span>+ Upload Foto Bukti Nyata (Khusus Pemilik)</span>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <span className="py-2 px-3.5 rounded-xl text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 flex items-center gap-1.5 shadow-2xs">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>Foto Resmi Terverifikasi Pemilik Kost</span>
              </span>
            </div>
          )}
        </div>

        {/* Category Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
          {CATEGORY_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeCategory === tab.id;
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
                {tab.id !== 'all' && (
                  <span
                    className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                      isActive ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {proofPhotos.filter((p) => p.category === tab.id).length}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Photo Grid: Only Pure Photos on Initial View (Klik untuk Buka Penjelasan Fasilitas) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredPhotos.map((photo) => (
            <div
              key={photo.id}
              className="relative aspect-4/3 rounded-2xl sm:rounded-3xl overflow-hidden border border-slate-200/90 shadow-2xs hover:shadow-xl transition-all duration-300 group cursor-pointer bg-slate-100"
              onClick={() => setSelectedLightboxPhoto(photo)}
              title="Klik untuk melihat penjelasan fasilitas"
            >
              <img
                src={photo.imageUrl}
                alt={photo.title}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                loading="lazy"
              />

              {/* Minimalist Hover Cue */}
              <div className="absolute inset-0 bg-slate-950/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                <span className="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-slate-900/85 backdrop-blur-md text-white border border-white/20 shadow-md flex items-center gap-1.5 transform scale-95 group-hover:scale-100 transition-transform">
                  <Info className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Lihat Penjelasan Fasilitas</span>
                </span>
              </div>
            </div>
          ))}

          {/* DEDICATED EMPTY PHOTO UPLOAD SLOT ("kosong ada biar bisa di isi image" - KHUSUS ADMIN) */}
          {canUpload && (
            <div
              onClick={() => {
                setIsUploadModalOpen(true);
                setNewCategory(activeCategory === 'all' ? 'room' : activeCategory);
              }}
              className="rounded-2xl border-2 border-dashed border-slate-300 hover:border-emerald-500 bg-slate-50/70 hover:bg-emerald-50/20 p-6 flex flex-col items-center justify-center text-center gap-3 transition-colors cursor-pointer group min-h-[300px]"
            >
              <div className="w-14 h-14 rounded-xl bg-white text-emerald-600 border border-slate-200 shadow-2xs flex items-center justify-center group-hover:scale-105 transition-transform">
                <Camera className="w-7 h-7" />
              </div>
              <div className="space-y-1">
                <span className="inline-block px-2.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-slate-100 text-slate-700">
                  Slot Foto Bukti Kosong
                </span>
                <h3 className="text-sm font-bold text-slate-900 group-hover:text-emerald-700 transition-colors">
                  + Upload Foto Bukti Nyata Baru
                </h3>
                <p className="text-xs text-slate-500 max-w-xs leading-relaxed">
                  Isi slot kosong ini dengan foto kamar tidur, kamar mandi, atau fasilitas lain langsung dari kamera / galeri HP Anda.
                </p>
              </div>
              <span className="py-2 px-4 rounded-xl text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 shadow-xs transition-colors">
                Pilih &amp; Unggah Gambar
              </span>
            </div>
          )}
        </div>
      </div>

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
            {/* Facility Explanation Details Container */}
            <div className="p-6 bg-slate-900 text-white space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="space-y-1.5 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500 text-white flex items-center gap-1 shadow-xs">
                      <CheckCircle2 className="w-3 h-3" />
                      Bukti Nyata Terverifikasi
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-800 text-slate-200 border border-slate-700 uppercase">
                      Kategori: {selectedLightboxPhoto.category === 'kitchen' ? 'Dapur, Kulkas & Dispenser' : selectedLightboxPhoto.category === 'bathroom' ? 'Toilet & Kamar Mandi' : selectedLightboxPhoto.category === 'parking' ? 'Area Parkiran' : selectedLightboxPhoto.category === 'room' ? 'Kamar Tidur' : selectedLightboxPhoto.category === 'living' ? 'Ruang Tamu' : 'Area Jemuran & Fasilitas Bersama'}
                    </span>
                    {selectedLightboxPhoto.roomNumber && (
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-800 text-emerald-400 border border-emerald-500/30">
                        Kamar {selectedLightboxPhoto.roomNumber}
                      </span>
                    )}
                  </div>

                  <h3 className="text-lg sm:text-xl font-bold text-white tracking-tight">
                    {selectedLightboxPhoto.title}
                  </h3>
                </div>

                {canUpload && (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleTriggerReplace(selectedLightboxPhoto.id)}
                      className="py-2 px-3.5 rounded-xl text-xs font-semibold text-slate-900 bg-white hover:bg-slate-100 transition-colors cursor-pointer"
                    >
                      Ganti Foto
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        deleteProofPhoto(selectedLightboxPhoto.id);
                        setSelectedLightboxPhoto(null);
                      }}
                      className="py-2 px-3 rounded-xl text-xs font-semibold text-red-400 hover:text-white hover:bg-red-600/80 transition-colors cursor-pointer"
                    >
                      Hapus
                    </button>
                  </div>
                )}
              </div>

              {/* Detailed Explanation Box */}
              <div className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-400">
                  <Info className="w-4 h-4" />
                  <span>Penjelasan Lengkap Fasilitas:</span>
                </div>
                <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                  {selectedLightboxPhoto.description || 'Kondisi asli fasilitas terawat bersih, rapi, dan siap digunakan oleh seluruh penghuni kost putri.'}
                </p>
                <div className="pt-2 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                  <span>Tanggal Dokumentasi: <strong className="text-slate-300 font-mono">{selectedLightboxPhoto.uploadedAt}</strong></span>
                  <span className="text-emerald-400 flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" />
                    Kondisi Sesuai Keadaan Asli di Lokasi (Tanpa Rekayasa AI)
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* UPLOAD NEW PROOF PHOTO MODAL */}
      {isUploadModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-7 shadow-2xl border border-slate-200 space-y-4 my-8">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-slate-100 text-slate-800">
                  <Camera className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Upload Foto Bukti Nyata</h3>
                  <p className="text-xs text-slate-500">Tambahkan foto asli kondisi kamar atau fasilitas kost</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsUploadModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {uploadError && (
              <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl">
                {uploadError}
              </div>
            )}

            <form onSubmit={handleSubmitNewPhoto} className="space-y-4 text-xs">
              {/* File Dropzone Preview */}
              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Pilih Berkas Foto:
                </label>
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  accept="image/*"
                  className="hidden"
                />

                {newImagePreview ? (
                  <div className="relative aspect-16/9 rounded-2xl overflow-hidden border border-slate-300 bg-slate-100">
                    <img src={newImagePreview} alt="Preview" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="absolute bottom-3 right-3 py-1.5 px-3 rounded-xl bg-black/70 hover:bg-black/90 text-white font-bold text-[11px] transition-colors"
                    >
                      Pilih Foto Lain
                    </button>
                  </div>
                ) : (
                  <div
                    onClick={() => fileInputRef.current?.click()}
                    className="aspect-16/9 rounded-2xl border-2 border-dashed border-slate-300 hover:border-slate-500 bg-slate-50 hover:bg-slate-100/60 flex flex-col items-center justify-center gap-2 cursor-pointer transition-colors"
                  >
                    <Upload className="w-6 h-6 text-slate-400" />
                    <p className="font-bold text-slate-700">Klik untuk memilih foto dari galeri / kamera</p>
                    <p className="text-[11px] text-slate-400">Format: JPG, PNG, atau WebP</p>
                  </div>
                )}
              </div>

              {/* Title Input */}
              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Judul Foto Bukti:
                </label>
                <input
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Contoh: Kamar 104 Tampak Dalam / Kulkas 2 Pintu Dapur"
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
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as ProofPhotoCategory)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-slate-50 text-slate-900 font-medium"
                  >
                    <option value="room">Kamar Tidur (Lt 1 &amp; 2)</option>
                    <option value="bathroom">Kamar Mandi Dalam / Luar</option>
                    <option value="kitchen">Dapur Bersama</option>
                    <option value="parking">Parkiran Kanopi</option>
                    <option value="living">Ruang Tamu &amp; Gazebo</option>
                    <option value="other">Fasilitas Lainnya</option>
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    Nomor Kamar (Opsional):
                  </label>
                  <input
                    type="text"
                    value={newRoomNumber}
                    onChange={(e) => setNewRoomNumber(e.target.value)}
                    placeholder="Contoh: 104, 203..."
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
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  placeholder="Keterangan singkat mengenai fasilitas ini..."
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-slate-50 text-slate-900"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsUploadModalOpen(false)}
                  className="py-2 px-4 rounded-xl text-slate-600 hover:bg-slate-100 font-medium"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="py-2 px-5 rounded-xl font-semibold text-white bg-slate-900 hover:bg-slate-800 shadow-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <Check className="w-4 h-4 text-emerald-400" />
                  <span>Simpan &amp; Tampilkan Foto</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
};
