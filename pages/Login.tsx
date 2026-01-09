
import React, { useState, useEffect } from 'react';
import { Lock, User, Briefcase, Fingerprint, ShieldAlert, Sparkles, Building2, ArrowLeft, ArrowRight, AlertCircle } from 'lucide-react';
import { UserRole, User as UserType } from '../types';
import { syncToCloud } from '../services/sheetService';

const JOB_TITLES = ['Kepegawaian', 'Akademik', 'IT', 'Kemahasiswaan', 'Keuangan', 'Kesekretariatan', 'Perpustakaan', 'PMB', 'Pelaporan', 'Keamanan', 'Office Boy', 'Dosen', 'Apotek' ];

interface LoginProps { onLogin: (user: UserType) => void; }

const Login: React.FC<LoginProps> = ({ onLogin }) => {
  const [isRegister, setIsRegister] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [selectedJob, setSelectedJob] = useState(JOB_TITLES[0]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [detectedIdentity, setDetectedIdentity] = useState<string | null>(null);

  useEffect(() => {
    if (!localStorage.getItem('ypib_device_uuid')) {
      const uuid = `YPIB-DEV-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;
      localStorage.setItem('ypib_device_uuid', uuid);
    }
  }, []);

  useEffect(() => {
    if (!isRegister && username.length > 2) {
      const lowerUser = username.toLowerCase();
      try {
        const masterStr = localStorage.getItem('registered_users');
        const master = masterStr ? JSON.parse(masterStr) : [];
        const found = master.find((u: any) => u && u.username === lowerUser);
        if (found) setDetectedIdentity(found.data.name);
        else if (lowerUser === 'admin') setDetectedIdentity('System Administrator');
        else setDetectedIdentity(null);
      } catch (e) {
        console.error("Gagal membaca data pengguna:", e);
        setDetectedIdentity(null);
      }
    } else {
      setDetectedIdentity(null);
    }
  }, [username, isRegister]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!username.trim()) {
      setError('Username atau NIP wajib diisi.');
      return;
    }
    if (!password.trim()) {
      setError('Silakan masukkan kata sandi Anda.');
      return;
    }

    setIsLoading(true);

    const lowerUser = username.toLowerCase();
    let registeredUsers = [];
    try {
      const registeredUsersStr = localStorage.getItem('registered_users');
      registeredUsers = registeredUsersStr ? JSON.parse(registeredUsersStr) : [];
    } catch(e) {
      setError("Terjadi kesalahan pada data lokal. Hubungi IT.");
      setIsLoading(false);
      return;
    }

    const currentDeviceUuid = localStorage.getItem('ypib_device_uuid');

    if (isRegister) {
      if (!fullName.trim()) {
        setError('Nama lengkap wajib diisi untuk registrasi.');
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
        deviceId: currentDeviceUuid || undefined
      };

      const newUser = { 
        username: lowerUser, 
        password: password, 
        data: userData 
      };

      const updatedUsers = [...registeredUsers, newUser];
      localStorage.setItem('registered_users', JSON.stringify(updatedUsers));
      
      await syncToCloud('USER_REGISTRATION', userData);
      
      setIsRegister(false);
      setIsLoading(false);
      alert(`Registrasi Berhasil! Silakan Login dengan username: ${lowerUser}`);
    } else {
      setTimeout(() => {
        let authUser: UserType | null = null;
        const userRecord = registeredUsers.find((u: any) => u && u.username === lowerUser);
        const isAdmin = lowerUser === 'admin';

        if (isAdmin) {
          if (password === 'admin123') {
            authUser = { id: 'ADM-001', name: 'System Administrator', role: UserRole.ADMIN, department: 'IT', jobTitle: 'IT Support' };
          } else {
            setError('Kata sandi Administrator salah. Harap hubungi IT Support YPIB.');
          }
        } else if (userRecord) {
          if (userRecord.password === password) {
            authUser = userRecord.data;
          } else {
            setError('Kata sandi salah. Silakan periksa kembali penggunaan huruf besar/kecil (Caps Lock).');
          }
        } else {
          setError('Username atau NIP tidak ditemukan. Pastikan Anda sudah mendaftar melalui menu "Daftar Mandiri".');
        }

        if (authUser) {
          onLogin(authUser);
        }
        setIsLoading(false);
      }, 1000);
    }
  };

  return (
    <div className="min-h-screen w-full flex flex-col md:flex-row bg-white font-['Plus_Jakarta_Sans']">
      
      {/* LEFT SIDE VISUAL */}
      <div className="hidden md:flex md:w-1/2 bg-dynamic-mesh relative p-20 flex-col justify-between overflow-hidden">
        <div className="absolute inset-0 bg-black/10 backdrop-blur-[2px]"></div>
        <div className="relative z-10 flex items-center gap-4">
           <div className="p-3 bg-white/20 backdrop-blur-xl border border-white/30 rounded-3xl shadow-2xl">
              <img src="https://iili.io/f5dXVCF.png" alt="Logo" className="w-12 h-12" />
           </div>
           <div className="flex flex-col">
              <h2 className="text-xl font-black text-yellow-400 tracking-tighter uppercase leading-tight">UNIVERSITAS YPIB MAJALENGKA</h2>
              <h2 className="text-sm font-black text-white tracking-widest uppercase leading-none mt-1 opacity-80">FAKULTAS FARMASI</h2>
           </div>
        </div>
        
        <div className="relative z-10 space-y-4">
           <h3 className="text-6xl font-black text-white leading-none tracking-tighter">
             ABSENSI <br/> 
             <span className="text-yellow-400 underline decoration-white/20">KARYAWAN</span><br/>
             <span className="text-2xl opacity-70 italic">Fakultas Farmasi</span>
           </h3>
           <p className="text-white/70 font-medium text-lg max-w-sm">
             Sistem cerdas berbasis cloud untuk manajemen kehadiran Fakultas Farmasi.
           </p>
        </div>

        <div className="relative z-10 flex gap-6 text-[10px] font-black text-white/50 uppercase tracking-[0.3em]">
           <span>Secured by Cloud Shield</span>
           <span>Majalengka, Indonesia</span>
        </div>
      </div>

      {/* RIGHT SIDE FORM */}
      <div className="flex-1 flex items-center justify-center p-8 lg:p-24 bg-slate-50 md:bg-white relative">
        <div className="w-full max-w-[420px] space-y-10">
          
          <div className="flex flex-col items-center mb-10 text-center">
             <div className="p-4 bg-blue-600 rounded-3xl shadow-xl shadow-blue-200 mb-6">
                <img src="https://iili.io/f5dXVCF.png" alt="Logo" className="w-12 h-12" />
             </div>
             <h1 className="text-xs font-black text-slate-400 uppercase tracking-[0.3em] mb-2">Sistem Informasi Kepegawaian</h1>
             <h2 className="text-xl font-black text-slate-900 leading-tight uppercase">
               ABSENSI KARYAWAN<br/>
               <span className="text-slate-500 text-sm">FAKULTAS FARMASI</span><br/>
               <span className="text-blue-600">UNIVERSITAS YPIB MAJALENGKA</span>
             </h2>
          </div>

          <div className="space-y-4">
            <h2 className="text-3xl font-black text-slate-900 tracking-tight">
               {isRegister ? 'Registrasi Pegawai' : 'Masuk Sistem'}
            </h2>
            <p className="text-slate-500 font-medium text-sm">
               {isRegister ? 'Lengkapi data Anda untuk mendaftar sistem Fakultas Farmasi.' : 'Gunakan username dan kata sandi untuk mengakses portal.'}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {isRegister && (
              <div className="space-y-6 animate-in slide-in-from-top-4">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Nama Lengkap & Gelar</label>
                  <input type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full bg-slate-50 border-none rounded-2xl px-6 py-4.5 text-sm font-bold text-slate-700 outline-none ring-2 ring-slate-100 focus:ring-blue-600/20 focus:bg-white transition-all" placeholder="E.g. Apt. Dani Ramdlan, M.Farm" />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Unit / Bagian</label>
                  <select value={selectedJob} onChange={(e) => setSelectedJob(e.target.value)} className="w-full bg-slate-50 border-none rounded-2xl px-6 py-4.5 text-sm font-bold text-slate-700 outline-none ring-2 ring-slate-100 focus:ring-blue-600/20 focus:bg-white transition-all">
                    {JOB_TITLES.map(j => <option key={j} value={j}>{j}</option>)}
                  </select>
                </div>
              </div>
            )}

            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Username</label>
              <div className="relative">
                <User size={18} className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-300" />
                <input type="text" value={username} onChange={(e) => setUsername(e.target.value)} className="w-full bg-slate-50 border-none rounded-2xl pl-14 pr-6 py-4.5 text-sm font-bold text-slate-700 outline-none ring-2 ring-slate-100 focus:ring-blue-600/20 focus:bg-white transition-all" placeholder="Username (e.g. dani_farmasi)" />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Password</label>
              <div className="relative">
                <Lock size={18} className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-300" />
                <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full bg-slate-50 border-none rounded-2xl pl-14 pr-6 py-4.5 text-sm font-bold text-slate-700 outline-none ring-2 ring-slate-100 focus:ring-blue-600/20 focus:bg-white transition-all" placeholder="••••••••" />
              </div>
            </div>

            {detectedIdentity && !isRegister && (
              <div className="p-5 bg-blue-50 rounded-2xl border border-blue-100 flex items-center gap-4 animate-in zoom-in">
                <div className="w-10 h-10 bg-blue-600 text-white rounded-xl flex items-center justify-center shadow-lg shadow-blue-100"><Sparkles size={18} /></div>
                <div>
                   <p className="text-[9px] font-black text-blue-400 uppercase tracking-widest">Identitas Terdeteksi</p>
                   <p className="text-xs font-black text-blue-900 truncate max-w-[200px]">{detectedIdentity}</p>
                </div>
              </div>
            )}

            {error && (
              <div className="bg-rose-50 text-rose-600 p-5 rounded-2xl flex items-start gap-3 border border-rose-100 animate-in shake duration-500 shadow-sm">
                <AlertCircle size={20} className="shrink-0 mt-0.5" /> 
                <p className="text-xs font-bold leading-relaxed">{error}</p>
              </div>
            )}

            <button type="submit" disabled={isLoading} className="w-full py-5 bg-slate-900 text-white rounded-[1.8rem] font-black text-xs uppercase tracking-[0.2em] shadow-2xl hover:bg-black hover:shadow-slate-200 hover:-translate-y-1 transition-all active:scale-95 disabled:opacity-50">
              {isLoading ? 'Memproses...' : (isRegister ? 'Registrasi Pegawai' : 'Masuk Portal')}
            </button>
          </form>

          <div className="pt-8 text-center flex flex-col gap-4">
             <button onClick={() => { setIsRegister(!isRegister); setError(''); }} className="text-[11px] font-black text-slate-400 hover:text-blue-600 transition-colors uppercase tracking-widest flex items-center justify-center gap-2">
               {isRegister ? <><ArrowLeft size={16}/> Kembali ke Login</> : <>Belum punya akses? <span className="text-blue-600 underline decoration-blue-200">Daftar Mandiri</span> <ArrowRight size={16}/></>}
             </button>
             <p className="text-[9px] font-bold text-slate-300 uppercase tracking-[0.2em]">Sistem Absensi Farmasi v2.5.1</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
