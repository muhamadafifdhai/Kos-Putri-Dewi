import React, { useState, useRef } from 'react';
import { useKost } from '../context/KostContext';
import {
  QrCode,
  Upload,
  Download,
  Copy,
  Check,
  RotateCcw,
  X,
  ExternalLink,
  ShieldCheck,
  CheckCircle2,
  Building,
  Image as ImageIcon,
  Sparkles,
  Info,
} from 'lucide-react';

interface AdminQrisManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AdminQrisManagerModal: React.FC<AdminQrisManagerModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { config, updateKostConfig } = useKost();

  const [previewImage, setPreviewImage] = useState<string>(config.qrisImageUrl || '/qris.svg');
  const [customNmid, setCustomNmid] = useState<string>(config.qrisNmid || 'ID1026486772746');
  const [isEditingNmid, setIsEditingNmid] = useState(false);
  const [copiedNmid, setCopiedNmid] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [fileDetails, setFileDetails] = useState<{ name: string; size: string } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleProcessFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      alert('Harap pilih file gambar (JPG, JPEG, PNG, atau WEBP).');
      return;
    }

    const sizeInKb = (file.size / 1024).toFixed(1);
    setFileDetails({
      name: file.name,
      size: `${sizeInKb} KB`,
    });

    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target?.result as string;
      if (dataUrl) {
        setPreviewImage(dataUrl);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleProcessFile(file);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      handleProcessFile(file);
    }
  };

  const handleSaveToAllTenants = () => {
    updateKostConfig({
      qrisImageUrl: previewImage,
      qrisNmid: customNmid.trim(),
    });
    setSaveSuccess(true);
    setTimeout(() => {
      setSaveSuccess(false);
      onClose();
    }, 1800);
  };

  const handleResetToStandard = () => {
    setPreviewImage('/qris.svg');
    setCustomNmid('ID1026486772746');
    setFileDetails(null);
    updateKostConfig({
      qrisImageUrl: '/qris.svg',
      qrisNmid: 'ID1026486772746',
    });
    setSaveSuccess(true);
    setTimeout(() => {
      setSaveSuccess(false);
    }, 1500);
  };

  const handleCopyNmid = () => {
    navigator.clipboard.writeText(customNmid);
    setCopiedNmid(true);
    setTimeout(() => setCopiedNmid(false), 2000);
  };

  const isCustomPhoto = previewImage.startsWith('data:');

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-3xl max-w-xl w-full p-6 sm:p-7 shadow-2xl relative my-6 text-slate-900 border border-slate-200 animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
          title="Tutup Modal"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="flex items-start gap-3.5 pb-4 border-b border-slate-100">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-800 shrink-0 shadow-xs">
            <QrCode className="w-6 h-6" />
          </div>
          <div className="pr-6">
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-slate-900 leading-tight">
                Pusat Kelola & Upload QRIS Kost
              </h2>
              <span className="text-[10px] font-bold bg-slate-100 text-slate-700 px-2 py-0.5 rounded-full">
                Admin
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1 leading-relaxed">
              Unggah foto barcode QRIS asli (hasil foto fisik / screenshot WhatsApp). Foto ini otomatis
              disinkronkan dan langsung tampil di <b>seluruh halaman portal penghuni</b>.
            </p>
          </div>
        </div>

        {/* Success Alert Banner */}
        {saveSuccess && (
          <div className="mt-4 p-3.5 bg-emerald-50 border border-emerald-300 rounded-2xl flex items-center gap-3 text-emerald-900 text-xs font-semibold animate-in fade-in slide-in-from-top-2 duration-200">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span>
              Foto QRIS berhasil disimpan! Gambar ini langsung aktif di seluruh halaman portal
              penghuni (Tagihan, Detail Kamar, Tata Tertib, dan Kontak).
            </span>
          </div>
        )}

        <div className="mt-5 grid grid-cols-1 sm:grid-cols-12 gap-5 items-start">
          {/* Left Column: Live QRIS Card Preview */}
          <div className="sm:col-span-5 flex flex-col items-center">
            <div className="w-full bg-slate-50 p-3 rounded-2xl border-2 border-slate-200 shadow-xs flex flex-col items-center justify-center relative group">
              {/* Badge Status */}
              <div className="w-full flex items-center justify-between mb-2">
                <span
                  className={`text-[9px] font-bold px-2 py-0.5 rounded-full border ${
                    isCustomPhoto
                      ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                      : 'bg-blue-100 text-blue-800 border-blue-300'
                  }`}
                >
                  {isCustomPhoto ? 'Foto WhatsApp Asli' : 'QRIS Standar BI'}
                </span>
                <span className="text-[9px] font-mono text-slate-400">100% Scannable</span>
              </div>

              {/* QR Image */}
              <div className="w-full aspect-[3/4] bg-white rounded-xl overflow-hidden border border-slate-200 flex items-center justify-center p-2 shadow-xs">
                <img
                  src={previewImage}
                  alt="Preview QRIS Kost"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain"
                />
              </div>

              {/* NMID Display */}
              <div className="w-full mt-2.5 pt-2 border-t border-slate-200 flex items-center justify-between text-[10px]">
                <span className="font-mono text-slate-600 truncate font-semibold">
                  NMID: {customNmid}
                </span>
                <button
                  type="button"
                  onClick={handleCopyNmid}
                  className="text-slate-700 hover:text-slate-900 font-bold flex items-center gap-0.5 shrink-0 cursor-pointer"
                  title="Salin NMID"
                >
                  {copiedNmid ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedNmid ? 'Tersalin' : 'Salin'}</span>
                </button>
              </div>
            </div>

            <p className="text-[10px] text-slate-400 text-center mt-2 font-mono">
              Live Preview Tampilan Penghuni
            </p>
          </div>

          {/* Right Column: Upload Area & Settings */}
          <div className="sm:col-span-7 space-y-4">
            {/* Drag & Drop Upload Zone */}
            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1.5 flex items-center justify-between">
                <span>Unggah Foto QRIS Asli:</span>
                <span className="text-[10px] font-normal text-slate-500">JPG, PNG, WEBP</span>
              </label>

              <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-2xl p-4 text-center cursor-pointer transition-all ${
                  isDragging
                    ? 'border-slate-800 bg-slate-100 scale-[1.01]'
                    : 'border-slate-300 hover:border-slate-400 bg-slate-50/70 hover:bg-slate-100/50'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />

                <div className="w-10 h-10 mx-auto rounded-full bg-slate-100 text-slate-700 flex items-center justify-center mb-2">
                  <Upload className="w-5 h-5" />
                </div>
                <p className="text-xs font-bold text-slate-800">
                  Klik untuk pilih foto atau tarik file ke sini
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Foto WhatsApp, tangkapan layar, atau foto cetak fisik QRIS
                </p>

                {fileDetails && (
                  <div className="mt-2.5 inline-flex items-center gap-1.5 px-2.5 py-1 bg-white border border-emerald-300 text-emerald-800 rounded-lg text-[11px] font-semibold">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    <span>{fileDetails.name} ({fileDetails.size})</span>
                  </div>
                )}
              </div>

              <div className="mt-1.5 flex items-start gap-1.5 text-[11px] text-slate-500">
                <Info className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                <span>
                  <b>Tanpa Modifikasi AI</b>: File Anda disimpan 100% apa adanya agar kode matriks
                  QR fisik tidak rusak dan dapat dipindai oleh semua aplikasi bank.
                </span>
              </div>
            </div>

            {/* NMID Setting */}
            <div className="bg-slate-50 p-3 rounded-2xl border border-slate-200 text-xs space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-700">National Merchant ID (NMID):</span>
                {!isEditingNmid ? (
                  <button
                    type="button"
                    onClick={() => setIsEditingNmid(true)}
                    className="text-slate-700 font-bold hover:underline text-[11px] cursor-pointer"
                  >
                    Edit NMID
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setIsEditingNmid(false)}
                    className="text-emerald-700 font-bold hover:underline text-[11px] cursor-pointer"
                  >
                    Selesai
                  </button>
                )}
              </div>

              {isEditingNmid ? (
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={customNmid}
                    onChange={(e) => setCustomNmid(e.target.value)}
                    className="flex-1 px-3 py-1.5 rounded-lg border border-slate-300 font-mono text-xs bg-white focus:outline-slate-900"
                    placeholder="ID1026486772746"
                  />
                  <button
                    type="button"
                    onClick={() => setIsEditingNmid(false)}
                    className="px-3 py-1.5 bg-slate-800 text-white rounded-lg text-xs font-bold"
                  >
                    OK
                  </button>
                </div>
              ) : (
                <p className="font-mono text-slate-900 font-bold text-xs">{customNmid}</p>
              )}
            </div>

            {/* Flow Info for Admin */}
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-2xl text-[11px] text-slate-800 space-y-1">
              <p className="font-bold flex items-center gap-1 text-slate-900">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                <span>Otomatis Muncul di Seluruh Halaman Penghuni:</span>
              </p>
              <ul className="list-disc list-inside space-y-0.5 text-slate-600 pl-1 text-[10px]">
                <li><b>Halaman Tagihan</b>: Checkout sewa bulanan &amp; ringkasan tagihan</li>
                <li><b>Halaman Kamar</b>: Informasi pembayaran sewa kamar penghuni</li>
                <li><b>Halaman Pengumuman</b>: Tata tertib pembayaran sewa tepat waktu</li>
                <li><b>Halaman Kontak</b>: Rekening resmi &amp; verifikasi penerima</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Modal Action Buttons */}
        <div className="mt-6 pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleResetToStandard}
            className="w-full sm:w-auto px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5 text-slate-400" />
            <span>Reset ke QRIS Standar</span>
          </button>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-100 text-xs font-semibold cursor-pointer transition-colors"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={handleSaveToAllTenants}
              className="flex-1 sm:flex-none px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center justify-center gap-2 shadow-xs cursor-pointer active:scale-98 transition-all"
            >
              <Check className="w-4 h-4 text-emerald-400" />
              <span>Simpan &amp; Terapkan ke Seluruh Penghuni</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
