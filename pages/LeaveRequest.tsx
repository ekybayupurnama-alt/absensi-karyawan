
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { 
  FileText, Calendar, Send, CheckCircle, Upload, ArrowRight, CloudUpload, Loader2, FolderTree, 
  FileCheck, PenTool, ShieldCheck, BellRing, UserCheck, ChevronRight, X, Sparkles, Clock, 
  AlertCircle, Stethoscope, Briefcase, HeartPulse, Baby, UserMinus, Flame, Trash2,
  RefreshCcw, Info, AlertTriangle
} from 'lucide-react';
import { User, LeaveStatus, LeaveRequestData, UserRole } from '../types';
import { syncToCloud } from '../services/sheetService';
import { Link } from 'react-router-dom';

const SPECIAL_LEAVE_TYPES = [
  { id: 'NIKAH', label: 'Pernikahan Sendiri', days: 3 },
  { id: 'NIKAH_ANAK', label: 'Pernikahan Anak', days: 2 },
  { id: 'DUKA_INTI', label: 'Duka Cita (Keluarga Inti)', days: 3 },
  { id: 'DUKA_LAIN', label: 'Duka Cita (Keluarga Serumah)', days: 1 },
  { id: 'LAHIR', label: 'Istri Melahirkan/Keguguran', days: 2 },
  { id: 'KHITAN', label: 'Khitanan/Baptis Anak', days: 2 },
];

