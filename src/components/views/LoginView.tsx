import React, { useState } from 'react';
import { FallSenseLogo } from '../FallSenseLogo';
import { AlertCircle, Eye, EyeOff } from 'lucide-react';
import { UserProfile } from '../../types';

interface LoginViewProps {
  onLoginSuccess: (user: UserProfile, token: string) => void;
  onNavigateToRegister: () => void;
}

export const LoginView: React.FC<LoginViewProps> = ({
  onLoginSuccess,
  onNavigateToRegister,
}) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const cleanEmail = email.trim().toLowerCase();
      if (!cleanEmail || !password) {
        throw new Error('Mohon isi email dan kata sandi');
      }

      let res: Response;
      try {
        res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: cleanEmail, password }),
        });
      } catch {
        throw new Error('Server autentikasi tidak dapat dihubungi. Periksa koneksi atau deployment API.');
      }

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        console.warn('[Auth] Login request rejected', { status: res.status, code: data.code });
        throw new Error(data.error || `Login gagal (HTTP ${res.status})`);
      }

      if (data.user) {
        onLoginSuccess(data.user, data.token);
      } else {
        throw new Error('Data profil pengguna tidak ditemukan dalam respon.');
      }
    } catch (err: any) {
      setError(err.message || 'Terjadi kesalahan saat masuk');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-[#bae6fd] via-[#e0f2fe] to-[#7dd3fc] flex items-center justify-center p-4 md:p-8 font-sans animate-in fade-in duration-300">
      <div className="w-full max-w-sm bg-white/95 rounded-3xl p-7 sm:p-8 shadow-2xl border border-sky-200/90 flex flex-col items-center text-slate-800">
        {/* FallSense Logo */}
        <div className="mb-4">
          <FallSenseLogo size="lg" showText={true} />
        </div>

        {/* Title */}
        <h2 className="text-xl font-extrabold text-sky-950 mb-1 text-center">
          Login to your Account
        </h2>
        <p className="text-xs text-sky-700 text-center mb-6">
          Sistem Deteksi Jatuh Lansia
        </p>

        {error && (
          <div className="w-full bg-rose-100 text-rose-700 text-xs p-3 rounded-xl mb-4 flex items-center gap-2 border border-rose-200 animate-in fade-in">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="w-full space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1 ml-1">
              Alamat Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@email.com"
              className="w-full bg-white border border-sky-200 rounded-xl px-4 py-2.5 text-xs md:text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500 shadow-2xs"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1 ml-1">
              Kata Sandi (Password)
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-white border border-sky-200 rounded-xl pl-4 pr-10 py-2.5 text-xs md:text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500 shadow-2xs font-mono"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                title={showPassword ? 'Sembunyikan password' : 'Lihat password'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-2 py-3 bg-sky-600 hover:bg-sky-700 active:bg-sky-800 text-white font-bold text-sm rounded-xl shadow-md transition-all cursor-pointer disabled:opacity-60"
          >
            {loading ? 'Memproses...' : 'Sign In'}
          </button>
        </form>

        {/* Switch to Sign Up */}
        <div className="mt-4 text-center text-xs text-slate-600">
          <span>Belum punya akun? </span>
          <button
            type="button"
            onClick={onNavigateToRegister}
            className="font-bold text-sky-600 hover:text-sky-800 hover:underline cursor-pointer ml-1"
          >
            Daftar Akun Baru (Sign Up)
          </button>
        </div>
      </div>
    </div>
  );
};
