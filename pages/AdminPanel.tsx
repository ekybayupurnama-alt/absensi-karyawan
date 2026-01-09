import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { 
  Users, ShieldCheck, Megaphone, X,
  AlertTriangle, FileText, 
  Calendar, BadgeCheck, Search,
  Shield, BellRing, ClipboardCheck,
  ChevronRight, Printer, Filter,
  AlertCircle, LayoutDashboard, Fingerprint,
  Gavel, Info, Plus, Trash2,
  Trophy, Scale, MessageSquareText,
  UserPlus2, FileSpreadsheet, Trash,
  Clock, Download, CheckCircle2,
  MapPin, UserCheck, FileDown,
  ChevronDown, Check, XCircle,
  ExternalLink, User as UserIcon, RefreshCw,
  Moon, Sun, Edit2, Send, Mail, Phone,
  RotateCcw, Paperclip, BarChart3,
  TrendingUp, Settings,
  Activity,
  LineChart as LineChartIcon,
  Map as MapIcon,
  LayoutGrid, LogOut, PlusCircle
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend, Cell, ComposedChart, Line } from 'recharts';
import { User, UserRole, LeaveStatus, LeaveRequestData, Announcement, AttendanceRecord, PerformanceRecord, PerformanceRecordType, AttendanceStatus } from '../types';
import { syncToCloud } from '../services/sheetService';

type AdminTab = 'summary' | 'pending' | 'pegawai' | 'rekap' | 'announcement' | 'apresiasi' | 'teguran';

const ADMIN_TABS: { id: AdminTab, label: string, icon: React.ReactNode }[] = [
  { id: 'summary', label: 'Beranda', icon: <LayoutDashboard size={16}/> },
  { id: 'pending', label: 'Berkas', icon: <BellRing size={16}/> },
  { id: 'pegawai', label: 'Pegawai', icon: <Users size={16}/> },
  { id: 'rekap', label: 'Rekap', icon: <FileSpreadsheet size={16}/> },
  { id: 'announcement', label: 'Warta', icon: <Megaphone size={16}/> },
  { id: 'apresiasi', label: 'Apresiasi', icon: <Trophy size={16}/> },
  { id: 'teguran', label: 'Teguran', icon: <Scale size={16}/> },
];

const JOB_TITLES = ['Kepegawaian', 'Akademik', 'IT', 'Kemahasiswaan', 'Keuangan', 'Kesekretariatan', 'Perpustakaan', 'PMB', 'Pelaporan', 'Keamanan', 'Office Boy', 'Dosen', 'Dosen Struktural', 'Apotek' ];
const VIOLATION_TYPES = ['Kedisiplinan (Absensi)', 'Etika & Perilaku', 'Kinerja (Job Desk)', 'Integritas & Kepatuhan', 'Penyalahgunaan Fasilitas', 'Lainnya'];
const DISCIPLINARY_ACTIONS = ['Teguran Lisan', 'Surat Peringatan 1 (SP1)', 'Surat Peringatan 2 (SP2)', 'Surat Peringatan 3 (SP3)', 'Pembinaan Khusus', 'Skorsing', 'Pemutusan Hubungan Kerja'];
const APPRECIATION_CATEGORIES = ['Kinerja Melampaui Target', 'Inovasi & Kreativitas', 'Kehadiran Sempurna', 'Loyalitas & Dedikasi', 'Kolaborasi Tim Terbaik', 'Lainnya'];
const ANN_CATEGORIES: ('PENTING' | 'AKADEMIK' | 'INFORMASI')[] = ['PENTING', 'AKADEMIK', 'INFORMASI'];

