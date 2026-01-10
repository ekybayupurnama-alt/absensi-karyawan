
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { 
  Users, User, ShieldCheck, Megaphone, X, Activity,
  BadgeCheck, Search, Shield, BellRing, Printer, 
  LayoutDashboard, Plus, Trophy, Clock, CheckCircle2,
  MapPin, RefreshCw, Moon, Sun, 
  FileSpreadsheet, History, Info, Filter,
  Bell, BarChart3, LogOut, Sparkles, Menu,
  AlertTriangle, UserPlus, ClipboardList, UserCog, 
  ChevronRight, Settings, Globe, SearchCode,
  TrendingUp, PieChart as PieChartIcon, Check, XCircle,
  FileText, Calendar, Trash2, Edit3, Save, MoreVertical,
  Eye, Image as ImageIcon, MessageSquare, ShieldAlert,
  Send, Navigation, ArrowUpRight, Download, CalendarDays,
  UserMinus, KeyRound, Mail, Phone, Briefcase, Zap, LineChart as LineChartIcon,
  FileCheck, Target, Award, ArrowLeft, ExternalLink, FilterX, ChevronLeft
} from 'lucide-react';
import { 
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip as RechartsTooltip, Legend,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, AreaChart, Area, Tooltip
} from 'recharts';
import { User as UserType, UserRole, LeaveStatus, LeaveRequestData, Announcement, AttendanceRecord, AuditLog, AttendanceStatus } from '../types';

type AdminTab = 'summary' | 'pending' | 'pegawai' | 'rekap' | 'announcement' | 'audit' | 'stats' | 'master_logs';

interface NavItem {
  id: AdminTab;
  label: string;
  icon: React.ReactNode;
  category: 'STRATEGIC' | 'HR_MANAGEMENT' | 'LOGISTICS' | 'COMMUNICATION' | 'SYSTEM';
}

const ADMIN_NAVIGATION: NavItem[] = [
  { id: 'summary', label: 'Dashboard', icon: <LayoutDashboard size={18}/>, category: 'STRATEGIC' },
  { id: 'stats', label: 'Analitik Data', icon: <BarChart3 size={18}/>, category: 'STRATEGIC' },
  { id: 'pending', label: 'Validasi Berkas', icon: <BellRing size={18}/>, category: 'HR_MANAGEMENT' },
  { id: 'pegawai', label: 'Manajemen Pegawai', icon: <UserCog size={18}/>, category: 'HR_MANAGEMENT' },
  { id: 'rekap', label: 'Rekapitulasi', icon: <FileSpreadsheet size={18}/>, category: 'HR_MANAGEMENT' },
  { id: 'master_logs', label: 'Master Log Presensi', icon: <ClipboardList size={18}/>, category: 'LOGISTICS' },
  { id: 'announcement', label: 'Warta Kampus', icon: <Megaphone size={18}/>, category: 'COMMUNICATION' },
  { id: 'audit', label: 'Log Keamanan', icon: <Shield size={18}/>, category: 'SYSTEM' },
];

const JOB_TITLES = [
  'Kepegawaian', 'Akademik', 'IT', 'Kemahasiswaan', 'Keuangan', 
  'Kesekretariatan', 'Perpustakaan', 'PMB', 'Pelaporan', 
  'Keamanan', 'Office Boy', 'Dosen', 'Dosen Struktural', 'Apotek' 
];

const COLORS = ['#1e40af', '#10b981', '#f59e0b', '#f43f5e', '#8b5cf6', '#06b6d4'];

interface AdminPanelProps {
  onLogout?: () => void;
}

