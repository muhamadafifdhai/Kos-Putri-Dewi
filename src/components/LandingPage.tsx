import React, { useState } from 'react';
import { useKost } from '../context/KostContext';
import { formatRupiah } from '../utils/security';
import {
  Heart,
  MapPin,
  ShieldCheck,
  CheckCircle2,
  Phone,
  BedDouble,
  Car,
  Utensils,
  Armchair,
  Wifi,
  Sparkles,
  ArrowRight,
  KeyRound,
  Calendar,
  ShowerHead,
  Camera,
  Upload,
  LayoutTemplate,
  Send,
  X,
  Droplets,
  Sun,
} from 'lucide-react';
import { ProofGallerySection } from './ProofGallerySection';
import { DynamicLogo } from './DynamicLogo';
import { LiveClock } from './LiveClock';

const THEME_ACCENTS: Record<string, {
  badgeBg: string;
  badgeText: string;
  badgeBorder: string;
  primaryButton: string;
  accentText: string;
  selection: string;
}> = {
  emerald: {
    badgeBg: 'bg-emerald-50',
    badgeText: 'text-emerald-800',
    badgeBorder: 'border-emerald-200',
    primaryButton: 'bg-emerald-600 hover:bg-emerald-700 text-white',
    accentText: 'text-emerald-600',
    selection: 'selection:bg-emerald-100 selection:text-emerald-900',
  },
  rose: {
    badgeBg: 'bg-rose-50',
    badgeText: 'text-rose-800',
    badgeBorder: 'border-rose-200',
    primaryButton: 'bg-rose-600 hover:bg-rose-700 text-white',
    accentText: 'text-rose-600',
    selection: 'selection:bg-rose-100 selection:text-rose-900',
  },
  teal: {
    badgeBg: 'bg-teal-50',
    badgeText: 'text-teal-800',
    badgeBorder: 'border-teal-200',
    primaryButton: 'bg-teal-600 hover:bg-teal-700 text-white',
    accentText: 'text-teal-600',
    selection: 'selection:bg-teal-100 selection:text-teal-900',
  },
  indigo: {
    badgeBg: 'bg-indigo-50',
    badgeText: 'text-indigo-800',
    badgeBorder: 'border-indigo-200',
    primaryButton: 'bg-indigo-600 hover:bg-indigo-700 text-white',
    accentText: 'text-indigo-600',
    selection: 'selection:bg-indigo-100 selection:text-indigo-900',
  },
  amber: {
    badgeBg: 'bg-amber-50',
    badgeText: 'text-amber-900',
    badgeBorder: 'border-amber-200',
    primaryButton: 'bg-amber-600 hover:bg-amber-700 text-white',
    accentText: 'text-amber-600',
    selection: 'selection:bg-amber-100 selection:text-amber-900',
  },
  slate: {
    badgeBg: 'bg-slate-100',
    badgeText: 'text-slate-800',
    badgeBorder: 'border-slate-300',
    primaryButton: 'bg-slate-900 hover:bg-slate-800 text-white',
    accentText: 'text-slate-900',
    selection: 'selection:bg-slate-200 selection:text-slate-900',
  },
};

