
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { 
  Users, ShieldCheck, Megaphone, Activity,
  BadgeCheck, Search, Shield, BellRing, 
  LayoutDashboard, Plus, RefreshCw, Moon, Sun, 
  FileSpreadsheet, UserCog, 
  Trash2, Edit3, 
  AlertCircle, CheckCircle2,
  FileText, Menu, LogOut, BarChart3
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  XAxis, YAxis, CartesianGrid, AreaChart, Area, Tooltip
} from 'recharts';
import { User as UserType, LeaveStatus, LeaveRequestData, Announcement, AttendanceRecord, AuditLog } from '../types';
import { apiService } from '../services/api';

type AdminTab = 'summary' | 'pegawai' | 'pending' | 'rekap' | 'announcement' | 'audit';

// Helper components outside
const NavItem = ({ id, activeTab, onClick, label, icon }: any) => (
  <button 
    onClick={() => onClick(id)} 
    className={`flex items-center gap-4 w-full px-5 py-3.5 rounded-2xl transition-all ${
      activeTab === id ? 'bg-blue-600 text-white shadow-lg shadow-blue-200' : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'
    }`}
  >
    {icon} <span className="text-[11px] font-black uppercase tracking-widest">{label}</span>
  </button>
);

const SummaryCard = ({ label, value, icon, color }: any) => {
  const colorClasses: Record<string, string> = {
      blue: 'bg-blue-50 text-blue-600 dark:bg-blue-950/30',
      emerald: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/30',
      amber: 'bg-amber-50 text-amber-600 dark:bg-amber-950/30',
      indigo: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/30'
  };
  return (
      <div className="p-8 bg-white dark:bg-slate-900 rounded-[2.5rem] border dark:border-slate-800 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all">
          <div className={`w-14 h-14 rounded-2xl flex items-center justify-center mb-6 shadow-sm ${colorClasses[color] || colorClasses.blue}`}>
              {icon}
          </div>
          <p className="text-3xl font-black tracking-tighter mb-1">{value}</p>
          <p className="text-[10px] uppercase font-black opacity-40 tracking-widest">{label}</p>
      </div>
  );
};

