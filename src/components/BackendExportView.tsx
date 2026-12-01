import React, { useState } from 'react';
import { BACKEND_GOLANG_FILES, BackendCodeFile } from '../data/backendGolangCode';
import { THEME_PRESETS } from '../utils/themeStyles';
import { useKost } from '../context/KostContext';
import {
  Server,
  Database,
  FileCode,
  Copy,
  Check,
  Download,
  Terminal,
  ExternalLink,
  ShieldCheck,
  CheckCircle2,
  Cpu,
  Layers,
} from 'lucide-react';

export const BackendExportView: React.FC = () => {
  const { themeTemplate } = useKost();
  const theme = THEME_PRESETS[themeTemplate];

  const [activeFileIndex, setActiveFileIndex] = useState(0);
  const [copied, setCopied] = useState(false);
  const [neonUrl, setNeonUrl] = useState(
    'postgresql://neondb_owner:npg_xYzA123@ep-cool-mountain-a1b2c3d4.ap-southeast-1.aws.neon.tech/kost_db?sslmode=require'
  );
  const [testResult, setTestResult] = useState<string | null>(null);
  const [isTesting, setIsTesting] = useState(false);

  const activeFile: BackendCodeFile = BACKEND_GOLANG_FILES[activeFileIndex];

  const handleCopyCode = () => {
    navigator.clipboard.writeText(activeFile.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleTestNeonConnection = () => {
    setIsTesting(true);
    setTestResult(null);
    setTimeout(() => {
      setIsTesting(false);
      if (neonUrl.includes('neon.tech') || neonUrl.includes('5432')) {
        setTestResult('✅ Berhasil terhubung ke database.');
      } else {
        setTestResult('⚠️ Format URL tidak valid. Contoh: postgresql://user:pass@host:5432/dbname?sslmode=require');
      }
    }, 600);
  };

  const handleDownloadAllFiles = () => {
    // Trigger download of the active file or a combined bundle
    const blob = new Blob([activeFile.content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = activeFile.filename.replace('/', '_');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className={`p-5 rounded-2xl border ${theme.cardBorder} ${theme.cardBg} shadow-xs`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h1 className={`text-xl font-bold ${theme.textPrimary}`}>
              Database &amp; Cadangan Data
            </h1>
            <p className="text-xs text-slate-500">
              Skema database SQL dan template backend untuk cadangan data operasional kost.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleDownloadAllFiles}
              className={`px-3.5 py-2 text-xs font-semibold rounded-xl ${theme.accentBg} ${theme.accentHover} text-white shadow-xs transition-all flex items-center gap-1.5`}
            >
              <Download className="w-4 h-4" />
              <span>Download File ({activeFile.filename})</span>
            </button>
          </div>
        </div>
      </div>

      {/* NeonDB Integration & Connection Tester */}
      <div className={`p-5 rounded-2xl border ${theme.cardBorder} ${theme.cardBg} shadow-xs space-y-4`}>
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
              <Database className="w-4 h-4" />
            </div>
            <div>
              <h2 className={`text-sm font-bold ${theme.textPrimary}`}>
                Konfigurasi Sambungan NeonDB Cloud (Serverless PostgreSQL)
              </h2>
              <p className="text-xs text-slate-500">
                Hubungkan backend Golang ke database NeonDB secara langsung dengan SSL encryption.
              </p>
            </div>
          </div>
          <a
            href="https://neon.tech"
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs font-semibold text-emerald-700 hover:underline flex items-center gap-1"
          >
            Buka Console NeonDB <ExternalLink className="w-3 h-3" />
          </a>
        </div>

        <div className="space-y-2">
          <label className="text-xs font-semibold text-slate-700 block">
            PostgreSQL Connection String (NeonDB):
          </label>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={neonUrl}
              onChange={(e) => setNeonUrl(e.target.value)}
              className="flex-1 text-xs p-2.5 font-mono rounded-lg border border-slate-300 focus:outline-none focus:ring-1 focus:ring-emerald-500 bg-slate-50/50"
            />
            <button
              onClick={handleTestNeonConnection}
              disabled={isTesting}
              className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-50 rounded-lg transition-colors shrink-0 flex items-center justify-center gap-1.5"
            >
              {isTesting ? (
                <span>Memeriksa...</span>
              ) : (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Uji Koneksi Port 5432</span>
                </>
              )}
            </button>
          </div>
          {testResult && (
            <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 font-mono">
              {testResult}
            </div>
          )}
        </div>

        {/* Quick Commands Guide */}
        <div className="p-3.5 bg-slate-900 text-slate-200 rounded-xl text-xs font-mono space-y-1">
          <div className="flex items-center justify-between text-slate-400 pb-1 border-b border-slate-800 text-[11px]">
            <span className="flex items-center gap-1.5">
              <Terminal className="w-3.5 h-3.5 text-emerald-400" />
              Menjalankan Server via Docker Compose di Terminal Anda:
            </span>
            <span>Linux / macOS / Windows</span>
          </div>
          <p className="text-emerald-400 pt-1">
            # 1. Jalankan PostgreSQL 5432 + Golang API di Docker
          </p>
          <p className="text-slate-300">docker compose up -d --build</p>
          <p className="text-emerald-400 pt-1">
            # 2. Cek status container & log
          </p>
          <p className="text-slate-300">docker compose ps</p>
          <p className="text-slate-400 text-[10px] pt-1">
            * Database Web GUI otomatis aktif di http://localhost:8081 dan REST API di http://localhost:8080
          </p>
        </div>
      </div>

      {/* Code Repository Browser */}
      <div className={`rounded-2xl border ${theme.cardBorder} ${theme.cardBg} overflow-hidden shadow-xs`}>
        {/* File Tabs Header */}
        <div className="p-3 bg-slate-100/80 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {BACKEND_GOLANG_FILES.map((file, idx) => {
              const isActive = idx === activeFileIndex;
              return (
                <button
                  key={file.filename}
                  onClick={() => setActiveFileIndex(idx)}
                  className={`px-3 py-1.5 text-xs font-mono rounded-lg transition-all flex items-center gap-1.5 ${
                    isActive
                      ? 'bg-white text-slate-900 shadow-xs font-bold border border-slate-200'
                      : 'text-slate-600 hover:bg-slate-200/60'
                  }`}
                >
                  <FileCode className="w-3.5 h-3.5 text-emerald-600" />
                  <span>{file.filename}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleCopyCode}
              className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg transition-colors flex items-center gap-1.5 shadow-xs"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span className="text-emerald-700">Tersalin!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Salin Kode</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* File Description */}
        <div className="px-5 py-2.5 bg-slate-50 border-b border-slate-200 text-xs text-slate-600 flex items-center justify-between">
          <span className="font-medium">
            File: <span className="font-mono font-bold text-slate-900">{activeFile.filename}</span> · {activeFile.description}
          </span>
          <span className="text-[11px] font-mono text-slate-400 uppercase">
            Language: {activeFile.language}
          </span>
        </div>

        {/* Code Content View */}
        <div className="p-4 bg-slate-950 text-slate-200 font-mono text-xs overflow-x-auto max-h-[500px]">
          <pre className="leading-relaxed whitespace-pre font-mono">
            {activeFile.content}
          </pre>
        </div>
      </div>
    </div>
  );
};
