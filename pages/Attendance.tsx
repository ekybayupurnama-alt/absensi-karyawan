
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { 
  Camera, MapPin, CheckCircle, ShieldCheck, XCircle, 
  Loader2, Clock, RefreshCcw, Smile, Meh, Frown, ScanFace,
  X, ShieldAlert, Map as MapIcon, ChevronRight, AlertCircle,
  ClipboardCheck, MapPinOff, ArrowRight, Sparkles, Info,
  Fingerprint, Briefcase, Zap, Star, ListChecks, History,
  Calendar as CalendarIcon, BadgeCheck
} from 'lucide-react';
import { User, AttendanceRecord, AttendanceStatus, LeaveStatus, UserRole } from '../types';
import { useNavigate } from 'react-router-dom';
import { apiService } from '../services/api';

const CAMPUS_LOCATIONS = [
  { name: 'Kampus 1 YPIB', lat: -6.732630, lng: 108.536340, radius: 250 },
  { name: 'Kampus 2 YPIB', lat: -6.745841, lng: 108.531731, radius: 250 }
];

const Attendance: React.FC<{ user: User }> = ({ user }) => {
  const navigate = useNavigate();
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [photo, setPhoto] = useState<string | null>(null);
  const [location, setLocation] = useState<{lat: number, lng: number} | null>(null);
  const [detectedCampus, setDetectedCampus] = useState<string | null>(null);
  const [isInside, setIsInside] = useState(false);
  const [status, setStatus] = useState<'idle' | 'scanning' | 'confirming' | 'success'>('idle');
  const [mode, setMode] = useState<'MASUK' | 'PULANG'>('MASUK');
  const [attStatus, setAttStatus] = useState<AttendanceStatus>('HADIR');
  const [outStatus, setOutStatus] = useState<AttendanceStatus>('HADIR');
  const [notes, setNotes] = useState('');
  const [workReport, setWorkReport] = useState('');
  const [mood, setMood] = useState<'HAPPY' | 'NEUTRAL' | 'TIRED' | null>(null);
  const [currentTime, setCurrentTime] = useState(new Date());

  const safeUser = user || { id: 'GUEST', name: 'Pegawai', role: UserRole.EMPLOYEE };

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    const logs = JSON.parse(localStorage.getItem('ypib_admin_attendance_logs') || '[]');
    const today = new Date().toISOString().split('T')[0];
    const hasCheckIn = logs.some((l: any) => l.userId === safeUser.id && l.date === today && l.type === 'MASUK');
    const hasCheckOut = logs.some((l: any) => l.userId === safeUser.id && l.date === today && l.type === 'PULANG');
    
    if (hasCheckIn && !hasCheckOut) {
      setMode('PULANG');
      setOutStatus('HADIR');
    }
    
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition((pos) => {
        const { latitude, longitude } = pos.coords;
        setLocation({ lat: latitude, lng: longitude });
        let inside = false;
        let campusName = null;
        CAMPUS_LOCATIONS.forEach(loc => {
          const d = Math.sqrt(Math.pow(latitude - loc.lat, 2) + Math.pow(longitude - loc.lng, 2)) * 111320; 
          if (d <= loc.radius) { inside = true; campusName = loc.name; }
        });
        setIsInside(inside);
        setDetectedCampus(campusName);
      });
    }
    return () => clearInterval(timer);
  }, [safeUser.id]);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } });
      if (videoRef.current) videoRef.current.srcObject = stream;
    } catch (err) { alert("Izin kamera ditolak."); }
  };

  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const canvas = canvasRef.current;
      const video = videoRef.current;
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      canvas.getContext('2d')?.drawImage(video, 0, 0);
      setPhoto(canvas.toDataURL('image/jpeg', 0.8));
      const stream = video.srcObject as MediaStream;
      stream.getTracks().forEach(t => t.stop());
    }
  };

  const validatePresence = () => {
    if (!photo) { alert("Ambil foto terlebih dahulu."); return; }
    if (mode === 'MASUK' && !isInside && attStatus !== 'DINAS_LUAR') {
      alert("Anda di luar radius kampus. Gunakan status 'DINAS LUAR' jika bertugas.");
      return;
    }
    if (mode === 'PULANG' && (workReport.trim().length < 15 || !mood)) {
      alert("Mohon isi laporan capaian (min 15 karakter) dan indikator mood.");
      return;
    }
    setStatus('confirming');
  };

  const handleSubmit = async () => {
    setStatus('scanning');
    const finalStatus = mode === 'MASUK' ? attStatus : outStatus;
    
    const log: AttendanceRecord = {
      id: `ATT-${Date.now()}`,
      userId: safeUser.id,
      userName: safeUser.name,
      date: currentTime.toISOString().split('T')[0],
      time: currentTime.toLocaleTimeString('id-ID', { hour12: false }),
      type: mode,
      location: detectedCampus || "Luar Radius / Remote",
      latitude: location?.lat,
      longitude: location?.lng,
      status: finalStatus,
      photo: photo || '',
      notes: mode === 'MASUK' ? notes : `[Mood: ${mood}] ${workReport}`,
      Status_Approval: isInside ? LeaveStatus.APPROVED : (finalStatus === 'DINAS_LUAR' ? LeaveStatus.PENDING : LeaveStatus.APPROVED)
    };

    try {
      // 1. Simpan Lokal
      const current = JSON.parse(localStorage.getItem('ypib_admin_attendance_logs') || '[]');
      localStorage.setItem('ypib_admin_attendance_logs', JSON.stringify([log, ...current]));
      
      // 2. Kirim ke Google Sheets via API
      await apiService.recordAttendance(log);
      
      setStatus('success');
      setTimeout(() => navigate('/'), 2000);
    } catch (e) {
      alert("Sinkronisasi gagal, data tersimpan secara lokal.");
      setStatus('success');
      setTimeout(() => navigate('/'), 2000);
    }
  };

  if (status === 'success') return (
    <div className="h-[80vh] flex flex-col items-center justify-center text-center animate-in zoom-in">
      <div className="relative mb-10"><div className="absolute inset-0 bg-emerald-400/30 rounded-full blur-3xl scale-150 animate-pulse"></div><div className="relative w-32 h-32 bg-emerald-500 text-white rounded-full flex items-center justify-center shadow-2xl border-8 border-white"><CheckCircle size={64} className="animate-in slide-in-from-bottom-4" /></div></div>
      <h2 className="text-5xl font-black text-slate-900 tracking-tighter mb-4">{mode === 'MASUK' ? 'Selamat Bekerja!' : 'Hati-hati di Jalan!'}</h2>
      <p className="text-slate-500 font-bold uppercase tracking-[0.2em] text-[10px] mb-8">Data presensi telah tersinkronisasi ke Cloud Server.</p>
    </div>
  );

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in pb-24 px-4">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 bg-white p-10 rounded-[3.5rem] border border-slate-100 shadow-sm relative overflow-hidden">
        <div className="absolute top-0 left-0 w-2 h-full bg-blue-600"></div>
        <div className="relative z-10">
          <h2 className="text-6xl font-black tracking-tighter text-slate-900 leading-none">{currentTime.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })}</h2>
          <div className="flex items-center gap-3 mt-4"><div className="bg-blue-600 text-white p-2 rounded-lg"><CalendarIcon size={16}/></div><p className="text-xs font-black text-slate-500 uppercase tracking-[0.2em]">{currentTime.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p></div>
        </div>
        <div className="relative z-10 flex flex-col items-end gap-3"><div className="flex items-center gap-3 bg-slate-900 text-white px-6 py-3 rounded-2xl shadow-xl border border-slate-800"><Zap size={18} className="fill-yellow-400 text-yellow-400" /><p className="text-[10px] font-black uppercase tracking-widest">Sesi: <span className="text-yellow-400">{mode}</span></p></div><div className="text-[9px] font-black text-slate-400 uppercase tracking-[0.2em]">YPIB Digital Presence</div></div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5 space-y-6">
          <div className="aspect-square bg-slate-950 rounded-[3.5rem] overflow-hidden relative shadow-2xl border-[10px] border-white ring-1 ring-slate-100">
            {photo ? <img src={photo} className="w-full h-full object-cover" /> : <div className="w-full h-full relative"><video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover scale-x-[-1] opacity-70" /><div className="absolute inset-0 flex items-center justify-center p-12 text-center">{!videoRef.current?.srcObject ? <button onClick={startCamera} className="bg-blue-600 px-10 py-6 rounded-3xl text-white text-[11px] font-black uppercase tracking-widest shadow-2xl">Mulai Kamera</button> : <button onClick={capturePhoto} className="mt-auto bg-white text-slate-900 px-10 py-6 rounded-2xl font-black text-[11px] uppercase tracking-widest flex items-center gap-3 shadow-2xl"><ScanFace size={24} className="text-blue-600"/> Capture Wajah</button>}</div></div>}
            {photo && <button onClick={() => setPhoto(null)} className="absolute top-6 right-6 p-4 bg-black/50 backdrop-blur-xl rounded-2xl text-white shadow-xl"><RefreshCcw size={20}/></button>}
          </div>
          <div className={`p-8 rounded-[3rem] border-2 shadow-sm flex items-center gap-6 ${isInside ? 'bg-emerald-50 border-emerald-100' : 'bg-rose-50 border-rose-100'}`}><div className={`w-16 h-16 rounded-[1.8rem] flex items-center justify-center shadow-lg ${isInside ? 'bg-emerald-500 text-white' : 'bg-rose-500 text-white'}`}>{isInside ? <MapPin size={32}/> : <MapPinOff size={32}/>}</div><div className="flex-1 min-w-0"><p className={`text-[9px] font-black uppercase tracking-widest mb-1 ${isInside ? 'text-emerald-600' : 'text-rose-600'}`}>Geospasial Verifikasi</p><h4 className="text-xs font-black tracking-tight text-slate-800 truncate">{isInside ? `Area ${detectedCampus}` : "Luar Radius"}</h4></div></div>
        </div>

        <div className="lg:col-span-7 bg-white p-10 lg:p-14 rounded-[4rem] border border-slate-200 shadow-xl space-y-12 relative overflow-hidden">
           <div className="flex bg-slate-100/80 backdrop-blur-sm p-2 rounded-[2rem] gap-2 border border-slate-200 shadow-inner">
              <button onClick={() => setMode('MASUK')} className={`flex-1 py-5 rounded-[1.5rem] font-black text-[11px] uppercase tracking-widest transition-all ${mode === 'MASUK' ? 'bg-white text-slate-900 shadow-xl' : 'text-slate-400 hover:bg-slate-200/50'}`}><Fingerprint size={18} className={mode === 'MASUK' ? 'text-blue-600' : ''}/> Masuk</button>
              <button onClick={() => setMode('PULANG')} className={`flex-1 py-5 rounded-[1.5rem] font-black text-[11px] uppercase tracking-widest transition-all ${mode === 'PULANG' ? 'bg-white text-slate-900 shadow-xl' : 'text-slate-400 hover:bg-slate-200/50'}`}><Briefcase size={18} className={mode === 'PULANG' ? 'text-blue-600' : ''}/> Pulang</button>
           </div>
           <div className="space-y-10">
              {mode === 'MASUK' ? (
                <div className="space-y-10"><div className="space-y-5"><label className="text-[11px] font-black text-slate-800 uppercase tracking-widest ml-4 flex items-center gap-3"><ShieldCheck size={18} className="text-blue-600" /> Klasifikasi Kedatangan</label><div className="grid grid-cols-1 gap-4">
                       <StatusOption active={attStatus === 'HADIR'} onClick={() => setAttStatus('HADIR')} title="Tepat Waktu" desc="Hadir sesuai jam operasional." icon={<CheckCircle size={22} />} color="emerald" />
                       <StatusOption active={attStatus === 'TERLAMBAT'} onClick={() => setAttStatus('TERLAMBAT')} title="Terlambat" desc="Ada hambatan perjalanan." icon={<Clock size={22} />} color="rose" />
                       <StatusOption active={attStatus === 'DINAS_LUAR'} onClick={() => setAttStatus('DINAS_LUAR')} title="Dinas Luar" desc="Bertugas di lokasi eksternal." icon={<MapIcon size={22} />} color="blue" />
                    </div></div><textarea value={notes} onChange={e => setNotes(e.target.value)} placeholder="Keterangan tambahan..." className="w-full p-8 bg-slate-50 border border-slate-100 rounded-[2.5rem] text-sm font-bold outline-none shadow-inner" rows={3}/></div>
              ) : (
                <div className="space-y-10"><div className="space-y-5"><label className="text-[11px] font-black text-slate-800 uppercase tracking-widest ml-4 flex items-center gap-3"><Star size={18} className="text-blue-600" /> Klasifikasi Kepulangan</label><div className="grid grid-cols-1 gap-4">
                       <StatusOption active={outStatus === 'HADIR'} onClick={() => setOutStatus('HADIR')} title="Selesai Tepat Waktu" desc="Menyelesaikan jam kerja normal." icon={<CheckCircle size={22} />} color="emerald" />
                       <StatusOption active={outStatus === 'LEMBUR'} onClick={() => setOutStatus('LEMBUR')} title="Lembur" desc="Menyelesaikan tugas ekstra." icon={<Star size={22} />} color="amber" />
                    </div></div><textarea value={workReport} onChange={e => setWorkReport(e.target.value)} placeholder="Laporan capaian hari ini..." className="w-full p-8 bg-slate-50 border border-slate-100 rounded-[2.5rem] text-sm font-bold outline-none shadow-inner" rows={4} /><div className="grid grid-cols-3 gap-4">
                       <MoodButton active={mood === 'HAPPY'} onClick={() => setMood('HAPPY')} icon={<Smile size={32}/>} label="SEMANGAT" color="emerald" />
                       <MoodButton active={mood === 'NEUTRAL'} onClick={() => setMood('NEUTRAL')} icon={<Meh size={32}/>} label="BIASA" color="blue" />
                       <MoodButton active={mood === 'TIRED'} onClick={() => setMood('TIRED')} icon={<Frown size={32}/>} label="LELAH" color="rose" />
                    </div></div>
              )}
           </div>
           <button onClick={validatePresence} disabled={status === 'scanning'} className="w-full py-7 bg-slate-900 text-white rounded-[2.5rem] font-black text-[12px] uppercase tracking-[0.3em] shadow-2xl hover:bg-black transition-all active:scale-95 disabled:opacity-50 flex items-center justify-center gap-4 group">{status === 'scanning' ? <Loader2 className="animate-spin" size={24}/> : <><BadgeCheck size={24} className="text-blue-400"/> Kirim Presensi Resmi</>}</button>
        </div>
      </div>

      {status === 'confirming' && (
        <div className="fixed inset-0 z-[1000] bg-slate-950/80 backdrop-blur-2xl flex items-center justify-center p-6 animate-in fade-in"><div className="bg-white w-full max-w-xl rounded-[4rem] p-12 shadow-2xl relative animate-in zoom-in-95">
              <div className="flex flex-col items-center text-center mb-10"><div className="w-24 h-24 bg-blue-600 text-white rounded-[2rem] flex items-center justify-center mb-8 shadow-2xl shadow-blue-200"><Sparkles size={44} className="animate-pulse" /></div><h3 className="text-3xl font-black text-slate-900 tracking-tighter uppercase leading-tight">Konfirmasi Data</h3></div>
              <div className="space-y-3 mb-10">
                 <SummaryItem label="Tipe Sesi" value={mode} color="blue" />
                 <SummaryItem label="Jam Presensi" value={currentTime.toLocaleTimeString('id-ID', { hour12: false })} color="slate" />
                 <SummaryItem label="Klasifikasi" value={(mode === 'MASUK' ? attStatus : outStatus).replace('_', ' ')} color={isInside ? 'emerald' : 'rose'} />
              </div>
              <div className="flex gap-4"><button onClick={() => setStatus('idle')} className="flex-1 py-6 rounded-3xl font-black text-[10px] uppercase tracking-widest text-slate-400 bg-slate-50 border-2 border-slate-100 transition-all active:scale-95">Batal</button><button onClick={handleSubmit} className="flex-1 py-6 rounded-3xl font-black text-[10px] uppercase tracking-widest text-white bg-slate-900 shadow-xl hover:bg-black transition-all active:scale-95 flex items-center justify-center gap-3">Konfirmasi & Kirim <ArrowRight size={16} /></button></div>
        </div></div>
      )}
      <canvas ref={canvasRef} className="hidden" />
    </div>
  );
};

