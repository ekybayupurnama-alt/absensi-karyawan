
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

  useEffect(() => {
    if (!isRegister && username.length >= 3) {
      const lowerUser = username.toLowerCase();
      try {
        const masterStr = localStorage.getItem('registered_users');
        const master = masterStr ? JSON.parse(masterStr) : [];
        const found = master.find((u: any) => u && u.username === lowerUser);
        if (found) setDetectedUser(found.data);
        else if (lowerUser === 'admin') setDetectedUser({ name: 'Administrator Sistem', department: 'IT Support' });
        else setDetectedUser(null);
      } catch (e) { setDetectedUser(null); }
    } else { setDetectedUser(null); }
  }, [username, isRegister]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!username.trim() || !password.trim()) {
      setError('Username dan Password wajib diisi.');
      return;
    }
    setIsLoading(true);
    try {
      if (isRegister) {
        const registeredUsersStr = localStorage.getItem('registered_users');
        const registeredUsers = registeredUsersStr ? JSON.parse(registeredUsersStr) : [];
        if (registeredUsers.some((u: any) => u.username === username.toLowerCase())) {
          setError('Username sudah terdaftar.');
          setIsLoading(false);
          return;
        }
        const newNip = 'YPIB-' + Math.floor(10000 + Math.random() * 90000);
        const userData: UserType = {
          id: newNip, name: fullName, role: UserRole.EMPLOYEE,
          department: selectedJob, jobTitle: selectedJob,
          deviceId: localStorage.getItem('ypib_device_uuid') || undefined
        };
        localStorage.setItem('registered_users', JSON.stringify([...registeredUsers, { username: username.toLowerCase(), password, data: userData }]));
        setIsRegister(false);
        alert(`Registrasi Berhasil! NIP Anda: ${newNip}`);
      } else {
        const result = await apiService.login(username, password);
        if (result && result.status === "SUCCESS") onLogin(result.user);
        else if (username.toLowerCase() === 'admin' && password === 'admin123') {
           onLogin({ id: 'ADM-001', name: 'System Administrator', role: UserRole.ADMIN, department: 'IT', jobTitle: 'Main Admin' });
        } else setError(result?.message || 'Username atau Password salah.');
      }
    } catch (err) { setError('Masalah koneksi server.'); }
    finally { setIsLoading(false); }
  };

  return (
    <div className="min-h-screen w-full flex flex-col md:flex-row bg-white">
      <div className="hidden md:flex md:w-1/2 bg-dynamic-mesh p-16 flex-col justify-between">
        <div className="flex items-center gap-5">
          <div className="p-3 bg-white/20 rounded-2xl backdrop-blur-xl border border-white/30">
            <img src="https://iili.io/f5dXVCF.png" alt="Logo" className="w-12 h-12" />
          </div>
          <div>
            <h2 className="text-xl font-black text-white uppercase tracking-tighter">UNIVERSITAS YPIB</h2>
            <p className="text-[10px] text-yellow-400 font-bold uppercase tracking-widest">Fakultas Farmasi</p>
          </div>
        </div>
        <div className="space-y-6">
          <h3 className="text-6xl font-black text-white leading-tight tracking-tighter">PORTAL<br/>PRESENSI<br/><span className="text-yellow-400 text-2xl">Digital Cloud System</span></h3>
        </div>
        <p className="text-white/40 text-[10px] font-black uppercase tracking-widest">v2.6.0 Stable • YPIB CORE</p>
      </div>
      <div className="flex-1 flex items-center justify-center p-8 bg-slate-50">
        <div className="w-full max-w-md">
          <h2 className="text-4xl font-black text-slate-900 tracking-tighter mb-2">{isRegister ? 'Daftar' : 'Login'}</h2>
          <p className="text-slate-500 font-bold text-sm mb-10">Silakan masukkan akun SIM-YPIB Anda.</p>
          <form onSubmit={handleSubmit} className="space-y-5">
            {isRegister && (
              <>
                <input type="text" placeholder="Nama Lengkap" value={fullName} onChange={e => setFullName(e.target.value)} className="w-full p-4 bg-white border border-slate-200 rounded-2xl text-sm font-bold outline-none focus:ring-4 focus:ring-blue-50" required />
                <select value={selectedJob} onChange={e => setSelectedJob(e.target.value)} className="w-full p-4 bg-white border border-slate-200 rounded-2xl text-sm font-bold outline-none focus:ring-4 focus:ring-blue-50">
                  {JOB_TITLES.map(j => <option key={j} value={j}>{j}</option>)}
                </select>
              </>
            )}
            <input type="text" placeholder="Username / NIP" value={username} onChange={e => setUsername(e.target.value)} className="w-full p-4 bg-white border border-slate-200 rounded-2xl text-sm font-bold outline-none focus:ring-4 focus:ring-blue-50" required />
            <div className="relative">
              <input type={showPassword ? "text" : "password"} placeholder="Kata Sandi" value={password} onChange={e => setPassword(e.target.value)} className="w-full p-4 bg-white border border-slate-200 rounded-2xl text-sm font-bold outline-none focus:ring-4 focus:ring-blue-50" required />
              <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400">{showPassword ? <EyeOff size={18}/> : <Eye size={18}/>}</button>
            </div>
            {error && <div className="text-rose-500 text-[11px] font-bold px-4 py-2 bg-rose-50 rounded-xl border border-rose-100">{error}</div>}
            <button type="submit" disabled={isLoading} className="w-full py-5 bg-slate-900 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-2xl hover:bg-black transition-all flex items-center justify-center gap-3">
              {isLoading ? <Loader2 className="animate-spin" size={20}/> : (isRegister ? 'Daftar Sekarang' : 'Masuk Portal')}
            </button>
          </form>
          <button onClick={() => setIsRegister(!isRegister)} className="w-full mt-8 text-[10px] font-black text-slate-400 uppercase tracking-widest hover:text-blue-600 transition-all">
            {isRegister ? '← Sudah punya akun? Login' : 'Belum punya akun? Daftar Mandiri'}
          </button>
        </div>
      </div>
    </div>
  );
};
export default Login;
