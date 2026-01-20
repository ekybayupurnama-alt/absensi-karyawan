
import React, { useState, useEffect } from 'react';
import { 
  Lock, User, Briefcase, Fingerprint, ShieldAlert, Sparkles, 
  ArrowLeft, ArrowRight, AlertCircle, Eye, EyeOff, CheckCircle2,
  ShieldCheck, HelpCircle, Loader2, UserPlus, LogIn
} from 'lucide-react';
import { UserRole, User as UserType } from '../types';
import { apiService } from '../services/api';

const JOB_TITLES = [
  'Kepegawaian', 'Akademik', 'IT', 'Kemahasiswaan', 'Keuangan', 
  'Kesekretariatan', 'Perpustakaan', 'PMB', 'Pelaporan', 
  'Keamanan', 'Office Boy', 'Dosen', 'Dosen Struktural', 'Apotek' 
];

interface LoginProps { onLogin: (user: UserType) => void; }

const Login: React.FC<LoginProps> = ({ onLogin }) => {
  const [isRegister, setIsRegister] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fullName, setFullName] = useState('');
  const [selectedJob, setSelectedJob] = useState(JOB_TITLES[0]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [detectedUser, setDetectedUser] = useState<any>(null);

  useEffect(() => {
    if (!localStorage.getItem('ypib_device_uuid')) {
      const uuid = `YPIB-DEV-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;
      localStorage.setItem('ypib_device_uuid', uuid);
    }
  }, []);

  // Identity recognition remains local for UX, but actual auth is via API
  useEffect(() => {
    if (!isRegister && username.length >= 3) {
      const lowerUser = username.toLowerCase();
      try {
        const masterStr = localStorage.getItem('registered_users');
        const master = masterStr ? JSON.parse(masterStr) : [];
        const found = master.find((u: any) => u && u.username === lowerUser);
        
        if (found) {
          setDetectedUser(found.data);
        } else if (lowerUser === 'admin') {
          setDetectedUser({ name: 'Administrator Sistem', department: 'IT Support' });
        } else {
          setDetectedUser(null);
        }
      } catch (e) {
        setDetectedUser(null);
      }
    } else {
      setDetectedUser(null);
    }
  }, [username, isRegister]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!username.trim()) {
      setError('Mohon masukkan Username atau NIP Anda.');
      return;
    }
    if (!password.trim()) {
      setError('Kata sandi tidak boleh kosong.');
      return;
    }

    setIsLoading(true);

    try {
      if (isRegister) {
        // Registration still handled locally for now as per current apiService capabilities
        // or potentially integrated if API supports it. For now, following instructions to update Login logic.
        const registeredUsersStr = localStorage.getItem('registered_users');
        const registeredUsers = registeredUsersStr ? JSON.parse(registeredUsersStr) : [];
        const lowerUser = username.toLowerCase();

        if (registeredUsers.some((u: any) => u.username === lowerUser)) {
          setError('Username tersebut sudah terdaftar.');
          setIsLoading(false);
          return;
        }

        const newNip = 'YPIB-' + Math.floor(10000 + Math.random() * 90000);
        const userData: UserType = {
          id: newNip,
          name: fullName,
          role: UserRole.EMPLOYEE,
          department: selectedJob,
          jobTitle: selectedJob,
          deviceId: localStorage.getItem('ypib_device_uuid') || undefined
        };

        const newUser = { username: lowerUser, password: password, data: userData };
        localStorage.setItem('registered_users', JSON.stringify([...registeredUsers, newUser]));
        
        setIsRegister(false);
        setIsLoading(false);
        alert(`Registrasi Berhasil! Silakan login.`);
      } else {
        // INTEGRASI API LOGIN
        const result = await apiService.login(username, password);
        
        if (result && result.status === "SUCCESS") {
          onLogin(result.user);
        } else {
          // Fallback to local admin for development/emergency if API fails or user not found there
          if (username.toLowerCase() === 'admin' && password === 'admin123') {
             onLogin({ id: 'ADM-001', name: 'System Administrator', role: UserRole.ADMIN, department: 'IT', jobTitle: 'Main Admin' });
          } else {
             setError(result?.message || 'Login Gagal: Username atau Password salah.');
          }
        }
      }
    } catch (err) {
      setError('Terjadi masalah koneksi ke server. Mohon coba sesaat lagi.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex flex-col md:flex-row bg-white font-['Plus_Jakarta_Sans'] selection:bg-blue-100 selection:text-blue-900">
      {/* LEFT SECTION */}
      <div className="hidden md:flex md:w-5/12 lg:w-1/2 bg-dynamic-mesh relative p-16 lg:p-24 flex-col justify-between overflow-hidden">
        <div className="absolute inset-0 bg-black/5 backdrop-blur-[1px]"></div>
        <div className="relative z-10 animate-in fade-in slide-in-from-top-4 duration-700">
           <div className="flex items-center gap-5">
              <div className="p-3.5 bg-white/20 backdrop-blur-2xl border border-white/30 rounded-[1.5rem] shadow-2xl">
                 <img src="https://iili.io/f5dXVCF.png" alt="Logo" className="w-10 h-10 lg:w-14 lg:h-14" />
              </div>
              <div className="flex flex-col">
                 <h2 className="text-xl lg:text-2xl font-black text-yellow-400 tracking-tighter uppercase leading-tight">UNIVERSITAS YPIB</h2>
                 <h2 className="text-[10px] lg:text-xs font-black text-white tracking-[0.3em] uppercase opacity-90">Fakultas Farmasi</h2>
              </div>
           </div>
        </div>
        <div className="relative z-10 space-y-6 animate-in fade-in slide-in-from-left-6 duration-1000">
           <div className="inline-flex items-center gap-2 px-4 py-2 bg-white/10 backdrop-blur-md rounded-full border border-white/20 text-white text-[10px] font-black uppercase tracking-widest">
              <ShieldCheck size={14} className="text-yellow-400" /> Secure Cloud Presence
           </div>
           <h3 className="text-5xl lg:text-7xl font-black text-white leading-[0.9] tracking-tighter">PORTAL<br/><span className="text-yellow-400">ABSENSI</span><br/><span className="text-2xl lg:text-3xl opacity-80 font-bold italic tracking-normal">Fakultas Farmasi Majalengka</span></h3>
           <p className="text-white/70 font-medium text-base lg:text-lg max-w-md leading-relaxed">Selamat datang di sistem manajemen kehadiran terpadu. Masuk untuk mengakses fitur presensi biometrik dan administrasi kepegawaian.</p>
        </div>
        <div className="relative z-10 flex flex-col gap-2">
           <div className="w-12 h-1 bg-yellow-400 rounded-full mb-4"></div>
           <div className="flex gap-8 text-[9px] lg:text-[10px] font-black text-white/40 uppercase tracking-[0.3em]">
              <span className="flex items-center gap-2"><div className="w-1.5 h-1.5 rounded-full bg-emerald-400"></div> System Online</span>
              <span>v2.6.0 Stable</span>
           </div>
        </div>
      </div>

      {/* RIGHT SECTION */}
      <div className="flex-1 flex items-center justify-center p-8 lg:p-20 bg-slate-50 md:bg-white relative overflow-y-auto">
        <div className="w-full max-w-[440px] py-10">
          <div className="flex flex-col items-center mb-12 text-center md:hidden animate-in fade-in zoom-in">
             <div className="p-4 bg-blue-600 rounded-[1.5rem] shadow-xl shadow-blue-200 mb-6"><img src="https://iili.io/f5dXVCF.png" alt="Logo" className="w-10 h-10" /></div>
             <h2 className="text-xl font-black text-slate-900 leading-tight uppercase">ABSENSI FARMASI YPIB</h2>
          </div>

          <div className="space-y-3 mb-10">
            <h2 className="text-4xl font-black text-slate-900 tracking-tighter">{isRegister ? 'Buat Akun Baru' : 'Selamat Datang!'}</h2>
            <p className="text-slate-500 font-bold text-sm leading-relaxed">{isRegister ? 'Silakan lengkapi profil profesional Anda untuk mendaftar.' : 'Masukkan kredensial Anda untuk melanjutkan ke dashboard.'}</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {isRegister && (
              <div className="space-y-5 animate-in slide-in-from-top-4 duration-500">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Nama Lengkap & Gelar Akademik</label>
                  <div className="relative group">
                    <User size={18} className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-blue-500 transition-colors" />
                    <input type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl pl-12 pr-6 py-4.5 text-sm font-bold text-slate-700 outline-none focus:border-blue-500/20 focus:ring-4 focus:ring-blue-500/5 focus:bg-white transition-all" placeholder="Contoh: Apt. Dani Ramdlan, M.Farm" required />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Unit / Bagian Kerja</label>
                  <div className="relative group">
                    <Briefcase size={18} className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-blue-500 transition-colors" />
                    <select value={selectedJob} onChange={(e) => setSelectedJob(e.target.value)} className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl pl-12 pr-6 py-4.5 text-sm font-bold text-slate-700 outline-none focus:border-blue-500/20 focus:ring-4 focus:ring-blue-500/5 focus:bg-white transition-all appearance-none cursor-pointer">
                      {JOB_TITLES.map(j => <option key={j} value={j}>{j}</option>)}
                    </select>
                  </div>
                </div>
              </div>
            )}

            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Username / NIP</label>
              <div className="relative group">
                <Fingerprint size={18} className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-blue-500 transition-colors" />
                <input type="text" value={username} onChange={(e) => setUsername(e.target.value)} className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl pl-12 pr-6 py-4.5 text-sm font-bold text-slate-700 outline-none focus:border-blue-500/20 focus:ring-4 focus:ring-blue-500/5 focus:bg-white transition-all" placeholder="Username anda" required />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between items-center mb-1 px-1">
                 <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Kata Sandi</label>
                 {!isRegister && <button type="button" className="text-[10px] font-black text-blue-600 hover:underline uppercase tracking-widest">Lupa Sandi?</button>}
              </div>
              <div className="relative group">
                <Lock size={18} className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-blue-500 transition-colors" />
                <input type={showPassword ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl pl-12 pr-14 py-4.5 text-sm font-bold text-slate-700 outline-none focus:border-blue-500/20 focus:ring-4 focus:ring-blue-500/5 focus:bg-white transition-all" placeholder="••••••••" required />
                <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-5 top-1/2 -translate-y-1/2 text-slate-300 hover:text-slate-600 transition-colors p-1">{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button>
              </div>
            </div>

            {error && <div className="bg-rose-50 text-rose-600 p-5 rounded-2xl flex items-start gap-4 border border-rose-100 animate-in shake shadow-sm"><AlertCircle size={20} className="shrink-0 mt-0.5" /><p className="text-[11px] font-bold leading-relaxed">{error}</p></div>}

            <button type="submit" disabled={isLoading} className="w-full py-5 bg-slate-900 text-white rounded-[2rem] font-black text-xs uppercase tracking-[0.3em] shadow-2xl hover:bg-black hover:-translate-y-1 transition-all active:scale-95 disabled:opacity-50 flex items-center justify-center gap-3 group">
              {isLoading ? <><Loader2 className="animate-spin" size={18} /> Memproses...</> : <>{isRegister ? <><UserPlus size={18} /> Daftar Sekarang</> : <><LogIn size={18} className="group-hover:translate-x-1 transition-transform" /> Masuk Portal</>}</>}
            </button>
          </form>

          <div className="pt-10 text-center flex flex-col gap-6">
             <div className="flex items-center gap-4"><div className="flex-1 h-px bg-slate-100"></div><span className="text-[10px] font-black text-slate-300 uppercase tracking-widest">Atau</span><div className="flex-1 h-px bg-slate-100"></div></div>
             <button onClick={() => { setIsRegister(!isRegister); setError(''); }} className="text-[11px] font-black text-slate-400 hover:text-blue-600 transition-colors uppercase tracking-widest flex items-center justify-center gap-3 py-2">{isRegister ? <><ArrowLeft size={16}/> Sudah punya akun? Masuk</> : <>Belum memiliki akses? <span className="text-blue-600 underline decoration-blue-200 decoration-2 underline-offset-4">Daftar Mandiri</span> <ArrowRight size={16}/></>}</button>
             <div className="flex items-center justify-center gap-6 pt-4"><button type="button" className="text-[9px] font-bold text-slate-300 hover:text-slate-500 transition-colors uppercase tracking-widest flex items-center gap-1.5"><HelpCircle size={12}/> Butuh Bantuan?</button><p className="text-[9px] font-bold text-slate-300 uppercase tracking-[0.2em]">YPIB Core v2.6</p></div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