interface LandingPageProps {
  onGoToLogin: () => void;
  onBookingSuccess: () => void;
  onGoToAdminCms?: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({ onGoToLogin, onBookingSuccess, onGoToAdminCms }) => {
  const { config, rooms, isCloudConnected, submitPublicBooking, loginAsTenant, updateKostConfig } = useKost();

  const themeAccent = THEME_ACCENTS[config.landingThemeColor || 'emerald'] || THEME_ACCENTS.emerald;
  const heroLayout = config.landingHeroLayout || 'split';

  // Available Rooms & Floor Groupings (Live from Firebase)
  const availableRooms = rooms.filter((r) => r.status === 'available');
  const floor1Rooms = rooms.filter((r) => r.floor === 1);
  const floor2Rooms = rooms.filter((r) => r.floor === 2);
  const floor1Available = floor1Rooms.filter((r) => r.status === 'available').length;
  const floor2Available = floor2Rooms.filter((r) => r.status === 'available').length;

  // Dynamic Landing Page Values synced from Firebase Config & Rooms
  const heroBadgeText = config.heroBadge || 'Kost Khusus Putri · Nyaman & Aman';
  const heroTitleText = config.heroTitle || `${config.name} — Hunian Bersih & Nyaman di Jakarta Timur`;
  const heroSubtitleText = config.heroSubtitle || 'Hunian tenang dan aman khusus mahasiswi & karyawati dengan parkir luas, dapur lengkap, dan penjagaan 24 jam.';
  const heroImageSrc = config.heroImageUrl || localStorage.getItem('kost_custom_hero_image') || '/images/fasad-depan.png';
  const floor1PriceDisplay = floor1Rooms[0]?.priceMonthly ?? config.floor1Price ?? 1000000;
  const floor2PriceDisplay = floor2Rooms[0]?.priceMonthly ?? config.floor2Price ?? 1500000;
  const floor1Photo = floor1Rooms.find((r) => r.photoUrl)?.photoUrl || '/images/kamar-standard.png';
  const floor2Photo = floor2Rooms.find((r) => r.photoUrl)?.photoUrl || '/images/kamar-vip.png';
  const floor1Size = floor1Rooms[0]?.size || '10 x 6 m';
  const floor2Size = floor2Rooms[0]?.size || '15 x 10 m';
  const floor1Facilities = floor1Rooms[0]?.facilities?.length
    ? floor1Rooms[0].facilities
    : ['Kamar Mandi Luar Bersih', 'AC Split Dingin', 'Kasur Springbed & Lemari', 'WiFi Cepat & Parkiran'];
  const floor2Facilities = floor2Rooms[0]?.facilities?.length
    ? floor2Rooms[0].facilities
    : ['Kamar Mandi Dalam', 'Ruang Ekstra Luas', 'AC Split Inverter', 'Kasur Springbed & Lemari'];

  const [directPhotoSuccess, setDirectPhotoSuccess] = useState(false);

  const handleHeroDirectUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const result = event.target?.result as string;
        if (result) {
          updateKostConfig({ heroImageUrl: result });
          try {
            localStorage.setItem('kost_custom_hero_image', result);
          } catch {}
          setDirectPhotoSuccess(true);
          setTimeout(() => setDirectPhotoSuccess(false), 3000);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  // Booking Form State
  const [bookingName, setBookingName] = useState('');
  const [bookingPhone, setBookingPhone] = useState('');
  const [bookingRoomId, setBookingRoomId] = useState('');
  const [bookingDate, setBookingDate] = useState(() => new Date().toISOString().split('T')[0]);

  // Self-Registration Modal/Step
  const [isSelfRegModalOpen, setIsSelfRegModalOpen] = useState(false);
  const [isSubmittingBooking, setIsSubmittingBooking] = useState(false);
  const [regNik, setRegNik] = useState('');
  const [regOccupation, setRegOccupation] = useState('');
  const [regEmergencyName, setRegEmergencyName] = useState('');
  const [regEmergencyPhone, setRegEmergencyPhone] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleSelectRoomForBooking = (roomId: string) => {
    setBookingRoomId(roomId);
    scrollToSection('section-booking');
  };

  // Submit Step 1: Kirim Booking WA
  const handleBookingSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!bookingName.trim()) {
      setFormError('Nama lengkap wajib diisi.');
      return;
    }
    if (!bookingPhone.trim() || bookingPhone.replace(/[^0-9]/g, '').length < 8) {
      setFormError('Nomor WhatsApp tidak valid.');
      return;
    }
    if (!bookingRoomId) {
      setFormError('Pilih kamar yang diinginkan.');
      return;
    }

    const selectedRoom = rooms.find((r) => r.id === bookingRoomId);
    if (!selectedRoom) return;

    const waText = `Halo Pak Memed (Pemilik ${config.name}), saya ingin booking:\n- Nama: ${bookingName.trim()}\n- WA: ${bookingPhone.trim()}\n- Kamar: Kamar ${selectedRoom.number} (Lantai ${selectedRoom.floor} - ${formatRupiah(selectedRoom.priceMonthly)}/bln)\n- Masuk: ${bookingDate}\n\nMohon konfirmasinya. Terima kasih!`;
    const rawPhone = (config.phone || '085117242758').replace(/\D/g, '');
    const targetPhone = rawPhone.startsWith('0') ? '62' + rawPhone.slice(1) : rawPhone || '6285117242758';
    const waUrl = `https://wa.me/${targetPhone}?text=${encodeURIComponent(waText)}`;

    try {
      window.open(waUrl, '_blank');
    } catch {}

    setIsSelfRegModalOpen(true);
  };