const AdminPanel: React.FC = () => {
  const [activeTab, setActiveTab] = useState<AdminTab>('summary');
  const [pendingView, setPendingView] = useState<'attendance' | 'leave'>('attendance');
  const [searchQuery, setSearchQuery] = useState('');
  const [empDeptFilter, setEmpDeptFilter] = useState(''); 
  const [toast, setToast] = useState<{ message: string, type: 'success' | 'error' | 'info' } | null>(null);
  
  const today = new Date().toISOString().split('T')[0];
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => localStorage.getItem('ypib_admin_dark_mode') === 'true');
  
  const [allEmployees, setAllEmployees] = useState<User[]>([]);
  const [attendanceLogs, setAttendanceLogs] = useState<AttendanceRecord[]>([]);
  const [leaveRequests, setLeaveRequests] = useState<LeaveRequestData[]>([]);
  const [performanceRecords, setPerformanceRecords] = useState<PerformanceRecord[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);

  const [rekapFilter, setRekapFilter] = useState({
    name: '',
    startDate: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0],
    endDate: today,
    dept: '',
    status: ''
  });

  const resetFilter = () => {
    setRekapFilter({ 
      name: '', 
      startDate: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0], 
      endDate: today, 
      dept: '', 
      status: '' 
    });
    setSearchQuery('');
    setEmpDeptFilter('');
  };

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isAnnModalOpen, setIsAnnModalOpen] = useState(false);
  const [isTeguranModalOpen, setIsTeguranModalOpen] = useState(false);
  const [isApresiasiModalOpen, setIsApresiasiModalOpen] = useState(false);
  const [isRekapPrintModalOpen, setIsRekapPrintModalOpen] = useState(false);
  const [isPerfDetailOpen, setIsPerfDetailOpen] = useState(false);
  const [isPendingDetailOpen, setIsPendingDetailOpen] = useState(false);
  const [isManualLogModalOpen, setIsManualLogModalOpen] = useState(false);
  
  const [selectedPerfRecord, setSelectedPerfRecord] = useState<PerformanceRecord | null>(null);
  const [selectedRekapUser, setSelectedRekapUser] = useState<any>(null);
  const [editingEmployee, setEditingEmployee] = useState<User | null>(null);
  const [selectedPendingItem, setSelectedPendingItem] = useState<{ item: AttendanceRecord | LeaveRequestData, type: 'attendance' | 'leave' } | null>(null);
  const [selectedManualLogUser, setSelectedManualLogUser] = useState<User | null>(null);

  const [newEmpData, setNewEmpData] = useState({ name: '', username: '', password: '', department: JOB_TITLES[0] });
  const [newAnn, setNewAnn] = useState({ title: '', content: '', category: 'INFORMASI' as any });
  const [newTeguran, setNewTeguran] = useState({ userId: '', category: VIOLATION_TYPES[0], reason: '', action: DISCIPLINARY_ACTIONS[0], date: today, issuedBy: 'Admin HRD FF-YPIB' });
  const [newApresiasi, setNewApresiasi] = useState({ userId: '', category: APPRECIATION_CATEGORIES[0], reason: '', reward: 'Sertifikat', date: today, issuedBy: 'Dekanat' });
  const [manualLogData, setManualLogData] = useState({ date: today, checkIn: '', checkOut: '', notes: '' });

  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'info') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const loadData = useCallback(() => {
    const getSafeArray = (key: string): any[] => { 
      try { 
        const d = localStorage.getItem(key); 
        const parsed = d ? JSON.parse(d) : [];
        return Array.isArray(parsed) ? parsed : [];
      } catch (e) { return []; } 
    };
    const users = getSafeArray('registered_users');
    setAllEmployees(Array.isArray(users) ? users.map((u: any) => u.data).filter(Boolean) : []);
    setAttendanceLogs(getSafeArray('ypib_admin_attendance_logs'));
    setLeaveRequests(getSafeArray('ypib_all_leave_requests'));
    setPerformanceRecords(getSafeArray('ypib_performance_records'));
    setAnnouncements(getSafeArray('ypib_announcements'));
  }, []);

  useEffect(() => { 
    loadData();
    localStorage.setItem('ypib_admin_dark_mode', isDarkMode.toString());
    const interval = setInterval(loadData, 5000);
    return () => clearInterval(interval);
  }, [isDarkMode, loadData]);

  const toggleDarkMode = () => setIsDarkMode(!isDarkMode);

  const { stats, weeklyChartData, monthlyPerformanceData } = useMemo(() => {
    const pendingAtt = attendanceLogs.filter(l => l.Status_Approval === 'PENDING').length;
    const pendingLeave = leaveRequests.filter(r => r.status === 'PENDING').length;
    const todayPres = attendanceLogs.filter(l => l.date === today && l.type === 'MASUK').length;
    
    const weekData: { [key: string]: { hadir: number, terlambat: number } } = {};
    const days = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
    for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const dayName = days[d.getDay()];
        weekData[dayName] = { hadir: 0, terlambat: 0 };
    }
    attendanceLogs.filter(l => new Date(l.date) > new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)).forEach(log => {
        const dayName = days[new Date(log.date).getDay()];
        if (weekData[dayName]) {
            if (log.status === 'HADIR') weekData[dayName].hadir++;
            if (log.status === 'TERLAMBAT') weekData[dayName].terlambat++;
        }
    });

    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    const deptPerformance: { [dept: string]: { totalAttendance: number, violations: number, empCount: number } } = {};
    JOB_TITLES.forEach(dept => {
      deptPerformance[dept] = { totalAttendance: 0, violations: 0, empCount: allEmployees.filter(e => e.department === dept).length };
    });

    attendanceLogs.filter(l => new Date(l.date) >= thirtyDaysAgo && l.type === 'MASUK').forEach(log => {
      const emp = allEmployees.find(e => e.id === log.userId);
      if (emp && deptPerformance[emp.department]) {
        deptPerformance[emp.department].totalAttendance++;
      }
    });

    performanceRecords.filter(r => new Date(r.date) >= thirtyDaysAgo && r.type === PerformanceRecordType.TEGURAN).forEach(rec => {
      const emp = allEmployees.find(e => e.id === rec.userId);
      if (emp && deptPerformance[emp.department]) {
        deptPerformance[emp.department].violations++;
      }
    });

    const monthlyData = Object.keys(deptPerformance)
      .map(dept => {
        const d = deptPerformance[dept];
        const avgAttendance = d.empCount > 0 ? Math.min(100, Math.round((d.totalAttendance / (d.empCount * 22)) * 100)) : 0;
        return { name: dept, attendanceRate: avgAttendance, violations: d.violations };
      })
      .filter(d => d.attendanceRate > 0 || d.violations > 0)
      .slice(0, 6); 

    return {
      stats: {
        total: allEmployees.length,
        pending: pendingAtt + pendingLeave,
        todayPresence: todayPres,
        totalTeguran: performanceRecords.filter(r => r.type === PerformanceRecordType.TEGURAN).length,
        totalApresiasi: performanceRecords.filter(r => r.type === PerformanceRecordType.APRESIASI).length,
        pendingAtt, pendingLeave
      },
      weeklyChartData: Object.keys(weekData).map(name => ({ name, ...weekData[name] })),
      monthlyPerformanceData: monthlyData
    };
  }, [allEmployees, attendanceLogs, leaveRequests, performanceRecords, today]);

  const handleOpenPendingDetail = (item: AttendanceRecord | LeaveRequestData, type: 'attendance' | 'leave') => {
    setSelectedPendingItem({ item, type });
    setIsPendingDetailOpen(true);
  };
  
  const handleDeleteEmployee = async (id: string) => {
    if (!window.confirm("Anda yakin ingin menghapus data pegawai ini secara permanen?")) return;
    try {
        const users = JSON.parse(localStorage.getItem('registered_users') || '[]');
        const updated = users.filter((u: any) => u.data.id !== id);
        localStorage.setItem('registered_users', JSON.stringify(updated));
        loadData();
        showToast("Pegawai berhasil dihapus.", "success");
    } catch(e) { showToast("Gagal menghapus data.", "error"); }
  };

  const handleUpdateEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEmployee) return;
    try {
      const users = JSON.parse(localStorage.getItem('registered_users') || '[]');
      const updatedUsers = users.map((u: any) => {
        if (u.data && u.data.id === editingEmployee.id) {
          return { ...u, data: editingEmployee };
        }
        return u;
      });
      localStorage.setItem('registered_users', JSON.stringify(updatedUsers));
  
      const getSafeArray = (key: string): any[] => {
        try {
          const d = localStorage.getItem(key);
          const parsed = d ? JSON.parse(d) : [];
          return Array.isArray(parsed) ? parsed : [];
        } catch (e) { return []; }
      };
  
      const cascadeUpdate = (key: string, updatedName: string) => {
        let records = getSafeArray(key);
        records = records.map(rec => {
          if (rec.userId === editingEmployee.id) {
            return { ...rec, userName: updatedName };
          }
          return rec;
        });
        localStorage.setItem(key, JSON.stringify(records));
      };
  
      cascadeUpdate('ypib_admin_attendance_logs', editingEmployee.name);
      cascadeUpdate('ypib_all_leave_requests', editingEmployee.name);
      cascadeUpdate('ypib_performance_records', editingEmployee.name);
  
      loadData();
      setIsEditModalOpen(false);
      setEditingEmployee(null);
      showToast("Data pegawai & riwayat terkait berhasil diperbarui.", "success");
    } catch (e) {
      showToast("Gagal memperbarui data.", "error");
    }
  };

  const handleAddEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEmpData.name || !newEmpData.username || !newEmpData.password) {
        showToast("Mohon lengkapi semua field.", "error");
        return;
    }
    try {
        const newNip = 'YPIB-' + Math.floor(10000 + Math.random() * 90000);
        const userData: User = { id: newNip, name: newEmpData.name, role: UserRole.EMPLOYEE, department: newEmpData.department, jobTitle: newEmpData.department };
        const newUser = { username: newEmpData.username.toLowerCase(), password: newEmpData.password, data: userData };
        const current = JSON.parse(localStorage.getItem('registered_users') || '[]');
        localStorage.setItem('registered_users', JSON.stringify([...current, newUser]));
        await syncToCloud('USER_REGISTRATION', userData);
        loadData();
        setIsAddModalOpen(false);
        setNewEmpData({ name: '', username: '', password: '', department: JOB_TITLES[0] });
        showToast("Pegawai baru berhasil ditambahkan.", "success");
    } catch(e) { showToast("Gagal menambahkan pegawai.", "error"); }
  };

  const handleAddAnnouncement = async () => {
    if (!newAnn.title || !newAnn.content) { showToast("Judul dan isi warta tidak boleh kosong.", "error"); return; }
    const ann: Announcement = { id: `ANN-${Date.now()}`, date: today, author: 'Admin Kepegawaian', ...newAnn };
    const all = JSON.parse(localStorage.getItem('ypib_announcements') || '[]');
    localStorage.setItem('ypib_announcements', JSON.stringify([ann, ...all]));
    await syncToCloud('ANNOUNCEMENT', ann);
    loadData();
    setIsAnnModalOpen(false);
    showToast("Warta berhasil diterbitkan.", "success");
  };

  const handleDeleteAnnouncement = async (id: string) => {
    if (!window.confirm("Hapus warta ini?")) return;
    try {
      const all = JSON.parse(localStorage.getItem('ypib_announcements') || '[]');
      const updated = all.filter((a: any) => a.id !== id);
      localStorage.setItem('ypib_announcements', JSON.stringify(updated));
      loadData();
      showToast("Warta berhasil dihapus.", "info");
    } catch (e) { showToast("Gagal menghapus warta.", "error"); }
  };

  const handleAddPerformanceRecord = async (type: PerformanceRecordType, data: typeof newApresiasi | typeof newTeguran) => {
    const { userId, ...rest } = data;
    if (!userId) { showToast("Pilih pegawai terlebih dahulu.", "error"); return; }
    const targetUser = allEmployees.find(e => e.id === userId);
    if (!targetUser) { showToast("Pegawai tidak ditemukan.", "error"); return; }
    const newRecord: PerformanceRecord = { id: `${type.substring(0,3)}-${Date.now()}`, userId, userName: targetUser.name, type, ...rest };
    const currentRecords = JSON.parse(localStorage.getItem('ypib_performance_records') || '[]');
    localStorage.setItem('ypib_performance_records', JSON.stringify([newRecord, ...currentRecords]));
    await syncToCloud('SEND_NOTIFICATION', newRecord);
    loadData();
    showToast(`${type} berhasil ditambahkan.`, 'success');
    setIsApresiasiModalOpen(false);
    setIsTeguranModalOpen(false);
  };

  const handleAttendanceAction = async (logId: string, status: LeaveStatus) => {
    const updated = attendanceLogs.map(l => l.id === logId ? { ...l, Status_Approval: status, Waktu_Approval: new Date().toISOString() } : l);
    localStorage.setItem('ypib_admin_attendance_logs', JSON.stringify(updated));
    loadData();
    setIsPendingDetailOpen(false);
    showToast(`Presensi ${status === LeaveStatus.APPROVED ? 'Disetujui' : 'Ditolak'}`, status === LeaveStatus.APPROVED ? 'success' : 'info');
  };

  const handleLeaveAction = async (reqId: string, status: LeaveStatus) => {
    const updated = leaveRequests.map(r => r.id === reqId ? { ...r, status, Waktu_Approval: new Date().toISOString() } : r);
    localStorage.setItem('ypib_all_leave_requests', JSON.stringify(updated));
    loadData();
    setIsPendingDetailOpen(false);
    showToast(`Pengajuan ${status === LeaveStatus.APPROVED ? 'Disetujui' : 'Ditolak'}`, status === LeaveStatus.APPROVED ? 'success' : 'info');
  };
  
  const employeeRekapData = useMemo(() => {
    return allEmployees.map(emp => {
      const myLogs = attendanceLogs.filter(l => l.userId === emp.id && l.date >= rekapFilter.startDate && l.date <= rekapFilter.endDate);
      const counts = { hadir: myLogs.filter(l => l.type === 'MASUK' && l.status === 'HADIR').length, terlambat: myLogs.filter(l => l.type === 'MASUK' && l.status === 'TERLAMBAT').length, lembur: myLogs.filter(l => l.type === 'PULANG' && (l.status === 'LEMBUR' || l.status === 'DINAS_MALAM')).length, dinasLuar: myLogs.filter(l => l.status === 'DINAS_LUAR').length, izin: myLogs.filter(l => l.status === 'IZIN').length, sakit: myLogs.filter(l => l.status === 'SAKIT').length };
      return { ...emp, summary: counts, logs: myLogs.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()) };
    }).filter(item => {
      if (rekapFilter.name && !item.name.toLowerCase().includes(rekapFilter.name.toLowerCase())) return false;
      if (rekapFilter.dept && item.department !== rekapFilter.dept) return false;
      if (rekapFilter.status) {
        const s = rekapFilter.status.toLowerCase() as keyof typeof item.summary;
        if (item.summary[s] === 0) return false;
      }
      return true;
    });
  }, [allEmployees, attendanceLogs, rekapFilter]);
  
  const handleDownloadCSV = () => {
    const headers = ['Nama Pegawai', 'NIP', 'Unit Kerja', 'Tanggal', 'Jam Masuk', 'Jam Pulang', 'Status Kehadiran', 'Lokasi'];
    const rows: string[][] = [];
    employeeRekapData.forEach(emp => {
      const dailyGroup: { [date: string]: { checkIn?: string, checkOut?: string, status?: string, location?: string } } = {};
      emp.logs.forEach(log => {
        if (!dailyGroup[log.date]) dailyGroup[log.date] = {};
        if (log.type === 'MASUK') { dailyGroup[log.date].checkIn = log.time; dailyGroup[log.date].status = log.status; dailyGroup[log.date].location = log.location; } else { dailyGroup[log.date].checkOut = log.time; if (!dailyGroup[log.date].status) dailyGroup[log.date].status = log.status; if (!dailyGroup[log.date].location) dailyGroup[log.date].location = log.location; }
      });
      Object.entries(dailyGroup).forEach(([date, data]) => { rows.push([`"${emp.name}"`, `"${emp.id}"`, `"${emp.department}"`, date, data.checkIn || '-', data.checkOut || '-', data.status || '-', `"${data.location || '-'}"`]); });
    });
    if (rows.length === 0) { showToast("Tidak ada data log untuk diunduh.", "error"); return; }
    const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url); link.setAttribute('download', `Rekap_Kehadiran_YPIB_${rekapFilter.startDate}_sd_${rekapFilter.endDate}.csv`);
    document.body.appendChild(link); link.click(); document.body.removeChild(link);
    showToast("File CSV berhasil diunduh.", "success");
  };

  const handleManualLogSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedManualLogUser || !manualLogData.date || (!manualLogData.checkIn && !manualLogData.checkOut) || !manualLogData.notes.trim()) {
      showToast("Harap lengkapi tanggal, minimal satu jam, dan alasan.", "error");
      return;
    }
  
    const logsToAdd: AttendanceRecord[] = [];
    const baseLog = {
      userId: selectedManualLogUser.id,
      userName: selectedManualLogUser.name,
      date: manualLogData.date,
      location: `ADMIN_MANUAL_ENTRY`,
      photo: '',
      notes: `[ADMIN] ${manualLogData.notes}`,
      Status_Approval: LeaveStatus.APPROVED,
      Waktu_Approval: new Date().toISOString()
    };
  
    if (manualLogData.checkIn) {
      const checkInLog: AttendanceRecord = { ...baseLog, id: `ATT-MANUAL-${Date.now()}-IN`, time: manualLogData.checkIn, type: 'MASUK', status: 'HADIR' };
      logsToAdd.push(checkInLog);
    }
    if (manualLogData.checkOut) {
      const checkOutLog: AttendanceRecord = { ...baseLog, id: `ATT-MANUAL-${Date.now()}-OUT`, time: manualLogData.checkOut, type: 'PULANG', status: 'TEPAT_WAKTU' };
      logsToAdd.push(checkOutLog);
    }
  
    try {
      const currentLogs = JSON.parse(localStorage.getItem('ypib_admin_attendance_logs') || '[]');
      const updatedLogs = [...logsToAdd, ...currentLogs];
      localStorage.setItem('ypib_admin_attendance_logs', JSON.stringify(updatedLogs));
      for (const log of logsToAdd) { await syncToCloud('ATTENDANCE', log); }
      loadData();
      setIsManualLogModalOpen(false);
      showToast(`Log manual untuk ${selectedManualLogUser.name} berhasil disimpan.`, "success");
    } catch (err) {
      console.error("Gagal menyimpan log manual:", err);
      showToast("Terjadi kesalahan saat menyimpan log.", "error");
    }
  };

  const cardClass = isDarkMode ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900';
  const themeClass = isDarkMode ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900';
  const inputClass = isDarkMode ? 'bg-slate-800 border-slate-700 text-slate-100 focus:ring-blue-500/30' : 'bg-white border-slate-200 text-slate-900 focus:ring-blue-600/20';
  const secondaryText = isDarkMode ? 'text-slate-400' : 'text-slate-600';

  const renderPerformanceTab = (type: 'apresiasi' | 'teguran') => {
    const isApresiasi = type === 'apresiasi';
    const title = isApresiasi ? 'Apresiasi Kinerja' : 'Teguran & Pembinaan';
    const records = performanceRecords.filter(r => r.type === (isApresiasi ? PerformanceRecordType.APRESIASI : PerformanceRecordType.TEGURAN));
    const openModal = () => isApresiasi ? setIsApresiasiModalOpen(true) : setIsTeguranModalOpen(true);
    return (
      <div className={`tab-content-item active space-y-8 animate-in fade-in slide-in-from-bottom-6 duration-500`}>
         <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 px-1">
            <div><h3 className="text-2xl lg:text-3xl font-black tracking-tighter">{title}</h3><p className={`text-xs font-medium italic mt-1 ${secondaryText}`}>Manajemen catatan kinerja pegawai FF-YPIB</p></div>
            <button onClick={openModal} className={`action-button text-white px-8 py-4 rounded-2xl font-black text-[11px] uppercase tracking-widest flex items-center gap-2 shadow-xl hover:-translate-y-1 transition-all ${isApresiasi ? 'bg-emerald-600 shadow-emerald-200' : 'bg-rose-600 shadow-rose-200'}`}><Plus size={20}/> {isApresiasi ? 'Beri Apresiasi' : 'Beri Teguran'}</button>
         </div>
         <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
           {records.length > 0 ? records.map(rec => (
              <button key={rec.id} onClick={() => { setSelectedPerfRecord(rec); setIsPerfDetailOpen(true); }} className={`p-6 rounded-[2.5rem] border shadow-sm text-left transition-all hover:shadow-xl hover:-translate-y-1 ${cardClass}`}>
                 <div className="flex items-center justify-between mb-4"><p className={`text-[9px] font-black uppercase tracking-widest ${isApresiasi ? 'text-emerald-500' : 'text-rose-500'}`}>{rec.category}</p><p className={`text-[9px] font-bold ${secondaryText}`}>{rec.date}</p></div>
                 <p className="font-black text-sm text-slate-900 dark:text-slate-100">{rec.userName}</p><p className={`text-xs font-medium italic truncate mt-2 ${secondaryText}`}>"{rec.reason}"</p>
              </button>
           )) : <div className={`md:col-span-2 py-20 rounded-[2rem] border border-dashed text-center ${secondaryText} font-black text-[10px] uppercase tracking-widest`}>Belum ada data {type}.</div>}
         </div>
      </div>
    );
  };

  const pendingAttendanceItems = attendanceLogs.filter(l => l.Status_Approval === 'PENDING');
  const pendingLeaveItems = leaveRequests.filter(r => r.status === 'PENDING');

  return (
    <div className={`min-h-screen transition-colors duration-500 ${themeClass}`}>
      <div className="hidden print:block p-10 font-sans">
        <div className="flex items-center gap-10 border-b-[4px] border-slate-900 pb-8">
          <img src="https://iili.io/f5dXVCF.png" alt="Logo YPIB" className="w-24 h-24 object-contain" />
          <div className="flex-1 text-center pr-24">
            <h1 className="text-lg font-black text-slate-900 uppercase tracking-tight leading-tight">Yayasan Pendidikan Imam Bonjol<br/>Universitas YPIB Majalengka</h1>
            <h2 className="text-3xl font-black text-blue-700 uppercase leading-none mt-1">Fakultas Farmasi</h2>
          </div>
        </div>
        <div className="text-center mt-10 space-y-2">
           <h3 className="text-2xl font-black uppercase underline decoration-[3px] underline-offset-8">Laporan Rekapitulasi Kehadiran Seluruh Pegawai</h3>
           <p className="text-xs font-black uppercase tracking-[0.2em] text-slate-600">
             Periode: {new Date(rekapFilter.startDate).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })} - {new Date(rekapFilter.endDate).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}
           </p>
        </div>
        <table className="w-full text-left border-collapse mt-10 text-xs">
          <thead>
            <tr className="bg-slate-900 text-white font-black uppercase text-[10px] tracking-widest">
              <th className="p-4 border border-slate-500">NIP</th>
              <th className="p-4 border border-slate-500">Nama Pegawai</th>
              <th className="p-4 border border-slate-500">Unit Kerja</th>
              <th className="p-4 border border-slate-500 text-center">Hadir</th>
              <th className="p-4 border border-slate-500 text-center">Terlambat</th>
              <th className="p-4 border border-slate-500 text-center">Izin/Sakit/DL</th>
              <th className="p-4 border border-slate-500 text-center">Lembur</th>
            </tr>
          </thead>
          <tbody>
            {employeeRekapData.map(emp => (
              <tr key={emp.id} className="border-b border-slate-200 break-after-page">
                <td className="p-3 border border-slate-300 font-bold text-slate-950">{emp.id}</td>
                <td className="p-3 border border-slate-300 font-bold text-slate-950">{emp.name}</td>
                <td className="p-3 border border-slate-300 text-slate-800">{emp.department}</td>
                <td className="p-3 border border-slate-300 text-center font-bold text-slate-900">{emp.summary.hadir}</td>
                <td className="p-3 border border-slate-300 text-center font-bold text-slate-900">{emp.summary.terlambat}</td>
                <td className="p-3 border border-slate-300 text-center font-bold text-slate-900">{emp.summary.izin + emp.summary.sakit + emp.summary.dinasLuar}</td>
                <td className="p-3 border border-slate-300 text-center font-bold text-slate-900">{emp.summary.lembur}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="grid grid-cols-2 gap-40 mt-20">
          <div className="text-center space-y-24">
            <p className="text-[10px] font-black uppercase text-slate-600">Mengetahui, Dekanat FF-YPIB</p>
            <div className="border-t-2 border-slate-900 pt-2"><p className="font-black text-sm uppercase text-slate-950">[.....................................]</p></div>
          </div>
          <div className="text-center space-y-24">
            <p className="text-[10px] font-black uppercase text-slate-600">Diverifikasi oleh, HRD FF-YPIB</p>
            <div className="border-t-2 border-slate-900 pt-2"><p className="font-black text-sm uppercase text-slate-950">[.....................................]</p></div>
          </div>
        </div>
      </div>
      
      <div className="print:hidden flex flex-col lg:flex-row gap-8 pb-10">
        {toast && (
          <div className={`fixed top-8 right-8 z-[300] p-5 rounded-2xl border shadow-2xl flex items-center gap-4 animate-in slide-in-from-top-4 ${ toast.type === 'success' ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : toast.type === 'error' ? 'bg-rose-50 border-rose-200 text-rose-700' : 'bg-blue-50 border-blue-200 text-blue-700'}`}>
            {toast.type === 'success' ? <CheckCircle2 size={24}/> : toast.type === 'error' ? <XCircle size={24}/> : <Info size={24}/>}
            <div><span className="font-black text-sm uppercase">{toast.type}</span><span className="text-xs font-bold block">{toast.message}</span></div>
            <button onClick={() => setToast(null)} className="p-2 rounded-full hover:bg-black/5"><X size={16}/></button>
          </div>
        )}

        <aside className="hidden lg:flex flex-col w-72 p-8 shrink-0 bg-white border-r border-slate-100 dark:bg-slate-900 dark:border-slate-800 z-40">
            <div className="flex items-center gap-4 mb-12">
              <div className={`p-2.5 rounded-2xl shadow-lg ${isDarkMode ? 'bg-slate-800' : 'bg-blue-600 shadow-blue-200'}`}><img src="https://iili.io/f5dXVCF.png" className="w-8 h-8" alt="YPIB" /></div>
              <h1 className={`text-base font-black leading-tight ${isDarkMode ? 'text-slate-100' : 'text-slate-900'}`}>ADMINISTRATOR<br/><span className={`${isDarkMode ? 'text-blue-400' : 'text-blue-600'} italic text-xs`}>HRD PORTAL</span></h1>
            </div>
            <nav className="flex-1 space-y-2">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-4 mb-4">Navigasi Panel</p>
              <AdminNav active={activeTab==='summary'} onClick={()=>setActiveTab('summary')} icon={<LayoutDashboard size={20}/>} label="Beranda" isDark={isDarkMode}/>
              <AdminNav active={activeTab==='pending'} onClick={()=>setActiveTab('pending')} icon={<BellRing size={20}/>} label="Antrean Berkas" badge={stats.pending > 0 ? stats.pending : null} isDark={isDarkMode}/>
              <AdminNav active={activeTab==='pegawai'} onClick={()=>setActiveTab('pegawai')} icon={<Users size={20}/>} label="Data Pegawai" isDark={isDarkMode}/>
              <AdminNav active={activeTab==='rekap'} onClick={()=>setActiveTab('rekap')} icon={<FileSpreadsheet size={20}/>} label="Rekap Presensi" isDark={isDarkMode}/>
              <AdminNav active={activeTab==='announcement'} onClick={()=>setActiveTab('announcement')} icon={<Megaphone size={20}/>} label="Warta Kampus" isDark={isDarkMode}/>
              <div className="pt-6 mt-6 border-t border-slate-100 dark:border-slate-800/50">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-4 mb-4">Kinerja & Disiplin</p>
              </div>
              <AdminNav active={activeTab==='apresiasi'} onClick={()=>setActiveTab('apresiasi')} icon={<Trophy size={20}/>} label="Apresiasi" isDark={isDarkMode}/>
              <AdminNav active={activeTab==='teguran'} onClick={()=>setActiveTab('teguran')} icon={<Scale size={20}/>} label="Teguran" isDark={isDarkMode}/>
            </nav>
            <button onClick={toggleDarkMode} className="mt-auto flex items-center gap-4 px-6 py-4 rounded-2xl font-bold text-sm hover:bg-slate-100 dark:hover:bg-slate-800 transition-all text-slate-600 dark:text-slate-400">
              {isDarkMode ? <Sun size={20}/> : <Moon size={20}/>}
              <span>Mode {isDarkMode ? 'Cerah' : 'Gelap'}</span>
            </button>
        </aside>
        
        <main className="flex-1 space-y-6 px-4 lg:px-12 mt-6 lg:mt-8">
          <div className="lg:hidden pb-4">
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
               {ADMIN_TABS.map(tab => (
                 <button key={tab.id} onClick={() => setActiveTab(tab.id)} className={`flex items-center gap-2 px-5 py-3 rounded-full text-xs font-black transition-all shrink-0 ${activeTab === tab.id ? 'bg-blue-600 text-white' : 'bg-white dark:bg-slate-800 text-slate-500'}`}>
                   {tab.icon} {tab.label}
                   {tab.id === 'pending' && stats.pending > 0 && <span className="bg-rose-500 text-white text-[9px] w-5 h-5 flex items-center justify-center rounded-full animate-pulse">{stats.pending}</span>}
                 </button>
               ))}
            </div>
          </div>

          {activeTab === 'summary' && (
            <div className="space-y-8 animate-in fade-in slide-in-from-bottom-6 duration-500">
               <div className="flex items-center justify-between">
                  <div><h3 className="text-3xl font-black tracking-tighter">Dashboard Administrator</h3><p className="text-xs font-bold text-slate-500 italic">Analisis data real-time Universitas YPIB.</p></div>
                  <div className="hidden md:flex items-center gap-3 bg-white dark:bg-slate-800 px-5 py-3 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm"><Clock size={18} className="text-blue-600"/><span className="text-xs font-black uppercase tabular-nums">{new Date().toLocaleTimeString('id-ID')}</span></div>
               </div>
               <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                  <QuickStat label="Total Pegawai" value={stats.total} color="blue" icon={<Users size={24}/>} onClick={() => setActiveTab('pegawai')} isDark={isDarkMode}/>
                  <QuickStat label="Berkas Pending" value={stats.pending} color="rose" icon={<BellRing size={24}/>} onClick={() => setActiveTab('pending')} isDark={isDarkMode}/>
                  <QuickStat label="Hadir Hari Ini" value={`${stats.todayPresence}/${stats.total}`} color="amber" icon={<BadgeCheck size={24}/>} onClick={() => setActiveTab('rekap')} isDark={isDarkMode}/>
                  <QuickStat label="Total Teguran" value={stats.totalTeguran} color="slate" icon={<Scale size={24}/>} onClick={() => setActiveTab('teguran')} isDark={isDarkMode}/>
               </div>
            </div>
          )}
          
          {activeTab === 'pegawai' && (
            <div className="tab-content-item active space-y-8 animate-in fade-in slide-in-from-bottom-6 duration-500">
               <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 px-1">
                  <div><h3 className="text-3xl font-black tracking-tighter">Manajemen Data Pegawai</h3><p className={`text-xs font-bold italic mt-1 ${secondaryText}`}>Kelola data induk seluruh pegawai FF-YPIB</p></div>
                  <button onClick={() => setIsAddModalOpen(true)} className="action-button bg-blue-600 text-white px-8 py-4 rounded-2xl font-black text-[11px] uppercase tracking-widest flex items-center gap-2 shadow-xl hover:-translate-y-1 transition-all"><Plus size={20}/> Tambah Pegawai</button>
               </div>
               <div className="flex flex-col md:flex-row gap-4">
                  <div className="relative flex-1">
                    <Search size={20} className={`absolute left-6 top-1/2 -translate-y-1/2 ${secondaryText}`} />
                    <input type="text" placeholder="Cari nama pegawai atau NIP..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} className={`w-full border-2 rounded-2xl pl-14 pr-6 py-5 text-sm font-bold shadow-sm outline-none focus:border-blue-600/30 ${inputClass}`} />
                  </div>
                  <div className="md:w-72">
                    <div className="relative">
                      <Filter size={18} className={`absolute left-6 top-1/2 -translate-y-1/2 ${secondaryText}`} />
                      <select value={empDeptFilter} onChange={e => setEmpDeptFilter(e.target.value)} className={`w-full border-2 rounded-2xl pl-14 pr-10 py-5 text-sm font-bold shadow-sm outline-none focus:border-blue-600/30 appearance-none cursor-pointer ${inputClass}`}><option value="">Semua Unit Kerja</option>{JOB_TITLES.map(j => <option key={j} value={j}>{j}</option>)}</select>
                      <ChevronDown size={18} className={`absolute right-6 top-1/2 -translate-y-1/2 pointer-events-none ${secondaryText}`} />
                    </div>
                  </div>
               </div>
               <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                 {allEmployees.filter(e => (e.name.toLowerCase().includes(searchQuery.toLowerCase()) || e.id.toLowerCase().includes(searchQuery.toLowerCase())) && (empDeptFilter === '' || e.department === empDeptFilter)).map(emp => (
                    <div key={emp.id} className={`p-6 rounded-[2.5rem] border flex flex-col justify-between gap-6 hover:shadow-xl transition-all ${cardClass}`}>
                       <div>
                          <div className="flex items-center gap-4">
                             <img src={emp.photo_base64 || `https://picsum.photos/seed/${emp.id}/100`} className="w-14 h-14 rounded-2xl object-cover shadow-sm border border-slate-100" alt={emp.name}/>
                             <div className="min-w-0">
                                <p className="font-black text-sm text-slate-900 dark:text-slate-100 truncate">{emp.name}</p>
                                <p className={`text-[10px] font-bold uppercase tracking-widest ${secondaryText}`}>{emp.department}</p>
                                <p className="text-[9px] font-black text-blue-600 uppercase mt-1">ID: {emp.id}</p>
                             </div>
                          </div>
                       </div>
                       <div className="flex gap-2 pt-4 border-t border-slate-100 dark:border-slate-800">
                          <button onClick={() => { setEditingEmployee(emp); setIsEditModalOpen(true); }} className="flex-1 py-3 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl text-slate-700 dark:text-slate-400 text-[10px] font-black uppercase flex items-center justify-center gap-2 transition-all"><Edit2 size={14}/> Edit</button>
                          <button onClick={() => handleDeleteEmployee(emp.id)} className="flex-1 py-3 text-rose-600 bg-rose-50 dark:bg-rose-900/20 hover:bg-rose-100 rounded-xl text-[10px] font-black uppercase flex items-center justify-center gap-2 transition-all"><Trash2 size={14}/> Hapus</button>
                       </div>
                    </div>
                 ))}
               </div>
            </div>
          )}
          
          {activeTab === 'rekap' && (
             <div className="tab-content-item active space-y-8 animate-in fade-in slide-in-from-bottom-6 duration-500">
               <div className="flex flex-col md:flex-row justify-between items-center gap-4">
                  <div><h3 className="text-3xl font-black tracking-tighter text-slate-900 dark:text-slate-100">Rekapitulasi Kehadiran</h3><p className={`text-xs font-bold italic mt-1 ${secondaryText}`}>Laporan kinerja kehadiran terintegrasi.</p></div>
                  <div className="flex gap-3">
                    <button onClick={handleDownloadCSV} className="action-button flex items-center gap-2 bg-emerald-600 text-white px-6 py-4 rounded-2xl font-black text-[11px] uppercase shadow-xl hover:bg-emerald-700 transition-all"><FileDown size={18}/> Unduh CSV</button>
                    <button onClick={() => window.print()} className="action-button flex items-center gap-2 bg-slate-900 text-white px-6 py-4 rounded-2xl font-black text-[11px] uppercase shadow-xl hover:bg-black transition-all"><Printer size={18}/> Cetak Laporan</button>
                  </div>
               </div>
               <div className={`p-8 rounded-[3rem] border flex flex-col gap-6 ${cardClass}`}>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                     <div className="space-y-2"><label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-2">Mulai</label><input type="date" value={rekapFilter.startDate} onChange={e => setRekapFilter({...rekapFilter, startDate: e.target.value})} className={`w-full border-2 rounded-2xl px-5 py-4 text-sm font-bold shadow-sm outline-none text-slate-900 dark:text-slate-100 ${inputClass}`} /></div>
                     <div className="space-y-2"><label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-2">Sampai</label><input type="date" value={rekapFilter.endDate} onChange={e => setRekapFilter({...rekapFilter, endDate: e.target.value})} className={`w-full border-2 rounded-2xl px-5 py-4 text-sm font-bold shadow-sm outline-none text-slate-900 dark:text-slate-100 ${inputClass}`} /></div>
                     <div className="space-y-2"><label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-2">Cari Nama</label><input type="text" placeholder="Ketik nama..." value={rekapFilter.name} onChange={e => setRekapFilter({...rekapFilter, name: e.target.value})} className={`w-full border-2 rounded-2xl px-5 py-4 text-sm font-bold shadow-sm outline-none text-slate-900 dark:text-slate-100 ${inputClass}`} /></div>
                     <div className="space-y-2"><label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-2">Unit Kerja</label><select value={rekapFilter.dept} onChange={e => setRekapFilter({...rekapFilter, dept: e.target.value})} className={`w-full border-2 rounded-2xl px-5 py-4 text-sm font-bold shadow-sm outline-none text-slate-900 dark:text-slate-100 ${inputClass}`}><option value="">Semua Unit</option>{JOB_TITLES.map(j => <option key={j} value={j}>{j}</option>)}</select></div>
                  </div>
                  <div className="flex gap-4">
                     <button onClick={resetFilter} className={`flex-1 py-4 rounded-2xl font-black text-[11px] uppercase flex items-center justify-center gap-2 transition-all ${isDarkMode ? 'bg-slate-800' : 'bg-slate-100 hover:bg-slate-200 text-slate-700'}`}><RotateCcw size={16}/> Reset Filter</button>
                  </div>
               </div>

                <div className={`p-10 rounded-[3rem] border flex items-start gap-8 ${isDarkMode ? 'bg-slate-900 border-slate-700' : 'bg-gradient-to-br from-blue-50 to-indigo-50 border-blue-100'} shadow-sm relative overflow-hidden`}>
                    <div className="absolute top-0 right-0 p-10 opacity-5 rotate-12"><ClipboardCheck size={120} /></div>
                    <ClipboardCheck size={56} className="text-blue-600 shrink-0 mt-1" />
                    <div className="relative z-10">
                        <h4 className={`text-xl font-black ${isDarkMode ? 'text-slate-100' : 'text-blue-950'} tracking-tight`}>Panduan Laporan Rekapitulasi Digital</h4>
                        <p className={`text-sm mt-2 leading-relaxed font-bold ${isDarkMode ? 'text-slate-400' : 'text-blue-900'}`}>
                            Kelola administrasi kehadiran dengan standar profesional Universitas YPIB melalui fitur-fitur berikut:
                        </p>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-4 mt-8">
                            <ul className={`space-y-3 text-xs font-bold ${isDarkMode ? 'text-slate-300' : 'text-blue-900'}`}>
                                <li className="flex items-center gap-3"><div className="w-1.5 h-1.5 rounded-full bg-blue-600"></div><span>Filter Data: Gunakan rentang tanggal untuk audit spesifik.</span></li>
                                <li className="flex items-center gap-3"><div className="w-1.5 h-1.5 rounded-full bg-blue-600"></div><span>Unduh CSV: Ekspor data mentah untuk integrasi spreadsheet.</span></li>
                                <li className="flex items-center gap-3"><div className="w-1.5 h-1.5 rounded-full bg-blue-600"></div><span>Cetak Laporan: Generate PDF resmi dengan Kop Surat YPIB.</span></li>
                            </ul>
                            <ul className={`space-y-3 text-xs font-bold ${isDarkMode ? 'text-slate-300' : 'text-blue-900'}`}>
                                <li className="flex items-center gap-3"><div className="w-1.5 h-1.5 rounded-full bg-blue-600"></div><span>Audit Log: Pantau detail foto dan lokasi GPS per pegawai.</span></li>
                                <li className="flex items-center gap-3"><div className="w-1.5 h-1.5 rounded-full bg-emerald-500"></div><span>Koreksi Manual: Gunakan tombol (+) Tambah Log untuk lupa absen.</span></li>
                                <li className="flex items-center gap-3"><div className="w-1.5 h-1.5 rounded-full bg-amber-500"></div><span>Sinkronisasi: Seluruh data terhubung otomatis ke Cloud.</span></li>
                            </ul>
                        </div>
                    </div>
                </div>

               <div className={`rounded-[3rem] border overflow-hidden shadow-sm ${cardClass}`}>
                  <div className="overflow-x-auto">
                     <table className="w-full text-left min-w-[800px]">
                        <thead className={`text-[10px] font-black uppercase tracking-widest border-b ${isDarkMode ? 'bg-slate-950 text-slate-400 border-slate-800' : 'bg-slate-50 text-slate-500 border-slate-100'}`}>
                           <tr><th className="p-6">Pegawai</th><th className="p-6 text-center">Hadir</th><th className="p-6 text-center">Telat</th><th className="p-6 text-center">Lembur</th><th className="p-6 text-center">Izin/Cuti</th><th className="p-6"></th></tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200/5">
                           {employeeRekapData.map(emp => (
                              <tr key={emp.id} className="hover:bg-slate-50/5 dark:hover:bg-slate-800/50 transition-colors">
                                 <td className="p-6"><div className="flex items-center gap-3"><div><p className="font-black text-xs text-slate-900 dark:text-slate-100">{emp.name}</p><p className="text-[9px] font-bold text-slate-500 uppercase">{emp.id} • {emp.department}</p></div></div></td>
                                 <td className="p-6 text-center font-black text-emerald-700 dark:text-emerald-500 text-sm">{emp.summary.hadir}</td>
                                 <td className="p-6 text-center font-black text-rose-700 dark:text-rose-500 text-sm">{emp.summary.terlambat}</td>
                                 <td className="p-6 text-center font-black text-blue-700 dark:text-blue-500 text-sm">{emp.summary.lembur}</td>
                                 <td className="p-6 text-center font-black text-amber-700 dark:text-amber-500 text-sm">{emp.summary.izin + emp.summary.sakit + emp.summary.dinasLuar}</td>
                                 <td className="p-6 text-right flex gap-2 justify-end">
                                    <button onClick={() => { setSelectedRekapUser(emp); setIsRekapPrintModalOpen(true); }} className="px-5 py-2.5 bg-slate-900 text-white rounded-xl text-[9px] font-black uppercase tracking-widest hover:bg-black transition-all shadow-sm">Audit</button>
                                    <button onClick={() => { setSelectedManualLogUser(emp); setManualLogData({ date: today, checkIn: '', checkOut: '', notes: '' }); setIsManualLogModalOpen(true); }} className="px-5 py-2.5 bg-emerald-600 text-white rounded-xl text-[9px] font-black uppercase tracking-widest hover:bg-emerald-700 transition-all flex items-center gap-2 shadow-sm"><PlusCircle size={14}/> Tambah Log</button>
                                 </td>
                              </tr>
                           ))}
                        </tbody>
                     </table>
                  </div>
               </div>
             </div>
          )}
          
          {activeTab === 'announcement' && (
            <div className="tab-content-item active space-y-8 animate-in fade-in slide-in-from-bottom-6 duration-500">
               <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 px-1"><div><h3 className="text-3xl font-black tracking-tighter">Warta Kampus</h3><p className={`text-xs font-bold italic mt-1 ${secondaryText}`}>Publikasikan pengumuman penting untuk semua pegawai.</p></div><button onClick={() => setIsAnnModalOpen(true)} className="action-button bg-blue-600 text-white px-8 py-4 rounded-2xl font-black text-[11px] uppercase flex items-center gap-2 shadow-xl hover:bg-blue-700 transition-all shadow-blue-200"><Plus size={20}/> Warta Baru</button></div>
               <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {announcements.map(ann => (
                    <div key={ann.id} className={`p-8 rounded-[3rem] border flex flex-col justify-between gap-6 transition-all hover:shadow-xl ${cardClass}`}>
                      <div>
                         <div className="flex items-center justify-between mb-4">
                            <span className={`px-3 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-widest ${ann.category === 'PENTING' ? 'bg-rose-100 text-rose-600' : ann.category === 'AKADEMIK' ? 'bg-blue-100 text-blue-600' : 'bg-slate-100 text-slate-700'}`}>{ann.category}</span>
                            <span className={`text-[9px] font-bold ${secondaryText}`}>{ann.date}</span>
                         </div>
                         <h4 className="font-black text-base text-slate-900 dark:text-slate-100 mb-2">{ann.title}</h4>
                         <p className={`text-xs font-bold leading-relaxed ${secondaryText}`}>{ann.content}</p>
                      </div>
                      <div className="flex justify-end pt-4 border-t border-slate-100 dark:border-slate-800"><button onClick={() => handleDeleteAnnouncement(ann.id)} className="p-3 text-rose-600 bg-rose-50 dark:bg-rose-900/20 hover:bg-rose-100 rounded-xl transition-all"><Trash2 size={16}/></button></div>
                    </div>
                  ))}
               </div>
            </div>
          )}

          {activeTab === 'pending' && (
            <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div>
                <h3 className="text-3xl font-black tracking-tighter">Antrean Berkas Pending</h3>
                <p className={`text-xs font-bold italic mt-1 ${secondaryText}`}>Tinjau presensi berisiko dan pengajuan izin pegawai.</p>
              </div>
              <div className={`p-8 rounded-[3rem] border ${cardClass} shadow-sm`}>
                <div className="p-1.5 bg-slate-100 dark:bg-slate-800 rounded-full flex gap-1.5 mb-6">
                  <button onClick={() => setPendingView('attendance')} className={`flex-1 py-4 px-4 rounded-full text-xs font-black uppercase tracking-widest transition-all flex items-center justify-center gap-2 ${pendingView === 'attendance' ? 'bg-white dark:bg-slate-700 shadow-md text-slate-900 dark:text-slate-100' : 'text-slate-500'}`}>Presensi <span className="bg-rose-600 text-white text-[10px] w-6 h-6 flex items-center justify-center rounded-full">{stats.pendingAtt}</span></button>
                  <button onClick={() => setPendingView('leave')} className={`flex-1 py-4 px-4 rounded-full text-xs font-black uppercase tracking-widest transition-all flex items-center justify-center gap-2 ${pendingView === 'leave' ? 'bg-white dark:bg-slate-700 shadow-md text-slate-900 dark:text-slate-100' : 'text-slate-500'}`}>Izin & Cuti <span className="bg-blue-600 text-white text-[10px] w-6 h-6 flex items-center justify-center rounded-full">{stats.pendingLeave}</span></button>
                </div>

                <div className="space-y-4">
                  {pendingView === 'attendance' && (
                    pendingAttendanceItems.length > 0 ? pendingAttendanceItems.map(item => (
                      <div key={item.id} className={`p-5 rounded-3xl border flex items-center justify-between gap-4 ${isDarkMode ? 'bg-slate-800/50 border-slate-700' : 'bg-slate-50 border-slate-100'}`}>
                        <div className="flex items-center gap-4 min-w-0">
                          <img src={item.photo || `https://picsum.photos/seed/${item.userId}/100`} className="w-12 h-12 rounded-xl object-cover" />
                          <div className="min-w-0">
                            <p className="font-black text-sm truncate">{item.userName}</p>
                            <p className={`text-[10px] font-bold uppercase tracking-widest ${secondaryText}`}>{item.status.replace('_', ' ')} • {item.date}</p>
                          </div>
                        </div>
                        <button onClick={() => handleOpenPendingDetail(item, 'attendance')} className="bg-slate-900 text-white px-5 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-black transition-all flex items-center gap-2 shrink-0">Buka Berkas <ChevronRight size={14}/></button>
                      </div>
                    )) : <div className={`text-center py-16 text-xs font-black uppercase tracking-widest ${secondaryText}`}>Tidak ada berkas presensi yang perlu ditinjau.</div>
                  )}

                  {pendingView === 'leave' && (
                    pendingLeaveItems.length > 0 ? pendingLeaveItems.map(item => (
                      <div key={item.id} className={`p-5 rounded-3xl border flex items-center justify-between gap-4 ${isDarkMode ? 'bg-slate-800/50 border-slate-700' : 'bg-slate-50 border-slate-100'}`}>
                        <div className="flex items-center gap-4 min-w-0">
                           <div className="w-12 h-12 rounded-xl bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center"><FileText size={24} className="text-blue-600"/></div>
                           <div className="min-w-0">
                              <p className="font-black text-sm truncate">{item.userName}</p>
                              <p className={`text-[10px] font-bold uppercase tracking-widest ${secondaryText}`}>{item.type} • {item.totalDays} HARI</p>
                           </div>
                        </div>
                        <button onClick={() => handleOpenPendingDetail(item, 'leave')} className="bg-slate-900 text-white px-5 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-black transition-all flex items-center gap-2 shrink-0">Buka Berkas <ChevronRight size={14}/></button>
                      </div>
                    )) : <div className={`text-center py-16 text-xs font-black uppercase tracking-widest ${secondaryText}`}>Tidak ada pengajuan izin yang perlu ditinjau.</div>
                  )}
                </div>
              </div>
            </div>
          )}
          
          {activeTab === 'apresiasi' && renderPerformanceTab('apresiasi')}
          {activeTab === 'teguran' && renderPerformanceTab('teguran')}
        </main>
        
        {/* MODALS SECTION */}
        {isAddModalOpen && (
          <div className="fixed inset-0 z-[250] bg-slate-900/80 backdrop-blur-xl flex items-center justify-center p-6 animate-in fade-in duration-300">
            <div className={`w-full max-w-xl rounded-[3.5rem] p-10 lg:p-14 shadow-2xl relative border ${cardClass}`}>
              <div className="flex justify-between items-center mb-10">
                <h3 className="text-2xl font-black tracking-tighter flex items-center gap-4 text-slate-900 dark:text-slate-100"><UserPlus2 size={32} className="text-blue-600" /> Registrasi Pegawai</h3>
                <button onClick={() => setIsAddModalOpen(false)} className="p-3 hover:bg-slate-100/50 rounded-2xl dark:hover:bg-slate-800 transition-all"><X size={24}/></button>
              </div>
              <form onSubmit={handleAddEmployee} className="space-y-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-2">Nama Lengkap & Gelar</label>
                  <input type="text" required value={newEmpData.name} onChange={e => setNewEmpData({...newEmpData, name: e.target.value})} className={`w-full border-2 rounded-2xl px-6 py-4 text-sm font-bold text-slate-900 dark:text-slate-100 shadow-sm outline-none focus:border-blue-600/30 ${inputClass}`} placeholder="E.g. Dr. Budi Santoso, M.Farm" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-2">Username</label>
                    <input type="text" required value={newEmpData.username} onChange={e => setNewEmpData({...newEmpData, username: e.target.value})} className={`w-full border-2 rounded-2xl px-6 py-4 text-sm font-bold text-slate-900 dark:text-slate-100 shadow-sm outline-none focus:border-blue-600/30 ${inputClass}`} placeholder="budi_it" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-2">Password</label>
                    <input type="password" required value={newEmpData.password} onChange={e => setNewEmpData({...newEmpData, password: e.target.value})} className={`w-full border-2 rounded-2xl px-6 py-4 text-sm font-bold text-slate-900 dark:text-slate-100 shadow-sm outline-none focus:border-blue-600/30 ${inputClass}`} placeholder="••••••••" />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-2">Unit Kerja</label>
                  <select value={newEmpData.department} onChange={e => setNewEmpData({...newEmpData, department: e.target.value})} className={`w-full border-2 rounded-2xl px-6 py-4 text-sm font-bold text-slate-900 dark:text-slate-100 shadow-sm outline-none focus:border-blue-600/30 ${inputClass}`}>
                    {JOB_TITLES.map(j => <option key={j} value={j}>{j}</option>)}
                  </select>
                </div>
                <button type="submit" className="w-full py-5 bg-blue-600 text-white rounded-3xl font-black text-[10px] uppercase tracking-[0.2em] shadow-2xl shadow-blue-200 mt-4 active:scale-95 transition-all">Simpan Data Pegawai</button>
              </form>
            </div>
          </div>
        )}
        
        {isEditModalOpen && editingEmployee && (
          <div className="fixed inset-0 z-[250] bg-slate-900/80 backdrop-blur-xl flex items-center justify-center p-6 animate-in fade-in duration-300">
            <div className={`w-full max-w-xl rounded-[3.5rem] p-10 lg:p-14 shadow-2xl relative border ${cardClass}`}>
              <div className="flex justify-between items-center mb-10">
                <h3 className="text-2xl font-black tracking-tighter flex items-center gap-4 text-slate-900 dark:text-slate-100"><Edit2 size={32} className="text-amber-500" /> Edit Data Pegawai</h3>
                <button onClick={() => setIsEditModalOpen(false)} className="p-3 hover:bg-slate-100/50 rounded-2xl dark:hover:bg-slate-800 transition-all"><X size={24}/></button>
              </div>
              <form onSubmit={handleUpdateEmployee} className="space-y-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-2">Nama Lengkap & Gelar</label>
                  <input type="text" required value={editingEmployee.name} onChange={e => setEditingEmployee({...editingEmployee, name: e.target.value})} className={`w-full border-2 rounded-2xl px-6 py-4 text-sm font-bold text-slate-900 dark:text-slate-100 shadow-sm outline-none focus:border-amber-500/30 ${inputClass}`} />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-2">Unit Kerja</label>
                  <select value={editingEmployee.department} onChange={e => setEditingEmployee({...editingEmployee, department: e.target.value, jobTitle: e.target.value})} className={`w-full border-2 rounded-2xl px-6 py-4 text-sm font-bold text-slate-900 dark:text-slate-100 shadow-sm outline-none focus:border-amber-500/30 ${inputClass}`}>
                    {JOB_TITLES.map(j => <option key={j} value={j}>{j}</option>)}
                  </select>
                </div>
                 <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-2">Email</label>
                  <input type="email" value={editingEmployee.email || ''} onChange={e => setEditingEmployee({...editingEmployee, email: e.target.value})} className={`w-full border-2 rounded-2xl px-6 py-4 text-sm font-bold text-slate-900 dark:text-slate-100 shadow-sm outline-none focus:border-amber-500/30 ${inputClass}`} />
                </div>
                 <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-2">No. Handphone</label>
                  <input type="text" value={editingEmployee.phone || ''} onChange={e => setEditingEmployee({...editingEmployee, phone: e.target.value})} className={`w-full border-2 rounded-2xl px-6 py-4 text-sm font-bold text-slate-900 dark:text-slate-100 shadow-sm outline-none focus:border-amber-500/30 ${inputClass}`} />
                </div>
                <button type="submit" className="w-full py-5 bg-amber-500 text-white rounded-3xl font-black text-[10px] uppercase tracking-[0.2em] shadow-2xl shadow-amber-200 mt-4 active:scale-95 transition-all">Perbarui Data</button>
              </form>
            </div>
          </div>
        )}

        {isAnnModalOpen && (
          <div className="fixed inset-0 z-[250] bg-slate-900/80 backdrop-blur-xl flex items-center justify-center p-6 animate-in fade-in duration-300">
            <div className={`w-full max-w-2xl rounded-[3.5rem] p-10 lg:p-14 shadow-2xl relative border ${cardClass}`}>
              <div className="flex justify-between items-center mb-10">
                <h3 className="text-2xl font-black tracking-tighter flex items-center gap-4 text-slate-900 dark:text-slate-100"><Megaphone size={32} className="text-blue-600" /> Terbitkan Warta Baru</h3>
                <button onClick={() => setIsAnnModalOpen(false)} className="p-3 hover:bg-slate-100/50 rounded-2xl dark:hover:bg-slate-800 transition-all"><X size={24}/></button>
              </div>
              <div className="space-y-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-2">Judul Warta</label>
                  <input type="text" value={newAnn.title} onChange={e => setNewAnn({...newAnn, title: e.target.value})} className={`w-full border-2 rounded-2xl px-6 py-4 text-sm font-bold text-slate-900 dark:text-slate-100 shadow-sm outline-none focus:border-blue-600/30 ${inputClass}`} placeholder="E.g. Jadwal Libur Idul Adha" />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-2">Isi Warta</label>
                  <textarea value={newAnn.content} onChange={e => setNewAnn({...newAnn, content: e.target.value})} className={`w-full border-2 rounded-2xl px-6 py-4 text-sm font-bold text-slate-950 shadow-sm outline-none focus:border-blue-600/30 ${inputClass}`} rows={5} placeholder="Tuliskan pengumuman lengkap di sini..."></textarea>
                </div>
                 <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-2">Kategori</label>
                  <select value={newAnn.category} onChange={e => setNewAnn({...newAnn, category: e.target.value})} className={`w-full border-2 rounded-2xl px-6 py-4 text-sm font-bold text-slate-900 dark:text-slate-100 shadow-sm outline-none focus:border-blue-600/30 ${inputClass}`}>
                    {ANN_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <button onClick={handleAddAnnouncement} className="w-full py-5 bg-blue-600 text-white rounded-3xl font-black text-[10px] uppercase tracking-[0.2em] shadow-2xl shadow-blue-200 mt-4 active:scale-95 transition-all">Terbitkan Warta</button>
              </div>
            </div>
          </div>
        )}

        {isApresiasiModalOpen && (
          <div className="fixed inset-0 z-[250] bg-slate-900/80 backdrop-blur-xl flex items-center justify-center p-6 animate-in fade-in duration-300">
            <div className={`w-full max-w-2xl rounded-[3.5rem] p-10 lg:p-14 shadow-2xl relative border ${cardClass}`}>
              <div className="flex justify-between items-center mb-10">
                <h3 className="text-2xl font-black tracking-tighter flex items-center gap-4 text-slate-900 dark:text-slate-100"><Trophy size={32} className="text-emerald-500" /> Beri Apresiasi</h3>
                <button onClick={() => setIsApresiasiModalOpen(false)} className="p-3 hover:bg-slate-100/50 rounded-2xl dark:hover:bg-slate-800 transition-all"><X size={24}/></button>
              </div>
              <div className="space-y-6">
                 <div className="space-y-2">
                  <label className="text-[10px] font-black text-emerald-700 uppercase tracking-widest ml-2">Pilih Pegawai</label>
                  <select value={newApresiasi.userId} onChange={e => setNewApresiasi({...newApresiasi, userId: e.target.value})} className={`w-full border-2 rounded-2xl px-6 py-4 text-sm font-bold text-slate-900 dark:text-slate-100 shadow-sm outline-none focus:border-emerald-500/30 ${inputClass}`}>
                    <option value="">-- Pilih Nama --</option>
                    {allEmployees.map(e => <option key={e.id} value={e.id}>{e.name} - {e.department}</option>)}
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-emerald-700 uppercase tracking-widest ml-2">Kategori Apresiasi</label>
                  <select value={newApresiasi.category} onChange={e => setNewApresiasi({...newApresiasi, category: e.target.value})} className={`w-full border-2 rounded-2xl px-6 py-4 text-sm font-bold text-slate-900 dark:text-slate-100 shadow-sm outline-none focus:border-emerald-500/30 ${inputClass}`}>
                    {APPRECIATION_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                 <div className="space-y-2">
                  <label className="text-[10px] font-black text-emerald-700 uppercase tracking-widest ml-2">Alasan / Catatan</label>
                  <textarea value={newApresiasi.reason} onChange={e => setNewApresiasi({...newApresiasi, reason: e.target.value})} className={`w-full border-2 rounded-2xl px-6 py-4 text-sm font-bold text-slate-950 shadow-sm outline-none focus:border-emerald-500/30 ${inputClass}`} rows={4} placeholder="Contoh: Berhasil menyelesaikan akreditasi dengan hasil memuaskan..."></textarea>
                </div>
                <button onClick={() => handleAddPerformanceRecord(PerformanceRecordType.APRESIASI, newApresiasi)} className="w-full py-5 bg-emerald-600 text-white rounded-3xl font-black text-[10px] uppercase tracking-[0.2em] shadow-2xl shadow-emerald-200 mt-4 active:scale-95 transition-all">Simpan Apresiasi</button>
              </div>
            </div>
          </div>
        )}

        {isTeguranModalOpen && (
          <div className="fixed inset-0 z-[250] bg-slate-900/80 backdrop-blur-xl flex items-center justify-center p-6 animate-in fade-in duration-300">
            <div className={`w-full max-w-2xl rounded-[3.5rem] p-10 lg:p-14 shadow-2xl relative border ${cardClass}`}>
              <div className="flex justify-between items-center mb-10">
                <h3 className="text-2xl font-black tracking-tighter flex items-center gap-4 text-slate-900 dark:text-slate-100"><Scale size={32} className="text-rose-500" /> Beri Teguran / Sanksi</h3>
                <button onClick={() => setIsTeguranModalOpen(false)} className="p-3 hover:bg-slate-100/50 rounded-2xl dark:hover:bg-slate-800 transition-all"><X size={24}/></button>
              </div>
              <div className="space-y-6">
                 <div className="space-y-2">
                  <label className="text-[10px] font-black text-rose-700 uppercase tracking-widest ml-2">Pilih Pegawai</label>
                  <select value={newTeguran.userId} onChange={e => setNewTeguran({...newTeguran, userId: e.target.value})} className={`w-full border-2 rounded-2xl px-6 py-4 text-sm font-bold text-slate-900 dark:text-slate-100 shadow-sm outline-none focus:border-rose-500/30 ${inputClass}`}>
                    <option value="">-- Pilih Nama --</option>
                    {allEmployees.map(e => <option key={e.id} value={e.id}>{e.name} - {e.department}</option>)}
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-rose-700 uppercase tracking-widest ml-2">Jenis Pelanggaran</label>
                  <select value={newTeguran.category} onChange={e => setNewTeguran({...newTeguran, category: e.target.value})} className={`w-full border-2 rounded-2xl px-6 py-4 text-sm font-bold text-slate-900 dark:text-slate-100 shadow-sm outline-none focus:border-rose-500/30 ${inputClass}`}>
                    {VIOLATION_TYPES.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                 <div className="space-y-2">
                  <label className="text-[10px] font-black text-rose-700 uppercase tracking-widest ml-2">Tindakan Disipliner</label>
                  <select value={newTeguran.action} onChange={e => setNewTeguran({...newTeguran, action: e.target.value})} className={`w-full border-2 rounded-2xl px-6 py-4 text-sm font-bold text-slate-900 dark:text-slate-100 shadow-sm outline-none focus:border-rose-500/30 ${inputClass}`}>
                    {DISCIPLINARY_ACTIONS.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                 <div className="space-y-2">
                  <label className="text-[10px] font-black text-rose-700 uppercase tracking-widest ml-2">Rincian Pelanggaran</label>
                  <textarea value={newTeguran.reason} onChange={e => setNewTeguran({...newTeguran, reason: e.target.value})} className={`w-full border-2 rounded-2xl px-6 py-4 text-sm font-bold text-slate-950 shadow-sm outline-none focus:border-rose-500/30 ${inputClass}`} rows={4} placeholder="Contoh: Tidak hadir tanpa keterangan selama 3 hari kerja..."></textarea>
                </div>
                <button onClick={() => handleAddPerformanceRecord(PerformanceRecordType.TEGURAN, newTeguran)} className="w-full py-5 bg-rose-600 text-white rounded-3xl font-black text-[10px] uppercase tracking-[0.2em] shadow-2xl shadow-rose-200 mt-4 active:scale-95 transition-all">Kirim Teguran</button>
              </div>
            </div>
          </div>
        )}

        {isPerfDetailOpen && selectedPerfRecord && (
          <div className="fixed inset-0 z-[250] bg-slate-900/80 backdrop-blur-xl flex items-center justify-center p-6 animate-in fade-in duration-300">
            <div className={`w-full max-w-2xl rounded-[3.5rem] p-10 lg:p-14 shadow-2xl relative border ${cardClass}`}>
              <button onClick={() => setIsPerfDetailOpen(false)} className="absolute top-8 right-8 p-3 hover:bg-slate-100/50 rounded-2xl dark:hover:bg-slate-800 transition-all"><X size={24}/></button>
              <div className="flex items-center gap-6 mb-8">
                 <div className={`w-16 h-16 rounded-3xl flex items-center justify-center text-white ${selectedPerfRecord.type === 'APRESIASI' ? 'bg-emerald-500' : 'bg-rose-500'}`}>
                    {selectedPerfRecord.type === 'APRESIASI' ? <Trophy size={32} /> : <Scale size={32} />}
                 </div>
                 <div>
                    <h3 className="text-2xl font-black tracking-tighter text-slate-900 dark:text-slate-100">{selectedPerfRecord.type}</h3>
                    <p className={`text-xs font-bold ${secondaryText}`}>{selectedPerfRecord.date}</p>
                 </div>
              </div>
              <div className="space-y-6 text-sm">
                <p><strong className="text-slate-500 font-bold">Pegawai:</strong> <span className="font-black text-slate-800 dark:text-slate-200">{selectedPerfRecord.userName}</span></p>
                <p><strong className="text-slate-500 font-bold">Kategori:</strong> <span className="font-black text-slate-800 dark:text-slate-200">{selectedPerfRecord.category}</span></p>
                <p><strong className="text-slate-500 font-bold">Alasan:</strong> <span className="italic font-bold text-slate-800 dark:text-slate-200">"{selectedPerfRecord.reason}"</span></p>
                <p><strong className="text-slate-500 font-bold">Diterbitkan oleh:</strong> <span className="font-black text-slate-800 dark:text-slate-200">{selectedPerfRecord.issuedBy}</span></p>
              </div>
            </div>
          </div>
        )}

        {isManualLogModalOpen && selectedManualLogUser && (
          <div className="fixed inset-0 z-[250] bg-slate-900/80 backdrop-blur-xl flex items-center justify-center p-6 animate-in zoom-in-95 duration-300">
            <form onSubmit={handleManualLogSubmit} className={`w-full max-w-xl rounded-[3.5rem] p-10 lg:p-14 shadow-2xl relative border ${cardClass}`}>
              <div className="flex justify-between items-center mb-10">
                <div>
                  <h3 className="text-2xl font-black tracking-tighter flex items-center gap-3 text-slate-900 dark:text-slate-100"><PlusCircle size={28} className="text-emerald-600" /> Entri Manual</h3>
                  <p className={`text-xs font-bold mt-1 ${secondaryText}`}>Pencatatan ulang untuk: <span className="text-emerald-600 font-black">{selectedManualLogUser.name}</span></p>
                </div>
                <button type="button" onClick={() => setIsManualLogModalOpen(false)} className="p-3 hover:bg-slate-100/50 rounded-2xl dark:hover:bg-slate-800 transition-all"><X size={24}/></button>
              </div>
              <div className="space-y-6">
                <div className="space-y-2">
                  <label className="text-[11px] font-black text-emerald-700 uppercase tracking-widest ml-2">Tanggal Presensi</label>
                  <input type="date" required value={manualLogData.date} onChange={e => setManualLogData({...manualLogData, date: e.target.value})} className={`w-full border-2 rounded-2xl px-6 py-4 text-sm font-bold text-slate-900 dark:text-slate-100 shadow-sm outline-none focus:border-emerald-600/30 ${inputClass}`} />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-[11px] font-black text-emerald-700 uppercase tracking-widest ml-2">Jam Masuk</label>
                    <input type="time" value={manualLogData.checkIn} onChange={e => setManualLogData({...manualLogData, checkIn: e.target.value})} className={`w-full border-2 rounded-2xl px-6 py-4 text-sm font-bold text-slate-900 dark:text-slate-100 shadow-sm outline-none focus:border-emerald-600/30 ${inputClass}`} />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[11px] font-black text-emerald-700 uppercase tracking-widest ml-2">Jam Pulang</label>
                    <input type="time" value={manualLogData.checkOut} onChange={e => setManualLogData({...manualLogData, checkOut: e.target.value})} className={`w-full border-2 rounded-2xl px-6 py-4 text-sm font-bold text-slate-900 dark:text-slate-100 shadow-sm outline-none focus:border-emerald-600/30 ${inputClass}`} />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-[11px] font-black text-emerald-700 uppercase tracking-widest ml-2">Alasan Koreksi (Wajib)</label>
                  <textarea required value={manualLogData.notes} onChange={e => setManualLogData({...manualLogData, notes: e.target.value})} className={`w-full border-2 border-slate-100 rounded-2xl px-6 py-4 text-sm font-bold text-slate-950 shadow-sm outline-none focus:border-emerald-600/30 ${inputClass}`} rows={3} placeholder="Contoh: Karyawan lupa absen karena HP mati..."></textarea>
                </div>
                <button type="submit" className="w-full py-5 bg-emerald-600 text-white rounded-3xl font-black text-[10px] uppercase tracking-[0.2em] shadow-2xl shadow-emerald-200 mt-4 active:scale-95 transition-all">Simpan Log Manual</button>
              </div>
            </form>
          </div>
        )}

        {isRekapPrintModalOpen && selectedRekapUser && (
          <div className="fixed inset-0 z-[250] bg-slate-900/80 backdrop-blur-xl flex items-center justify-center p-6 animate-in fade-in duration-300">
            <div className={`w-full max-w-4xl max-h-[90vh] rounded-[3.5rem] shadow-2xl relative border flex flex-col overflow-hidden ${cardClass}`}>
              <div className="p-8 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center">
                <div>
                  <h3 className="text-2xl font-black tracking-tighter text-slate-900 dark:text-slate-100">Audit Log Kehadiran</h3>
                  <p className="text-xs text-slate-500 font-bold">{selectedRekapUser.name} • {rekapFilter.startDate} s/d {rekapFilter.endDate}</p>
                </div>
                <button onClick={() => setIsRekapPrintModalOpen(false)} className="p-3 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-2xl transition-all"><X size={24}/></button>
              </div>
              <div className="flex-1 overflow-y-auto p-8 space-y-6">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="p-5 bg-emerald-50 dark:bg-emerald-900/20 rounded-3xl border border-emerald-100 dark:border-emerald-800/50 text-center"><p className="text-[9px] font-black text-emerald-700 uppercase">Hadir</p><p className="text-xl font-black text-emerald-800 dark:text-emerald-400">{selectedRekapUser.summary.hadir}</p></div>
                  <div className="p-5 bg-rose-50 dark:bg-rose-900/20 rounded-3xl border border-rose-100 dark:border-rose-800/50 text-center"><p className="text-[9px] font-black text-rose-700 uppercase">Telat</p><p className="text-xl font-black text-rose-800 dark:text-rose-400">{selectedRekapUser.summary.terlambat}</p></div>
                  <div className="p-5 bg-blue-50 dark:bg-blue-900/20 rounded-3xl border border-blue-100 dark:border-blue-800/50 text-center"><p className="text-[9px] font-black text-blue-700 uppercase">Lembur</p><p className="text-xl font-black text-blue-800 dark:text-blue-400">{selectedRekapUser.summary.lembur}</p></div>
                  <div className="p-5 bg-amber-50 dark:bg-amber-900/20 rounded-3xl border border-amber-100 dark:border-amber-800/50 text-center"><p className="text-[9px] font-black text-amber-700 uppercase">Izin/Cuti</p><p className="text-xl font-black text-amber-800 dark:text-amber-400">{selectedRekapUser.summary.izin + selectedRekapUser.summary.sakit}</p></div>
                </div>
                <div className="space-y-3">
                  {selectedRekapUser.logs.map((log: AttendanceRecord) => (
                    <div key={log.id} className="p-5 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800 flex items-center justify-between gap-4">
                      <div className="flex items-center gap-4">
                        <img src={log.photo || `https://picsum.photos/seed/${log.userId}/50`} className="w-12 h-12 rounded-xl object-cover border border-slate-200" />
                        <div>
                          <p className="text-xs font-black text-slate-900 dark:text-slate-100">{log.date} • {log.time}</p>
                          <p className="text-[9px] font-bold text-slate-500 uppercase tracking-widest">{log.type} - {log.status.replace('_', ' ')}</p>
                          {log.notes && <p className="text-[10px] font-bold text-slate-950 mt-1 italic">"{log.notes}"</p>}
                        </div>
                      </div>
                      <div className="text-right flex flex-col items-end gap-1">
                        <span className={`px-2 py-0.5 rounded-lg text-[8px] font-black uppercase ${log.Status_Approval === LeaveStatus.APPROVED ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>{log.Status_Approval || 'NORMAL'}</span>
                        <p className="text-[8px] text-slate-500 font-bold italic max-w-[150px] truncate">{log.location}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="p-8 bg-slate-50 dark:bg-slate-800 border-t border-slate-100 dark:border-slate-800 flex justify-end">
                <button onClick={() => window.print()} className="px-8 py-4 bg-slate-900 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest flex items-center gap-2 hover:bg-black transition-all">
                  <Printer size={18}/> Cetak Audit
                </button>
              </div>
            </div>
          </div>
        )}
        
        {isPendingDetailOpen && selectedPendingItem && (
          <div className="fixed inset-0 z-[250] bg-slate-900/80 backdrop-blur-xl flex items-center justify-center p-6 animate-in fade-in duration-300">
            <div className={`w-full max-w-4xl max-h-[90vh] rounded-[3.5rem] shadow-2xl relative border flex flex-col overflow-hidden ${cardClass}`}>
              <div className="p-8 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center">
                <div>
                  <h3 className="text-2xl font-black tracking-tighter text-slate-900 dark:text-slate-100">Detail Berkas Pending</h3>
                  <p className="text-xs text-slate-500 font-bold uppercase">{selectedPendingItem.item.userName}</p>
                </div>
                <button onClick={() => setIsPendingDetailOpen(false)} className="p-3 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-2xl transition-all"><X size={24}/></button>
              </div>
              <div className="flex-1 overflow-y-auto p-8 grid grid-cols-1 md:grid-cols-2 gap-8">
                {selectedPendingItem.type === 'attendance' && (
                  <>
                    <div className="space-y-6">
                       <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-400">Bukti Foto & Lokasi</h4>
                       <div className="aspect-square bg-slate-100 dark:bg-slate-800 rounded-3xl overflow-hidden border border-slate-200 dark:border-slate-700">
                          <img src={(selectedPendingItem.item as AttendanceRecord).photo} className="w-full h-full object-cover"/>
                       </div>
                       <a href={`https://www.google.com/maps?q=${(selectedPendingItem.item as AttendanceRecord).latitude},${(selectedPendingItem.item as AttendanceRecord).longitude}`} target="_blank" rel="noopener noreferrer" className="w-full flex items-center justify-between p-5 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all">
                          <div className="flex items-center gap-3">
                             <MapPin size={20} className="text-blue-600"/>
                             <div>
                               <p className="text-[10px] font-black uppercase tracking-widest text-slate-500">Koordinat GPS</p>
                               <p className="text-xs font-bold text-slate-900 dark:text-slate-100">Buka di Google Maps</p>
                             </div>
                          </div>
                          <ExternalLink size={16} className="text-slate-400"/>
                       </a>
                    </div>
                     <div className="space-y-6">
                       <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-400">Informasi Log</h4>
                        <div className="space-y-3 text-sm">
                           <p><strong className="text-slate-500 font-bold w-28 inline-block">Tanggal:</strong> {(selectedPendingItem.item as AttendanceRecord).date}</p>
                           <p><strong className="text-slate-500 font-bold w-28 inline-block">Waktu:</strong> {(selectedPendingItem.item as AttendanceRecord).time}</p>
                           <p><strong className="text-slate-500 font-bold w-28 inline-block">Status:</strong> <span className="font-black text-rose-600">{(selectedPendingItem.item as AttendanceRecord).status}</span></p>
                           <p><strong className="text-slate-500 font-bold w-28 inline-block">Tipe:</strong> {(selectedPendingItem.item as AttendanceRecord).type}</p>
                           <p className="pt-4 border-t border-slate-100 dark:border-slate-800"><strong className="text-slate-500 font-bold block mb-1">Catatan/Alasan:</strong> <span className="italic">"{(selectedPendingItem.item as AttendanceRecord).notes}"</span></p>
                        </div>
                    </div>
                  </>
                )}
                {selectedPendingItem.type === 'leave' && (
                   <>
                    <div className="space-y-6">
                       <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-400">Rincian Pengajuan</h4>
                       <div className="space-y-3 text-sm">
                          <p><strong className="text-slate-500 font-bold w-32 inline-block">Jenis:</strong> {(selectedPendingItem.item as LeaveRequestData).type}</p>
                          <p><strong className="text-slate-500 font-bold w-32 inline-block">Durasi:</strong> {(selectedPendingItem.item as LeaveRequestData).totalDays} Hari</p>
                          <p><strong className="text-slate-500 font-bold w-32 inline-block">Mulai Tgl:</strong> {(selectedPendingItem.item as LeaveRequestData).startDate}</p>
                          <p><strong className="text-slate-500 font-bold w-32 inline-block">Hingga Tgl:</strong> {(selectedPendingItem.item as LeaveRequestData).endDate}</p>
                          <p className="pt-4 border-t border-slate-100 dark:border-slate-800"><strong className="text-slate-500 font-bold block mb-1">Alasan:</strong> <span className="italic">"{(selectedPendingItem.item as LeaveRequestData).reason}"</span></p>
                       </div>
                    </div>
                     <div className="space-y-6">
                       <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-400">Lampiran & TTD</h4>
                       {(selectedPendingItem.item as LeaveRequestData).attachmentData && (
                         <a href={(selectedPendingItem.item as LeaveRequestData).attachmentData} download={(selectedPendingItem.item as LeaveRequestData).attachmentName} className="w-full flex items-center justify-between p-5 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all">
                            <div className="flex items-center gap-3"><Paperclip size={20} className="text-blue-600"/><div><p className="text-xs font-bold text-slate-900 dark:text-slate-100">{(selectedPendingItem.item as LeaveRequestData).attachmentName}</p></div></div>
                            <Download size={16} className="text-slate-400"/>
                         </a>
                       )}
                        <div className="bg-slate-100 dark:bg-slate-800 rounded-3xl p-4 border border-slate-200 dark:border-slate-700">
                           <img src={(selectedPendingItem.item as LeaveRequestData).TTD_Karyawan} className="w-full h-auto"/>
                        </div>
                    </div>
                   </>
                )}
              </div>
              <div className="p-8 bg-slate-50 dark:bg-slate-800 border-t border-slate-100 dark:border-slate-800 flex flex-col md:flex-row justify-end gap-4">
                 <button onClick={() => selectedPendingItem.type === 'attendance' ? handleAttendanceAction(selectedPendingItem.item.id, LeaveStatus.REJECTED) : handleLeaveAction(selectedPendingItem.item.id, LeaveStatus.REJECTED)} className="w-full md:w-auto px-8 py-4 bg-rose-600 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-rose-700 transition-all"><XCircle size={18}/> Tolak Berkas</button>
                 <button onClick={() => selectedPendingItem.type === 'attendance' ? handleAttendanceAction(selectedPendingItem.item.id, LeaveStatus.APPROVED) : handleLeaveAction(selectedPendingItem.item.id, LeaveStatus.APPROVED)} className="w-full md:w-auto px-8 py-4 bg-emerald-600 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-emerald-700 transition-all"><CheckCircle2 size={18}/> Setujui & Sahkan</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

const QuickStat = ({ label, value, color, icon, onClick, isDark }: any) => ( 
  <button onClick={onClick} className={`p-8 rounded-[3rem] border shadow-sm text-left flex flex-col justify-between transition-all hover:shadow-xl hover:-translate-y-1 active:scale-[0.98] ${ isDark ? 'bg-slate-900 border-slate-800' : color === 'amber' ? 'bg-amber-50 border-amber-100' : color === 'rose' ? 'bg-rose-50 border-rose-100' : 'bg-blue-50 border-blue-100' }`}> 
    <div className={`w-14 h-14 rounded-2xl flex items-center justify-center mb-6 shadow-sm ${ color === 'amber' ? 'bg-amber-600 text-white' : color === 'rose' ? 'bg-rose-600 text-white' : 'bg-blue-600 text-white' }`}>{icon}</div> 
    <div><p className={`text-[9px] font-black text-slate-500 uppercase tracking-[0.2em] mb-1`}>{label}</p><h4 className={`text-3xl font-black tracking-tighter ${ isDark ? 'text-slate-100' : color === 'amber' ? 'text-amber-700' : color === 'rose' ? 'text-rose-700' : 'text-blue-700' }`}>{value}</h4></div> 
  </button> 
);

const AdminNav = ({ active, onClick, icon, label, badge, isDark }: any) => ( 
  <button onClick={onClick} className={`relative flex items-center justify-between w-full px-6 py-4 rounded-[1.5rem] text-[11px] font-black uppercase tracking-widest transition-all group overflow-hidden ${active ? 'bg-blue-600 text-white shadow-xl shadow-blue-200 translate-x-1' : (isDark ? 'text-slate-500 hover:bg-slate-800/50 hover:text-slate-300' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900')}`}> 
    <div className="flex items-center gap-4">{icon}<span>{label}</span></div> 
    {badge && <span className={`${active ? 'bg-white text-blue-600' : 'bg-rose-600 text-white'} w-6 h-6 rounded-full flex items-center justify-center text-[9px] font-black shadow-lg animate-pulse`}>{badge}</span>} 
  </button> 
);

export default AdminPanel;