const AdminPanel: React.FC<AdminPanelProps> = ({ onLogout }) => {
  const [activeTab, setActiveTab] = useState<AdminTab>('summary');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => localStorage.getItem('ypib_admin_dark_mode') === 'true');
  const [toast, setToast] = useState<{ message: string, type: 'success' | 'error' | 'info' } | null>(null);
  
  const [allEmployees, setAllEmployees] = useState<UserType[]>([]);
  const [attendanceLogs, setAttendanceLogs] = useState<AttendanceRecord[]>([]);
  const [leaveRequests, setLeaveRequests] = useState<LeaveRequestData[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);

  const [selectedEmployeeForHistory, setSelectedEmployeeForHistory] = useState<UserType | null>(null);

  const firstDayOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0];
  const lastDayOfMonth = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).toISOString().split('T')[0];
  const [rekapStartDate, setRekapStartDate] = useState(firstDayOfMonth);
  const [rekapEndDate, setRekapEndDate] = useState(lastDayOfMonth);

  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [isActionModalOpen, setIsActionModalOpen] = useState(false);
  const [isPreviewImageOpen, setIsPreviewImageOpen] = useState(false);
  const [adminNote, setAdminNote] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  
  const [isAnnounceModalOpen, setIsAnnounceModalOpen] = useState(false);
  const [newAnn, setNewAnn] = useState({ title: '', content: '', category: 'INFORMASI' as any });

  const [isEmployeeModalOpen, setIsEmployeeModalOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<{username: string, data: UserType} | null>(null);
  const [employeeForm, setEmployeeForm] = useState({
    username: '',
    password: '',
    name: '',
    department: JOB_TITLES[0],
    email: '',
    phone: ''
  });

  const today = new Date().toISOString().split('T')[0];

  const showToast = useCallback((message: string, type: 'success' | 'error' | 'info' = 'info') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 5000);
  }, []);

  const loadData = useCallback(() => {
    const getSafeArray = (key: string): any[] => {
      try {
        const d = localStorage.getItem(key);
        return d ? JSON.parse(d) : [];
      } catch { return []; }
    };

    setAllEmployees(getSafeArray('registered_users').map((u: any) => u.data).filter(Boolean));
    setAttendanceLogs(getSafeArray('ypib_admin_attendance_logs'));
    setLeaveRequests(getSafeArray('ypib_all_leave_requests'));
    setAuditLogs(getSafeArray('ypib_audit_logs'));
    setAnnouncements(getSafeArray('ypib_announcements'));
  }, []);

  useEffect(() => {
    loadData();
    localStorage.setItem('ypib_admin_dark_mode', isDarkMode.toString());
  }, [loadData, isDarkMode]);

  const handleAdminLogout = () => {
    setIsSidebarOpen(false);
    if (window.confirm("Apakah Anda yakin ingin keluar dari Portal Admin?")) {
      setActiveTab('summary');
      setSelectedEmployeeForHistory(null);
      if (onLogout) onLogout();
      else {
        localStorage.removeItem('ypib_user_session');
        window.location.reload();
      }
    }
  };

  const addAuditLog = (action: string, details: string) => {
    const session = JSON.parse(localStorage.getItem('ypib_user_session') || '{}');
    const newLog: AuditLog = {
      id: `AUDIT-${Date.now()}`,
      adminId: session.id || 'SYSTEM',
      adminName: session.name || 'System Admin',
      action,
      details,
      timestamp: new Date().toISOString(),
      module: activeTab.toUpperCase()
    };
    const current = JSON.parse(localStorage.getItem('ypib_audit_logs') || '[]');
    localStorage.setItem('ypib_audit_logs', JSON.stringify([newLog, ...current]));
    setAuditLogs([newLog, ...current]);
  };

  const stats = useMemo(() => {
    const pAtt = attendanceLogs.filter(l => l.Status_Approval === 'PENDING').length;
    const pLeave = leaveRequests.filter(r => r.status === 'PENDING').length;
    return {
      totalPegawai: allEmployees.length,
      pendingValidation: pAtt + pLeave,
      hadirHariIni: attendanceLogs.filter(l => l.date === today && l.type === 'MASUK').length,
      totalLog: attendanceLogs.length
    };
  }, [allEmployees, attendanceLogs, leaveRequests, today]);

  const handleValidation = (item: any, type: 'ATTENDANCE' | 'LEAVE', status: LeaveStatus) => {
    if (type === 'ATTENDANCE') {
      const updated = attendanceLogs.map(l => l.id === item.id ? { 
        ...l, 
        Status_Approval: status, 
        keterangan_admin: adminNote,
        Waktu_Approval: new Date().toLocaleString('id-ID')
      } : l);
      localStorage.setItem('ypib_admin_attendance_logs', JSON.stringify(updated));
      setAttendanceLogs(updated);
      addAuditLog('VALIDASI_ABSENSI', `${status} absensi ID ${item.id} milik ${item.userName}`);
    } else {
      const updated = leaveRequests.map(r => r.id === item.id ? { 
        ...r, 
        status: status, 
        keterangan_admin: adminNote,
        Waktu_Approval: new Date().toLocaleString('id-ID')
      } : r);
      localStorage.setItem('ypib_all_leave_requests', JSON.stringify(updated));
      setLeaveRequests(updated);
      addAuditLog('VALIDASI_IZIN', `${status} izin ID ${item.id} milik ${item.userName}`);
    }
    showToast(`Berkas berhasil ${status === LeaveStatus.APPROVED ? 'disetujui' : 'ditolak'}.`, 'success');
    setIsActionModalOpen(false);
    setSelectedItem(null);
    setAdminNote('');
  };

  const handleSaveEmployee = () => {
    if (!employeeForm.username || !employeeForm.name) {
      showToast("Username dan Nama wajib diisi.", "error");
      return;
    }

    try {
      const usersStr = localStorage.getItem('registered_users');
      let users = usersStr ? JSON.parse(usersStr) : [];
      
      if (editingEmployee) {
        users = users.map((u: any) => {
          if (u.username === editingEmployee.username) {
            return {
              ...u,
              username: employeeForm.username,
              password: employeeForm.password || u.password,
              data: {
                ...u.data,
                name: employeeForm.name,
                department: employeeForm.department,
                jobTitle: employeeForm.department,
                email: employeeForm.email,
                phone: employeeForm.phone
              }
            };
          }
          return u;
        });
        addAuditLog('EDIT_PEGAWAI', `Memperbarui data ${employeeForm.name}`);
        showToast("Data pegawai berhasil diperbarui.", "success");
      } else {
        if (users.some((u: any) => u.username === employeeForm.username)) {
          showToast("Username sudah digunakan.", "error");
          return;
        }
        const newNip = 'YPIB-' + Math.floor(10000 + Math.random() * 90000);
        const newUser = {
          username: employeeForm.username,
          password: employeeForm.password || 'ypib123',
          data: {
            id: newNip,
            name: employeeForm.name,
            role: UserRole.EMPLOYEE,
            department: employeeForm.department,
            jobTitle: employeeForm.department,
            email: employeeForm.email,
            phone: employeeForm.phone
          }
        };
        users.push(newUser);
        addAuditLog('TAMBAH_PEGAWAI', `Menambah pegawai baru: ${employeeForm.name}`);
        showToast("Akun pegawai baru berhasil dibuat.", "success");
      }

      localStorage.setItem('registered_users', JSON.stringify(users));
      loadData();
      setIsEmployeeModalOpen(false);
      setEditingEmployee(null);
      setEmployeeForm({ username: '', password: '', name: '', department: JOB_TITLES[0], email: '', phone: '' });
    } catch (e) {
      showToast("Gagal menyimpan data.", "error");
    }
  };

  const deleteEmployee = (username: string) => {
    if(!window.confirm("Hapus akun pegawai ini secara permanen?")) return;
    try {
      const usersStr = localStorage.getItem('registered_users');
      const users = usersStr ? JSON.parse(usersStr) : [];
      const updated = users.filter((u: any) => u.username !== username);
      localStorage.setItem('registered_users', JSON.stringify(updated));
      addAuditLog('HAPUS_PEGAWAI', `Menghapus akun username: ${username}`);
      loadData();
      showToast("Akun telah dinonaktifkan.", "info");
    } catch(e) { showToast("Gagal menghapus akun.", "error"); }
  };

  const rekapData = useMemo(() => {
    return allEmployees.map(emp => {
      const filteredLogs = attendanceLogs.filter(log => 
        log.userId === emp.id && 
        log.date >= rekapStartDate && 
        log.date <= rekapEndDate &&
        log.type === 'MASUK'
      );
      const approvedLeaves = leaveRequests.filter(req => 
        req.userId === emp.id && 
        req.status === LeaveStatus.APPROVED &&
        ((req.startDate >= rekapStartDate && req.startDate <= rekapEndDate) || 
         (req.endDate >= rekapStartDate && req.endDate <= rekapEndDate))
      );
      const stats = {
        hadir: filteredLogs.filter(l => l.status === 'HADIR' || l.status === 'TEPAT_WAKTU').length,
        terlambat: filteredLogs.filter(l => l.status === 'TERLAMBAT').length,
        dinasLuar: filteredLogs.filter(l => l.status === 'DINAS_LUAR').length,
        sakit: approvedLeaves.filter(r => r.type === 'Sakit').length,
        izin: approvedLeaves.filter(r => r.type === 'Izin Khusus').length,
        cuti: approvedLeaves.filter(r => r.type === 'Cuti Tahunan').length,
      };
      return { ...emp, rekap: stats, totalPresence: stats.hadir + stats.terlambat + stats.dinasLuar };
    }).sort((a, b) => b.totalPresence - a.totalPresence);
  }, [allEmployees, attendanceLogs, leaveRequests, rekapStartDate, rekapEndDate]);

  const filteredEmployees = useMemo(() => {
    if (!searchQuery) return allEmployees;
    const q = searchQuery.toLowerCase();
    return allEmployees.filter(e => 
      e.name.toLowerCase().includes(q) || 
      e.id.toLowerCase().includes(q) || 
      e.department.toLowerCase().includes(q)
    );
  }, [allEmployees, searchQuery]);

  const handleAddAnnouncement = () => {
    if (!newAnn.title || !newAnn.content) {
      showToast("Judul dan Konten wajib diisi.", "error");
      return;
    }
    const ann: Announcement = {
      id: `ANN-${Date.now()}`,
      title: newAnn.title,
      content: newAnn.content,
      category: newAnn.category,
      date: new Date().toLocaleDateString('id-ID'),
      author: 'Admin HRD'
    };
    const current = JSON.parse(localStorage.getItem('ypib_announcements') || '[]');
    localStorage.setItem('ypib_announcements', JSON.stringify([ann, ...current]));
    setAnnouncements([ann, ...current]);
    addAuditLog('BUAT_WARTA', `Membuat pengumuman: ${newAnn.title}`);
    setIsAnnounceModalOpen(false);
    setNewAnn({ title: '', content: '', category: 'INFORMASI' });
    showToast("Warta berhasil diterbitkan.", "success");
  };

  const deleteAnnouncement = (id: string) => {
    if(!window.confirm("Hapus pengumuman ini?")) return;
    const updated = announcements.filter(a => a.id !== id);
    localStorage.setItem('ypib_announcements', JSON.stringify(updated));
    setAnnouncements(updated);
    addAuditLog('HAPUS_WARTA', `Menghapus pengumuman ID: ${id}`);
    showToast("Warta dihapus.", "info");
  };

  const chartStatusData = useMemo(() => {
    const counts: Record<string, number> = {};
    attendanceLogs.filter(l => l.date === today && l.type === 'MASUK').forEach(l => {
      counts[l.status] = (counts[l.status] || 0) + 1;
    });
    return Object.entries(counts).map(([name, value]) => ({ name: name.replace('_', ' '), value }));
  }, [attendanceLogs, today]);

  const deptChartData = useMemo(() => {
    const depts: Record<string, number> = {};
    allEmployees.forEach(e => {
      const isPresent = attendanceLogs.some(l => l.userId === e.id && l.date === today && l.type === 'MASUK');
      if (isPresent) depts[e.department] = (depts[e.department] || 0) + 1;
    });
    return Object.entries(depts).map(([name, count]) => ({ name, count }));
  }, [allEmployees, attendanceLogs, today]);

  const activeLabel = ADMIN_NAVIGATION.find(n => n.id === activeTab)?.label || 'Panel Admin';

  const employeeHistoryLogs = useMemo(() => {
    if (!selectedEmployeeForHistory) return [];
    return attendanceLogs.filter(l => l.userId === selectedEmployeeForHistory.id)
      .sort((a, b) => b.date.localeCompare(a.date) || b.time.localeCompare(a.time));
  }, [selectedEmployeeForHistory, attendanceLogs]);

  return (
    <div className={`flex h-screen overflow-hidden ${isDarkMode ? 'bg-slate-950 text-white' : 'bg-slate-50 text-slate-900'} font-['Plus_Jakarta_Sans'] transition-colors duration-500`}>
      
      {/* SIDEBAR OVERLAY MOBILE */}
      {isSidebarOpen && <div onClick={() => setIsSidebarOpen(false)} className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-[140] lg:hidden animate-in fade-in duration-300"></div>}

      {/* SIDEBAR NAVIGATION - MODERN FOCUS MODE */}
      <aside className={`fixed lg:relative inset-y-0 left-0 z-[150] w-72 flex flex-col border-r transition-all duration-500 cubic-bezier(0.4, 0, 0.2, 1) ${isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'} ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}>
        <div className="h-24 flex items-center gap-4 px-8 border-b border-slate-100 dark:border-slate-800 shrink-0">
          <div className="p-2.5 bg-blue-600 rounded-2xl shadow-xl shadow-blue-500/20 hover:scale-105 active:scale-95 transition-transform"><img src="https://iili.io/f5dXVCF.png" className="w-8 h-8" alt="YPIB" /></div>
          <div className="min-w-0"><h1 className="text-sm font-black uppercase tracking-tighter leading-none truncate">UNIVERSITAS YPIB</h1><p className="text-[10px] font-bold text-blue-600 uppercase tracking-widest mt-1">Admin Portal</p></div>
        </div>
        
        <nav className="flex-1 overflow-y-auto p-6 space-y-9 no-scrollbar scroll-smooth">
          {['STRATEGIC', 'HR_MANAGEMENT', 'LOGISTICS', 'COMMUNICATION', 'SYSTEM'].map((cat, idx) => {
            const categoryItems = ADMIN_NAVIGATION.filter(n => n.category === cat);
            if (categoryItems.length === 0) return null;
            return (
              <div key={cat} className="space-y-2 relative">
                {idx > 0 && <div className="absolute -top-4 left-4 right-4 h-px bg-slate-100 dark:bg-slate-800/50"></div>}
                <p className="text-[9px] font-black text-slate-400 dark:text-slate-600 uppercase tracking-[0.25em] ml-4 mb-3">{cat.replace('_', ' ')}</p>
                <div className="space-y-1.5">
                  {categoryItems.map(item => {
                    const isActive = activeTab === item.id && !selectedEmployeeForHistory;
                    return (
                      <button key={item.id} onClick={() => { setActiveTab(item.id); setSelectedEmployeeForHistory(null); setIsSidebarOpen(false); }} className={`group relative flex items-center justify-between w-full px-5 py-3.5 rounded-2xl transition-all duration-300 active:scale-95 ${isActive ? 'bg-blue-600 text-white shadow-[0_10px_25px_-5px_rgba(30,64,175,0.4)] translate-x-2' : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:translate-x-1.5'}`}>
                        {isActive && <div className="absolute -left-1 top-1/2 -translate-y-1/2 w-1.5 h-6 bg-white rounded-full shadow-sm"></div>}
                        <div className="flex items-center gap-4">
                          <span className={`shrink-0 transition-transform duration-300 ${isActive ? 'scale-110' : 'group-hover:scale-110'}`}>{item.icon}</span>
                          <span className={`text-[11px] font-black uppercase tracking-widest ${isActive ? 'opacity-100' : 'opacity-70 group-hover:opacity-100'}`}>{item.label}</span>
                        </div>
                        {item.id === 'pending' && stats.pendingValidation > 0 && (
                          <span className={`min-w-[20px] h-5 px-1.5 rounded-full flex items-center justify-center text-[9px] font-black ${isActive ? 'bg-white text-blue-600' : 'bg-rose-50 text-white animate-pulse shadow-lg shadow-rose-500/30'}`}>
                            {stats.pendingValidation}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </nav>

        <div className="p-6 border-t border-slate-100 dark:border-slate-800 space-y-3 shrink-0 bg-slate-50/50 dark:bg-slate-900/50">
          <button onClick={() => setIsDarkMode(!isDarkMode)} className="flex items-center gap-4 w-full px-5 py-3.5 rounded-2xl text-[10px] font-black uppercase text-slate-500 hover:bg-white dark:hover:bg-slate-800 hover:shadow-sm transition-all active:scale-95">
            {isDarkMode ? <Sun size={18} className="text-yellow-500" /> : <Moon size={18} className="text-blue-600" />} 
            <span>{isDarkMode ? 'Mode Terang' : 'Mode Gelap'}</span>
          </button>
          <button onClick={handleAdminLogout} className="flex items-center gap-4 w-full px-5 py-3.5 rounded-2xl text-[10px] font-black uppercase text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950 transition-all active:scale-95 group">
            <LogOut size={18} className="group-hover:-translate-x-1 transition-transform" /> 
            <span>Keluar Portal</span>
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT AREA */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden relative">
        <header className={`h-20 lg:h-24 px-6 lg:px-12 flex items-center justify-between border-b z-[100] backdrop-blur-xl shrink-0 sticky top-0 transition-all ${isDarkMode ? 'bg-slate-950/80 border-slate-800' : 'bg-white/80 border-slate-100'}`}>
          <div className="flex items-center gap-6">
            <button onClick={() => setIsSidebarOpen(true)} className="lg:hidden p-3 bg-slate-100 dark:bg-slate-900 rounded-2xl active:scale-90 transition-transform"><Menu size={20}/></button>
            <div className="flex flex-col">
              <div className="flex items-center gap-2 text-[8px] font-black text-slate-400 uppercase tracking-[0.35em] mb-1">
                 <span>Master Control</span>
                 <ChevronRight size={10} className="opacity-50" />
                 <span className={selectedEmployeeForHistory ? 'opacity-50' : 'text-blue-600'}>{activeLabel}</span>
                 {selectedEmployeeForHistory && (
                   <>
                     <ChevronRight size={10} className="opacity-50" />
                     <span className="text-emerald-600">Profil Pegawai</span>
                   </>
                 )}
              </div>
              <h2 className="text-xl lg:text-2xl font-black tracking-tighter leading-none uppercase truncate max-w-[200px] sm:max-w-none">
                {selectedEmployeeForHistory ? selectedEmployeeForHistory.name : activeLabel}
              </h2>
            </div>
          </div>
          <div className="flex items-center gap-4">
             <div className="relative group hidden sm:block">
               <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-600 transition-colors" />
               <input 
                 type="text" 
                 placeholder="Cari di basis data..." 
                 value={searchQuery} 
                 onChange={(e) => setSearchQuery(e.target.value)} 
                 className={`pl-11 pr-4 py-2.5 rounded-2xl text-[11px] font-bold border outline-none w-48 lg:w-64 transition-all ${isDarkMode ? 'bg-slate-900 border-slate-800 focus:border-blue-600 focus:ring-4 focus:ring-blue-600/10' : 'bg-slate-50 border-slate-200 focus:bg-white focus:border-blue-600 focus:ring-4 focus:ring-blue-600/5'}`} 
               />
             </div>
             <button onClick={loadData} className="p-3 bg-blue-600 text-white rounded-2xl shadow-xl shadow-blue-500/20 hover:rotate-180 transition-all duration-700 active:scale-90" title="Sinkronisasi Data"><RefreshCw size={20}/></button>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-4 lg:p-10 no-scrollbar bg-slate-50/30 dark:bg-slate-950/30">
          <div className="max-w-7xl mx-auto space-y-12 pb-32">
            
            {/* TAB: SUMMARY (DASHBOARD) */}
            {activeTab === 'summary' && !selectedEmployeeForHistory && (
              <div className="space-y-12 animate-in fade-in slide-in-from-bottom-4 duration-700">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-6 lg:gap-8">
                  <StatCard label="Total Pegawai" value={stats.totalPegawai} icon={<Users size={24}/>} color="blue" />
                  <StatCard label="Hadir Hari Ini" value={stats.hadirHariIni} icon={<BadgeCheck size={24}/>} color="emerald" />
                  <StatCard label="Menunggu Validasi" value={stats.pendingValidation} icon={<BellRing size={24}/>} color="rose" />
                  <StatCard label="Total Log" value={stats.totalLog} icon={<ClipboardList size={24}/>} color="amber" />
                </div>
                
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                   <ChartBox title="Distribusi Kehadiran Hari Ini" icon={<PieChartIcon size={18}/>}>
                      <ResponsiveContainer width="100%" height={300}>
                         <PieChart>
                            <Pie data={chartStatusData} innerRadius={60} outerRadius={80} paddingAngle={5} dataKey="value">
                               {chartStatusData.map((_, index) => <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />)}
                            </Pie>
                            <Tooltip contentStyle={{borderRadius: '16px', border: 'none', boxShadow: '0 10px 30px rgba(0,0,0,0.1)', fontWeight: 'bold', fontSize: '10px'}} />
                            <Legend verticalAlign="bottom" iconType="circle" wrapperStyle={{fontSize: '9px', fontWeight: '800', textTransform: 'uppercase', letterSpacing: '0.05em', paddingTop: '20px'}} />
                         </PieChart>
                      </ResponsiveContainer>
                   </ChartBox>
                   <ChartBox title="Hadir Per Departemen" icon={<BarChart3 size={18}/>}>
                      <ResponsiveContainer width="100%" height={300}>
                         <BarChart data={deptChartData} margin={{top: 20, right: 30, left: 0, bottom: 0}}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isDarkMode ? '#334155' : '#e2e8f0'} />
                            <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 9, fontWeight: '700'}} dy={10} />
                            <YAxis axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 9, fontWeight: '700'}} />
                            <Tooltip cursor={{fill: 'transparent'}} contentStyle={{borderRadius: '16px', border: 'none', boxShadow: '0 10px 30px rgba(0,0,0,0.1)', fontWeight: 'bold'}} />
                            <Bar dataKey="count" fill="#3b82f6" radius={[10, 10, 0, 0]} />
                         </BarChart>
                      </ResponsiveContainer>
                   </ChartBox>
                </div>
              </div>
            )}

            {/* TAB: STATS (ANALYTICS) */}
            {activeTab === 'stats' && (
              <div className="space-y-12 animate-in fade-in slide-in-from-right-4 duration-700">
                <div className={`p-10 rounded-[3rem] border ${isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100'} shadow-sm relative overflow-hidden group`}>
                   <div className="absolute top-0 right-0 p-8 opacity-5 scale-150 rotate-12 transition-transform group-hover:rotate-45 duration-1000"><LineChartIcon size={120} /></div>
                   <h3 className="text-xl font-black mb-10 flex items-center gap-3 uppercase tracking-widest relative z-10"><LineChartIcon size={24} className="text-blue-600"/> Tren Kehadiran 30 Hari Terakhir</h3>
                   <div className="h-[400px] relative z-10">
                      <ResponsiveContainer width="100%" height="100%">
                         <AreaChart data={attendanceLogs.slice(0, 30).reverse()}>
                            <defs>
                               <linearGradient id="colorLog" x1="0" y1="0" x2="0" y2="1">
                                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                               </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isDarkMode ? '#334155' : '#e2e8f0'} />
                            <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 10, fontWeight: '700'}} dy={10} />
                            <YAxis axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 10, fontWeight: '700'}} />
                            <Tooltip contentStyle={{borderRadius: '16px', border: 'none', boxShadow: '0 10px 30px rgba(0,0,0,0.1)', fontWeight: 'bold'}} />
                            <Area type="monotone" dataKey="id" stroke="#3b82f6" strokeWidth={4} fillOpacity={1} fill="url(#colorLog)" />
                         </AreaChart>
                      </ResponsiveContainer>
                   </div>
                </div>
              </div>
            )}

            {/* TAB: PENDING (VALIDATION) */}
            {activeTab === 'pending' && (
              <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
                <div className={`p-8 lg:p-10 rounded-[3rem] border shadow-sm flex flex-col md:flex-row items-center justify-between gap-6 ${isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100'}`}>
                  <div><h3 className="text-2xl font-black tracking-tighter uppercase leading-none">Antrean Validasi</h3><p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-2">Daftar presensi dan izin yang membutuhkan persetujuan</p></div>
                  <div className="flex items-center gap-3"><span className="px-6 py-3 bg-rose-50 text-white rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] shadow-lg shadow-rose-500/30 animate-pulse">{stats.pendingValidation} Berkas Masuk</span></div>
                </div>
                
                <div className="space-y-6">
                   {[...attendanceLogs.filter(l => l.Status_Approval === 'PENDING'), ...leaveRequests.filter(r => r.status === 'PENDING')].map((item: any) => {
                     const isLeave = !!item.type && !['MASUK', 'PULANG'].includes(item.type);
                     return (
                       <div key={item.id} className={`p-8 rounded-[3.5rem] border shadow-sm transition-all hover:shadow-2xl hover:-translate-y-1 ${isDarkMode ? 'bg-slate-900 border-slate-800 hover:bg-slate-800' : 'bg-white border-slate-100 hover:bg-white'} flex flex-col md:flex-row items-start md:items-center justify-between gap-8 group animate-in slide-in-from-bottom-4`}>
                          <div className="flex items-center gap-6">
                             <div className={`w-20 h-20 rounded-[2.2rem] flex items-center justify-center shadow-2xl shrink-0 transition-transform group-hover:scale-105 duration-500 ${isLeave ? 'bg-amber-500 text-white' : 'bg-blue-600 text-white'}`}>
                                {isLeave ? <Calendar size={32} /> : <BadgeCheck size={32} />}
                             </div>
                             <div className="min-w-0">
                                <div className="flex items-center gap-3 mb-2">
                                   <span className={`text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full ${isLeave ? 'bg-amber-100 text-amber-700' : 'bg-blue-100 text-blue-700'}`}>{isLeave ? 'Pengajuan Izin/Cuti' : 'Verifikasi Presensi'}</span>
                                   <span className="w-1.5 h-1.5 rounded-full bg-slate-300"></span>
                                   <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">{item.date} • {item.time || item.submittedAt}</span>
                                </div>
                                <h4 className="text-xl font-black text-slate-900 dark:text-white uppercase leading-tight truncate tracking-tight">{item.userName}</h4>
                                <p className="text-[11px] font-medium text-slate-500 italic mt-1 line-clamp-1">"{item.notes || item.reason}"</p>
                             </div>
                          </div>
                          
                          <div className="flex items-center gap-4 w-full md:w-auto">
                             <button onClick={() => { setSelectedItem({...item, _type: isLeave ? 'LEAVE' : 'ATTENDANCE'}); setIsActionModalOpen(true); }} className="flex-1 md:flex-initial px-8 py-5 bg-slate-900 text-white rounded-2xl font-black text-[10px] uppercase tracking-[0.2em] hover:bg-black transition-all active:scale-95 shadow-xl shadow-slate-900/10">Buka Berkas</button>
                             <button onClick={() => handleValidation(item, isLeave ? 'LEAVE' : 'ATTENDANCE', LeaveStatus.APPROVED)} className="p-5 bg-emerald-500 text-white rounded-2xl hover:bg-emerald-600 transition-all active:scale-90 shadow-xl shadow-emerald-500/20"><Check size={20}/></button>
                             <button onClick={() => handleValidation(item, isLeave ? 'LEAVE' : 'ATTENDANCE', LeaveStatus.REJECTED)} className="p-5 bg-rose-500 text-white rounded-2xl hover:bg-rose-600 transition-all active:scale-90 shadow-xl shadow-rose-500/20"><X size={20}/></button>
                          </div>
                       </div>
                     )
                   })}
                   {stats.pendingValidation === 0 && (
                     <div className="py-40 flex flex-col items-center justify-center text-center opacity-30 gap-8 grayscale animate-in zoom-in duration-1000"><div className="w-24 h-24 bg-slate-200 dark:bg-slate-800 rounded-full flex items-center justify-center"><FileCheck size={48}/></div><h4 className="text-xl font-black uppercase tracking-[0.3em]">Semua Berkas Tervalidasi</h4></div>
                   )}
                </div>
              </div>
            )}

            {/* TAB: PEGAWAI (DIRECTORY) */}
            {activeTab === 'pegawai' && !selectedEmployeeForHistory && (
              <div className="space-y-8 animate-in fade-in slide-in-from-left-4 duration-700">
                <div className={`p-8 lg:p-10 rounded-[3rem] border shadow-sm flex flex-col md:flex-row items-center justify-between gap-6 ${isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100'}`}>
                  <div><h3 className="text-2xl font-black tracking-tighter uppercase leading-none">Direktori Karyawan</h3><p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-2">Daftar akun dan profil karyawan terpusat</p></div>
                  <button onClick={() => { setEditingEmployee(null); setIsEmployeeModalOpen(true); }} className="px-8 py-4.5 bg-blue-600 text-white rounded-[1.8rem] font-black text-[10px] uppercase tracking-[0.2em] flex items-center gap-3 shadow-2xl shadow-blue-500/30 hover:scale-105 transition-all active:scale-95"><UserPlus size={20}/> Registrasi Akun</button>
                </div>
                <div className={`rounded-[3.5rem] border overflow-hidden shadow-2xl ${isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
                  <div className="overflow-x-auto"><table className="w-full text-left text-[11px] min-w-[1000px] border-collapse"><thead className={`sticky top-0 z-10 text-slate-400 uppercase tracking-widest font-black ${isDarkMode ? 'bg-slate-800' : 'bg-slate-50'}`}><tr><th className="p-8">Profil Pegawai</th><th className="p-8">NIP / Username</th><th className="p-8">Unit Kerja</th><th className="p-8">Log Aktivitas</th><th className="p-8 text-center">Tindakan</th></tr></thead><tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {filteredEmployees.map(emp => (
                      <tr key={emp.id} className="hover:bg-blue-50/30 dark:hover:bg-blue-900/10 transition-colors font-bold group">
                        <td className="p-8"><div className="flex items-center gap-5"><div className="w-14 h-14 rounded-2xl bg-slate-100 dark:bg-slate-800 overflow-hidden border-2 border-white dark:border-slate-700 shadow-xl shrink-0 transition-transform group-hover:scale-110"><img src={emp.photo_base64 || `https://picsum.photos/seed/${emp.id}/100/100`} className="w-full h-full object-cover" /></div><div><p className="font-black text-slate-900 dark:text-white uppercase leading-none mb-1.5 truncate max-w-[200px] tracking-tight">{emp.name}</p><div className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-emerald-500 shadow-lg shadow-emerald-500/40"></span><span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">AKTIF</span></div></div></div></td>
                        <td className="p-8"><p className="text-blue-600 font-black tracking-[0.2em] uppercase">{emp.id}</p></td>
                        <td className="p-8"><p className="font-black text-slate-700 dark:text-slate-300 uppercase tracking-tight">{emp.department}</p></td>
                        <td className="p-8"><button onClick={() => setSelectedEmployeeForHistory(emp)} className="px-5 py-2.5 bg-blue-50 dark:bg-blue-900/20 text-blue-600 rounded-xl hover:bg-blue-600 hover:text-white transition-all active:scale-90 shadow-sm inline-flex items-center gap-2.5 group/btn"><History size={16}/><span className="text-[10px] font-black uppercase tracking-widest">Detail Log</span></button></td>
                        <td className="p-8"><div className="flex items-center justify-center gap-3 opacity-0 group-hover:opacity-100 transition-all"><button onClick={() => { setEditingEmployee({username: emp.id, data: emp}); setEmployeeForm({username: emp.id, password: '', name: emp.name, department: emp.department, email: emp.email || '', phone: emp.phone || ''}); setIsEmployeeModalOpen(true); }} className="p-3.5 bg-blue-50 text-blue-600 rounded-2xl hover:bg-blue-600 hover:text-white transition-all active:scale-90" title="Edit Profil"><Edit3 size={18}/></button><button onClick={() => deleteEmployee(emp.id)} className="p-3.5 bg-rose-50 text-rose-600 rounded-2xl hover:bg-rose-600 hover:text-white transition-all active:scale-90" title="Hapus Akun"><Trash2 size={18}/></button></div></td>
                      </tr>
                    ))}</tbody></table></div>
                </div>
              </div>
            )}

            {/* TAB: REKAPITULASI */}
            {activeTab === 'rekap' && (
              <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
                <div className={`p-10 rounded-[3rem] border shadow-sm ${isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100'} space-y-10`}>
                   <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                      <div><h3 className="text-2xl font-black tracking-tighter uppercase leading-none">Rekapitulasi Absensi</h3><p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] mt-2">Penyusunan laporan bulanan instansi</p></div>
                      <button onClick={() => window.print()} className="px-8 py-4.5 bg-slate-900 text-white rounded-[1.8rem] font-black text-[10px] uppercase tracking-[0.2em] flex items-center gap-3 active:scale-95 shadow-2xl shadow-slate-900/20 hover:bg-black"><Printer size={20}/> Cetak Rekapitulasi</button>
                   </div>
                   <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-end border-t border-slate-100 dark:border-slate-800 pt-10">
                      <div className="space-y-3"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-4">Periode Mulai</label><input type="date" value={rekapStartDate} onChange={(e) => setRekapStartDate(e.target.value)} className={`w-full p-5 rounded-2xl border text-sm font-bold outline-none transition-all ${isDarkMode ? 'bg-slate-950 border-slate-800 focus:border-blue-600' : 'bg-slate-50 border-slate-100 focus:bg-white focus:border-blue-600'}`} /></div>
                      <div className="space-y-3"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-4">Periode Akhir</label><input type="date" value={rekapEndDate} onChange={(e) => setRekapEndDate(e.target.value)} className={`w-full p-5 rounded-2xl border text-sm font-bold outline-none transition-all ${isDarkMode ? 'bg-slate-950 border-slate-800 focus:border-blue-600' : 'bg-slate-50 border-slate-100 focus:bg-white focus:border-blue-600'}`} /></div>
                   </div>
                </div>
                
                <div className={`rounded-[3.5rem] border overflow-hidden shadow-2xl ${isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
                   <div className="overflow-x-auto"><table className="w-full text-left text-[10px] min-w-[1200px] border-collapse"><thead className={`sticky top-0 z-10 text-slate-400 uppercase tracking-widest font-black ${isDarkMode ? 'bg-slate-800' : 'bg-slate-50'}`}><tr><th className="p-8">Informasi Pegawai</th><th className="p-8 text-center bg-emerald-50/50 dark:bg-emerald-900/10">Hadir</th><th className="p-8 text-center bg-rose-50/50 dark:bg-rose-900/10">Telat</th><th className="p-8 text-center bg-blue-50/50 dark:bg-blue-900/10">Dinas</th><th className="p-8 text-center">Sakit</th><th className="p-8 text-center">Izin</th><th className="p-8 text-center">Cuti</th><th className="p-8 text-center font-black text-slate-900 dark:text-white">Persentase</th></tr></thead><tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {rekapData.map(emp => (
                      <tr key={emp.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors font-bold">
                        <td className="p-8"><div className="flex items-center gap-4"><div className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-slate-800 overflow-hidden shrink-0 shadow-lg border-2 border-white dark:border-slate-700"><img src={emp.photo_base64 || `https://picsum.photos/seed/${emp.id}/80/80`} className="w-full h-full object-cover" /></div><div><p className="font-black text-slate-900 dark:text-white uppercase leading-none mb-1 tracking-tight">{emp.name}</p><p className="text-[8px] text-slate-400 uppercase tracking-widest">{emp.department}</p></div></div></td>
                        <td className="p-8 text-center font-black text-emerald-600 text-sm tabular-nums">{emp.rekap.hadir}</td>
                        <td className="p-8 text-center font-black text-rose-600 text-sm tabular-nums">{emp.rekap.terlambat}</td>
                        <td className="p-8 text-center font-black text-blue-600 text-sm tabular-nums">{emp.rekap.dinasLuar}</td>
                        <td className="p-8 text-center tabular-nums">{emp.rekap.sakit}</td>
                        <td className="p-8 text-center tabular-nums">{emp.rekap.izin}</td>
                        <td className="p-8 text-center tabular-nums">{emp.rekap.cuti}</td>
                        <td className="p-8 text-center"><div className="flex flex-col items-center gap-2"><span className="font-black text-slate-900 dark:text-white text-xs">{Math.min(100, Math.round((emp.totalPresence / 22) * 100))}%</span><div className="w-16 h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden shadow-inner"><div className="h-full bg-blue-600 rounded-full transition-all duration-1000 shadow-lg shadow-blue-500/40" style={{width: `${Math.min(100, Math.round((emp.totalPresence / 22) * 100))}%`}}></div></div></div></td>
                      </tr>
                    ))}</tbody></table></div>
                </div>
              </div>
            )}

            {/* TAB: MASTER LOGS */}
            {activeTab === 'master_logs' && (
              <div className="space-y-8 animate-in fade-in slide-in-from-right-4 duration-700">
                 <div className={`p-8 lg:p-10 rounded-[3rem] border shadow-sm flex flex-col md:flex-row items-center justify-between gap-6 ${isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100'}`}>
                    <div><h3 className="text-2xl font-black tracking-tighter uppercase leading-none">Log Presensi Utama</h3><p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-2">Seluruh aktivitas masuk-keluar sistem</p></div>
                    <button className="px-8 py-4 bg-emerald-600 text-white rounded-2xl font-black text-[10px] uppercase tracking-[0.2em] flex items-center gap-3 active:scale-95 shadow-xl shadow-emerald-600/20 hover:bg-emerald-700"><Download size={20}/> Ekspor CSV</button>
                 </div>
                 <div className={`rounded-[3.5rem] border overflow-hidden shadow-2xl ${isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
                    <div className="overflow-x-auto"><table className="w-full text-left text-[10px] min-w-[1200px] border-collapse"><thead className={`sticky top-0 z-10 text-slate-400 uppercase tracking-widest font-black ${isDarkMode ? 'bg-slate-800' : 'bg-slate-50'}`}><tr><th className="p-8">Subjek & Unit</th><th className="p-8">Waktu & Sesi</th><th className="p-8">Kualifikasi</th><th className="p-8">Verifikasi Lokasi</th><th className="p-8">Status Approval</th><th className="p-8">Detail</th></tr></thead><tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {attendanceLogs.filter(l => !searchQuery || l.userName.toLowerCase().includes(searchQuery.toLowerCase())).map(log => (
                      <tr key={log.id} className="hover:bg-blue-50/20 dark:hover:bg-blue-900/10 transition-colors font-bold">
                        <td className="p-8"><div><p className="font-black text-slate-900 dark:text-white uppercase leading-none mb-1.5 tracking-tight">{log.userName}</p><p className="text-[8px] text-slate-400 uppercase tracking-[0.2em]">ID: {log.userId}</p></div></td>
                        <td className="p-8"><div className="flex flex-col gap-1.5"><span>{log.date}</span><span className={`px-3 py-1 rounded-lg text-[8px] uppercase font-black w-fit shadow-sm ${log.type === 'MASUK' ? 'bg-emerald-100 text-emerald-700' : 'bg-blue-100 text-blue-700'}`}>{log.time} • {log.type}</span></div></td>
                        <td className="p-8"><div className="flex items-center gap-2.5"><div className={`w-2.5 h-2.5 rounded-full shadow-lg ${log.status === 'TERLAMBAT' ? 'bg-rose-500 shadow-rose-500/30' : 'bg-emerald-500 shadow-emerald-500/30'}`}></div><span className="uppercase tracking-tighter">{log.status.replace('_', ' ')}</span></div></td>
                        <td className="p-8"><p className="text-slate-500 flex items-center gap-2 truncate max-w-[180px]"><MapPin size={14} className="text-rose-500 shrink-0"/> {log.location}</p></td>
                        <td className="p-8"><span className={`px-5 py-2 rounded-xl text-[8px] font-black uppercase tracking-widest border shadow-sm ${log.Status_Approval === 'APPROVED' ? 'bg-emerald-500 text-white border-emerald-600' : log.Status_Approval === 'REJECTED' ? 'bg-rose-500 text-white border-rose-600' : 'bg-amber-500 text-white border-amber-600'}`}>{log.Status_Approval || 'PENDING'}</span></td>
                        <td className="p-8"><button onClick={() => { setSelectedItem({...log, _type: 'ATTENDANCE'}); setIsActionModalOpen(true); }} className="p-3 bg-slate-100 dark:bg-slate-800 rounded-xl hover:bg-blue-600 hover:text-white transition-all shadow-sm active:scale-90"><Eye size={18}/></button></td>
                      </tr>
                    ))}</tbody></table></div>
                 </div>
              </div>
            )}

            {/* TAB: ANNOUNCEMENT */}
            {activeTab === 'announcement' && (
              <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
                 <div className={`p-8 lg:p-10 rounded-[3rem] border shadow-sm flex flex-col md:flex-row items-center justify-between gap-6 ${isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100'}`}>
                    <div><h3 className="text-2xl font-black tracking-tighter uppercase leading-none">Pusat Informasi</h3><p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-2">Publikasi warta resmi universitas</p></div>
                    <button onClick={() => setIsAnnounceModalOpen(true)} className="px-8 py-4.5 bg-blue-600 text-white rounded-[1.8rem] font-black text-[10px] uppercase tracking-[0.2em] flex items-center gap-3 active:scale-95 shadow-2xl shadow-blue-600/20 hover:bg-blue-700"><Plus size={20}/> Terbitkan Informasi</button>
                 </div>
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    {announcements.map(ann => (
                      <div key={ann.id} className={`p-10 rounded-[3.5rem] border shadow-sm group relative transition-all hover:shadow-2xl hover:-translate-y-1 ${isDarkMode ? 'bg-slate-900 border-slate-800 hover:bg-slate-800' : 'bg-white border-slate-100 hover:bg-white'}`}>
                         <div className="flex items-center justify-between mb-8">
                            <span className={`px-5 py-2 rounded-xl text-[10px] font-black uppercase tracking-[0.2em] border shadow-sm ${ann.category === 'PENTING' ? 'bg-rose-100 text-rose-600 border-rose-200' : 'bg-blue-100 text-blue-600 border-blue-200'}`}>{ann.category}</span>
                            <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-all"><button onClick={() => deleteAnnouncement(ann.id)} className="p-3.5 bg-rose-50 text-rose-600 rounded-2xl hover:bg-rose-600 hover:text-white transition-all active:scale-90 shadow-sm"><Trash2 size={18}/></button></div>
                         </div>
                         <h4 className="text-2xl font-black text-slate-900 dark:text-white mb-5 leading-tight uppercase tracking-tight group-hover:text-blue-600 transition-colors">{ann.title}</h4>
                         <p className="text-sm font-medium text-slate-500 dark:text-slate-400 leading-relaxed mb-10 line-clamp-4 italic">"{ann.content}"</p>
                         <div className="pt-8 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[9px] font-black text-slate-400 uppercase tracking-widest"><span>Dipublikasi: {ann.date}</span><span>PIC: {ann.author}</span></div>
                      </div>
                    ))}
                    {announcements.length === 0 && <div className="col-span-full py-52 text-center opacity-30 italic uppercase font-black tracking-[0.3em] grayscale flex flex-col items-center gap-8 animate-in zoom-in duration-1000"><div className="w-24 h-24 bg-slate-200 dark:bg-slate-800 rounded-full flex items-center justify-center"><Megaphone size={48}/></div> <span>Belum Ada Pengumuman Terbit</span></div>}
                 </div>
              </div>
            )}

            {/* TAB: AUDIT LOGS */}
            {activeTab === 'audit' && (
              <div className="space-y-8 animate-in fade-in slide-in-from-right-4 duration-700">
                 <div className={`p-8 lg:p-10 rounded-[3rem] border shadow-sm flex flex-col md:flex-row items-center justify-between gap-6 ${isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100'}`}>
                    <div><h3 className="text-2xl font-black tracking-tighter uppercase leading-none">Log Audit Sistem</h3><p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-2">Rekaman jejak aktivitas administratif</p></div>
                    <button onClick={() => { localStorage.removeItem('ypib_audit_logs'); loadData(); showToast('Audit log dibersihkan.', 'info'); }} className="px-6 py-4 text-rose-600 font-black text-[10px] uppercase tracking-[0.2em] flex items-center gap-3 active:scale-95 hover:bg-rose-50 rounded-2xl transition-all"><FilterX size={20}/> Bersihkan Log</button>
                 </div>
                 <div className={`rounded-[3.5rem] border overflow-hidden shadow-2xl ${isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
                    <div className="overflow-x-auto"><table className="w-full text-left text-[11px] min-w-[900px] border-collapse"><thead className={`sticky top-0 z-10 text-slate-400 uppercase tracking-widest font-black ${isDarkMode ? 'bg-slate-800' : 'bg-slate-50'}`}><tr><th className="p-8">Waktu Kejadian</th><th className="p-8">Administrator</th><th className="p-8">Tindakan</th><th className="p-8">Modul</th><th className="p-8">Parameter Detail</th></tr></thead><tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {auditLogs.map(log => (
                      <tr key={log.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors font-bold">
                        <td className="p-8 whitespace-nowrap"><p className="text-slate-400 tracking-tighter">{new Date(log.timestamp).toLocaleString('id-ID')}</p></td>
                        <td className="p-8"><div className="flex items-center gap-3.5"><div className="w-9 h-9 rounded-xl bg-blue-600 flex items-center justify-center text-white shadow-lg shadow-blue-500/20"><Shield size={18}/></div><span className="tracking-tight">{log.adminName}</span></div></td>
                        <td className="p-8"><span className={`px-4 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-widest border shadow-sm bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700`}>{log.action}</span></td>
                        <td className="p-8 text-blue-600 uppercase tracking-[0.2em] text-[9px]">{log.module}</td>
                        <td className="p-8"><p className="text-slate-500 italic line-clamp-1 text-xs">"{log.details}"</p></td>
                      </tr>
                    ))}</tbody></table></div>
                 </div>
              </div>
            )}

            {/* VIEW: EMPLOYEE INDIVIDUAL HISTORY - CONTEXT AWARE */}
            {selectedEmployeeForHistory && (
              <div className="space-y-8 animate-in fade-in slide-in-from-left-4 duration-700">
                <div className="flex items-center justify-between">
                   <button onClick={() => setSelectedEmployeeForHistory(null)} className="flex items-center gap-3 px-6 py-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 hover:text-blue-600 hover:border-blue-600/30 transition-all active:scale-95 shadow-sm"><ChevronLeft size={18}/> Kembali Ke Direktori</button>
                   <div className="flex items-center gap-4">
                      <div className="text-right hidden sm:block"><p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Karyawan ID: {selectedEmployeeForHistory.id}</p><p className="text-[9px] font-bold text-blue-600 uppercase mt-1">{selectedEmployeeForHistory.department}</p></div>
                      <div className="w-12 h-12 rounded-xl border-2 border-white dark:border-slate-700 shadow-xl overflow-hidden bg-slate-100"><img src={selectedEmployeeForHistory.photo_base64 || `https://picsum.photos/seed/${selectedEmployeeForHistory.id}/200/200`} className="w-full h-full object-cover" /></div>
                   </div>
                </div>
                <div className={`p-10 rounded-[3.5rem] border shadow-2xl ${isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100'} flex flex-col md:flex-row items-center justify-between gap-8 group`}>
                   <div className="flex items-center gap-8">
                      <div className="w-24 h-24 rounded-[2.5rem] border-4 border-white dark:border-slate-700 shadow-2xl overflow-hidden bg-slate-100 shrink-0 transition-transform group-hover:scale-110 duration-700"><img src={selectedEmployeeForHistory.photo_base64 || `https://picsum.photos/seed/${selectedEmployeeForHistory.id}/300/300`} className="w-full h-full object-cover" alt={selectedEmployeeForHistory.name} /></div>
                      <div><h3 className="text-3xl font-black tracking-tighter uppercase leading-none text-slate-900 dark:text-white">{selectedEmployeeForHistory.name}</h3><p className="text-blue-600 font-black text-[11px] uppercase tracking-[0.4em] mt-3">{selectedEmployeeForHistory.jobTitle}</p></div>
                   </div>
                   <button onClick={() => window.print()} className="px-10 py-5 bg-slate-900 text-white rounded-[2rem] font-black text-[11px] uppercase tracking-[0.2em] flex items-center gap-3 active:scale-95 shadow-2xl shadow-slate-950/20 hover:bg-black hover:-translate-y-1 transition-all"><Printer size={20}/> Cetak Portofolio Pegawai</button>
                </div>
                <div className={`rounded-[3.5rem] border overflow-hidden shadow-2xl ${isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
                   <div className="overflow-x-auto"><table className="w-full text-left text-[11px] min-w-[900px] border-collapse"><thead className={`sticky top-0 z-10 text-slate-400 uppercase tracking-widest font-black ${isDarkMode ? 'bg-slate-800' : 'bg-slate-50'}`}><tr><th className="p-8">Tanggal & Jam</th><th className="p-8">Sesi Kerja</th><th className="p-8">Klasifikasi</th><th className="p-8">Geotagging</th><th className="p-8 text-center">Validasi HR</th></tr></thead><tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {employeeHistoryLogs.map(log => (
                      <tr key={log.id} className="hover:bg-blue-50/20 dark:hover:bg-blue-900/10 transition-colors font-bold group">
                        <td className="p-8"><p className="text-slate-900 dark:text-white font-black tracking-tight">{log.date}</p><p className="text-[10px] text-slate-400 font-bold uppercase mt-1 tracking-tighter">{log.time} WIB</p></td>
                        <td className="p-8"><span className={`px-5 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest border shadow-sm ${log.type === 'MASUK' ? 'bg-emerald-50 text-emerald-600 border-emerald-100' : 'bg-blue-50 text-blue-600 border-blue-100'}`}>{log.type}</span></td>
                        <td className="p-8"><div className="flex items-center gap-3"><div className={`w-3 h-3 rounded-full shadow-lg ${log.status === 'TERLAMBAT' ? 'bg-rose-500 shadow-rose-500/20' : 'bg-emerald-500 shadow-emerald-500/20'}`}></div><span className="uppercase tracking-tight">{log.status.replace('_', ' ')}</span></div></td>
                        <td className="p-8"><p className="text-slate-500 flex items-center gap-2.5"><MapPin size={16} className="text-rose-500 shrink-0"/> {log.location}</p></td>
                        <td className="p-8 text-center"><span className={`px-5 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest border shadow-sm ${log.Status_Approval === 'APPROVED' ? 'bg-emerald-500 text-white border-emerald-600' : log.Status_Approval === 'REJECTED' ? 'bg-rose-500 text-white border-rose-600' : 'bg-amber-500 text-white border-amber-600'}`}>{log.Status_Approval || 'PENDING'}</span></td>
                      </tr>
                    ))}</tbody></table></div>
                </div>
              </div>
            )}
          </div>
        </main>
      </div>

      {/* MODAL: ACTION/DETAIL FOR VALIDATION */}
      {isActionModalOpen && selectedItem && (
        <div className="fixed inset-0 z-[1000] bg-slate-950/90 backdrop-blur-2xl flex items-center justify-center p-6 animate-in fade-in duration-500"><div className="bg-white dark:bg-slate-900 w-full max-w-2xl rounded-[4rem] p-10 lg:p-16 shadow-[0_30px_100px_rgba(0,0,0,0.5)] relative animate-in zoom-in-95 duration-500 overflow-y-auto max-h-[95vh] no-scrollbar">
           <button onClick={() => setIsActionModalOpen(false)} className="absolute top-10 right-10 p-5 bg-slate-50 dark:bg-slate-800 rounded-3xl active:scale-90 transition-all hover:bg-rose-50 hover:text-rose-600 shadow-sm"><X size={28}/></button>
           <div className="flex items-center gap-8 mb-14">
              <div className="w-24 h-24 bg-blue-600 rounded-[2.5rem] flex items-center justify-center text-white shadow-2xl shadow-blue-500/30 shrink-0 transition-transform hover:scale-110 duration-700"><ShieldCheck size={48}/></div>
              <div><h3 className="text-4xl font-black tracking-tighter uppercase leading-none text-slate-900 dark:text-white">Verifikasi Data</h3><p className="text-[11px] font-black text-slate-400 uppercase tracking-[0.3em] mt-3 italic">ID Dokumen: {selectedItem.id}</p></div>
           </div>
           <div className="space-y-12">
              <div className="grid grid-cols-2 gap-8">
                 <div className="space-y-3"><p className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-4">Subjek Data</p><div className="p-7 bg-slate-50 dark:bg-slate-800 rounded-[2.2rem] font-black uppercase text-sm tracking-tight border border-slate-100 dark:border-slate-800 shadow-inner">{selectedItem.userName}</div></div>
                 <div className="space-y-3"><p className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-4">Tanggal Pencatatan</p><div className="p-7 bg-slate-50 dark:bg-slate-800 rounded-[2.2rem] font-black uppercase text-sm tracking-tight border border-slate-100 dark:border-slate-800 shadow-inner">{selectedItem.date}</div></div>
              </div>
              <div className="space-y-5">
                 <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-4">Bukti Lampiran / Visual Lapangan</p>
                 <div className="aspect-video rounded-[3.5rem] bg-slate-100 dark:bg-slate-800 overflow-hidden relative shadow-2xl group border-8 border-white dark:border-slate-800"><img src={selectedItem.photo || selectedItem.attachmentData || `https://picsum.photos/seed/${selectedItem.id}/600/300`} className="w-full h-full object-cover transition-transform duration-1000 group-hover:scale-110" /><button onClick={() => window.open(selectedItem.photo || selectedItem.attachmentData, '_blank')} className="absolute inset-0 bg-slate-950/40 backdrop-blur-md flex flex-col items-center justify-center text-white opacity-0 group-hover:opacity-100 transition-all duration-500 font-black text-xs uppercase tracking-[0.4em]"><ImageIcon size={48} className="mb-4 animate-bounce"/><br/>Buka Gambar Asli</button></div>
              </div>
              <div className="space-y-5"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-4">Catatan Verifikasi Administrator</label><textarea value={adminNote} onChange={(e) => setAdminNote(e.target.value)} placeholder="Berikan alasan atau instruksi lanjutan jika menolak berkas..." className="w-full p-10 bg-slate-50 dark:bg-slate-800 border-2 border-transparent focus:border-blue-600/20 rounded-[3rem] text-sm font-bold outline-none shadow-inner resize-none transition-all" rows={3}/></div>
              <div className="flex gap-6 pt-4"><button onClick={() => handleValidation(selectedItem, selectedItem._type, LeaveStatus.REJECTED)} className="flex-1 py-7 bg-rose-500 text-white rounded-[2.5rem] font-black text-[12px] uppercase tracking-[0.3em] shadow-2xl shadow-rose-500/20 hover:bg-rose-600 transition-all active:scale-95">Tolak Berkas</button><button onClick={() => handleValidation(selectedItem, selectedItem._type, LeaveStatus.APPROVED)} className="flex-1 py-7 bg-emerald-500 text-white rounded-[2.5rem] font-black text-[12px] uppercase tracking-[0.3em] shadow-2xl shadow-emerald-500/20 hover:bg-emerald-600 transition-all active:scale-95 flex items-center justify-center gap-4"><CheckCircle2 size={24}/> Setujui & Simpan</button></div>
           </div>
        </div></div>
      )}

      {/* MODAL: ADD/EDIT EMPLOYEE */}
      {isEmployeeModalOpen && (
        <div className="fixed inset-0 z-[1000] bg-slate-950/80 backdrop-blur-2xl flex items-center justify-center p-6 animate-in fade-in duration-500"><div className="bg-white dark:bg-slate-900 w-full max-w-xl rounded-[4rem] p-12 lg:p-16 shadow-2xl relative animate-in zoom-in-95 duration-500 overflow-y-auto max-h-[95vh] no-scrollbar">
           <button onClick={() => setIsEmployeeModalOpen(false)} className="absolute top-10 right-10 p-5 bg-slate-50 dark:bg-slate-800 rounded-3xl active:scale-90 transition-all hover:bg-rose-50 hover:text-rose-600 shadow-sm"><X size={28}/></button>
           <h3 className="text-3xl font-black tracking-tighter uppercase mb-12 text-slate-900 dark:text-white">{editingEmployee ? 'Pembaruan Data Karyawan' : 'Registrasi Pegawai Baru'}</h3>
           <div className="space-y-8">
              <div className="space-y-3"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-4">Nama Lengkap & Gelar Akademik</label><input type="text" value={employeeForm.name} onChange={(e) => setEmployeeForm({...employeeForm, name: e.target.value})} className={`w-full p-5 rounded-2xl border text-sm font-bold outline-none transition-all shadow-inner ${isDarkMode ? 'bg-slate-950 border-slate-800 focus:border-blue-600' : 'bg-slate-50 border-slate-100 focus:bg-white focus:border-blue-600'}`} placeholder="Masukkan nama..." /></div>
              <div className="space-y-3"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-4">Unit Penempatan Kerja</label><select value={employeeForm.department} onChange={(e) => setEmployeeForm({...employeeForm, department: e.target.value})} className={`w-full p-5 rounded-2xl border text-sm font-bold outline-none shadow-inner transition-all ${isDarkMode ? 'bg-slate-950 border-slate-800 focus:border-blue-600' : 'bg-slate-50 border-slate-100 focus:bg-white focus:border-blue-600'}`}>{JOB_TITLES.map(j => <option key={j} value={j}>{j}</option>)}</select></div>
              <div className="grid grid-cols-2 gap-8">
                 <div className="space-y-3"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-4">NIP / Username</label><input type="text" value={employeeForm.username} onChange={(e) => setEmployeeForm({...employeeForm, username: e.target.value})} disabled={!!editingEmployee} className={`w-full p-5 rounded-2xl border text-sm font-bold outline-none shadow-inner disabled:opacity-50 ${isDarkMode ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-100'}`} /></div>
                 <div className="space-y-3"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-4">Kata Sandi Baru</label><input type="password" value={employeeForm.password} onChange={(e) => setEmployeeForm({...employeeForm, password: e.target.value})} className={`w-full p-5 rounded-2xl border text-sm font-bold outline-none shadow-inner transition-all ${isDarkMode ? 'bg-slate-950 border-slate-800 focus:border-blue-600' : 'bg-slate-50 border-slate-100 focus:bg-white focus:border-blue-600'}`} placeholder={editingEmployee ? "Biarkan kosong..." : "Default: ypib123"} /></div>
              </div>
              <div className="space-y-3"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-4">Alamat Email Akademik</label><input type="email" value={employeeForm.email} onChange={(e) => setEmployeeForm({...employeeForm, email: e.target.value})} className={`w-full p-5 rounded-2xl border text-sm font-bold outline-none shadow-inner transition-all ${isDarkMode ? 'bg-slate-950 border-slate-800 focus:border-blue-600' : 'bg-slate-50 border-slate-100 focus:bg-white focus:border-blue-600'}`} placeholder="email@ypib.ac.id" /></div>
              <div className="pt-8"><button onClick={handleSaveEmployee} className="w-full py-7 bg-blue-600 text-white rounded-[2.5rem] font-black text-[12px] uppercase tracking-[0.3em] shadow-2xl shadow-blue-600/30 hover:bg-blue-700 hover:-translate-y-1 transition-all active:scale-95">{editingEmployee ? 'Simpan Seluruh Perubahan' : 'Finalisasi Registrasi Akun'}</button></div>
           </div>
        </div></div>
      )}

      {/* MODAL: POST ANNOUNCEMENT */}
      {isAnnounceModalOpen && (
        <div className="fixed inset-0 z-[1000] bg-slate-950/80 backdrop-blur-2xl flex items-center justify-center p-6 animate-in fade-in duration-500"><div className="bg-white dark:bg-slate-900 w-full max-w-xl rounded-[4rem] p-12 lg:p-16 shadow-2xl relative animate-in zoom-in-95 duration-500">
           <button onClick={() => setIsAnnounceModalOpen(false)} className="absolute top-10 right-10 p-5 bg-slate-50 dark:bg-slate-800 rounded-3xl active:scale-90 transition-all hover:bg-rose-50 hover:text-rose-600 shadow-sm"><X size={28}/></button>
           <h3 className="text-3xl font-black tracking-tighter uppercase mb-12 flex items-center gap-5 text-slate-900 dark:text-white"><Megaphone size={36} className="text-blue-600 animate-soft-float"/> Terbitkan Warta Kampus</h3>
           <div className="space-y-8">
              <div className="space-y-3"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-4">Judul Publikasi</label><input type="text" value={newAnn.title} onChange={(e) => setNewAnn({...newAnn, title: e.target.value})} className={`w-full p-5 rounded-2xl border text-sm font-bold outline-none transition-all shadow-inner ${isDarkMode ? 'bg-slate-950 border-slate-800 focus:border-blue-600' : 'bg-slate-50 border-slate-100 focus:bg-white focus:border-blue-600'}`} placeholder="Judul pengumuman..." /></div>
              <div className="space-y-3"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-4">Level Urgensi</label><select value={newAnn.category} onChange={(e) => setNewAnn({...newAnn, category: e.target.value as any})} className={`w-full p-5 rounded-2xl border text-sm font-bold outline-none shadow-inner transition-all ${isDarkMode ? 'bg-slate-950 border-slate-800 focus:border-blue-600' : 'bg-slate-50 border-slate-100 focus:bg-white focus:border-blue-600'}`}><option value="INFORMASI">INFORMASI (HIJAU)</option><option value="PENTING">PENTING (MERAH)</option><option value="AKADEMIK">AKADEMIK (BIRU)</option></select></div>
              <div className="space-y-3"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-4">Naskah Pengumuman</label><textarea value={newAnn.content} onChange={(e) => setNewAnn({...newAnn, content: e.target.value})} className={`w-full p-10 rounded-[3rem] border text-sm font-bold outline-none resize-none shadow-inner transition-all ${isDarkMode ? 'bg-slate-950 border-slate-800 focus:border-blue-600' : 'bg-slate-50 border-slate-100 focus:bg-white focus:border-blue-600'}`} rows={6} placeholder="Tuliskan isi detail warta..." /></div>
              <div className="pt-8"><button onClick={handleAddAnnouncement} className="w-full py-7 bg-blue-600 text-white rounded-[2.5rem] font-black text-[12px] uppercase tracking-[0.3em] shadow-2xl shadow-blue-600/30 hover:bg-blue-700 hover:-translate-y-1 transition-all active:scale-95 flex items-center justify-center gap-5"><Send size={24}/> Publikasikan Warta Sekarang</button></div>
           </div>
        </div></div>
      )}

      {/* TOAST SYSTEM */}
      {toast && (
        <div className={`fixed bottom-10 right-10 z-[2000] p-7 rounded-[2.5rem] border-4 shadow-[0_30px_60px_rgba(0,0,0,0.3)] flex items-center gap-8 animate-in slide-in-from-bottom-10 duration-500 ${toast.type === 'error' ? 'bg-rose-50 border-rose-200 text-rose-700' : toast.type === 'success' ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : 'bg-blue-50 border-blue-200 text-blue-700'}`}>
          <div className="w-14 h-14 rounded-[1.2rem] bg-white shadow-2xl flex items-center justify-center shrink-0 transition-transform hover:rotate-12">{toast.type === 'error' ? <AlertTriangle size={28}/> : toast.type === 'success' ? <BadgeCheck size={28}/> : <Info size={28}/>}</div>
          <div><p className="text-[10px] font-black uppercase tracking-[0.3em] opacity-50 mb-1">{toast.type.toUpperCase()}</p><p className="text-[15px] font-black uppercase tracking-tighter leading-none">{toast.message}</p></div>
          <button onClick={() => setToast(null)} className="ml-6 opacity-30 hover:opacity-100 transition-opacity"><X size={24}/></button>
        </div>
      )}
    </div>
  );
};

const StatCard = ({ label, value, color, icon }: any) => {
  const colorMap: Record<string, string> = { blue: 'bg-blue-50 border-blue-100 text-blue-900 dark:bg-blue-900/20 dark:border-blue-800 dark:text-blue-400', emerald: 'bg-emerald-50 border-emerald-100 text-emerald-900 dark:bg-emerald-900/20 dark:border-emerald-800 dark:text-emerald-400', rose: 'bg-rose-50 border-rose-100 text-rose-900 dark:bg-rose-900/20 dark:border-rose-800 dark:text-rose-400', amber: 'bg-amber-50 border-amber-100 text-amber-900 dark:bg-amber-900/20 dark:border-amber-800 dark:text-amber-400' };
  return (<div className={`p-10 rounded-[3.5rem] border transition-all hover:-translate-y-2 group shadow-sm flex flex-col justify-between ${colorMap[color] || 'bg-slate-50 border-slate-100 text-slate-900'}`}><div className="flex justify-between items-start mb-12"><div className={`p-4.5 rounded-2xl shadow-xl transition-all group-hover:scale-110 group-hover:rotate-6 bg-white dark:bg-slate-950 border dark:border-slate-800`}>{icon}</div><div className="text-5xl font-black tracking-tighter tabular-nums leading-none">{value}</div></div><div className="text-[11px] font-black uppercase tracking-[0.25em] opacity-50">{label}</div></div>);
};

const ChartBox = ({ title, children, icon }: any) => {
  const isDark = localStorage.getItem('ypib_admin_dark_mode') === 'true';
  return (
    <div className={`p-12 rounded-[4rem] border shadow-2xl relative overflow-hidden transition-all hover:shadow-blue-500/5 ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100'}`}>
       <div className="flex items-center gap-5 mb-12"><div className="p-4 bg-blue-600 rounded-2xl text-white shadow-2xl shadow-blue-500/20 transition-transform hover:scale-110">{icon}</div><h4 className="text-[11px] font-black uppercase tracking-[0.3em] text-slate-400">{title}</h4></div>
       {children}
    </div>
  );
};

export default AdminPanel;