  // Submit Step 2: Registrasi Mandiri (Simpan ke Cloud Firestore & Masuk Portal)
  const handleCompleteSelfRegistration = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmittingBooking) return;
    setFormError(null);

    const cleanNik = regNik.replace(/[^0-9]/g, '');
    if (cleanNik.length < 10) {
      setFormError('NIK minimal 10 digit.');
      return;
    }
    if (!regOccupation.trim()) {
      setFormError('Pekerjaan/kampus wajib diisi.');
      return;
    }
    if (!regEmergencyPhone.trim() || regEmergencyPhone.trim().length < 4) {
      setFormError('No. darurat wali minimal 4 digit.');
      return;
    }

    const selectedRoom = rooms.find((r) => r.id === bookingRoomId);
    if (!selectedRoom) {
      setFormError('Kamar yang dipilih tidak ditemukan.');
      return;
    }

    setIsSubmittingBooking(true);
    try {
      const result = await submitPublicBooking({
        roomId: selectedRoom.id,
        roomNumber: selectedRoom.number,
        fullName: bookingName.trim(),
        nik: cleanNik,
        phone: bookingPhone.trim(),
        emergencyContactName: regEmergencyName.trim() || 'Orang Tua / Wali',
        emergencyContactPhone: regEmergencyPhone.trim(),
        occupation: regOccupation.trim(),
        institution: 'Kost Putri Dewi',
        startDate: bookingDate,
        dueDay: 5,
        monthlyRate: selectedRoom.priceMonthly,
        depositAmount: 500000,
        gender: 'female',
        leaseDurationMonths: 6,
      });

      if (result.success && result.tenantId) {
        setIsSelfRegModalOpen(false);
        loginAsTenant(result.tenantId);
        onBookingSuccess();
      } else {
        setFormError(result.message || 'Gagal menyimpan data.');
      }
    } finally {
      setIsSubmittingBooking(false);
    }
  };

  return (
    <div className={`min-h-screen bg-slate-50 text-slate-900 font-sans ${themeAccent.selection}`}>
      {/* 1. TOP NAVBAR */}
      <nav className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-3 sm:px-6">
          <div className="flex items-center justify-between h-12 sm:h-16 gap-2">
            {/* Brand Logo & Name */}
            <div className="flex items-center gap-2 sm:gap-3 min-w-0">
              <DynamicLogo size="sm" />
              <div className="min-w-0">
                <span className="font-bold text-sm sm:text-base tracking-tight text-slate-900 block leading-tight truncate">
                  {config.name}
                </span>
                <span className="hidden sm:flex text-[11px] text-slate-500 items-center gap-1">
                  <MapPin className={`w-3 h-3 ${themeAccent.accentText}`} />
                  <span>Jakarta Timur</span>
                </span>
              </div>
            </div>

            {/* Jump Links */}
            <div className="hidden md:flex items-center gap-5 text-xs font-semibold text-slate-600">
              <button
                type="button"
                onClick={() => scrollToSection('section-fasilitas')}
                className="hover:text-slate-900 cursor-pointer"
              >
                Fasilitas
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('section-galeri')}
                className="hover:text-slate-900 cursor-pointer"
              >
                Foto Asli
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('section-kamar')}
                className="hover:text-slate-900 cursor-pointer"
              >
                Pilihan Kamar
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('section-booking')}
                className="hover:text-slate-900 cursor-pointer"
              >
                Booking
              </button>
            </div>

            {/* Real-time Clock & Action Buttons */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <LiveClock badgeMode showSeconds className="hidden sm:inline-flex" />

              <span className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-semibold">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                <span>{availableRooms.length} Kamar Kosong</span>
              </span>

              {onGoToAdminCms && (
                <button
                  type="button"
                  onClick={onGoToAdminCms}
                  className="hidden sm:inline-flex items-center gap-1.5 py-2 px-3 rounded-xl text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 cursor-pointer"
                >
                  <LayoutTemplate className="w-3.5 h-3.5" />
                  <span>CMS</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => scrollToSection('section-booking')}
                className={`py-1.5 px-2.5 sm:py-2 sm:px-3.5 rounded-lg sm:rounded-xl text-[11px] sm:text-xs font-bold ${themeAccent.primaryButton} shadow-xs cursor-pointer flex items-center gap-1 sm:gap-1.5`}
              >
                <Calendar className="w-3.5 h-3.5 hidden sm:inline" />
                <span className="sm:hidden">Pesan</span>
                <span className="hidden sm:inline">Pesan Kamar</span>
              </button>

              <button
                type="button"
                onClick={onGoToLogin}
                className="py-1.5 px-2.5 sm:py-2 sm:px-3.5 rounded-lg sm:rounded-xl text-[11px] sm:text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 cursor-pointer flex items-center gap-1 sm:gap-1.5"
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>Login</span>
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* PROMO BANNER (IF ENABLED) */}
      {config.showPromoBanner !== false && config.promoBanner && (
        <div className="bg-slate-900 text-white py-2 px-4 text-xs text-center border-b border-slate-800">
          <span className="font-semibold text-amber-300">Promo:</span>{' '}
          <span className="text-slate-200">{config.promoBanner}</span>
        </div>
      )}

      {/* 2. HERO SECTION */}
      <section className="py-10 sm:py-16 bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          {heroLayout === 'centered' ? (
            /* CENTERED HERO */
            <div className="max-w-3xl mx-auto text-center space-y-5">
              <div className="flex flex-wrap items-center justify-center gap-2">
                <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${themeAccent.badgeBg} ${themeAccent.badgeText} border ${themeAccent.badgeBorder}`}>
                  <Heart className="w-3.5 h-3.5 fill-current" />
                  <span>{heroBadgeText}</span>
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span>Real-Time: {availableRooms.length} Kamar Siap Huni ({floor1Available} Lt.1 · {floor2Available} Lt.2)</span>
                </span>
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-slate-900 tracking-tight leading-tight">
                {heroTitleText}
              </h1>

              <p className="text-sm text-slate-600 max-w-xl mx-auto">
                {heroSubtitleText}
              </p>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => scrollToSection('section-booking')}
                  className={`py-2.5 px-5 rounded-xl text-xs sm:text-sm font-bold ${themeAccent.primaryButton} shadow-sm cursor-pointer flex items-center gap-2`}
                >
                  <Calendar className="w-4 h-4" />
                  <span>Booking Kamar Sekarang</span>
                </button>

                <button
                  type="button"
                  onClick={() => scrollToSection('section-kamar')}
                  className="py-2.5 px-5 rounded-xl text-xs sm:text-sm font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 cursor-pointer"
                >
                  Lihat Harga &amp; Kamar
                </button>
              </div>

              {/* Photo Box */}
              <div className="relative rounded-2xl overflow-hidden border border-slate-200 shadow-md mt-6 group aspect-16/9 sm:aspect-21/9 max-w-3xl mx-auto">
                <img src={heroImageSrc} alt={config.name} className="w-full h-full object-cover" />
                <div className="absolute top-3 right-3">
                  <label className="bg-slate-900/80 hover:bg-slate-900 text-white text-[11px] font-semibold px-2.5 py-1 rounded-lg cursor-pointer flex items-center gap-1">
                    <Camera className="w-3.5 h-3.5" />
                    <span>Ganti Foto</span>
                    <input type="file" accept="image/*" onChange={handleHeroDirectUpload} className="hidden" />
                  </label>
                </div>
              </div>
            </div>
          ) : (
            /* SPLIT HERO */
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-7 space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${themeAccent.badgeBg} ${themeAccent.badgeText} border ${themeAccent.badgeBorder}`}>
                    <Heart className="w-3.5 h-3.5 fill-current" />
                    <span>{heroBadgeText}</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    <span>Real-Time: {availableRooms.length} Kamar Siap Huni</span>
                  </span>
                </div>

                <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-slate-900 tracking-tight leading-tight">
                  {heroTitleText}
                </h1>

                <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-xl">
                  {heroSubtitleText}
                </p>

                {/* 4 Quick Pills */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2">
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-center">
                    <ShieldCheck className={`w-4 h-4 mx-auto mb-1 ${themeAccent.accentText}`} />
                    <span className="text-xs font-bold text-slate-800 block">Aman 24 Jam</span>
                    <span className="text-[10px] text-slate-500">CCTV &amp; Gembok</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-center">
                    <Car className="w-4 h-4 mx-auto mb-1 text-blue-600" />
                    <span className="text-xs font-bold text-slate-800 block">Parkir Luas</span>
                    <span className="text-[10px] text-slate-500">Mobil &amp; Motor</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-center">
                    <Utensils className="w-4 h-4 mx-auto mb-1 text-amber-600" />
                    <span className="text-xs font-bold text-slate-800 block">Dapur Umum</span>
                    <span className="text-[10px] text-slate-500">Kompor &amp; Kulkas</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-center">
                    <Wifi className="w-4 h-4 mx-auto mb-1 text-indigo-600" />
                    <span className="text-xs font-bold text-slate-800 block">WiFi Fiber</span>
                    <span className="text-[10px] text-slate-500">Kecepatan Tinggi</span>
                  </div>
                </div>

                {/* Action CTA */}
                <div className="flex flex-wrap items-center gap-3 pt-3">
                  <button
                    type="button"
                    onClick={() => scrollToSection('section-booking')}
                    className={`py-2.5 px-5 rounded-xl text-xs sm:text-sm font-bold ${themeAccent.primaryButton} shadow-sm cursor-pointer flex items-center gap-2`}
                  >
                    <Calendar className="w-4 h-4" />
                    <span>Booking Kamar</span>
                    <ArrowRight className="w-4 h-4 opacity-75" />
                  </button>

                  <button
                    type="button"
                    onClick={() => scrollToSection('section-kamar')}
                    className="py-2.5 px-4 rounded-xl text-xs sm:text-sm font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 cursor-pointer"
                  >
                    Lihat Pilihan Kamar
                  </button>
                </div>
              </div>

              {/* Right Image */}
              <div className="lg:col-span-5 relative">
                <div className="relative rounded-2xl overflow-hidden shadow-lg border border-slate-200 aspect-4/3 group">
                  <img src={heroImageSrc} alt={config.name} className="w-full h-full object-cover" />
                  <div className="absolute top-3 right-3">
                    <label className="bg-slate-900/80 hover:bg-slate-900 text-white text-[11px] font-semibold px-2.5 py-1 rounded-lg cursor-pointer flex items-center gap-1 shadow-sm">
                      <Camera className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Ganti Foto</span>
                      <input type="file" accept="image/*" onChange={handleHeroDirectUpload} className="hidden" />
                    </label>
                  </div>
                  {directPhotoSuccess && (
                    <div className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-bold shadow-md">
                      Foto Berhasil Diubah!
                    </div>
                  )}
                  <div className="absolute bottom-0 inset-x-0 p-3 bg-gradient-to-t from-black/75 to-transparent text-white text-xs font-medium">
                    {config.address}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 3. FASILITAS UTAMA */}
      <section id="section-fasilitas" className="py-12 bg-slate-50 border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-6">
          <div className="text-center max-w-xl mx-auto space-y-1">
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
              Fasilitas Lengkap Siap Huni
            </h2>
            <p className="text-xs text-slate-500">
              Semua kebutuhan dasar tersedia dalam kondisi bersih dan terawat.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { icon: Car, title: 'Parkir Luas', desc: 'Mobil & motor aman berpagar' },
              { icon: Droplets, title: 'Dispenser & Kulkas', desc: 'Dispenser & kulkas 2 pintu bersama' },
              { icon: Utensils, title: 'Dapur Bersama', desc: 'Kompor gas & area masak bersih' },
              { icon: Armchair, title: 'Ruang Tamu', desc: 'Sofa & meja penerima tamu' },
              { icon: ShowerHead, title: 'Toilet & Kamar Mandi', desc: 'Kloset duduk & shower bersih' },
              { icon: Sun, title: 'Area Jemuran', desc: 'Jemuran pakaian bersama beratap' },
              { icon: Wifi, title: 'WiFi Unlimited', desc: 'Koneksi fiber optic cepat' },
              { icon: BedDouble, title: 'Springbed & Meja', desc: 'Lemari pakaian + AC dingin' },
            ].map((f, idx) => {
              const Icon = f.icon;
              return (
                <div key={idx} className="p-3.5 rounded-xl bg-white border border-slate-200 text-center shadow-2xs">
                  <Icon className={`w-5 h-5 mx-auto mb-1.5 ${themeAccent.accentText}`} />
                  <h4 className="text-xs font-bold text-slate-900">{f.title}</h4>
                  <p className="text-[11px] text-slate-500 mt-0.5">{f.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. FOTO BUKTI NYATA */}
      <div id="section-galeri">
        <ProofGallerySection />
      </div>

      {/* 5. PILIHAN KAMAR & HARGA */}
      <section id="section-kamar" className="py-12 bg-slate-50 border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-8">
          <div className="text-center max-w-xl mx-auto space-y-1.5">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-semibold">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span>
                {isCloudConnected
                  ? `Live Firebase · ${availableRooms.length} dari ${rooms.length} Kamar Tersedia`
                  : `${availableRooms.length} dari ${rooms.length} Kamar Tersedia`}
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
              Pilihan Kamar &amp; Harga Sewa
            </h2>
            <p className="text-xs text-slate-500">
              Ketersediaan, fasilitas, foto, dan harga kamar otomatis mengikuti data terbaru dari sistem pengelola.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto">
            {/* Lantai 1: Standard */}
            <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-4 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-700">
                    Lantai 1 · {floor1Rooms[0]?.type || 'Standard'} ({floor1Rooms.length} Kamar · {floor1Size})
                  </span>
                  <span className={`text-[11px] font-semibold px-2 py-0.5 rounded ${floor1Available > 0 ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'}`}>
                    {floor1Available > 0 ? `${floor1Available}/${floor1Rooms.length} Kamar Kosong` : 'Penuh'}
                  </span>
                </div>

                <div className="aspect-16/9 rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                  <img
                    src={floor1Photo}
                    alt="Kamar Standard Lantai 1"
                    className="w-full h-full object-cover"
                  />
                </div>

                <div>
                  <h3 className="text-lg font-bold text-slate-900">Kamar Standard (Lantai 1)</h3>
                  <div className="flex items-baseline gap-1 mt-1">
                    <span className="text-2xl font-extrabold text-slate-900 font-mono">
                      {formatRupiah(floor1PriceDisplay)}
                    </span>
                    <span className="text-xs text-slate-500">/bulan</span>
                  </div>
                </div>

                <ul className="space-y-1.5 text-xs text-slate-600 pt-2 border-t border-slate-100">
                  {floor1Facilities.slice(0, 6).map((fac, idx) => (
                    <li key={idx} className="flex items-center gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>{fac}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                disabled={floor1Available === 0}
                onClick={() => {
                  const firstAvail = floor1Rooms.find((r) => r.status === 'available');
                  if (firstAvail) {
                    handleSelectRoomForBooking(firstAvail.id);
                  }
                }}
                className="w-full py-2.5 px-4 rounded-xl text-xs font-bold text-slate-900 bg-slate-100 hover:bg-slate-200 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {floor1Available > 0 ? 'Pilih Kamar Lantai 1' : 'Semua Kamar Lantai 1 Terisi'}
              </button>
            </div>

            {/* Lantai 2: Deluxe */}
            <div className="p-5 rounded-2xl bg-white border-2 border-emerald-600 shadow-sm space-y-4 flex flex-col justify-between relative">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-emerald-700">
                    Lantai 2 · {floor2Rooms[0]?.type || 'Deluxe'} ({floor2Rooms.length} Kamar · {floor2Size})
                  </span>
                  <span className={`text-[11px] font-semibold px-2 py-0.5 rounded ${floor2Available > 0 ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'}`}>
                    {floor2Available > 0 ? `${floor2Available}/${floor2Rooms.length} Kamar Kosong` : 'Penuh'}
                  </span>
                </div>

                <div className="aspect-16/9 rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                  <img
                    src={floor2Photo}
                    alt="Kamar Deluxe Lantai 2"
                    className="w-full h-full object-cover"
                  />
                </div>

                <div>
                  <h3 className="text-lg font-bold text-slate-900">Kamar Deluxe (Lantai 2)</h3>
                  <div className="flex items-baseline gap-1 mt-1">
                    <span className="text-2xl font-extrabold text-slate-900 font-mono">
                      {formatRupiah(floor2PriceDisplay)}
                    </span>
                    <span className="text-xs text-slate-500">/bulan</span>
                  </div>
                </div>

                <ul className="space-y-1.5 text-xs text-slate-600 pt-2 border-t border-slate-100">
                  {floor2Facilities.slice(0, 6).map((fac, idx) => (
                    <li key={idx} className="flex items-center gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>{fac}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                disabled={floor2Available === 0}
                onClick={() => {
                  const firstAvail = floor2Rooms.find((r) => r.status === 'available');
                  if (firstAvail) {
                    handleSelectRoomForBooking(firstAvail.id);
                  }
                }}
                className={`w-full py-2.5 px-4 rounded-xl text-xs font-bold ${themeAccent.primaryButton} shadow-xs cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed`}
              >
                {floor2Available > 0 ? 'Pilih Kamar Lantai 2' : 'Semua Kamar Lantai 2 Terisi'}
              </button>
            </div>
          </div>

          {/* LIVE PER-ROOM STATUS GRID FROM FIREBASE */}
          <div className="space-y-3 pt-2">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="text-sm sm:text-base font-bold text-slate-900">
                  Daftar Kondisi &amp; Isi Kamar Saat Ini
                </h3>
                <p className="text-[11px] text-slate-500">
                  Klik kamar berstatus <strong className="text-emerald-700">Kosong</strong> untuk langsung mengisi formulir pemesanan.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-600">
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  Kosong ({availableRooms.length})
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-slate-400" />
                  Terisi ({rooms.filter((r) => r.status === 'occupied').length})
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-amber-500" />
                  Perawatan/Dipesan ({rooms.filter((r) => r.status === 'maintenance' || r.status === 'reserved').length})
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {rooms.map((room) => {
                const isAvail = room.status === 'available';
                const statusBadge =
                  room.status === 'available'
                    ? { text: 'Kosong', cls: 'bg-emerald-100 text-emerald-800 border-emerald-200' }
                    : room.status === 'occupied'
                      ? { text: 'Terisi', cls: 'bg-slate-100 text-slate-700 border-slate-200' }
                      : room.status === 'reserved'
                        ? { text: 'Dipesan', cls: 'bg-amber-100 text-amber-800 border-amber-200' }
                        : { text: 'Perawatan', cls: 'bg-rose-50 text-rose-700 border-rose-200' };

                return (
                  <div
                    key={room.id}
                    className={`rounded-xl border bg-white p-3 flex flex-col justify-between gap-2.5 transition-all ${
                      isAvail ? 'border-emerald-200 shadow-2xs hover:border-emerald-400' : 'border-slate-200 opacity-85'
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="aspect-16/10 rounded-lg overflow-hidden bg-slate-100 border border-slate-100 relative">
                        <img
                          src={room.photoUrl || (room.floor === 1 ? '/images/kamar-standard.png' : '/images/kamar-vip.png')}
                          alt={`Kamar ${room.number}`}
                          className="w-full h-full object-cover"
                        />
                        <span className={`absolute top-1.5 right-1.5 text-[10px] font-bold px-2 py-0.5 rounded border ${statusBadge.cls}`}>
                          {statusBadge.text}
                        </span>
                      </div>

                      <div>
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-xs font-extrabold text-slate-900">
                            Kamar {room.number}
                          </span>
                          <span className="text-[10px] font-medium text-slate-500">
                            Lt.{room.floor} · {room.type}
                          </span>
                        </div>
                        <p className="text-xs font-bold font-mono text-emerald-700 mt-0.5">
                          {formatRupiah(room.priceMonthly)}
                          <span className="text-[10px] font-normal text-slate-400">/bln</span>
                        </p>
                        <p className="text-[10px] text-slate-500 mt-0.5">
                          Luas {room.size}
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-1">
                        {room.facilities.slice(0, 3).map((fac, idx) => (
                          <span
                            key={idx}
                            className="text-[10px] px-1.5 py-0.5 rounded bg-slate-50 border border-slate-200 text-slate-600"
                          >
                            {fac}
                          </span>
                        ))}
                        {room.facilities.length > 3 && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-50 text-slate-500">
                            +{room.facilities.length - 3}
                          </span>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!isAvail}
                      onClick={() => handleSelectRoomForBooking(room.id)}
                      className={`w-full py-1.5 px-2.5 rounded-lg text-[11px] font-bold transition-colors ${
                        isAvail
                          ? `${themeAccent.primaryButton} cursor-pointer`
                          : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                      }`}
                    >
                      {isAvail ? 'Pesan Kamar Ini' : statusBadge.text}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* 6. FORM BOOKING VIA WHATSAPP */}
      <section id="section-booking" className="py-12 bg-white">
        <div className="max-w-xl mx-auto px-4 sm:px-6 space-y-6">
          <div className="text-center space-y-2">
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
              Formulir Pesan Kamar
            </h2>
            <p className="text-xs text-slate-500">
              Booking &amp; informasi langsung terhubung dengan pemilik kost.
            </p>
            <div className="inline-flex flex-wrap items-center justify-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-xs">
              <Phone className="w-3.5 h-3.5 text-emerald-700" />
              <span className="text-slate-700">Contact Person:</span>
              <strong className="text-slate-900">Pak Memed (Pemilik Kost)</strong>
              <span className="text-slate-300">·</span>
              <a
                href={`https://wa.me/${(config.phone || '085117242758').replace(/\D/g, '').startsWith('0') ? '62' + (config.phone || '085117242758').replace(/\D/g, '').slice(1) : (config.phone || '085117242758').replace(/\D/g, '')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="font-mono font-bold text-emerald-700 hover:underline"
              >
                {config.phone || '085117242758'}
              </a>
            </div>
          </div>

          <div className="p-5 sm:p-6 rounded-2xl bg-slate-50 border border-slate-200">
            {formError && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl">
                {formError}
              </div>
            )}

            <form onSubmit={handleBookingSubmit} className="space-y-3.5">
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Nama Lengkap
                </label>
                <input
                  type="text"
                  value={bookingName}
                  onChange={(e) => setBookingName(e.target.value)}
                  placeholder="Misal: Siti Aisyah"
                  required
                  className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    No. WhatsApp
                  </label>
                  <input
                    type="tel"
                    value={bookingPhone}
                    onChange={(e) => setBookingPhone(e.target.value)}
                    placeholder="081234567890"
                    required
                    className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    Rencana Masuk
                  </label>
                  <input
                    type="date"
                    value={bookingDate}
                    onChange={(e) => setBookingDate(e.target.value)}
                    required
                    className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Pilih Kamar
                </label>
                <select
                  value={bookingRoomId}
                  onChange={(e) => setBookingRoomId(e.target.value)}
                  required
                  className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="">
                    {availableRooms.length > 0
                      ? '-- Pilih Kamar Tersedia --'
                      : '-- Maaf, Semua Kamar Sedang Penuh --'}
                  </option>
                  {availableRooms.map((r) => (
                    <option key={r.id} value={r.id}>
                      Kamar {r.number} (Lantai {r.floor} · {r.type}) - {formatRupiah(r.priceMonthly)}/bln
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="submit"
                className={`w-full py-3 px-4 rounded-xl text-xs sm:text-sm font-bold ${themeAccent.primaryButton} shadow-sm flex items-center justify-center gap-2 cursor-pointer mt-2`}
              >
                <Send className="w-4 h-4" />
                <span>Kirim Booking via WhatsApp</span>
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* MODAL REGISTRASI MANDIRI */}
      {isSelfRegModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 sm:p-6 shadow-xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Lengkapi Data Penghuni
                </h3>
                <p className="text-xs text-slate-500">
                  {bookingName} · Tersimpan otomatis ke sistem pengelola
                </p>
              </div>
              <button
                type="button"
                onClick={() => !isSubmittingBooking && setIsSelfRegModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {formError && (
              <div className="p-2.5 bg-red-50 text-red-700 text-xs rounded-lg">
                {formError}
              </div>
            )}

            <form onSubmit={handleCompleteSelfRegistration} className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Nomor KTP / NIK
                </label>
                <input
                  type="text"
                  value={regNik}
                  onChange={(e) => setRegNik(e.target.value)}
                  placeholder="16 Digit NIK"
                  required
                  className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Pekerjaan / Mahasiswi
                </label>
                <input
                  type="text"
                  value={regOccupation}
                  onChange={(e) => setRegOccupation(e.target.value)}
                  placeholder="Misal: Mahasiswi UNJ / Karyawati"
                  required
                  className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    Nama Kontak Darurat
                  </label>
                  <input
                    type="text"
                    value={regEmergencyName}
                    onChange={(e) => setRegEmergencyName(e.target.value)}
                    placeholder="Orang Tua / Wali"
                    className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    No. HP Darurat
                  </label>
                  <input
                    type="tel"
                    value={regEmergencyPhone}
                    onChange={(e) => setRegEmergencyPhone(e.target.value)}
                    placeholder="08123456789"
                    required
                    className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  disabled={isSubmittingBooking}
                  onClick={() => setIsSelfRegModalOpen(false)}
                  className="py-2 px-3 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl disabled:opacity-50"
                >
                  Nanti Saja
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingBooking}
                  className="py-2 px-4 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-xl disabled:opacity-60 cursor-pointer"
                >
                  {isSubmittingBooking ? 'Menyimpan ke Server...' : 'Simpan & Masuk Portal'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 7. FOOTER */}
      <footer className="bg-slate-900 text-slate-400 py-8 text-xs border-t border-slate-800">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
          <div className="flex items-center gap-2.5">
            <DynamicLogo size="xs" />
            <div>
              <span className="font-bold text-white block">{config.name}</span>
              <span className="text-[11px] text-slate-500">{config.address}</span>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-center sm:justify-end gap-3 text-[11px]">
            <span>
              Contact Person: <strong className="text-white">Pak Memed (Pemilik Kost)</strong>
            </span>
            <span>·</span>
            <a
              href={`https://wa.me/${(config.phone || '085117242758').replace(/\D/g, '').startsWith('0') ? '62' + (config.phone || '085117242758').replace(/\D/g, '').slice(1) : (config.phone || '085117242758').replace(/\D/g, '')}`}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:underline"
            >
              WA: <strong className="text-emerald-400 font-mono">{config.phone || '085117242758'}</strong>
            </a>
            <span>·</span>
            <span>BCA: <strong className="text-slate-200">{config.bankAccount.accountNumber}</strong></span>
          </div>
        </div>
      </footer>
    </div>
  );
};
