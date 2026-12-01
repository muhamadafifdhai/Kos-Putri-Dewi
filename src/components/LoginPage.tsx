import React, { useState } from 'react';
import { useKost } from '../context/KostContext';
import { DynamicLogo } from './DynamicLogo';
import {
  Lock,
  ArrowRight,
  ArrowLeft,
  AlertCircle,
  User,
} from 'lucide-react';

interface LoginPageProps {
  onLoginSuccess: () => void;
  onBackToLanding?: () => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onLoginSuccess, onBackToLanding }) => {
  const { config, tenants, loginAsAdmin, loginAsStaff, loginAsTenant, loginWithGoogle } = useKost();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [googleLoading, setGoogleLoading] = useState(false);

  const handleGoogleLogin = async () => {
    setErrorMessage(null);
    setGoogleLoading(true);
    try {
      const res = await loginWithGoogle();
      if (res.success) {
        onLoginSuccess();
      } else {
        setErrorMessage(res.message);
      }
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const id = identifier.trim().toLowerCase();
    const pass = password.trim();

    if (!id || !pass) {
      setErrorMessage('Silakan isi username dan password.');
      return;
    }

    // 1. Cek Admin
    const isAdminUser = id === 'admin' || id === 'pakmemed';
    const isAdminPass = pass === 'memed123' || pass === 'admin123';
    if (isAdminUser && isAdminPass) {
      loginAsAdmin();
      onLoginSuccess();
      return;
    }

    // 2. Cek Staf
    const isStaffUser = id === 'staff' || id === 'supartono';
    const isStaffPass = pass === 'partono123' || pass === 'staff123';
    if (isStaffUser && isStaffPass) {
      loginAsStaff();
      onLoginSuccess();
      return;
    }

    // 3. Cek Penghuni (Nomor kamar, No. HP, atau Nama)
    const matchedTenant = tenants.find((t) => {
      const cleanId = id.replace(/^kamar\s*/i, '');
      const isRoom = t.roomNumber.toLowerCase() === cleanId || t.roomNumber.toLowerCase() === id;
      const isPhone = t.phone.replace(/[^0-9]/g, '') === id.replace(/[^0-9]/g, '') && id.length >= 4;
      const isName = t.fullName.toLowerCase() === id;
      return isRoom || isPhone || isName;
    });

    if (matchedTenant) {
      const cleanPass = pass.replace(/[^0-9]/g, '');
      const cleanTenantPhone = matchedTenant.phone.replace(/[^0-9]/g, '');
      const isPassValid =
        pass === matchedTenant.phone ||
        cleanPass === cleanTenantPhone ||
        pass === matchedTenant.roomNumber ||
        pass.toLowerCase() === `kamar${matchedTenant.roomNumber}`.toLowerCase() ||
        pass.toLowerCase() === `kamar ${matchedTenant.roomNumber}`.toLowerCase() ||
        pass === '123456';

      if (isPassValid) {
        const res = loginAsTenant(matchedTenant.id);
        if (res.success) {
          onLoginSuccess();
          return;
        }
      }
    }

    setErrorMessage('Username atau password salah.');
  };

  return (
    <div className="min-h-screen bg-slate-900 flex flex-col justify-center items-center p-4 font-sans relative">
      {/* Tombol Kembali ke Landing Page */}
      {onBackToLanding && (
        <button
          type="button"
          onClick={onBackToLanding}
          className="absolute top-6 left-6 text-xs font-semibold text-slate-400 hover:text-white flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali ke Beranda</span>
        </button>
      )}

      <div className="max-w-sm w-full bg-white rounded-3xl shadow-2xl border border-slate-200 p-7 space-y-6">
        {/* Header Bersih & Simpel */}
        <div className="text-center space-y-2">
          <DynamicLogo size="lg" className="mx-auto shadow-md" />
          <div>
            <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">Masuk Akun</h1>
            <p className="text-xs text-slate-500">{config.name}</p>
          </div>
        </div>

        {/* Error Alert */}
        {errorMessage && (
          <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl flex items-center gap-2 animate-in fade-in-50">
            <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Form Login Sederhana */}
        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">
              Username
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="Username"
                required
                autoFocus
                className="w-full text-xs pl-10 pr-3.5 py-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-slate-900 bg-slate-50 text-slate-900"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
                required
                className="w-full text-xs pl-10 pr-3.5 py-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-slate-900 bg-slate-50 text-slate-900 font-mono"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-3.5 px-4 rounded-xl text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 active:scale-[0.99] shadow-md flex items-center justify-center gap-2 transition-all cursor-pointer mt-2"
          >
            <span>Masuk</span>
            <ArrowRight className="w-4 h-4 text-emerald-400" />
          </button>
        </form>

        <div className="relative flex items-center justify-center">
          <div className="border-t border-slate-200 w-full" />
          <span className="bg-white px-3 text-[11px] font-medium text-slate-400 shrink-0">atau</span>
          <div className="border-t border-slate-200 w-full" />
        </div>

        <button
          type="button"
          onClick={handleGoogleLogin}
          disabled={googleLoading}
          className="w-full py-3 px-4 rounded-xl text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 flex items-center justify-center gap-2.5 transition-all cursor-pointer disabled:opacity-60"
        >
          <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            />
            <path
              fill="#34A853"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="#FBBC05"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
            />
            <path
              fill="#EA4335"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
            />
          </svg>
          <span>{googleLoading ? 'Menghubungkan...' : 'Masuk dengan Google'}</span>
        </button>

        {/* Link Kembali ke Landing / Booking */}
        {onBackToLanding && (
          <div className="pt-2 text-center border-t border-slate-100">
            <button
              type="button"
              onClick={onBackToLanding}
              className="text-xs font-semibold text-slate-500 hover:text-slate-900 transition-colors cursor-pointer"
            >
              Kembali ke Beranda Kost
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
