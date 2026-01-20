
import React from 'react';
import { Shield, LogOut, Briefcase } from 'lucide-react';
import { User } from '../types';

const Profile: React.FC<{ user: User, onUpdateUser: (u: User) => void, onLogout: () => void }> = ({ user, onLogout }) => {
  const safeUser = user || { id: 'GUEST', name: 'Pegawai YPIB', department: 'Universitas YPIB', jobTitle: 'Staf' };

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-slide-up pb-20">
      <div className="bg-white p-10 rounded-[3.5rem] border border-slate-200 shadow-xl overflow-hidden relative">
        <div className="absolute top-0 left-0 w-full h-32 bg-dynamic-mesh opacity-50"></div>
        <div className="relative z-10 flex flex-col md:flex-row items-center gap-10">
          <div className="w-40 h-40 rounded-[3rem] border-8 border-white shadow-2xl overflow-hidden bg-slate-100">
            <img src={safeUser.photo_base64 || `https://picsum.photos/seed/${safeUser.id}/400/400`} className="w-full h-full object-cover" alt="Profile" />
          </div>
          <div className="text-center md:text-left">
            <h2 className="text-4xl font-black text-slate-900 tracking-tighter mb-2">{safeUser.name}</h2>
            <p className="text-blue-600 font-black uppercase tracking-widest text-xs flex items-center justify-center md:justify-start gap-2">
              <Briefcase size={16}/> {safeUser.department} • {safeUser.jobTitle}
            </p>
          </div>
        </div>
      </div>
      <div className="bg-white p-10 rounded-[3rem] border border-slate-200 shadow-sm space-y-10">
        <h3 className="text-xs font-black uppercase tracking-[0.3em] flex items-center gap-4"><Shield size={20} className="text-blue-600"/> Data Kepegawaian</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
          <div className="space-y-1"><p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">ID Pegawai / NIP</p><p className="font-bold text-slate-800">{safeUser.id}</p></div>
          <div className="space-y-1"><p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Alamat Email</p><p className="font-bold text-slate-800">{safeUser.email || '-'}</p></div>
          <div className="space-y-1"><p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">No. Handphone</p><p className="font-bold text-slate-800">{safeUser.phone || '-'}</p></div>
          <div className="space-y-1"><p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Status</p><p className="text-emerald-500 font-black uppercase text-xs">Aktif / Tetap</p></div>
        </div>
        <div className="pt-10 border-t border-slate-100">
           <button onClick={onLogout} className="px-8 py-4 bg-rose-50 text-rose-600 rounded-2xl font-black text-[10px] uppercase tracking-widest flex items-center gap-3 hover:bg-rose-600 hover:text-white transition-all"><LogOut size={18}/> Keluar Sesi</button>
        </div>
      </div>
    </div>
  );
};
export default Profile;
