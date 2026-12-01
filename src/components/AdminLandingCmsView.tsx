import React, { useState } from 'react';
import { useKost } from '../context/KostContext';
import { DEFAULT_KOST_CONFIG } from '../data/initialData';
import { DynamicLogo } from './DynamicLogo';
import {
  LayoutTemplate,
  Save,
  RotateCcw,
  Upload,
  CheckCircle2,
  Sparkles,
  Phone,
  MapPin,
  Tag,
  DollarSign,
  Eye,
  ShieldCheck,
  CreditCard,
  Camera,
  Palette,
  Image as ImageIcon,
  Building2,
  Heart,
  Crown,
  Flower2,
  Sliders,
  Check,
  Layers,
  HelpCircle,
} from 'lucide-react';
import { formatRupiah } from '../utils/security';

interface AdminLandingCmsViewProps {
  onPreviewLanding?: () => void;
}

export const AdminLandingCmsView: React.FC<AdminLandingCmsViewProps> = ({ onPreviewLanding }) => {
  const { config, updateKostConfig } = useKost();

  // Basic Info & Hero
  const [name, setName] = useState(config.name || DEFAULT_KOST_CONFIG.name);
  const [heroBadge, setHeroBadge] = useState(config.heroBadge || DEFAULT_KOST_CONFIG.heroBadge || '');
  const [heroTitle, setHeroTitle] = useState(config.heroTitle || DEFAULT_KOST_CONFIG.heroTitle || '');
  const [heroSubtitle, setHeroSubtitle] = useState(config.heroSubtitle || DEFAULT_KOST_CONFIG.heroSubtitle || '');
  const [heroImageUrl, setHeroImageUrl] = useState(config.heroImageUrl || DEFAULT_KOST_CONFIG.heroImageUrl || '');
  const [heroImageCaption, setHeroImageCaption] = useState(config.heroImageCaption || DEFAULT_KOST_CONFIG.heroImageCaption || '');
  const [promoBanner, setPromoBanner] = useState(config.promoBanner || DEFAULT_KOST_CONFIG.promoBanner || '');
  const [address, setAddress] = useState(config.address || DEFAULT_KOST_CONFIG.address);
  const [phone, setPhone] = useState(config.phone || '085117242758');
  const [whatsappContactName, setWhatsappContactName] = useState(config.whatsappContactName || 'Pak Memed (Pemilik Kost)');
  const [floor1Price, setFloor1Price] = useState(config.floor1Price || 1000000);
  const [floor2Price, setFloor2Price] = useState(config.floor2Price || 1500000);

  // Bank Info
  const [bankName, setBankName] = useState(config.bankAccount?.bankName || 'BCA (Bank Central Asia)');
  const [accountNumber, setAccountNumber] = useState(config.bankAccount?.accountNumber || '8370192841');
  const [accountHolder, setAccountHolder] = useState(config.bankAccount?.accountHolder || 'Pak Memed (Kost Putri Dewi)');

  // Dynamic Logo Customization
  const [logoType, setLogoType] = useState<'icon' | 'custom_image'>(config.logoType || 'icon');
  const [logoUrl, setLogoUrl] = useState(config.logoUrl || '');
  const [logoIcon, setLogoIcon] = useState<'building' | 'heart' | 'crown' | 'sparkles' | 'flower' | 'shield'>(
    config.logoIcon || 'building'
  );
  const [logoBgGradient, setLogoBgGradient] = useState(
    config.logoBgGradient || 'from-emerald-600 via-teal-500 to-teal-400'
  );

  // Dynamic Landing Template: Color & Layout
  const [landingThemeColor, setLandingThemeColor] = useState<'emerald' | 'slate' | 'rose' | 'indigo' | 'amber' | 'teal'>(
    config.landingThemeColor || 'emerald'
  );
  const [landingHeroLayout, setLandingHeroLayout] = useState<'split' | 'centered'>(
    config.landingHeroLayout || 'split'
  );
  const [landingLayoutStyle, setLandingLayoutStyle] = useState<'rounded-soft' | 'card-bordered' | 'minimalist' | 'cozy-warm'>(
    config.landingLayoutStyle || 'rounded-soft'
  );
  const [showPromoBanner, setShowPromoBanner] = useState(
    config.showPromoBanner !== undefined ? config.showPromoBanner : true
  );
  const [showQuickStatsBadge, setShowQuickStatsBadge] = useState(
    config.showQuickStatsBadge !== undefined ? config.showQuickStatsBadge : true
  );

  const [saveSuccess, setSaveSuccess] = useState(false);
  const [activeTab, setActiveTab] = useState<'template' | 'logo' | 'hero' | 'promo' | 'contacts' | 'pricing'>('template');

  // Handle local image upload for hero photo
  const handleHeroImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const result = event.target?.result as string;
        if (result) {
          setHeroImageUrl(result);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  // Handle local image upload for dynamic logo
  const handleLogoFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const result = event.target?.result as string;
        if (result) {
          setLogoUrl(result);
          setLogoType('custom_image');
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateKostConfig({
      name,
      heroBadge,
      heroTitle,
      heroSubtitle,
      heroImageUrl,
      heroImageCaption,
      promoBanner,
      address,
      phone,
      whatsappContactName,
      floor1Price: Number(floor1Price),
      floor2Price: Number(floor2Price),
      bankAccount: {
        bankName,
        accountNumber,
        accountHolder,
      },
      logoType,
      logoUrl,
      logoIcon,
      logoBgGradient,
      landingThemeColor,
      landingHeroLayout,
      landingLayoutStyle,
      showPromoBanner,
      showQuickStatsBadge,
    });

    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3500);
  };

  const handleResetToDefault = () => {
    if (window.confirm('Kembalikan semua pengaturan halaman depan, logo, dan tema ke bawaan awal?')) {
      setName(DEFAULT_KOST_CONFIG.name);
      setHeroBadge(DEFAULT_KOST_CONFIG.heroBadge || '');
      setHeroTitle(DEFAULT_KOST_CONFIG.heroTitle || '');
      setHeroSubtitle(DEFAULT_KOST_CONFIG.heroSubtitle || '');
      setHeroImageUrl(DEFAULT_KOST_CONFIG.heroImageUrl || '');
      setHeroImageCaption(DEFAULT_KOST_CONFIG.heroImageCaption || '');
      setPromoBanner(DEFAULT_KOST_CONFIG.promoBanner || '');
      setAddress(DEFAULT_KOST_CONFIG.address);
      setPhone('085117242758');
      setWhatsappContactName('Pak Memed (Pemilik Kost)');
      setFloor1Price(1000000);
      setFloor2Price(1500000);

      setLogoType('icon');
      setLogoUrl('');
      setLogoIcon('building');
      setLogoBgGradient('from-emerald-600 via-teal-500 to-teal-400');

      setLandingThemeColor('emerald');
      setLandingHeroLayout('split');
      setLandingLayoutStyle('rounded-soft');
      setShowPromoBanner(true);
      setShowQuickStatsBadge(true);

      updateKostConfig({
        name: DEFAULT_KOST_CONFIG.name,
        heroBadge: DEFAULT_KOST_CONFIG.heroBadge,
        heroTitle: DEFAULT_KOST_CONFIG.heroTitle,
        heroSubtitle: DEFAULT_KOST_CONFIG.heroSubtitle,
        heroImageUrl: DEFAULT_KOST_CONFIG.heroImageUrl,
        heroImageCaption: DEFAULT_KOST_CONFIG.heroImageCaption,
        promoBanner: DEFAULT_KOST_CONFIG.promoBanner,
        address: DEFAULT_KOST_CONFIG.address,
        phone: '085117242758',
        whatsappContactName: 'Pak Memed (Pemilik Kost)',
        floor1Price: 1000000,
        floor2Price: 1500000,
        logoType: 'icon',
        logoUrl: '',
        logoIcon: 'building',
        logoBgGradient: 'from-emerald-600 via-teal-500 to-teal-400',
        landingThemeColor: 'emerald',
        landingHeroLayout: 'split',
        landingLayoutStyle: 'rounded-soft',
        showPromoBanner: true,
        showQuickStatsBadge: true,
      });

      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3500);
    }
  };

  const COLOR_PALETTES: {
    id: 'emerald' | 'rose' | 'teal' | 'indigo' | 'amber' | 'slate';
    name: string;
    desc: string;
    badgeBg: string;
    border: string;
    sampleHex: string;
  }[] = [
    {
      id: 'emerald',
      name: 'Emerald Natural',
      desc: 'Hijau Sejuk Asri & Segar (Bawaan Resmi Kost Putri Dewi)',
      badgeBg: 'bg-emerald-500',
      border: 'border-emerald-300',
      sampleHex: '#059669',
    },
    {
      id: 'rose',
      name: 'Rose & Pink Elegance',
      desc: 'Lembut, Ramah, & Anggun Khusus Hunian Putri',
      badgeBg: 'bg-rose-500',
      border: 'border-rose-300',
      sampleHex: '#e11d48',
    },
    {
      id: 'teal',
      name: 'Oceanic Teal',
      desc: 'Modern, Bersih, Terang & Kontemporer',
      badgeBg: 'bg-teal-500',
      border: 'border-teal-300',
      sampleHex: '#0d9488',
    },
    {
      id: 'indigo',
      name: 'Royal Indigo',
      desc: 'Premium, Elegan, Berkelas & Eksklusif',
      badgeBg: 'bg-indigo-600',
      border: 'border-indigo-300',
      sampleHex: '#4f46e5',
    },
    {
      id: 'amber',
      name: 'Warm Amber & Gold',
      desc: 'Hangat, Bersahabat & Suasana Kekeluargaan',
      badgeBg: 'bg-amber-500',
      border: 'border-amber-300',
      sampleHex: '#d97706',
    },
    {
      id: 'slate',
      name: 'Slate Minimalist',
      desc: 'Kontemporer, Netral, Fokus & Profesional',
      badgeBg: 'bg-slate-900',
      border: 'border-slate-400',
      sampleHex: '#0f172a',
    },
  ];

  const GRADIENT_PRESETS = [
    { id: 'from-emerald-600 via-teal-500 to-teal-400', label: 'Emerald Teal Fresh' },
    { id: 'from-pink-600 via-rose-500 to-emerald-500', label: 'Pink Rose Harmoni' },
    { id: 'from-indigo-600 via-purple-600 to-pink-500', label: 'Royal Violet' },
    { id: 'from-sky-600 via-blue-600 to-indigo-700', label: 'Ocean Blue' },
    { id: 'from-amber-500 via-orange-500 to-rose-600', label: 'Sunset Amber' },
    { id: 'from-slate-900 via-slate-800 to-slate-700', label: 'Monochrome Dark' },
  ];

  const ICON_PRESETS: {
    id: 'building' | 'heart' | 'crown' | 'sparkles' | 'flower' | 'shield';
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'building', label: 'Gedung Kost', icon: Building2 },
    { id: 'heart', label: 'Hati / Peduli', icon: Heart },
    { id: 'crown', label: 'Mahkota / Ratu', icon: Crown },
    { id: 'flower', label: 'Bunga Melati', icon: Flower2 },
    { id: 'sparkles', label: 'Bintang Bersinar', icon: Sparkles },
    { id: 'shield', label: 'Perisai Aman', icon: ShieldCheck },
  ];

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-12">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-slate-900 text-white flex items-center justify-center shrink-0 shadow-md">
            <LayoutTemplate className="w-6 h-6 text-emerald-400" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
                Kelola Konten Beranda &amp; Desain (CMS)
              </h1>
              <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                Dinamis &amp; Real-time
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Ubah logo dinamis, tema warna beranda, susunan layout, foto gedung, banner promo, dan kontak booking secara instan.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          {onPreviewLanding && (
            <button
              type="button"
              onClick={onPreviewLanding}
              className="py-2.5 px-3.5 rounded-xl text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
            >
              <Eye className="w-4 h-4 text-slate-600" />
              <span>Lihat Beranda</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleResetToDefault}
            className="py-2.5 px-3.5 rounded-xl text-xs font-semibold text-slate-600 hover:text-slate-900 bg-white hover:bg-slate-100 border border-slate-200 flex items-center gap-1.5 transition-colors cursor-pointer"
            title="Kembalikan semua teks dan desain ke bawaan"
          >
            <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
            <span>Reset Bawaan</span>
          </button>
        </div>
      </div>

      {/* Success Banner */}
      {saveSuccess && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs font-semibold flex items-center gap-3 animate-in fade-in-50">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>
            Perubahan logo, tema warna, dan konten beranda berhasil disimpan! Pengunjung website dan calon penghuni kini langsung melihat tampilan terbaru secara dinamis.
          </span>
        </div>
      )}

      {/* Tab Navigators */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-2 text-xs font-semibold">
        <button
          type="button"
          onClick={() => setActiveTab('template')}
          className={`py-2 px-3.5 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 ${
            activeTab === 'template'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Palette className="w-4 h-4 text-rose-400" />
          <span>Tema Warna &amp; Layout Beranda</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('logo')}
          className={`py-2 px-3.5 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 ${
            activeTab === 'logo'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Building2 className="w-4 h-4 text-emerald-400" />
          <span>Logo Kost Dinamis</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('hero')}
          className={`py-2 px-3.5 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 ${
            activeTab === 'hero'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Sparkles className="w-4 h-4 text-amber-400" />
          <span>Judul Utama &amp; Foto Gedung</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('promo')}
          className={`py-2 px-3.5 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 ${
            activeTab === 'promo'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Tag className="w-4 h-4 text-teal-400" />
          <span>Banner Promo &amp; Pengumuman</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('contacts')}
          className={`py-2 px-3.5 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 ${
            activeTab === 'contacts'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Phone className="w-4 h-4 text-blue-400" />
          <span>Kontak &amp; Rekening BCA</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('pricing')}
          className={`py-2 px-3.5 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 ${
            activeTab === 'pricing'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <DollarSign className="w-4 h-4 text-emerald-400" />
          <span>Harga Sewa Kamar</span>
        </button>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* ====================================================================
         * TAB 1: TEMA WARNA & LAYOUT TEMPLATE BERANDA
         * ==================================================================== */}
        {activeTab === 'template' && (
          <div className="space-y-6">
            <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-xs space-y-6">
              <div>
                <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Palette className="w-5 h-5 text-emerald-600" />
                  Pilih Palet Warna Aksen Landing Page
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Warna ini mengatur aksen tombol utama booking, badge fasilitas, highlight teks harga, dan elemen interaktif di halaman beranda.
                </p>
              </div>

              {/* Color Grid Options */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {COLOR_PALETTES.map((palette) => {
                  const isSelected = landingThemeColor === palette.id;
                  return (
                    <button
                      key={palette.id}
                      type="button"
                      onClick={() => setLandingThemeColor(palette.id)}
                      className={`p-4 rounded-2xl border text-left transition-all cursor-pointer flex items-start gap-3 relative ${
                        isSelected
                          ? 'border-slate-900 bg-slate-50/80 shadow-xs ring-2 ring-slate-900/10'
                          : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/50'
                      }`}
                    >
                      <div
                        className={`w-9 h-9 rounded-xl ${palette.badgeBg} flex items-center justify-center text-white shrink-0 shadow-xs`}
                      >
                        {isSelected && <Check className="w-4 h-4" />}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <h4 className="text-xs font-bold text-slate-900 truncate">
                            {palette.name}
                          </h4>
                          {isSelected && (
                            <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-slate-900 text-white">
                              Aktif
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-500 mt-0.5 leading-snug line-clamp-2">
                          {palette.desc}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Layout Hero & Card Styles */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Layout Hero */}
              <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-xs space-y-4">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <Sliders className="w-4 h-4 text-emerald-600" />
                    Tata Letak Bagian Atas (Hero Layout)
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Atur susunan visual headline penawaran kost dan foto fasad utama.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-3">
                  {[
                    {
                      id: 'split',
                      title: '2 Kolom Seimbang (Split Modern)',
                      desc: 'Teks penawaran & tombol booking di sisi kiri, foto gedung & highlight fasilitas di sisi kanan. (Sangat disukai calon penghuni)',
                    },
                    {
                      id: 'centered',
                      title: 'Terpusat Minimalis (Centered Focus)',
                      desc: 'Judul dan badge berada di tengah, diikuti foto panorama lebar di bawah dengan tombol booking mengambang.',
                    },
                  ].map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setLandingHeroLayout(item.id as 'split' | 'centered')}
                      className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                        landingHeroLayout === item.id
                          ? 'border-slate-900 bg-slate-50/90 shadow-2xs'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-900">{item.title}</span>
                        {landingHeroLayout === item.id && (
                          <span className="w-2 h-2 rounded-full bg-emerald-600" />
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 mt-1">{item.desc}</p>
                    </button>
                  ))}
                </div>
              </div>

              {/* Gaya Desain Card & Sudut */}
              <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-xs space-y-4">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <Layers className="w-4 h-4 text-emerald-600" />
                    Gaya Sudut &amp; Elemen Card (Layout Style)
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Pilihan lekukan sudut, ketebalan border, dan nuansa visual komponen card.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-3">
                  {[
                    {
                      id: 'rounded-soft',
                      title: 'Rounded Soft (Lekukan Halus Modern)',
                      desc: 'Sudut membulat modern (rounded-2xl) dengan bayangan halus, nyaman dipandang di smartphone.',
                    },
                    {
                      id: 'card-bordered',
                      title: 'Card Bordered (Garis Tepi Kontemporer)',
                      desc: 'Garis tepi bertekstur rapi dengan penegasan struktur card yang bersih dan tajam.',
                    },
                    {
                      id: 'cozy-warm',
                      title: 'Cozy Warm (Nuansa Hangat Berkeluarga)',
                      desc: 'Latar card dengan sentuhan gradasi hangat yang menghadirkan rasa nyaman hunian putri.',
                    },
                    {
                      id: 'minimalist',
                      title: 'Minimalist Clean (Tanpa Efek Tebal)',
                      desc: 'Sederhana, ringan, cepat dimuat dan tanpa bayangan tebal.',
                    },
                  ].map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setLandingLayoutStyle(item.id as any)}
                      className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                        landingLayoutStyle === item.id
                          ? 'border-slate-900 bg-slate-50/90 shadow-2xs'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-900">{item.title}</span>
                        {landingLayoutStyle === item.id && (
                          <span className="w-2 h-2 rounded-full bg-emerald-600" />
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 mt-1">{item.desc}</p>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Toggle Element Visibilities */}
            <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-xs space-y-4">
              <h3 className="text-sm font-bold text-slate-900">
                Pengaturan Visibilitas Elemen di Beranda
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="p-4 rounded-2xl border border-slate-200 hover:border-slate-300 flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showPromoBanner}
                    onChange={(e) => setShowPromoBanner(e.target.checked)}
                    className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 mt-0.5"
                  />
                  <div>
                    <span className="text-xs font-bold text-slate-900 block">
                      Tampilkan Banner Promo Teratas
                    </span>
                    <span className="text-[11px] text-slate-500">
                      Pita pengumuman promo diskon / parkir gratis di atas navigation bar beranda.
                    </span>
                  </div>
                </label>

                <label className="p-4 rounded-2xl border border-slate-200 hover:border-slate-300 flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showQuickStatsBadge}
                    onChange={(e) => setShowQuickStatsBadge(e.target.checked)}
                    className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 mt-0.5"
                  />
                  <div>
                    <span className="text-xs font-bold text-slate-900 block">
                      Tampilkan Badge Statistik Kilat
                    </span>
                    <span className="text-[11px] text-slate-500">
                      Badge keunggulan (10 Kamar Nyaman, 2 Lantai, Parkiran Luas &amp; CCTV 24 Jam).
                    </span>
                  </div>
                </label>
              </div>
            </div>
          </div>
        )}

        {/* ====================================================================
         * TAB 2: LOGO KOST DINAMIS (BISA DIUBAH)
         * ==================================================================== */}
        {activeTab === 'logo' && (
          <div className="space-y-6">
            <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-xs space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <Building2 className="w-5 h-5 text-emerald-600" />
                    Kustomisasi Logo Kost Dinamis
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Ubah logo kost yang tampil serentak di <b>Halaman Login</b>, Menu Samping (Sidebar), Navbar, Halaman Beranda, Portal Penghuni, dan Kwitansi/Invoice.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-semibold text-slate-500">Coba Preset:</span>
                  <button
                    type="button"
                    onClick={() => {
                      setLogoType('icon');
                      setLogoUrl('');
                      setLogoIcon('crown');
                      setLogoBgGradient('from-amber-500 via-orange-500 to-rose-500');
                    }}
                    className="py-1 px-2.5 rounded-lg border border-amber-200 bg-amber-50 text-[11px] font-bold text-amber-800 hover:bg-amber-100 cursor-pointer"
                  >
                    👑 Mahkota Emas
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setLogoType('icon');
                      setLogoUrl('');
                      setLogoIcon('heart');
                      setLogoBgGradient('from-pink-600 via-rose-500 to-emerald-500');
                    }}
                    className="py-1 px-2.5 rounded-lg border border-pink-200 bg-pink-50 text-[11px] font-bold text-pink-800 hover:bg-pink-100 cursor-pointer"
                  >
                    💖 Hati Mawar
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setLogoType('icon');
                      setLogoUrl('');
                      setLogoIcon('sparkles');
                      setLogoBgGradient('from-indigo-600 via-purple-600 to-pink-500');
                    }}
                    className="py-1 px-2.5 rounded-lg border border-indigo-200 bg-indigo-50 text-[11px] font-bold text-indigo-800 hover:bg-indigo-100 cursor-pointer"
                  >
                    ✨ Bintang Sparkle
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setLogoType('icon');
                      setLogoUrl('');
                      setLogoIcon('building');
                      setLogoBgGradient('from-emerald-600 via-teal-500 to-teal-400');
                    }}
                    className="py-1 px-2.5 rounded-lg border border-slate-200 bg-white text-[11px] font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                  >
                    Reset Bawaan
                  </button>
                </div>
              </div>

              {/* Mode Selection: Upload Image or Vector Icon */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <button
                  type="button"
                  onClick={() => setLogoType('icon')}
                  className={`p-4 rounded-2xl border text-left transition-all cursor-pointer flex items-start gap-3 ${
                    logoType === 'icon'
                      ? 'border-slate-900 bg-slate-50 shadow-xs ring-2 ring-slate-900/10'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="w-10 h-10 rounded-xl bg-slate-900 text-white flex items-center justify-center shrink-0">
                    <Sparkles className="w-5 h-5 text-emerald-400" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-900">
                      Opsi 1: Icon Vektor &amp; Gradien Warna
                    </h4>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Pilih simbol ikon elegan (Gedung, Mahkota, Bunga, Hati, Perisai) dipadukan warna gradasi modern.
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setLogoType('custom_image')}
                  className={`p-4 rounded-2xl border text-left transition-all cursor-pointer flex items-start gap-3 ${
                    logoType === 'custom_image'
                      ? 'border-slate-900 bg-slate-50 shadow-xs ring-2 ring-slate-900/10'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
                    <Upload className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-900">
                      Opsi 2: Upload Gambar Logo Kustom
                    </h4>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Unggah file logo resmi kost Anda sendiri (PNG transparan, JPG, atau SVG) atau masukkan link URL.
                    </p>
                  </div>
                </button>
              </div>

              {/* Sub-section: If Vector Icon selected */}
              {logoType === 'icon' && (
                <div className="space-y-5 pt-3 border-t border-slate-100">
                  <div>
                    <label className="block text-xs font-bold text-slate-800 mb-2">
                      1. Pilih Ikon Simbol Kost:
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2.5">
                      {ICON_PRESETS.map((item) => {
                        const IconComponent = item.icon;
                        const isSelected = logoIcon === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => setLogoIcon(item.id)}
                            className={`p-3 rounded-2xl border flex flex-col items-center gap-1.5 transition-all cursor-pointer ${
                              isSelected
                                ? 'border-slate-900 bg-slate-900 text-white shadow-xs'
                                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            <IconComponent className="w-5 h-5" />
                            <span className="text-[10px] font-semibold">{item.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-800 mb-2">
                      2. Pilih Gradien Latar Belakang Logo:
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                      {GRADIENT_PRESETS.map((preset) => {
                        const isSelected = logoBgGradient === preset.id;
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => setLogoBgGradient(preset.id)}
                            className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex items-center gap-3 ${
                              isSelected
                                ? 'border-slate-900 bg-slate-50 ring-2 ring-slate-900/10'
                                : 'border-slate-200 bg-white hover:border-slate-300'
                            }`}
                          >
                            <div
                              className={`w-8 h-8 rounded-xl bg-gradient-to-tr ${preset.id} shrink-0 shadow-xs`}
                            />
                            <div className="min-w-0">
                              <span className="text-xs font-bold text-slate-900 block truncate">
                                {preset.label}
                              </span>
                              <span className="text-[10px] text-slate-400 font-mono">
                                {isSelected ? 'Dipilih' : 'Klik untuk pakai'}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* Sub-section: If Custom Image selected */}
              {logoType === 'custom_image' && (
                <div className="space-y-4 pt-3 border-t border-slate-100">
                  <div className="space-y-3">
                    <label className="block text-xs font-bold text-slate-800">
                      Upload File Logo (PNG Transparan / JPG / SVG)
                    </label>

                    <div className="flex flex-col sm:flex-row items-center gap-4 p-4 border-2 border-dashed border-slate-300 rounded-2xl bg-slate-50 hover:bg-slate-100/70 transition-colors">
                      <div className="w-16 h-16 rounded-2xl border border-slate-200 bg-white flex items-center justify-center overflow-hidden shrink-0 shadow-xs">
                        {logoUrl ? (
                          <img
                            src={logoUrl}
                            alt="Preview Logo"
                            className="w-full h-full object-contain p-1"
                          />
                        ) : (
                          <ImageIcon className="w-6 h-6 text-slate-400" />
                        )}
                      </div>

                      <div className="flex-1 text-center sm:text-left">
                        <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer transition-all active:scale-95 shadow-xs">
                          <Upload className="w-4 h-4 text-emerald-400" />
                          <span>Pilih File Gambar dari Komputer</span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handleLogoFileUpload}
                            className="hidden"
                          />
                        </label>
                        <p className="text-[11px] text-slate-500 mt-1.5">
                          Disarankan format PNG transparan dengan resolusi 512x512 piksel atau rasio 1:1.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-800 mb-1">
                      Atau Masukkan URL Gambar Logo Online:
                    </label>
                    <input
                      type="url"
                      value={logoUrl}
                      onChange={(e) => {
                        setLogoUrl(e.target.value);
                        setLogoType('custom_image');
                      }}
                      placeholder="https://example.com/logo-kost-putri.png"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                    />
                  </div>
                </div>
              )}

              {/* Dynamic Logo Live Preview Card */}
              <div className="p-5 rounded-3xl bg-slate-900 text-white space-y-4">
                <div className="flex items-center justify-between pb-2 border-b border-white/10">
                  <span className="text-xs font-bold flex items-center gap-2 text-emerald-400">
                    <Eye className="w-4 h-4" />
                    Pratinjau Hasil Logo Dinamis di Berbagai Lokasi:
                  </span>
                  <span className="text-[10px] text-slate-400 font-mono">Real-time</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {/* Mockup 1: In Navbar / Sidebar */}
                  <div className="p-3.5 bg-white/5 rounded-2xl border border-white/10 space-y-2">
                    <span className="text-[10px] font-bold text-slate-400 block uppercase tracking-wider">
                      Di Menu Samping (Sidebar)
                    </span>
                    <div className="flex items-center gap-2.5 p-2 bg-white rounded-xl text-slate-900 shadow-xs">
                      <DynamicLogo
                        size="sm"
                        overrideLogoType={logoType}
                        overrideLogoUrl={logoUrl}
                        overrideIcon={logoIcon}
                        overrideBgGradient={logoBgGradient}
                      />
                      <div className="min-w-0">
                        <span className="text-xs font-bold block truncate">{name}</span>
                        <span className="text-[10px] text-emerald-600 font-semibold block">
                          Kost Khusus Putri
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Mockup 2: In Landing Page Header */}
                  <div className="p-3.5 bg-white/5 rounded-2xl border border-white/10 space-y-2">
                    <span className="text-[10px] font-bold text-slate-400 block uppercase tracking-wider">
                      Di Header Beranda
                    </span>
                    <div className="flex items-center gap-2.5 p-2 bg-slate-50 rounded-xl text-slate-900 shadow-xs">
                      <DynamicLogo
                        size="md"
                        overrideLogoType={logoType}
                        overrideLogoUrl={logoUrl}
                        overrideIcon={logoIcon}
                        overrideBgGradient={logoBgGradient}
                      />
                      <div className="min-w-0">
                        <span className="text-xs font-bold block truncate">{name}</span>
                        <span className="text-[10px] text-slate-500 block truncate">{address}</span>
                      </div>
                    </div>
                  </div>

                  {/* Mockup 3: In Invoice / Portal */}
                  <div className="p-3.5 bg-white/5 rounded-2xl border border-white/10 space-y-2">
                    <span className="text-[10px] font-bold text-slate-400 block uppercase tracking-wider">
                      Di Faktur / Kwitansi Sewa
                    </span>
                    <div className="flex items-center gap-2.5 p-2 bg-white rounded-xl text-slate-900 shadow-xs border border-slate-200">
                      <DynamicLogo
                        size="sm"
                        overrideLogoType={logoType}
                        overrideLogoUrl={logoUrl}
                        overrideIcon={logoIcon}
                        overrideBgGradient={logoBgGradient}
                      />
                      <div className="min-w-0">
                        <span className="text-xs font-bold block truncate">KWITANSI RESMI</span>
                        <span className="text-[10px] text-slate-500 font-mono block">
                          {name}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Mockup 4: In Login Page */}
                  <div className="p-3.5 bg-white/5 rounded-2xl border border-white/10 space-y-2">
                    <span className="text-[10px] font-bold text-emerald-400 block uppercase tracking-wider flex items-center justify-between">
                      <span>Di Halaman Login</span>
                      <span className="text-[9px] bg-emerald-500/20 text-emerald-300 px-1 rounded">Sinkron</span>
                    </span>
                    <div className="flex flex-col items-center justify-center p-2.5 bg-slate-900 rounded-xl text-center shadow-xs border border-slate-700/60">
                      <DynamicLogo
                        size="sm"
                        overrideLogoType={logoType}
                        overrideLogoUrl={logoUrl}
                        overrideIcon={logoIcon}
                        overrideBgGradient={logoBgGradient}
                      />
                      <span className="text-[10px] font-bold text-white block mt-1 truncate max-w-full">
                        Masuk Akun
                      </span>
                      <span className="text-[8px] text-slate-400 block truncate max-w-full">
                        {name}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ====================================================================
         * TAB 3: JUDUL UTAMA & FOTO GEDUNG HERO
         * ==================================================================== */}
        {activeTab === 'hero' && (
          <div className="space-y-6">
            <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-xs space-y-4">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-emerald-600" />
                Judul &amp; Tagline Penawaran Beranda
              </h2>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Nama Properti / Brand Kost:
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Kost Putri Dewi"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Badge / Pita Keunggulan Teratas:
                  </label>
                  <input
                    type="text"
                    value={heroBadge}
                    onChange={(e) => setHeroBadge(e.target.value)}
                    placeholder="Hunian Khusus Putri Bersih, Asri, & Tenang di Jakarta Timur"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Judul Utama Headline Beranda (H1):
                  </label>
                  <input
                    type="text"
                    value={heroTitle}
                    onChange={(e) => setHeroTitle(e.target.value)}
                    placeholder="Kost Putri Dewi — Hunian Nyaman & Aman Khusus Putri di Cipinang Cempedak"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Deskripsi / Subtitle Penawaran Lengkap:
                  </label>
                  <textarea
                    rows={3}
                    value={heroSubtitle}
                    onChange={(e) => setHeroSubtitle(e.target.value)}
                    placeholder="Tempat tinggal terbaik bagi mahasiswi dan karyawati..."
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 leading-relaxed"
                  />
                </div>
              </div>
            </div>

            {/* Foto Gedung Utama */}
            <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-xs space-y-4">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Camera className="w-5 h-5 text-emerald-600" />
                Foto Fasad Gedung Utama Beranda
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-center">
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Upload Foto Baru dari Perangkat:
                    </label>
                    <label className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl border-2 border-dashed border-slate-300 hover:border-emerald-500 bg-slate-50 hover:bg-slate-100/80 text-xs font-bold text-slate-700 cursor-pointer transition-colors">
                      <Upload className="w-4 h-4 text-emerald-600" />
                      <span>Pilih Foto Gedung Kost</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleHeroImageUpload}
                        className="hidden"
                      />
                    </label>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Atau Masukkan URL Gambar:
                    </label>
                    <input
                      type="text"
                      value={heroImageUrl}
                      onChange={(e) => setHeroImageUrl(e.target.value)}
                      placeholder="/src/assets/images/... atau https://..."
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Keterangan / Caption Foto:
                    </label>
                    <input
                      type="text"
                      value={heroImageCaption}
                      onChange={(e) => setHeroImageCaption(e.target.value)}
                      placeholder="Bebas banjir, lingkungan asri sejuk, pagar kokoh & kanopi parkir terlindung."
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                    />
                  </div>
                </div>

                <div className="rounded-2xl overflow-hidden border border-slate-200 bg-slate-100 aspect-video relative group shadow-xs">
                  {heroImageUrl ? (
                    <img
                      src={heroImageUrl}
                      alt="Pratinjau Gedung"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-slate-400 text-xs">
                      Tidak ada foto
                    </div>
                  )}
                  <div className="absolute bottom-0 inset-x-0 p-2.5 bg-gradient-to-t from-slate-900/90 to-transparent text-[11px] text-white">
                    {heroImageCaption || 'Foto Gedung Utama'}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ====================================================================
         * TAB 4: BANNER PROMO & PENGUMUMAN
         * ==================================================================== */}
        {activeTab === 'promo' && (
          <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-xs space-y-4">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Tag className="w-5 h-5 text-amber-500" />
              Banner Promo &amp; Pengumuman Teratas
            </h2>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Teks Pengumuman Promo Berjalan / Banner:
              </label>
              <textarea
                rows={3}
                value={promoBanner}
                onChange={(e) => setPromoBanner(e.target.value)}
                placeholder="Promo Penghuni Baru: Gratis Biaya Parkir Mobil/Motor & Akses WiFi Fiber Optic Tanpa Batas..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
              />
            </div>
          </div>
        )}

        {/* ====================================================================
         * TAB 5: KONTAK & REKENING PEMBAYARAN
         * ==================================================================== */}
        {activeTab === 'contacts' && (
          <div className="space-y-6">
            <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-xs space-y-4">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Phone className="w-5 h-5 text-emerald-600" />
                Informasi Kontak WhatsApp Pengelola
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Nomor WhatsApp Penerima Booking:
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="085117242758"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm font-mono font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Nama Penanggung Jawab di WA:
                  </label>
                  <input
                    type="text"
                    value={whatsappContactName}
                    onChange={(e) => setWhatsappContactName(e.target.value)}
                    placeholder="Pak Memed (Pemilik Kost)"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Alamat Lengkap Kost:
                </label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Jl. Cipinang Cempedak IV No. 55, Jakarta Timur"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                  required
                />
              </div>
            </div>

            {/* Rekening Bank */}
            <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-xs space-y-4">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-emerald-600" />
                Rekening Resmi Pembayaran Sewa
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Nama Bank:
                  </label>
                  <input
                    type="text"
                    value={bankName}
                    onChange={(e) => setBankName(e.target.value)}
                    placeholder="BCA (Bank Central Asia)"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Nomor Rekening:
                  </label>
                  <input
                    type="text"
                    value={accountNumber}
                    onChange={(e) => setAccountNumber(e.target.value)}
                    placeholder="8370192841"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm font-mono font-bold focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Nama Pemilik Rekening:
                  </label>
                  <input
                    type="text"
                    value={accountHolder}
                    onChange={(e) => setAccountHolder(e.target.value)}
                    placeholder="Pak Memed"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm focus:outline-none"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ====================================================================
         * TAB 6: HARGA SEWA KAMAR
         * ==================================================================== */}
        {activeTab === 'pricing' && (
          <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-xs space-y-4">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <DollarSign className="w-5 h-5 text-emerald-600" />
              Harga Sewa Kamar Per Lantai
            </h2>
            <p className="text-xs text-slate-500">
              Harga ini akan otomatis ditampilkan pada kartu paket kamar di halaman depan.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-2">
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                <span className="text-xs font-bold text-slate-900 block">
                  Tarif Kamar Lantai 1 (Kamar Mandi Luar Bersih)
                </span>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-500">
                    Rp
                  </span>
                  <input
                    type="number"
                    value={floor1Price}
                    onChange={(e) => setFloor1Price(Number(e.target.value))}
                    step={50000}
                    className="w-full text-xs pl-9 pr-3.5 py-2.5 rounded-xl border border-slate-300 bg-white font-mono font-bold text-slate-900"
                    required
                  />
                </div>
                <span className="text-[11px] text-slate-500 font-mono">
                  Pratinjau: {formatRupiah(floor1Price)} / bulan
                </span>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                <span className="text-xs font-bold text-slate-900 block">
                  Tarif Kamar Lantai 2 (Kamar Mandi Dalam Nyaman)
                </span>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-500">
                    Rp
                  </span>
                  <input
                    type="number"
                    value={floor2Price}
                    onChange={(e) => setFloor2Price(Number(e.target.value))}
                    step={50000}
                    className="w-full text-xs pl-9 pr-3.5 py-2.5 rounded-xl border border-slate-300 bg-white font-mono font-bold text-slate-900"
                    required
                  />
                </div>
                <span className="text-[11px] text-slate-500 font-mono">
                  Pratinjau: {formatRupiah(floor2Price)} / bulan
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Live Preview Box */}
        <div className="p-5 rounded-3xl bg-slate-900 text-white border border-slate-800 space-y-3">
          <div className="flex items-center justify-between text-xs pb-2 border-b border-white/10">
            <span className="font-bold flex items-center gap-1.5 text-emerald-400">
              <Eye className="w-4 h-4" />
              Pratinjau Ringkas Tampilan Baru Beranda:
            </span>
            <div className="flex items-center gap-2">
              <span className="text-[10px] px-2 py-0.5 rounded bg-white/10 text-slate-300 font-medium">
                Warna: {landingThemeColor.toUpperCase()}
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded bg-white/10 text-slate-300 font-medium">
                Layout: {landingHeroLayout.toUpperCase()}
              </span>
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="inline-block px-2.5 py-0.5 rounded-md text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
              {heroBadge || 'Hunian Khusus Putri'}
            </span>
            <h3 className="text-base sm:text-lg font-bold text-white tracking-tight">
              {heroTitle || `${name} — Hunian Nyaman Khusus Putri`}
            </h3>
            <p className="text-xs text-slate-300 line-clamp-2 leading-relaxed">
              {heroSubtitle}
            </p>
          </div>

          <div className="pt-2 flex flex-wrap items-center gap-4 text-xs text-slate-400 border-t border-white/10">
            <span>WA Booking: <strong className="text-white font-mono">{phone}</strong></span>
            <span>·</span>
            <span>Lt 1: <strong className="text-white font-mono">{formatRupiah(floor1Price)}</strong></span>
            <span>·</span>
            <span>Lt 2: <strong className="text-white font-mono">{formatRupiah(floor2Price)}</strong></span>
          </div>
        </div>

        {/* Action Save Buttons */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="submit"
            className="py-3 px-6 rounded-xl text-xs sm:text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 active:scale-98 shadow-xs flex items-center gap-2 transition-colors cursor-pointer"
          >
            <Save className="w-4 h-4 text-emerald-400" />
            <span>Simpan &amp; Terapkan ke Beranda Sekarang</span>
          </button>
        </div>
      </form>
    </div>
  );
};
