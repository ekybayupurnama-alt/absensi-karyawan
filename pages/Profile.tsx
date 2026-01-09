
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { 
  Mail, Phone, Briefcase, Calendar, Shield, Edit2, BadgeCheck, 
  RefreshCcw, FileCheck, FileWarning, Upload, AlertCircle, 
  Loader2, CheckCircle, Save, X, UserCircle, Clock, 
  ChevronRight, Info, Check, AlertTriangle, Lock, Camera
} from 'lucide-react';
import { User, LeaveRequestData, LeaveStatus, UserRole } from '../types';
import { syncToCloud } from '../services/sheetService';
import { Link } from 'react-router-dom';

interface ProfileProps {
  user: User;
  onUpdateUser: (updatedUser: User) => void;
}

const Profile: React.FC<ProfileProps> = ({ user, onUpdateUser }) => {
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [latestRequest, setLatestRequest] = useState<LeaveRequestData | null>(null);
  const [toast, setToast] = useState<{ message: string, type: 'success' | 'error' | 'info' } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);

  const safeUser: User = user || { 
    id: 'YPIB-GUEST', 
    name: 'Pegawai YPIB', 
    department: 'Universitas YPIB', 
    jobTitle: 'Karyawan Tetap',
    role: UserRole.EMPLOYEE,
    email: '',
    phone: ''
  };

  const [editData, setEditData] = useState({ name: '', email: '', phone: '' });
  const [passwordData, setPasswordData] = useState({ current: '', newPass: '', confirm: '' });
  const [passwordError, setPasswordError] = useState('');
  
  useEffect(() => {
    if (isEditModalOpen) setEditData({ name: safeUser.name, email: safeUser.email || '', phone: safeUser.phone || '' });
  }, [isEditModalOpen, safeUser]);

  useEffect(() => {
    try {
      const allStr = localStorage.getItem('ypib_all_leave_requests');
      const all = allStr ? JSON.parse(allStr) : [];
      const myRequests = all.filter((r: LeaveRequestData) => r.userId === safeUser.id);
      if (myRequests.length > 0) {
        setLatestRequest(myRequests.sort((a: any, b: any) => b.id.localeCompare(a.id))[0]);
      }
    } catch(e) { console.error("Gagal memuat riwayat pengajuan:", e); }
  }, [safeUser.id]);

  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'info') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const handleUpdateProfile = () => {
    if (!editData.name.trim() || !editData.email.trim()) {
      showToast("Nama dan Email tidak boleh kosong.", 'error');
      return;
    }
    const updatedUser: User = { ...safeUser, ...editData };
    onUpdateUser(updatedUser);
    setIsEditModalOpen(false);
    showToast("Profil berhasil diperbarui.", 'success');
  };
  
  const resizeImage = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const MAX_WIDTH = 512;
      const MAX_HEIGHT = 512;
      const reader = new FileReader();

      reader.onload = (event) => {
        const img = new Image();
        img.src = event.target?.result as string;

        img.onload = () => {
          let width = img.width;
          let height = img.height;

          if (width > height) {
            if (width > MAX_WIDTH) {
              height *= MAX_WIDTH / width;
              width = MAX_WIDTH;
            }
          } else {
            if (height > MAX_HEIGHT) {
              width *= MAX_HEIGHT / height;
              height = MAX_HEIGHT;
            }
          }

          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            return reject(new Error('Tidak dapat memproses gambar.'));
          }
          ctx.drawImage(img, 0, 0, width, height);

          const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
          resolve(dataUrl);
        };

        img.onerror = (error) => reject(error);
      };

      reader.onerror = (error) => reject(error);
      reader.readAsDataURL(file);
    });
  };

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith('image/')) {
      if (file) showToast("File tidak valid. Harap pilih file gambar (JPG, PNG).", 'error');
      return;
    }

    setIsUploadingPhoto(true);

    try {
      const resizedBase64 = await resizeImage(file);
      const updatedUser = { ...safeUser, photo_base64: resizedBase64 };
      onUpdateUser(updatedUser);
      showToast("Foto profil berhasil diperbarui.", 'success');
    } catch (error) {
      console.error("Image processing error:", error);
      showToast("Gagal memproses gambar. Coba gambar lain atau hubungi IT.", 'error');
    } finally {
      setIsUploadingPhoto(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handlePasswordChange = () => {
    setPasswordError('');
    if (!passwordData.current || !passwordData.newPass || !passwordData.confirm) {
      setPasswordError("Semua field wajib diisi."); return;
    }
    if (passwordData.newPass !== passwordData.confirm) {
      setPasswordError("Kata sandi baru tidak cocok dengan konfirmasi."); return;
    }
    if (passwordData.newPass.length < 6) {
      setPasswordError("Kata sandi baru minimal harus 6 karakter."); return;
    }

    try {
      const usersStr = localStorage.getItem('registered_users');
      const users = usersStr ? JSON.parse(usersStr) : [];
      const userRecordIndex = users.findIndex((u: any) => u.data?.id === safeUser.id);

      if (userRecordIndex === -1) {
        setPasswordError("Gagal menemukan data pengguna Anda."); return;
      }
      
      const userRecord = users[userRecordIndex];
      if (userRecord.password !== passwordData.current) {
        setPasswordError("Kata sandi saat ini yang Anda masukkan salah."); return;
      }

      const timestamp = new Date().toISOString();
      users[userRecordIndex].password = passwordData.newPass;
      users[userRecordIndex].data.passwordLastChanged = timestamp;
      
      localStorage.setItem('registered_users', JSON.stringify(users));
      onUpdateUser({ ...safeUser, passwordLastChanged: timestamp });

      setIsPasswordModalOpen(false);
      setPasswordData({ current: '', newPass: '', confirm: '' });
      showToast("Kata sandi Anda berhasil diperbarui.", 'success');

    } catch(e) {
      setPasswordError("Terjadi kesalahan sistem. Silakan coba lagi.");
      console.error(e);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-10 animate-in fade-in slide-in-from-bottom-6 duration-700 pb-20 relative">
      {toast && (
        <div className={`fixed top-24 right-6 z-[200] w-full max-w-sm p-5 rounded-2xl border shadow-2xl flex items-start gap-4 animate-in slide-in-from-top-4 ${
          toast.type === 'error' ? 'bg-rose-50 border-rose-200 text-rose-700' : 
          toast.type === 'success' ? 'bg-emerald-50 border-emerald-200 text-emerald-700' :
          'bg-blue-50 border-blue-200 text-blue-700'
        }`}>
          <div className="shrink-0 mt-0.5">{toast.type === 'error' ? <AlertCircle size={24}/> : toast.type === 'success' ? <CheckCircle size={24}/> : <Info size={24}/>}</div>
          <div className="flex-1">
            <p className="font-black text-sm uppercase">{toast.type === 'error' ? 'Gagal' : toast.type === 'success' ? 'Berhasil' : 'Informasi'}</p>
            <p className="text-xs font-medium block">{toast.message}</p>
          </div>
          <button onClick={() => setToast(null)} className="p-1 rounded-full hover:bg-black/10"><X size={16}/></button>
        </div>
      )}

      <Link to="/" className="absolute -top-4 -right-4 lg:right-0 w-12 h-12 bg-white rounded-full border border-slate-200 shadow-xl flex items-center justify-center text-slate-400 hover:text-rose-500 hover:scale-110 transition-all z-50 print:hidden">
         <X size={24} />
      </Link>

      <div className="relative group">
        <div className="absolute -inset-1 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-[3rem] blur opacity-25"></div>
        <div className="relative h-64 bg-dynamic-mesh rounded-[3rem] overflow-hidden shadow-2xl">
          <div className="absolute inset-0 bg-black/20 backdrop-blur-[1px]"></div>
          <div className="absolute top-8 right-8 flex gap-3">
            <button onClick={() => setIsPasswordModalOpen(true)} className="bg-white/10 backdrop-blur-md text-white px-6 py-3 rounded-2xl border border-white/20 font-black text-[10px] uppercase tracking-widest hover:bg-white/20 transition-all flex items-center gap-2"><Lock size={16} /> Ubah Kata Sandi</button>
            <button onClick={() => setIsEditModalOpen(true)} className="bg-white/10 backdrop-blur-md text-white px-6 py-3 rounded-2xl border border-white/20 font-black text-[10px] uppercase tracking-widest hover:bg-white/20 transition-all flex items-center gap-2"><Edit2 size={16} /> Edit Profil</button>
          </div>
        </div>
        <div className="px-6 lg:px-12 -mt-20 lg:-mt-24 relative z-10">
          <div className="flex flex-col md:flex-row md:items-end gap-6 lg:gap-10">
            <div className="relative mx-auto md:mx-0 group/photo">
              <input type="file" ref={fileInputRef} onChange={handlePhotoChange} accept="image/png, image/jpeg" className="hidden" />
              <div className="w-40 h-40 lg:w-44 lg:h-44 rounded-[2rem] lg:rounded-[2.5rem] border-8 border-white shadow-2xl overflow-hidden bg-white">
                <img src={safeUser.photo_base64 || `https://picsum.photos/seed/${safeUser.id}/400/400`} alt="Profile" className="w-full h-full object-cover" />
              </div>
              {isUploadingPhoto ? (
                <div className="absolute inset-0 bg-black/60 backdrop-blur-[2px] rounded-[2rem] lg:rounded-[2.5rem] flex flex-col items-center justify-center text-white">
                  <Loader2 size={32} className="animate-spin" />
                  <span className="text-[9px] font-black mt-2 uppercase tracking-widest">Memproses...</span>
                </div>
              ) : (
                <button onClick={() => fileInputRef.current?.click()} className="absolute inset-0 bg-black/60 backdrop-blur-[2px] rounded-[2rem] lg:rounded-[2.5rem] flex flex-col items-center justify-center text-white opacity-0 group-hover/photo:opacity-100 transition-all cursor-pointer">
                  <Camera size={24} />
                  <span className="text-[9px] font-black mt-1 uppercase tracking-widest">Ganti Foto</span>
                </button>
              )}
              <div className="absolute -bottom-2 -right-2 lg:-bottom-4 lg:-right-4 bg-emerald-500 text-white p-2.5 lg:p-3 rounded-2xl shadow-xl border-4 border-white"><BadgeCheck size={28} /></div>
            </div>
            <div className="flex-1 pb-6 text-center md:text-left">
              <h2 className="text-3xl lg:text-4xl font-black text-slate-900 tracking-tighter">{safeUser.name}</h2>
              <p className="text-blue-600 font-black uppercase tracking-[0.2em] text-[10px] lg:text-xs flex items-center justify-center md:justify-start gap-2 mt-2">
                <Briefcase size={16} /> {safeUser.department} • {safeUser.jobTitle}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
        <div className="lg:col-span-12 space-y-10">
          <div className="bg-white p-12 rounded-[3.5rem] border border-slate-100 shadow-xl space-y-10">
            <div className="space-y-10">
              <h3 className="font-black text-slate-900 text-[10px] lg:text-xs uppercase tracking-[0.3em] flex items-center gap-4">
                <Shield size={20} className="text-blue-600" /> Data Kepegawaian Utama
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                <ProfileInfoRow icon={<Mail />} label="Email" value={safeUser.email || 'Belum diatur'} />
                <ProfileInfoRow icon={<Phone />} label="Handphone" value={safeUser.phone || 'Belum diatur'} />
                <ProfileInfoRow icon={<Shield />} label="NIP / ID" value={safeUser.id} />
                <ProfileInfoRow icon={<Calendar />} label="Status" value="AKTIF / TETAP" />
              </div>
            </div>

            <div className="pt-10 border-t border-slate-50 space-y-6">
              <h3 className="font-black text-slate-900 text-[10px] uppercase tracking-[0.3em] flex items-center gap-4">
                <Clock size={18} className="text-blue-600" /> Status Birokrasi Terakhir
              </h3>
              
              {latestRequest ? (
                <div className={`p-6 rounded-3xl border transition-all flex flex-col md:flex-row items-start md:items-center justify-between gap-4 ${
                  latestRequest.status === LeaveStatus.APPROVED ? 'bg-emerald-50 border-emerald-100' :
                  latestRequest.status === LeaveStatus.REJECTED ? 'bg-rose-50 border-rose-100' :
                  'bg-amber-50 border-amber-100'
                }`}>
                  <div className="flex items-center gap-4">
                    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-sm ${
                      latestRequest.status === LeaveStatus.APPROVED ? 'bg-emerald-500 text-white' :
                      latestRequest.status === LeaveStatus.REJECTED ? 'bg-rose-500 text-white' :
                      'bg-amber-500 text-white'
                    }`}>
                      {latestRequest.status === LeaveStatus.APPROVED ? <Check size={24} /> : 
                       latestRequest.status === LeaveStatus.REJECTED ? <X size={24} /> : 
                       <Clock size={24} />}
                    </div>
                    <div>
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">
                        {latestRequest.type} ({latestRequest.totalDays} Hari)
                      </p>
                      <h4 className={`text-sm font-black tracking-tight ${
                        latestRequest.status === LeaveStatus.APPROVED ? 'text-emerald-700' :
                        latestRequest.status === LeaveStatus.REJECTED ? 'text-rose-700' :
                        'text-amber-700'
                      }`}>
                        {latestRequest.status === LeaveStatus.APPROVED ? `Disetujui untuk ${latestRequest.totalDays} hari` :
                         latestRequest.status === LeaveStatus.REJECTED ? 'Ditolak (Silakan cek alasan HRD)' :
                         'Menunggu persetujuan birokrasi'}
                      </h4>
                      <p className="text-[9px] text-slate-400 font-bold mt-1 uppercase tracking-widest">{latestRequest.submittedAt}</p>
                    </div>
                  </div>
                  <Link to="/leave" className="bg-white/50 backdrop-blur px-4 py-2 rounded-xl text-[9px] font-black text-slate-900 uppercase tracking-widest border border-slate-200 hover:bg-white transition-all flex items-center gap-2">
                    Detail Riwayat <ChevronRight size={14} />
                  </Link>
                </div>
              ) : (
                <div className="p-8 bg-slate-50 rounded-3xl border border-slate-100 flex flex-col items-center justify-center text-center">
                  <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center text-slate-300 mb-3 shadow-sm border border-slate-50"><Info size={20} /></div>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Belum ada pengajuan cuti atau izin tercatat.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {isEditModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-md animate-in fade-in duration-300">
           <div className="bg-white w-full max-w-lg rounded-[3rem] p-10 shadow-2xl animate-in zoom-in-95">
              <div className="flex justify-between items-center mb-10">
                 <h3 className="text-2xl font-black text-slate-900 tracking-tighter">Sunting Profil</h3>
                 <button onClick={() => setIsEditModalOpen(false)} className="p-2 hover:bg-slate-50 rounded-xl"><X size={24}/></button>
              </div>
              <div className="space-y-6">
                 <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Nama Lengkap</label>
                    <input type="text" value={editData.name} onChange={e => setEditData({...editData, name: e.target.value})} className="w-full bg-slate-50 border-none rounded-2xl px-6 py-4 text-sm font-bold outline-none ring-2 ring-slate-100" />
                 </div>
                 <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Email</label>
                    <input type="email" value={editData.email} onChange={e => setEditData({...editData, email: e.target.value})} className="w-full bg-slate-50 border-none rounded-2xl px-6 py-4 text-sm font-bold outline-none ring-2 ring-slate-100" />
                 </div>
                 <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">No. Handphone</label>
                    <input type="text" value={editData.phone} onChange={e => setEditData({...editData, phone: e.target.value})} className="w-full bg-slate-50 border-none rounded-2xl px-6 py-4 text-sm font-bold outline-none ring-2 ring-slate-100" />
                 </div>
                 <button onClick={handleUpdateProfile} className="w-full py-5 bg-slate-900 text-white rounded-[1.8rem] font-black text-[10px] uppercase tracking-widest shadow-2xl hover:bg-black transition-all">Simpan Perubahan</button>
              </div>
           </div>
        </div>
      )}
      {isPasswordModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-md animate-in fade-in duration-300">
           <div className="bg-white w-full max-w-lg rounded-[3rem] p-10 shadow-2xl animate-in zoom-in-95">
              <div className="flex justify-between items-center mb-10">
                 <h3 className="text-2xl font-black text-slate-900 tracking-tighter">Ubah Kata Sandi</h3>
                 <button onClick={() => { setIsPasswordModalOpen(false); setPasswordError(''); }} className="p-2 hover:bg-slate-50 rounded-xl"><X size={24}/></button>
              </div>
              <div className="space-y-6">
                 <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Kata Sandi Saat Ini</label>
                    <input type="password" value={passwordData.current} onChange={e => setPasswordData({...passwordData, current: e.target.value})} className="w-full bg-slate-50 border-none rounded-2xl px-6 py-4 text-sm font-bold outline-none ring-2 ring-slate-100" placeholder="••••••••" />
                 </div>
                 <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Kata Sandi Baru</label>
                    <input type="password" value={passwordData.newPass} onChange={e => setPasswordData({...passwordData, newPass: e.target.value})} className="w-full bg-slate-50 border-none rounded-2xl px-6 py-4 text-sm font-bold outline-none ring-2 ring-slate-100" placeholder="Minimal 6 karakter" />
                 </div>
                 <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Konfirmasi Kata Sandi Baru</label>
                    <input type="password" value={passwordData.confirm} onChange={e => setPasswordData({...passwordData, confirm: e.target.value})} className="w-full bg-slate-50 border-none rounded-2xl px-6 py-4 text-sm font-bold outline-none ring-2 ring-slate-100" placeholder="Ulangi kata sandi baru" />
                 </div>
                 {passwordError && (
                    <div className="p-4 bg-rose-50 border border-rose-100 rounded-2xl flex items-center gap-3 text-xs font-bold text-rose-600">
                        <AlertTriangle size={20} />
                        {passwordError}
                    </div>
                 )}
                 <button onClick={handlePasswordChange} className="w-full py-5 bg-blue-600 text-white rounded-[1.8rem] font-black text-[10px] uppercase tracking-widest shadow-2xl shadow-blue-200 hover:bg-blue-700 transition-all">Simpan Kata Sandi Baru</button>
              </div>
           </div>
        </div>
      )}
    </div>
  );
};

const ProfileInfoRow = ({ icon, label, value }: any) => (
  <div className="flex gap-5 group">
    <div className="w-12 h-12 bg-slate-50 text-slate-400 rounded-2xl flex items-center justify-center group-hover:bg-blue-600 group-hover:text-white transition-all shadow-sm">
      {React.cloneElement(icon as React.ReactElement<any>, { size: 20 })}
    </div>
    <div>
      <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">{label}</p>
      <p className="text-sm font-black text-slate-800 tracking-tight">{value}</p>
    </div>
  </div>
);

export default Profile;
