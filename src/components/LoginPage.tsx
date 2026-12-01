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
  const { config, tenants, loginAsAdmin, loginAsStaff, loginAsTenant } = useKost();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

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