const StatusOption = ({ active, onClick, title, desc, icon, color }: any) => (
  <button type="button" onClick={onClick} className={`p-6 rounded-[2.5rem] border-2 flex items-center gap-6 transition-all text-left group relative overflow-hidden ${active ? (color === 'emerald' ? 'bg-emerald-50 border-emerald-500 shadow-lg' : color === 'rose' ? 'bg-rose-50 border-rose-500 shadow-lg' : color === 'amber' ? 'bg-amber-50 border-amber-500 shadow-lg' : 'bg-blue-50 border-blue-500 shadow-lg') : 'bg-white border-slate-100 hover:bg-slate-50 shadow-sm'}`}><div className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 transition-all duration-500 ${active ? (color === 'emerald' ? 'bg-emerald-500 text-white' : color === 'rose' ? 'bg-rose-500 text-white' : color === 'amber' ? 'bg-amber-500 text-white' : 'bg-blue-500 text-white') : 'bg-slate-50 text-slate-400'}`}>{icon}</div><div className="flex-1 min-w-0"><h5 className={`font-black text-sm uppercase tracking-tight ${active ? 'text-slate-900' : 'text-slate-500'}`}>{title}</h5><p className="text-[10px] font-medium text-slate-400 leading-tight mt-1">{desc}</p></div></button>
);

const MoodButton = ({ active, onClick, icon, label, color }: any) => (
  <button type="button" onClick={onClick} className={`p-7 rounded-[2.5rem] border-2 flex flex-col items-center gap-4 transition-all duration-500 ${active ? (color === 'emerald' ? 'bg-emerald-50 border-emerald-500 text-emerald-700 shadow-xl' : color === 'blue' ? 'bg-blue-50 border-blue-500 text-blue-700 shadow-xl' : 'bg-rose-50 border-rose-500 text-rose-700 shadow-xl') : 'bg-slate-50 border-slate-100 text-slate-300 hover:bg-white'}`}><div className={`transition-transform duration-700 ${active ? 'scale-125 rotate-12' : ''}`}>{React.cloneElement(icon as React.ReactElement<any>, { size: 36 })}</div><span className="text-[9px] font-black tracking-[0.2em]">{label}</span></button>
);

const SummaryItem = ({ label, value, color }: { label: string, value: string, color: 'blue' | 'slate' | 'emerald' | 'rose' }) => (
  <div className="flex items-center justify-between p-5 bg-slate-50 rounded-3xl border border-slate-100"><span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{label}</span><span className={`text-[11px] font-black uppercase tracking-widest px-4 py-1.5 rounded-xl ${color === 'blue' ? 'bg-blue-600 text-white' : color === 'emerald' ? 'bg-emerald-600 text-white' : color === 'rose' ? 'bg-rose-600 text-white' : 'bg-slate-200 text-slate-700'}`}>{value}</span></div>
);

const MapPinOff = ({ size, className }: { size: number, className?: string }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M12 2a8 8 0 0 0-8 8c0 5.4 7.2 11.6 7.6 11.9a1 1 0 0 0 1.2 0c.4-.3 7.6-6.5 7.6-11.9a8 8 0 0 0-8-8z"/><line x1="2" y1="2" x2="22" y2="22"/></svg>
);

export default Attendance;
