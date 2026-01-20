
import React, { useState, useEffect, useRef } from 'react';
import { 
  Camera, MapPin, CheckCircle, ShieldCheck, 
  Loader2, Clock, RefreshCcw, Smile, Meh, Frown, ScanFace,
  Map as MapIcon, ArrowRight, Sparkles, 
  Briefcase, Zap, Star, Calendar as CalendarIcon, BadgeCheck
} from 'lucide-react';
import { User, AttendanceRecord, AttendanceStatus, LeaveStatus } from '../types';
import { useNavigate } from 'react-router-dom';
import { apiService } from '../services/api';

const SummaryItem = ({ label, value, color }: { label: string, value: string, color: 'blue' | 'slate' | 'emerald' | 'rose' }) => (
  <div className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100">
    <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">{label}</span>
    <span className={`text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-lg ${
      color === 'blue' ? 'bg-blue-600 text-white' : 
      color === 'emerald' ? 'bg-emerald-600 text-white' : 
      color === 'rose' ? 'bg-rose-600 text-white' : 
      'bg-slate-200 text-slate-700'
    }`}>
        {value}
    </span>
  </div>
);

const StatusOption = ({ active, onClick, title, desc, icon, color }: any) => (
  <button 
    type="button" 
    onClick={onClick} 
    className={`p-5 rounded-3xl border-2 flex items-center gap-5 transition-all text-left ${
      active ? (
        color === 'emerald' ? 'bg-emerald-50 border-emerald-500 shadow-md' : 
        color === 'rose' ? 'bg-rose-50 border-rose-500 shadow-md' : 
        'bg-blue-50 border-blue-500 shadow-md'
      ) : 'bg-white border-slate-50 hover:bg-slate-50 shadow-sm'
    }`}
  >
    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 transition-all ${
      active ? (
        color === 'emerald' ? 'bg-emerald-500 text-white' : 
        color === 'rose' ? 'bg-rose-500 text-white' : 
        'bg-blue-500 text-white'
      ) : 'bg-slate-100 text-slate-400'
    }`}>
        {icon}
    </div>
    <div className="flex-1 min-w-0">
        <h5 className={`font-black text-xs uppercase tracking-tight ${active ? 'text-slate-900' : 'text-slate-500'}`}>{title}</h5>
        <p className="text-[9px] font-bold text-slate-400 leading-tight mt-1">{desc}</p>
    </div>
  </button>
);

const MoodButton = ({ active, onClick, icon, label, color }: any) => (
  <button 
    type="button" 
    onClick={onClick} 
    className={`p-5 rounded-3xl border-2 flex flex-col items-center gap-3 transition-all ${
      active ? (
        color === 'emerald' ? 'bg-emerald-50 border-emerald-500 text-emerald-700 shadow-md' : 
        color === 'blue' ? 'bg-blue-50 border-blue-500 text-blue-700 shadow-md' : 
        'bg-rose-50 border-rose-500 text-rose-700 shadow-md'
      ) : 'bg-slate-50 border-slate-50 text-slate-300 hover:bg-white'
    }`}
  >
    <div className={`transition-transform duration-500 ${active ? 'scale-125' : ''}`}>{icon}</div>
    <span className="text-[8px] font-black tracking-widest">{label}</span>
  </button>
);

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

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    const logs = JSON.parse(localStorage.getItem('ypib_admin_attendance_logs') || '[]');
    const today = new Date().toISOString().split('T')[0];
    const hasCheckIn = logs.some((l: any) => l.userId === user.id && l.date === today && l.type === 'MASUK');
    const hasCheckOut = logs.some((l: any) => l.userId === user.id && l.date === today && l.type === 'PULANG');
    
    if (hasCheckIn && !hasCheckOut) setMode('PULANG');
    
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
      }, (err) => console.error(err));
    }
    return () => clearInterval(timer);
  }, [user.id]);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } });
      if (videoRef.current) videoRef.current.srcObject = stream;
    } catch (err) { alert("Akses kamera ditolak."); }
  };

  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const canvas = canvasRef.current;
      const video = videoRef.current;
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      if (ctx) {
          ctx.translate(video.videoWidth, 0);
          ctx.scale(-1, 1);
          ctx.drawImage(video, 0, 0);
      }
      setPhoto(canvas.toDataURL('image/jpeg', 0.8));
      const stream = video.srcObject as MediaStream;
      if (stream) stream.getTracks().forEach(t => t.stop());
    }
  };

  const validatePresence = () => {
    if (!photo) return alert("Mohon ambil foto selfie terlebih dahulu.");
    if (mode === 'MASUK') {
      if (attStatus !== 'DINAS_LUAR' && !isInside) {
        return alert("Anda berada di luar radius kampus. Gunakan status 'DINAS LUAR' jika bertugas.");
      }
    } else {
      if (!workReport.trim()) return alert("Mohon isi laporan capaian hari ini.");
      if (!mood) return alert("Mohon pilih indikator mood.");
    }
    setStatus('confirming');
  };

  const handleSubmit = async () => {
    setStatus('scanning');
    const finalStatus = mode === 'MASUK' ? attStatus : outStatus;
    const log: AttendanceRecord = {
      id: `ATT-${Date.now()}`,
      userId: user.id,
      userName: user.name,
      date: currentTime.toISOString().split('T')[0],
      time: currentTime.toLocaleTimeString('id-ID', { hour12: false }),
      type: mode,
      location: detectedCampus || (finalStatus === 'DINAS_LUAR' ? "Dinas Luar" : "Luar Radius"),
      latitude: location?.lat,
      longitude: location?.lng,
      status: finalStatus,
      photo: photo || '',
      notes: mode === 'MASUK' ? notes : `[Mood: ${mood}] ${workReport}`,
      Status_Approval: (isInside || finalStatus === 'DINAS_LUAR') ? LeaveStatus.APPROVED : LeaveStatus.PENDING
    };

    const res = await apiService.recordAttendance(log);
    const existing = JSON.parse(localStorage.getItem('ypib_admin_attendance_logs') || '[]');
    localStorage.setItem('ypib_admin_attendance_logs', JSON.stringify([log, ...existing]));

    if (res && res.status === 'SUCCESS') {
      setStatus('success');
      setTimeout(() => navigate('/'), 2000);
    } else {
      alert("Sinkronisasi gagal, data tersimpan secara lokal.");
      setStatus('success');
      setTimeout(() => navigate('/'), 2000);
    }
  };

  if (status === 'success') return (
    <div className="h-[80vh] flex flex-col items-center justify-center text-center animate-slide-up">
      <div className="relative mb-10">
        <div className="absolute inset-0 bg-emerald-400/30 rounded-full blur-3xl scale-150 animate-pulse"></div>
        <div className="relative w-32 h-32 bg-emerald-500 text-white rounded-full flex items-center justify-center shadow-2xl border-8 border-white">
            <CheckCircle size={64} className="animate-bounce" />
        </div>
      </div>
      <h2 className="text-4xl font-black text-slate-900 tracking-tighter mb-4">{mode === 'MASUK' ? 'Selamat Bekerja!' : 'Terima Kasih!'}</h2>
      <p className="text-slate-500 font-bold uppercase tracking-[0.2em] text-[10px]">Data presensi resmi telah tercatat.</p>
    </div>
  );

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-slide-up pb-24 px-4">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 bg-white p-10 rounded-[3.5rem] border border-slate-100 shadow-sm relative overflow-hidden">
        <div className="absolute top-0 left-0 w-2 h-full bg-blue-600"></div>
        <div className="relative z-10">
          <h2 className="text-6xl font-black tracking-tighter text-slate-900 leading-none">{currentTime.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })}</h2>
          <div className="flex items-center gap-3 mt-4">
            <div className="bg-blue-600 text-white p-2 rounded-lg"><CalendarIcon size={16}/></div>
            <p className="text-xs font-black text-slate-500 uppercase tracking-[0.2em]">{currentTime.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
          </div>
        </div>
        <div className="relative z-10">
            <div className="bg-slate-900 text-white px-6 py-3 rounded-2xl shadow-xl flex items-center gap-3 border border-slate-800">
                <Zap size={18} className="text-yellow-400 fill-yellow-400" />
                <p className="text-[10px] font-black uppercase tracking-widest">Sesi Aktif: <span className="text-yellow-400">{mode}</span></p>
            </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 space-y-6">
          <div className="aspect-square bg-slate-950 rounded-[3.5rem] overflow-hidden relative shadow-2xl border-[10px] border-white ring-1 ring-slate-100">
            {photo ? (
                <img src={photo} className="w-full h-full object-cover" alt="Captured" />
            ) : (
                <div className="w-full h-full relative">
                    <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover scale-x-[-1] opacity-60" />
                    <div className="absolute inset-0 flex items-center justify-center p-8 text-center">
                        {!videoRef.current?.srcObject ? (
                            <button onClick={startCamera} className="bg-blue-600 px-8 py-5 rounded-2xl text-white text-[11px] font-black uppercase tracking-widest shadow-2xl hover:bg-blue-700 transition-all">Mulai Kamera</button>
                        ) : (
                            <button onClick={capturePhoto} className="bg-white text-slate-900 px-8 py-5 rounded-2xl font-black text-[11px] uppercase tracking-widest flex items-center gap-3 shadow-2xl hover:bg-slate-50 transition-all"><ScanFace size={24} className="text-blue-600"/> Capture Wajah</button>
                        )}
                    </div>
                </div>
            )}
            {photo && <button onClick={() => { setPhoto(null); startCamera(); }} className="absolute top-6 right-6 p-4 bg-black/50 backdrop-blur-xl rounded-2xl text-white shadow-xl"><RefreshCcw size={20}/></button>}
          </div>
          
          <div className={`p-8 rounded-[3rem] border-2 shadow-sm flex items-center gap-6 ${isInside ? 'bg-emerald-50 border-emerald-100' : 'bg-rose-50 border-rose-100'}`}>
            <div className={`w-16 h-16 rounded-[1.8rem] flex items-center justify-center shadow-lg ${isInside ? 'bg-emerald-500 text-white' : 'bg-rose-500 text-white'}`}>
                <MapPin size={32}/>
            </div>
            <div className="flex-1 min-w-0">
                <p className={`text-[9px] font-black uppercase tracking-widest mb-1 ${isInside ? 'text-emerald-600' : 'text-rose-600'}`}>Lokasi</p>
                <h4 className="text-xs font-black tracking-tight text-slate-800 truncate">{isInside ? detectedCampus : "Luar Radius"}</h4>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 bg-white p-10 lg:p-14 rounded-[4rem] border border-slate-200 shadow-xl space-y-12">
           <div className="flex bg-slate-100 p-2 rounded-[2rem] gap-2 shadow-inner border border-slate-100">
              <button onClick={() => setMode('MASUK')} className={`flex-1 py-5 rounded-[1.5rem] font-black text-[11px] uppercase tracking-widest transition-all ${mode === 'MASUK' ? 'bg-white text-slate-900 shadow-xl' : 'text-slate-400 hover:bg-slate-200/50'}`}>Masuk</button>
              <button onClick={() => setMode('PULANG')} className={`flex-1 py-5 rounded-[1.5rem] font-black text-[11px] uppercase tracking-widest transition-all ${mode === 'PULANG' ? 'bg-white text-slate-900 shadow-xl' : 'text-slate-400 hover:bg-slate-200/50'}`}>Pulang</button>
           </div>

           <div className="space-y-10">
              {mode === 'MASUK' ? (
                <div className="space-y-10">
                    <div className="space-y-5">
                        <label className="text-[11px] font-black text-slate-800 uppercase tracking-widest ml-4 flex items-center gap-2"><ShieldCheck size={18} className="text-blue-600" /> Kategori</label>
                        <div className="grid grid-cols-1 gap-4">
                            <StatusOption active={attStatus === 'HADIR'} onClick={() => setAttStatus('HADIR')} title="Hadir Tepat Waktu" desc="Sesuai jadwal harian." icon={<CheckCircle size={24} />} color="emerald" />
                            <StatusOption active={attStatus === 'TERLAMBAT'} onClick={() => setAttStatus('TERLAMBAT')} title="Terlambat" desc="Terdapat hambatan." icon={<Clock size={24} />} color="rose" />
                            <StatusOption active={attStatus === 'DINAS_LUAR'} onClick={() => setAttStatus('DINAS_LUAR')} title="Dinas Luar" desc="Bertugas di luar kampus." icon={<MapIcon size={24} />} color="blue" />
                        </div>
                    </div>
                    <textarea value={notes} onChange={e => setNotes(e.target.value)} placeholder="Catatan tambahan (opsional)..." className="w-full p-8 bg-slate-50 border border-slate-100 rounded-[2.5rem] text-sm font-bold outline-none focus:bg-white shadow-inner" rows={3}/>
                </div>
              ) : (
                <div className="space-y-10">
                    <div className="space-y-5">
                        <label className="text-[11px] font-black text-slate-800 uppercase tracking-widest ml-4 flex items-center gap-2"><Briefcase size={18} className="text-blue-600" /> Sesi Selesai</label>
                        <div className="grid grid-cols-1 gap-4">
                            <StatusOption active={outStatus === 'HADIR'} onClick={() => setOutStatus('HADIR')} title="Selesai Tugas" desc="Telah menyelesaikan jam kerja." icon={<CheckCircle size={24} />} color="emerald" />
                            <StatusOption active={outStatus === 'LEMBUR'} onClick={() => setOutStatus('LEMBUR')} title="Tugas Lembur" desc="Pekerjaan tambahan di luar jam normal." icon={<Star size={24} />} color="amber" />
                        </div>
                    </div>
                    <textarea value={workReport} onChange={e => setWorkReport(e.target.value)} placeholder="Laporan hasil kerja hari ini..." className="w-full p-8 bg-slate-50 border border-slate-100 rounded-[2.5rem] text-sm font-bold outline-none focus:bg-white shadow-inner" rows={4} />
                    <div className="grid grid-cols-3 gap-4">
                        <MoodButton active={mood === 'HAPPY'} onClick={() => setMood('HAPPY')} icon={<Smile size={32}/>} label="HAPPY" color="emerald" />
                        <MoodButton active={mood === 'NEUTRAL'} onClick={() => setMood('NEUTRAL')} icon={<Meh size={32}/>} label="NORMAL" color="blue" />
                        <MoodButton active={mood === 'TIRED'} onClick={() => setMood('TIRED')} icon={<Frown size={32}/>} label="TIRED" color="rose" />
                    </div>
                </div>
              )}
           </div>

           <button onClick={validatePresence} disabled={status === 'scanning'} className="w-full py-7 bg-slate-900 text-white rounded-[2.5rem] font-black text-[12px] uppercase tracking-[0.3em] shadow-2xl hover:bg-black transition-all active:scale-95 disabled:opacity-50 flex items-center justify-center gap-4 group">
              {status === 'scanning' ? <Loader2 className="animate-spin" size={24}/> : <><BadgeCheck size={24} className="text-blue-400"/> Konfirmasi Presensi</>}
           </button>
        </div>
      </div>

      {status === 'confirming' && (
        <div className="fixed inset-0 z-[200] bg-slate-950/80 backdrop-blur-xl flex items-center justify-center p-6 animate-in fade-in">
            <div className="bg-white w-full max-w-lg rounded-[4rem] p-12 shadow-2xl relative animate-slide-up">
              <div className="flex flex-col items-center text-center mb-10">
                <div className="w-24 h-24 bg-blue-600 text-white rounded-[2.5rem] flex items-center justify-center mb-8 shadow-2xl">
                    <Sparkles size={44} className="animate-pulse" />
                </div>
                <h3 className="text-3xl font-black text-slate-900 tracking-tighter uppercase leading-tight">Verifikasi Akhir</h3>
              </div>
              
              <div className="space-y-3 mb-10">
                 <SummaryItem label="Tipe Sesi" value={mode} color="blue" />
                 <SummaryItem label="Waktu" value={currentTime.toLocaleTimeString('id-ID')} color="slate" />
                 <SummaryItem label="Radius" value={isInside ? 'Valid' : 'Luar Area'} color={isInside ? 'emerald' : 'rose'} />
              </div>

              <div className="flex gap-4">
                <button onClick={() => setStatus('idle')} className="flex-1 py-6 rounded-3xl font-black text-[10px] uppercase tracking-widest text-slate-400 bg-slate-50 border border-slate-100 hover:bg-slate-100 transition-all">Batal</button>
                <button onClick={handleSubmit} className="flex-1 py-6 rounded-3xl font-black text-[10px] uppercase tracking-widest text-white bg-slate-900 shadow-xl hover:bg-black transition-all active:scale-95">Ya, Kirim</button>
              </div>
            </div>
        </div>
      )}
      <canvas ref={canvasRef} className="hidden" />
    </div>
  );
};

export default Attendance;
