
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { 
  Activity, BadgeCheck, Megaphone, Award, Percent,
  ArrowUpRight, Sparkles, Clock, MapPin, LayoutGrid, Target,
  FileText, MessageSquare, HeartPulse, Users, RefreshCw,
  CheckCircle, XCircle
} from 'lucide-react';
import { User, Announcement, AttendanceRecord, LeaveRequestData, LeaveStatus, UserRole } from '../types';
import { Link } from 'react-router-dom';

interface DashboardProps { user: User; }

const Dashboard: React.FC<DashboardProps> = ({ user }) => {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [lastPresence, setLastPresence] = useState<AttendanceRecord | null>(null);
  const [stats, setStats] = useState({ present: 0, late: 0, score: 98, rate: 0, sisaCuti: 12 });
  const [teamStatus, setTeamStatus] = useState<any[]>([]);
  const [isLoadingStatus, setIsLoadingStatus] = useState(true);
  
  const safeUser: User = user || { id: 'YPIB-GUEST', name: 'Pegawai YPIB', department: 'Universitas YPIB', jobTitle: 'Karyawan', role: UserRole.EMPLOYEE };

  const loadTeamStatus = useCallback(() => {
    setIsLoadingStatus(true);
    setTimeout(() => {
      try {
        const usersStr = localStorage.getItem('registered_users');
        const allUsers = usersStr ? JSON.parse(usersStr) : [];
        const logsStr = localStorage.getItem('ypib_admin_attendance_logs');
        const allLogs = logsStr ? JSON.parse(logsStr) : [];
        const today = new Date().toISOString().split('T')[0];
        const statusList = allUsers.map((u: any) => {
          if (!u.data) return null;
          const todayLog = allLogs.find((log: AttendanceRecord) => log.userId === u.data.id && log.date === today && log.type === 'MASUK');
          return { ...u.data, attendanceStatus: todayLog ? todayLog.status : 'Belum Hadir', checkInTime: todayLog ? todayLog.time : null };
        }).filter(Boolean);
        statusList.sort((a, b) => (['HADIR', 'TERLAMBAT'].includes(a.attendanceStatus) ? -1 : 1));
        setTeamStatus(statusList);
      } catch (e) { setTeamStatus([]); } finally { setIsLoadingStatus(false); }
    }, 500);
  }, []);

  useEffect(() => {
    try {
      const logsStr = localStorage.getItem('ypib_admin_attendance_logs');
      const logs = logsStr ? JSON.parse(logsStr) : [];
      const myLogs = logs.filter((l: AttendanceRecord) => l.userId === safeUser.id);
      const announcementsStr = localStorage.getItem('ypib_announcements');
      setAnnouncements(announcementsStr ? JSON.parse(announcementsStr) : []);
      if (myLogs.length > 0) {
        setLastPresence(myLogs.sort((a,b) => b.id.localeCompare(a.id))[0]);
        setStats(prev => ({ ...prev, present: new Set(myLogs.map((l: any) => l.date)).size }));
      }
    } catch (e) {}
    loadTeamStatus();
  }, [safeUser.id, loadTeamStatus]);

  const presentCount = useMemo(() => teamStatus.filter(member => ['HADIR', 'TERLAMBAT'].includes(member.attendanceStatus)).length, [teamStatus]);

  return (
    <div className="space-y-8 animate-in fade-in duration-700 pb-20">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 bg-white/70 backdrop-blur-xl p-10 lg:p-14 rounded-[3.5rem] shadow-sm relative overflow-hidden group border border-white">
          <div className="relative z-10">
            <div className="flex items-center gap-2 text-blue-600 font-black text-[10px] uppercase tracking-widest mb-6"><Sparkles size={16} /> <span>Smart Presence v2.5</span></div>
            <h1 className="text-4xl lg:text-6xl font-black text-slate-900 tracking-tighter leading-tight">Selamat Pagi, <br/><span className="text-blue-600">{safeUser.name.split(' ')[0]}!</span></h1>
            <p className="text-slate-600 mt-6 max-w-md font-bold text-sm leading-relaxed">Kelola kehadiran dan administrasi perizinan Anda secara digital melalui satu portal terpadu.</p>
            <div className="flex flex-wrap gap-4 mt-10">
              <Link to="/attendance" className="bg-slate-900 text-white px-8 py-4.5 rounded-2xl font-black text-[11px] uppercase tracking-widest hover:bg-black transition-all flex items-center gap-3 shadow-2xl shadow-slate-200"><Clock size={18} className="text-yellow-400" /> Presensi Sekarang</Link>
              <Link to="/leave" className="bg-white text-slate-700 px-8 py-4.5 rounded-2xl font-black text-[11px] uppercase tracking-widest border border-slate-200 hover:bg-slate-50 transition-all flex items-center gap-3">Izin & Cuti</Link>
            </div>
          </div>
        </div>

        <div className="bg-blue-600 p-10 rounded-[3rem] shadow-xl text-white flex flex-col justify-between relative overflow-hidden">
          <div className="relative z-10">
            <h4 className="font-black text-[10px] uppercase tracking-widest opacity-60 mb-8">Aktivitas Terakhir</h4>
            {lastPresence ? (
              <div className="space-y-6">
                <p className="text-5xl font-black tracking-tighter">{lastPresence.time} <span className="text-lg opacity-40">WIB</span></p>
                <div className="flex items-center gap-3 bg-white/10 p-4 rounded-2xl border border-white/10 text-[10px] font-black uppercase tracking-widest">
                  <MapPin size={16} className="text-yellow-400" /> <span className="truncate">{lastPresence.location}</span>
                </div>
              </div>
            ) : (<div className="py-10 text-center opacity-40 italic text-xs font-black uppercase tracking-widest">Belum Ada Presensi</div>)}
          </div>
        </div>
      </div>

      <div className="bg-white p-10 lg:p-14 rounded-[3.5rem] border border-slate-100 shadow-sm">
         <div className="flex items-center justify-between mb-10">
            <h4 className="font-black text-slate-900 text-xs uppercase tracking-[0.3em] flex items-center gap-4"><Users size={20} className="text-blue-600" /> Status Kehadiran Tim</h4>
            <div className="flex items-center gap-6">
              <span className="text-sm font-black text-slate-400">{presentCount} / {teamStatus.length} <span className="hidden sm:inline">Hadir Hari Ini</span></span>
              <button onClick={loadTeamStatus} disabled={isLoadingStatus} className="p-3 bg-slate-50 rounded-xl text-slate-400 hover:bg-blue-50 hover:text-blue-600 transition-all"><RefreshCw size={18} className={isLoadingStatus ? 'animate-spin' : ''}/></button>
            </div>
         </div>
         <div className="space-y-4 max-h-[500px] overflow-y-auto no-scrollbar pr-4">
           {teamStatus.map((member, i) => (
             <div key={member.id} className="flex items-center gap-5 p-5 rounded-[2rem] bg-slate-50/50 hover:bg-white hover:shadow-xl hover:-translate-y-0.5 transition-all border border-transparent hover:border-slate-100 animate-in fade-in slide-in-from-bottom-2">
               <img src={member.photo_base64 || `https://picsum.photos/seed/${member.id}/100`} alt={member.name} className="w-12 h-12 rounded-2xl object-cover border-2 border-white shadow-sm"/>
               <div className="flex-1 min-w-0">
                 <p className="font-black text-sm text-slate-900 truncate tracking-tight">{member.name}</p>
                 <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">{member.department}</p>
               </div>
               <div className="text-right">
                  {member.attendanceStatus === 'Belum Hadir' ? (
                    <div className="flex items-center gap-2 text-slate-400 font-black text-[10px] uppercase tracking-widest"><XCircle size={14}/> <span>OFFLINE</span></div>
                  ) : (
                    <div className={`flex flex-col items-end gap-1`}>
                       <span className={`px-3 py-1 rounded-lg text-[9px] font-black uppercase tracking-widest ${member.attendanceStatus === 'HADIR' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>{member.attendanceStatus}</span>
                       <p className="text-[10px] font-black text-slate-800 tracking-widest">{member.checkInTime} WIB</p>
                    </div>
                  )}
               </div>
             </div>
           ))}
         </div>
      </div>
      
      <div className="bg-white p-10 lg:p-14 rounded-[3.5rem] border border-slate-100 shadow-sm">
        <div className="flex items-center justify-between mb-10">
          <h4 className="font-black text-slate-900 text-xs uppercase tracking-[0.3em] flex items-center gap-4">
            <Megaphone size={20} className="text-blue-600" /> Warta Kampus Terkini
          </h4>
        </div>
        <div className="space-y-6">
          {announcements.length > 0 ? (
            announcements.slice(0, 3).map(ann => (
              <div key={ann.id} className="p-6 rounded-[2rem] border border-slate-100 bg-slate-50/50 animate-in fade-in">
                <div className="flex items-center justify-between mb-3">
                  <span className={`px-3 py-1 rounded-xl text-[9px] font-black uppercase tracking-widest ${
                    ann.category === 'PENTING' ? 'bg-rose-100 text-rose-600' :
                    ann.category === 'AKADEMIK' ? 'bg-blue-100 text-blue-600' :
                    'bg-slate-100 text-slate-600'
                  }`}>{ann.category}</span>
                  <span className="text-[9px] font-bold text-slate-400">{ann.date}</span>
                </div>
                <h5 className="font-black text-slate-800 text-sm mb-1">{ann.title}</h5>
                <p className="text-xs text-slate-600 font-medium leading-relaxed">{ann.content}</p>
              </div>
            ))
          ) : (
            <div className="text-center py-10">
              <p className="text-xs font-black text-slate-300 uppercase tracking-widest">Belum ada warta terbaru.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