const AdminPanel: React.FC<{ onLogout?: () => void }> = ({ onLogout }) => {
  const [activeTab, setActiveTab] = useState<AdminTab>('summary');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => localStorage.getItem('ypib_admin_dark_mode') === 'true');
  const [toast, setToast] = useState<{ message: string, type: 'success' | 'error' | 'info' } | null>(null);
  
  const [allEmployees, setAllEmployees] = useState<UserType[]>([]);
  const [attendanceLogs, setAttendanceLogs] = useState<AttendanceRecord[]>([]);
  const [leaveRequests, setLeaveRequests] = useState<LeaveRequestData[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [searchQuery, setSearchQuery] = useState('');

  const today = new Date().toISOString().split('T')[0];

  const stats = useMemo(() => ({
    totalPegawai: allEmployees.length,
    hadirHariIni: attendanceLogs.filter(l => l.date === today && l.type === 'MASUK').length,
    pendingValidasi: leaveRequests.filter(r => r.status === LeaveStatus.PENDING).length + 
                     attendanceLogs.filter(l => l.Status_Approval === LeaveStatus.PENDING).length
  }), [allEmployees, attendanceLogs, leaveRequests, today]);

  const loadData = useCallback(async () => {
    try {
      const res = await apiService.getAllData();
      if (res && res.status === 'SUCCESS') {
        const data = res.data;
        setAllEmployees(data.users || []);
        setAttendanceLogs(data.attendance || []);
        setLeaveRequests(data.leaveRequests || []);
        setAnnouncements(data.announcements || []);
        setAuditLogs(data.auditLogs || []);
      }
    } catch (e) {
      console.error("Gagal memuat data admin:", e);
    }
  }, []);

  useEffect(() => {
    loadData();
    localStorage.setItem('ypib_admin_dark_mode', isDarkMode.toString());
  }, [loadData, isDarkMode]);

  const handleAdminLogout = () => {
    if (window.confirm("Keluar dari Portal Admin?")) {
      if (onLogout) onLogout();
    }
  };

  const filteredEmployees = useMemo(() => {
    if (!searchQuery) return allEmployees;
    const q = searchQuery.toLowerCase();
    return allEmployees.filter(e => e.name.toLowerCase().includes(q) || e.id.toLowerCase().includes(q));
  }, [allEmployees, searchQuery]);

  return (
    <div className={`flex h-screen overflow-hidden ${isDarkMode ? 'bg-slate-950 text-white' : 'bg-slate-50 text-slate-900'} font-['Plus_Jakarta_Sans'] transition-colors`}>
      {/* SIDEBAR */}
      <aside className={`fixed lg:relative inset-y-0 left-0 z-[150] w-72 flex flex-col border-r ${isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'} ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'} transition-transform duration-300`}>
        <div className="h-24 flex items-center gap-4 px-8 border-b dark:border-slate-800">
          <div className="p-2.5 bg-blue-600 rounded-2xl shadow-lg shadow-blue-200">
              <img src="https://iili.io/f5dXVCF.png" className="w-8 h-8" alt="YPIB" />
          </div>
          <h1 className="text-sm font-black dark:text-white uppercase tracking-tight">Admin Portal</h1>
        </div>
        <nav className="flex-1 p-6 space-y-2">
            <NavItem id="summary" activeTab={activeTab} onClick={setActiveTab} label="Dashboard" icon={<LayoutDashboard size={18}/>} />
            <NavItem id="pegawai" activeTab={activeTab} onClick={setActiveTab} label="Manajemen Pegawai" icon={<UserCog size={18}/>} />
            <NavItem id="pending" activeTab={activeTab} onClick={setActiveTab} label="Validasi Berkas" icon={<BellRing size={18}/>} />
            <NavItem id="rekap" activeTab={activeTab} onClick={setActiveTab} label="Rekapitulasi" icon={<FileSpreadsheet size={18}/>} />
            <NavItem id="announcement" activeTab={activeTab} onClick={setActiveTab} label="Warta Kampus" icon={<Megaphone size={18}/>} />
            <NavItem id="audit" activeTab={activeTab} onClick={setActiveTab} label="Log Sistem" icon={<Shield size={18}/>} />
        </nav>
        <div className="p-6 border-t dark:border-slate-800 space-y-3">
          <button onClick={() => setIsDarkMode(!isDarkMode)} className="flex items-center gap-4 w-full px-5 py-3.5 rounded-2xl text-[10px] font-black uppercase hover:bg-slate-100 dark:hover:bg-slate-800">
            {isDarkMode ? <Sun size={18} /> : <Moon size={18} />} {isDarkMode ? 'Mode Terang' : 'Mode Gelap'}
          </button>
          <button onClick={handleAdminLogout} className="flex items-center gap-4 w-full px-5 py-3.5 rounded-2xl text-[10px] font-black uppercase text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/20">
            <LogOut size={18} /> Keluar Portal
          </button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden relative">
        <header className={`h-20 lg:h-24 px-6 lg:px-12 flex items-center justify-between border-b ${isDarkMode ? 'bg-slate-950/80 border-slate-800' : 'bg-white/80 border-slate-100'} backdrop-blur-md sticky top-0 z-[140]`}>
          <div className="flex items-center gap-6">
            <button onClick={() => setIsSidebarOpen(true)} className="lg:hidden p-3 bg-slate-100 dark:bg-slate-900 rounded-2xl"><Menu size={20}/></button>
            <h2 className="text-xl lg:text-2xl font-black uppercase tracking-tight">{activeTab.replace('_', ' ')}</h2>
          </div>
          <div className="flex items-center gap-4">
              <span className="hidden sm:inline text-[9px] font-black uppercase tracking-[0.2em] opacity-40">Server Synchronized</span>
              <button onClick={loadData} className="p-3 bg-blue-600 text-white rounded-2xl shadow-xl transition-transform active:scale-90"><RefreshCw size={20}/></button>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-4 lg:p-10 no-scrollbar">
          <div className="max-w-7xl mx-auto space-y-12 animate-slide-up">
            {activeTab === 'summary' && (
              <div className="space-y-10">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                    <SummaryCard label="Total Pegawai" value={stats.totalPegawai} icon={<Users size={24}/>} color="blue" />
                    <SummaryCard label="Hadir Hari Ini" value={stats.hadirHariIni} icon={<BadgeCheck size={24}/>} color="emerald" />
                    <SummaryCard label="Pending Validasi" value={stats.pendingValidasi} icon={<BellRing size={24}/>} color="amber" />
                    <SummaryCard label="Sistem Status" value="Online" icon={<Activity size={24}/>} color="indigo" />
                </div>

                <div className="bg-white dark:bg-slate-900 p-8 rounded-[3rem] border dark:border-slate-800 shadow-sm">
                    <h3 className="text-sm font-black uppercase tracking-widest mb-8 flex items-center gap-3">
                        <BarChart3 size={20} className="text-blue-600"/> Statistik Kehadiran Mingguan
                    </h3>
                    <div className="h-80 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={[
                                {name: 'Sen', hadir: 45}, {name: 'Sel', hadir: 52}, {name: 'Rab', hadir: 48},
                                {name: 'Kam', hadir: 61}, {name: 'Jum', hadir: 55}, {name: 'Sab', hadir: 42}
                            ]}>
                                <defs>
                                    <linearGradient id="colorHadir" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#1e40af" stopOpacity={0.1}/>
                                        <stop offset="95%" stopColor="#1e40af" stopOpacity={0}/>
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} strokeOpacity={0.1}/>
                                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fontSize: 10, fontWeight: 800, fill: '#94a3b8'}} />
                                <YAxis axisLine={false} tickLine={false} tick={{fontSize: 10, fontWeight: 800, fill: '#94a3b8'}} />
                                <Tooltip contentStyle={{borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)'}} />
                                <Area type="monotone" dataKey="hadir" stroke="#1e40af" strokeWidth={3} fillOpacity={1} fill="url(#colorHadir)" />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>
              </div>
            )}
            
            {activeTab === 'pegawai' && (
               <div className="space-y-8">
                 <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <h3 className="text-2xl font-black">Direktori Pegawai YPIB</h3>
                    <div className="flex gap-3">
                        <div className="relative">
                            <input type="text" placeholder="Cari nama/ID..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} className="pl-12 pr-6 py-3.5 bg-white dark:bg-slate-800 border dark:border-slate-700 rounded-2xl text-xs font-bold outline-none shadow-sm" />
                            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                        </div>
                        <button className="bg-blue-600 text-white px-6 py-3.5 rounded-2xl font-black text-[10px] uppercase shadow-lg shadow-blue-200 flex items-center gap-2 hover:bg-blue-700 transition-all"><Plus size={18}/> Tambah</button>
                    </div>
                 </div>
                 <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] border dark:border-slate-800 overflow-hidden shadow-sm">
                   <div className="overflow-x-auto">
                    <table className="w-full text-left text-[11px]"><thead className="bg-slate-50 dark:bg-slate-800"><tr><th className="p-6 uppercase tracking-widest opacity-50">ID Pegawai</th><th className="p-6 uppercase tracking-widest opacity-50">Nama</th><th className="p-6 uppercase tracking-widest opacity-50">Unit</th><th className="p-6 uppercase tracking-widest opacity-50">Aksi</th></tr></thead><tbody className="divide-y dark:divide-slate-800">
                      {filteredEmployees.map(emp => (
                        <tr key={emp.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"><td className="p-6 font-mono text-blue-600 font-bold">{emp.id}</td><td className="p-6 font-black">{emp.name}</td><td className="p-6 uppercase font-bold text-slate-400">{emp.department}</td><td className="p-6 flex gap-2"><button className="text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/20 p-2.5 rounded-xl"><Edit3 size={16}/></button><button className="text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-900/20 p-2.5 rounded-xl"><Trash2 size={16}/></button></td></tr>
                      ))}
                    </tbody></table>
                   </div>
                 </div>
               </div>
            )}
          </div>
        </main>
      </div>

      {toast && (
        <div className={`fixed bottom-10 right-10 z-[2000] p-6 rounded-3xl border shadow-xl flex items-center gap-4 animate-slide-up ${toast.type === 'error' ? 'bg-rose-50 border-rose-100 text-rose-700' : 'bg-emerald-50 border-emerald-100 text-emerald-700'}`}>
          {toast.type === 'success' ? <CheckCircle2 size={24}/> : <AlertCircle size={24}/>}
          <p className="text-xs font-black uppercase tracking-widest">{toast.message}</p>
        </div>
      )}
    </div>
  );
};

export default AdminPanel;
