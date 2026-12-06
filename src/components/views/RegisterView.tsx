import React, { useState } from 'react';
import { FallSenseLogo } from '../FallSenseLogo';
import { AlertCircle, CheckCircle2, Eye, EyeOff, UserCheck, Heart, User } from 'lucide-react';
import { UserProfile, Patient } from '../../types';
import { getIndonesianDate } from '../../utils/date';

interface RegisterViewProps {
  onRegisterSuccess: (newUser?: UserProfile, newPatient?: Patient, token?: string) => void;
  onNavigateToLogin: () => void;
}

export const RegisterView: React.FC<RegisterViewProps> = ({
  onRegisterSuccess,
  onNavigateToLogin,
}) => {
  // Family account form states
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Patient / Lansia form states
  const [patientName, setPatientName] = useState('');
  const [patientAge, setPatientAge] = useState('72');
  const [patientGender, setPatientGender] = useState<'Perempuan' | 'Laki-laki'>('Perempuan');

  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setError('Mohon masukkan alamat email yang valid.');
      return;
    }
    if (!password) {
      setError('Mohon masukkan kata sandi.');
      return;
    }
    if (password.length < 6) {
      setError('Kata sandi harus minimal 6 karakter.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Konfirmasi kata sandi tidak cocok. Pastikan kedua kolom kata sandi terisi sama persis.');
      return;
    }
    if (!patientName.trim()) {
      setError('Mohon masukkan Nama Lengkap Pasien / Lansia yang akan dipantau.');
      return;
    }

    setLoading(true);

    try {
      let createdUser: UserProfile | undefined = undefined;
      let createdPatient: Patient | undefined = undefined;

      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: cleanEmail,
          password,
          confirmPassword,
          name: name.trim(),
          role: 'Keluarga',
          patientName: patientName.trim(),
          patientAge: Number(patientAge) || 70,
          patientGender,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Pendaftaran gagal. Mohon periksa kembali data Anda.');
      }

      createdUser = data.user;
      createdPatient = data.patient;

      setSuccessMsg(`Akun keluarga & data pasien ${patientName.trim()} berhasil didaftarkan! Mengalihkan ke dasbor...`);
      setTimeout(() => {
        onRegisterSuccess(createdUser, createdPatient, data?.token);
      }, 1200);
    } catch (err: any) {
      const message = err?.message || 'Pendaftaran gagal. Periksa koneksi cloud dan coba lagi.';
      setError(message.toLowerCase().includes('sudah terdaftar')
        ? 'Email ini sudah terdaftar sebelumnya. Silakan masuk menggunakan akun tersebut.'
        : message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-[#bae6fd] via-[#e0f2fe] to-[#7dd3fc] flex items-center justify-center p-3.5 sm:p-6 md:p-8 font-sans animate-in fade-in duration-300">
      <div className="w-full max-w-lg bg-white/95 rounded-3xl p-6 sm:p-8 shadow-2xl border border-sky-200/90 flex flex-col items-center text-slate-800 my-4">
        {/* FallSense Logo */}
        <div className="mb-3">
          <FallSenseLogo size="lg" showText={true} />
        </div>

        {/* Title */}
        <h2 className="text-xl sm:text-2xl font-extrabold text-sky-950 mb-1 text-center">
          Daftar Akun Keluarga
        </h2>
        <p className="text-xs text-sky-700 text-center mb-5 max-w-sm">
          Pendaftaran akun pendamping keluarga dan penambahan data pasien lansia otomatis ke sistem pemantauan
        </p>

        {/* Error Alert */}
        {error && (
          <div className="w-full bg-rose-100 text-rose-700 text-xs p-3 rounded-xl mb-4 flex items-start gap-2 border border-rose-200 animate-in fade-in">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* Success Alert */}
        {successMsg && (
          <div className="w-full bg-emerald-100 text-emerald-800 text-xs p-3 rounded-xl mb-4 flex items-center gap-2 border border-emerald-200 animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
            <span className="font-semibold">{successMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="w-full space-y-4">
          {/* SECTION 1: DATA AKUN KELUARGA */}
          <div className="bg-sky-50/70 p-3.5 sm:p-4 rounded-2xl border border-sky-100 space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-sky-950 uppercase tracking-wider pb-1 border-b border-sky-200/60">
              <User className="w-4 h-4 text-sky-600" />
              <span>1. Data Akun Keluarga (Pendamping)</span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nama Lengkap Pendamping Keluarga
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh: Budi Santoso"
                className="w-full bg-white border border-sky-200 rounded-xl px-3.5 py-2 text-xs md:text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500 shadow-2xs"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Alamat Email <span className="text-rose-500">*</span>
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="budi.santoso@email.com"
                className="w-full bg-white border border-sky-200 rounded-xl px-3.5 py-2 text-xs md:text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500 shadow-2xs"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Kata Sandi <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-white border border-sky-200 rounded-xl pl-3.5 pr-9 py-2 text-xs md:text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500 shadow-2xs font-mono"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                    title={showPassword ? 'Sembunyikan' : 'Tampilkan'}
                  >
                    {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Konfirmasi Sandi <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-white border border-sky-200 rounded-xl pl-3.5 pr-9 py-2 text-xs md:text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500 shadow-2xs font-mono"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                    title={showConfirmPassword ? 'Sembunyikan' : 'Tampilkan'}
                  >
                    {showConfirmPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* SECTION 2: DATA PASIEN / LANSIA YANG DIDAMPINGI */}
          <div className="bg-emerald-50/70 p-3.5 sm:p-4 rounded-2xl border border-emerald-200 space-y-3">
            <div className="flex items-center justify-between pb-1 border-b border-emerald-200/80">
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-950 uppercase tracking-wider">
                <Heart className="w-4 h-4 text-emerald-600" />
                <span>2. Data Pasien / Lansia Yang Dipantau</span>
              </div>
              <span className="text-[10px] bg-emerald-100 text-emerald-800 font-extrabold px-2 py-0.5 rounded-full">
                Langsung Masuk Sistem
              </span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nama Lengkap Lansia / Pasien <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={patientName}
                onChange={(e) => setPatientName(e.target.value)}
                placeholder="Contoh: Rara Anjela"
                className="w-full bg-white border border-emerald-300 rounded-xl px-3.5 py-2 text-xs md:text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500 shadow-2xs font-medium"
                required
              />
              <span className="text-[10px] text-slate-500 mt-0.5 block">
                Data pasien ini akan otomatis tersimpan ke menu Manajemen Pasien dan Dasbor Utama.
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Usia Lansia (Tahun)
                </label>
                <input
                  type="number"
                  min="50"
                  max="115"
                  value={patientAge}
                  onChange={(e) => setPatientAge(e.target.value)}
                  className="w-full bg-white border border-emerald-300 rounded-xl px-3.5 py-2 text-xs md:text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500 shadow-2xs font-mono"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Jenis Kelamin
                </label>
                <select
                  value={patientGender}
                  onChange={(e) => setPatientGender(e.target.value as 'Perempuan' | 'Laki-laki')}
                  className="w-full bg-white border border-emerald-300 rounded-xl px-3 py-2 text-xs md:text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500 shadow-2xs cursor-pointer"
                >
                  <option value="Perempuan">Perempuan (P)</option>
                  <option value="Laki-laki">Laki-laki (L)</option>
                </select>
              </div>
            </div>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full mt-2 py-3 bg-sky-600 hover:bg-sky-700 active:bg-sky-800 text-white font-bold text-sm rounded-xl shadow-md transition-all cursor-pointer disabled:opacity-60 flex items-center justify-center gap-2"
          >
            <UserCheck className="w-4 h-4" />
            <span>{loading ? 'Menyimpan & Mendaftarkan Pasien...' : 'Daftar Akun & Simpan Pasien'}</span>
          </button>
        </form>

        {/* Switch back to Sign In */}
        <div className="mt-5 text-center text-xs text-slate-600">
          <span>Sudah punya akun? </span>
          <button
            type="button"
            onClick={onNavigateToLogin}
            className="font-bold text-sky-600 hover:text-sky-800 hover:underline cursor-pointer ml-1"
          >
            Masuk (Sign In)
          </button>
        </div>
      </div>
    </div>
  );
};