const LeaveRequest: React.FC<{ user: User }> = ({ user }) => {
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [leaveType, setLeaveType] = useState('Cuti Tahunan');
  const [subType, setSubType] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [reason, setReason] = useState('');
  const [attachmentBase64, setAttachmentBase64] = useState<string | null>(null);
  const [attachmentName, setAttachmentName] = useState('');
  const [myRequests, setMyRequests] = useState<LeaveRequestData[]>([]);
  const [notification, setNotification] = useState<{ message: string, type: 'error' | 'info' } | null>(null);
  
  const [stats, setStats] = useState({ tahunanUsed: 0, sakitTotal: 0, izinTotal: 0, quotaTahunan: 12 });
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasSignature, setHasSignature] = useState(false);
  
  const safeUser: User = user || {
    id: 'YPIB-GUEST',
    name: 'Pegawai YPIB',
    department: 'Universitas YPIB',
    jobTitle: 'Karyawan Tetap',
    role: UserRole.EMPLOYEE,
  };

  useEffect(() => {
    try {
      const allStr = localStorage.getItem('ypib_all_leave_requests');
      const all = allStr ? JSON.parse(allStr) : [];
      const filtered = all.filter((r: any) => r.userId === safeUser.id);
      setMyRequests(filtered);
      const approved = filtered.filter((r: any) => r.status === LeaveStatus.APPROVED);
      const tahunan = approved.filter((r: any) => r.type === 'Cuti Tahunan').reduce((acc: number, curr: any) => acc + (curr.totalDays || 0), 0);
      setStats(prev => ({ ...prev, tahunanUsed: tahunan, sakitTotal: approved.filter((r: any) => r.type.includes('Sakit')).length, izinTotal: approved.filter((r: any) => r.type.includes('Izin')).length }));
    } catch(e) { console.error("Gagal memuat data pengajuan:", e); }
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      if (ctx) { ctx.strokeStyle = '#1e40af'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; }
    }
  }, [safeUser.id, submitted]);

  const startDrawing = (e: any) => { setIsDrawing(true); draw(e); };
  const endDrawing = () => { setIsDrawing(false); canvasRef.current?.getContext('2d')?.beginPath(); setHasSignature(true); };
  const draw = (e: any) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current; const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX || (e.touches && e.touches[0] ? e.touches[0].clientX : 0)) - rect.left;
    const y = (e.clientY || (e.touches && e.touches[0] ? e.touches[0].clientY : 0)) - rect.top;
    ctx.lineTo(x, y); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x, y);
  };
  const clearSignature = () => {
    const canvas = canvasRef.current;
    if (canvas) { canvas.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height); setHasSignature(false); }
  };
  const calculateDays = (start: string, end: string) => {
    if (!start || !end) return 0;
    const diff = new Date(end).getTime() - new Date(start).getTime();
    return diff < 0 ? 0 : Math.ceil(diff / (1000 * 60 * 60 * 24)) + 1;
  };
  const totalDays = useMemo(() => calculateDays(startDate, endDate), [startDate, endDate]);

  const validation = useMemo(() => {
    const errors: string[] = [];
    if (!startDate || !endDate) errors.push("Tanggal mulai dan akhir wajib diisi.");
    else if (new Date(endDate) < new Date(startDate)) errors.push("Tanggal akhir tidak boleh mendahului tanggal mulai.");
    if (!reason.trim()) errors.push("Alasan pengajuan wajib diisi.");
    if (!hasSignature) errors.push("Tanda tangan digital wajib.");
    if (leaveType.includes('Sakit') && !attachmentBase64) errors.push("Pengajuan Sakit wajib SKD.");
    return { isValid: errors.length === 0, errors };
  }, [startDate, endDate, reason, hasSignature, leaveType, attachmentBase64]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validation.isValid) { setNotification({ message: validation.errors[0], type: 'error' }); return; }
    setLoading(true);
    const signatureBase64 = canvasRef.current?.toDataURL('image/png');
    const newRequest: LeaveRequestData = {
      id: `LR-${Date.now()}`, userId: safeUser.id, userName: safeUser.name, type: leaveType, subType: subType,
      startDate, endDate, totalDays, reason, status: LeaveStatus.PENDING,
      submittedAt: new Date().toISOString().split('T')[0], 
      attachmentName: attachmentName || undefined, attachmentData: attachmentBase64 || undefined,
      TTD_Karyawan: signatureBase64
    };
    try {
      const all = JSON.parse(localStorage.getItem('ypib_all_leave_requests') || '[]');
      localStorage.setItem('ypib_all_leave_requests', JSON.stringify([newRequest, ...all]));
      await syncToCloud('LEAVE_REQUEST', newRequest);
      setLoading(false); setSubmitted(true); setReason(''); setStartDate(''); setEndDate(''); clearSignature();
      setTimeout(() => setSubmitted(false), 3000);
    } catch(e) { setLoading(false); }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-6 duration-700 pb-20 relative">
      <Link to="/" className="absolute -top-4 -right-4 lg:right-0 w-14 h-14 bg-white rounded-2xl border border-slate-200 shadow-2xl flex items-center justify-center text-slate-400 hover:text-rose-500 hover:rotate-90 transition-all z-50">
         <X size={28} />
      </Link>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 bg-white p-8 rounded-[3rem] border border-slate-100 shadow-sm relative overflow-hidden">
        <div className="absolute top-0 left-0 w-2 h-full bg-blue-600"></div>
        <div className="flex items-center gap-5">
          <div className="w-16 h-16 bg-blue-600 rounded-[1.8rem] flex items-center justify-center text-white shadow-2xl shrink-0"><FileText size={32} /></div>
          <div><h2 className="text-3xl font-black text-slate-900 tracking-tight">Portal E-Birokrasi</h2><p className="text-sm text-slate-500 font-bold italic">Pengajuan Sakit, Izin Khusus, & Cuti Tahunan</p></div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7">
          <div className="bg-white p-10 rounded-[3.5rem] border border-slate-200 shadow-sm relative overflow-hidden">
            {submitted && (<div className="absolute inset-0 bg-emerald-500/95 backdrop-blur-md z-40 flex flex-col items-center justify-center text-white animate-in zoom-in duration-300"><CheckCircle size={80} className="mb-6 animate-bounce" /><h3 className="text-3xl font-black">Terkirim!</h3><p className="text-xs uppercase font-black opacity-70 tracking-widest mt-2">Menunggu validasi Biro Kepegawaian</p></div>)}
            
            <form onSubmit={handleSubmit} className="space-y-8 relative z-10">
               <div className="p-8 bg-blue-50 rounded-[2.5rem] border-2 border-blue-100 shadow-sm">
                  <div className="flex items-center gap-3 text-blue-900 mb-4"><AlertCircle size={20} /><p className="text-xs font-black uppercase tracking-widest">Aturan Akademik & Kepegawaian</p></div>
                  <ul className="space-y-2 text-xs font-bold text-blue-950 leading-relaxed italic">
                    <li className="flex gap-2"><span>•</span> <span>Sakit lebih dari 1 hari wajib melampirkan Surat Dokter (SKD).</span></li>
                    <li className="flex gap-2"><span>•</span> <span>Jatah Cuti Tahunan adalah 12 hari kerja per tahun kalender.</span></li>
                    <li className="flex gap-2"><span>•</span> <span>Izin khusus berlaku untuk pernikahan, kedukaan, dan persalinan.</span></li>
                  </ul>
               </div>

               <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-3">
                    <label className="text-[11px] font-black text-slate-800 uppercase tracking-widest flex items-center gap-2"><UserCheck size={16} className="text-blue-600" /> Kategori Pengajuan</label>
                    <div className="grid grid-cols-2 gap-2">
                       {['Cuti Tahunan', 'Sakit', 'Izin Khusus', 'Dinas Luar'].map(t => (<button key={t} type="button" onClick={() => setLeaveType(t)} className={`py-4 px-4 rounded-2xl text-[10px] font-black uppercase border transition-all ${leaveType === t ? 'bg-slate-900 text-white border-slate-900 shadow-lg' : 'bg-slate-50 text-slate-500 border-slate-100 hover:bg-slate-100'}`}>{t}</button>))}
                    </div>
                  </div>
                  <div className="space-y-3">
                    <label className="text-[11px] font-black text-slate-800 uppercase tracking-widest flex items-center gap-2"><FolderTree size={16} className="text-blue-600" /> Jenis Detail</label>
                    <select value={subType} onChange={e => setSubType(e.target.value)} className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-6 py-4.5 text-sm font-black text-slate-900 outline-none focus:border-blue-600 transition-all shadow-inner">
                       <option value="">-- Pilih Jenis --</option>
                       {leaveType === 'Cuti Tahunan' && <option value="NORMAL">Cuti Tahunan Biasa</option>}
                       {leaveType === 'Sakit' && (<><option value="SKD">Sakit dengan SKD</option><option value="NON_SKD">Sakit Ringan</option></>)}
                       {leaveType === 'Izin Khusus' && SPECIAL_LEAVE_TYPES.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
                       {leaveType === 'Dinas Luar' && <option value="SK_REKTOR">Berdasarkan SK Universitas</option>}
                    </select>
                  </div>
               </div>

               <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-end">
                  <div className="space-y-6">
                    <div className="space-y-2"><label className="text-[10px] font-black text-slate-700 uppercase ml-4 tracking-widest">Tanggal Mulai</label><input type="date" required value={startDate} onChange={e => setStartDate(e.target.value)} className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-6 py-4 text-sm font-bold text-slate-900 shadow-inner" /></div>
                    <div className="space-y-2"><label className="text-[10px] font-black text-slate-700 uppercase ml-4 tracking-widest">Hingga Tanggal</label><input type="date" required value={endDate} onChange={e => setEndDate(e.target.value)} className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-6 py-4 text-sm font-bold text-slate-900 shadow-inner" /></div>
                  </div>
                  <div className={`p-8 rounded-[2rem] flex flex-col items-center justify-center gap-2 shadow-xl transition-colors duration-500 ${totalDays <= 0 ? 'bg-slate-100 text-slate-400' : 'bg-slate-900 text-white'}`}><p className="text-[10px] font-black uppercase tracking-widest opacity-60">Durasi</p><p className="text-4xl font-black">{totalDays}</p><p className="text-[10px] font-black uppercase">Hari</p></div>
               </div>

               <div className="space-y-3"><label className="text-[11px] font-black text-slate-800 uppercase tracking-widest flex items-center gap-2"><FileText size={16} className="text-blue-600" /> Alasan Pengajuan (Wajib)</label><textarea rows={4} required value={reason} onChange={e => setReason(e.target.value)} className="w-full bg-slate-50 border border-slate-100 rounded-[2rem] px-8 py-6 text-sm font-bold text-slate-950 outline-none focus:bg-white focus:ring-4 focus:ring-blue-100 transition-all shadow-inner" placeholder="Tuliskan alasan Anda secara detail..." /></div>
               
               <div className="space-y-4">
                  <label className="text-[11px] font-black text-slate-800 uppercase tracking-widest ml-4">Validasi Tanda Tangan</label>
                  <div className="bg-white border-2 border-slate-100 rounded-[2.5rem] overflow-hidden h-44 shadow-inner relative"><canvas ref={canvasRef} width={800} height={176} onMouseDown={startDrawing} onMouseUp={endDrawing} onMouseMove={draw} onTouchStart={startDrawing} onTouchEnd={endDrawing} onTouchMove={draw} className="w-full h-full block cursor-crosshair relative z-10" />{!hasSignature && <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-20"><PenTool size={48} /></div>}</div>
                  <button type="button" onClick={clearSignature} className="text-[10px] font-black text-rose-700 uppercase flex items-center gap-2 hover:underline"><RefreshCcw size={14}/> Reset Tanda Tangan</button>
               </div>

               <button type="submit" disabled={loading || !validation.isValid} className={`w-full py-6 rounded-[2.5rem] font-black text-[12px] uppercase tracking-[0.25em] shadow-2xl flex items-center justify-center gap-4 transition-all ${!validation.isValid || loading ? 'bg-slate-200 text-slate-400 cursor-not-allowed shadow-none' : 'bg-slate-900 text-white hover:bg-black hover:-translate-y-1 active:scale-95'}`}>{loading ? <Loader2 className="animate-spin" /> : <><Send size={20} className="text-blue-400" /> Kirim Pengajuan Digital</>}</button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LeaveRequest;
