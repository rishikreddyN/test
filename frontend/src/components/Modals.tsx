import { useState, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Upload, Camera, Mic, Mic2, Trash2, Zap, Check, AlertCircle } from "lucide-react";
import { subjectService } from "../services/subjectService";
import type { Subject } from "../services/subjectService";
import { attendanceService } from "../services/attendanceService";

// ─── QR Share Modal ───────────────────────────────────────────────────────────
interface QRShareModalProps { subject: Subject; onClose: () => void; }

export function QRShareModal({ subject, onClose }: QRShareModalProps) {
  const qrUrl = subjectService.getQRImageUrl(subject.subject_code);
  const [copied, setCopied] = useState(false);

  const handleCopy = async (text: string) => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <ModalOverlay onClose={onClose}>
      <div className="flex flex-col gap-6">
        <ModalHeader title="Share Class QR" onClose={onClose} />
        <div className="grid grid-cols-2 gap-6">
          <div className="flex flex-col gap-3">
            <h4 className="text-sm font-bold text-text-secondary uppercase tracking-wider">Copy Link</h4>
            <div className="p-3 bg-surface rounded-xl border border-surface-border font-mono text-xs text-text-secondary break-all">
              {`${window.location.origin}/join/${subject.subject_code}`}
            </div>
            <div className="p-3 bg-surface rounded-xl border border-surface-border font-mono text-sm font-bold text-primary-400">
              {subject.subject_code}
            </div>
            <button onClick={() => handleCopy(`${window.location.origin}/join/${subject.subject_code}`)} className="btn-ghost text-sm py-2">
              {copied ? <><Check className="w-4 h-4 text-green-400" /> Copied!</> : "Copy Link"}
            </button>
          </div>
          <div className="flex flex-col items-center gap-3">
            <h4 className="text-sm font-bold text-text-secondary uppercase tracking-wider">Scan to Join</h4>
            <div className="p-2 bg-white rounded-2xl">
              <img src={qrUrl} alt="QR Code" className="w-40 h-40 object-contain" />
            </div>
          </div>
        </div>
      </div>
    </ModalOverlay>
  );
}

// ─── Create Subject Modal ─────────────────────────────────────────────────────
interface CreateSubjectModalProps { onClose: () => void; onCreated: () => void; }

export function CreateSubjectModal({ onClose, onCreated }: CreateSubjectModalProps) {
  const [form, setForm] = useState({ subject_code: "", name: "", section: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true); setError("");
    try {
      await subjectService.createSubject(form);
      onCreated();
      onClose();
    } catch (err: any) {
      setError(err.response?.data?.detail || "Failed to create subject");
    } finally { setLoading(false); }
  };

  return (
    <ModalOverlay onClose={onClose}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-6">
        <ModalHeader title="Create New Subject" onClose={onClose} />
        {error && <ErrorBanner message={error} />}
        <div className="flex flex-col gap-4">
          <InputField label="Subject Code" placeholder="CS101" value={form.subject_code}
            onChange={v => setForm(f => ({ ...f, subject_code: v.toUpperCase() }))} />
          <InputField label="Subject Name" placeholder="Introduction to Computer Science" value={form.name}
            onChange={v => setForm(f => ({ ...f, name: v }))} />
          <InputField label="Section" placeholder="A" value={form.section}
            onChange={v => setForm(f => ({ ...f, section: v }))} />
        </div>
        <button type="submit" className="btn-primary w-full" disabled={loading}>
          {loading ? "Creating…" : "Create Subject"}
        </button>
      </form>
    </ModalOverlay>
  );
}

// ─── Image Upload Zone ────────────────────────────────────────────────────────
interface ImageUploadZoneProps { images: File[]; onChange: (files: File[]) => void; }

export function ImageUploadZone({ images, onChange }: ImageUploadZoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const addFiles = useCallback((files: FileList | File[]) => {
    const valid = Array.from(files).filter(f => f.type.startsWith("image/"));
    onChange([...images, ...valid]);
  }, [images, onChange]);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault(); setDragging(false);
    addFiles(e.dataTransfer.files);
  };

  return (
    <div className="flex flex-col gap-4">
      <div
        onDragOver={e => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
        className={`border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all duration-200 ${
          dragging ? "border-primary-500 bg-primary-500/10" : "border-surface-border hover:border-primary-400 hover:bg-surface-hover"
        }`}
      >
        <Upload className="w-8 h-8 text-text-muted mx-auto mb-3" />
        <p className="text-sm font-medium text-text-secondary">Drop classroom photos here or click to upload</p>
        <p className="text-xs text-text-muted mt-1">JPG, PNG supported</p>
        <input ref={inputRef} type="file" accept="image/*" multiple className="hidden"
          onChange={e => e.target.files && addFiles(e.target.files)} />
      </div>
      {images.length > 0 && (
        <div className="grid grid-cols-4 gap-2">
          {images.map((img, i) => (
            <div key={i} className="relative group rounded-xl overflow-hidden aspect-square">
              <img src={URL.createObjectURL(img)} alt={`Photo ${i+1}`} className="w-full h-full object-cover" />
              <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                <button onClick={() => onChange(images.filter((_, idx) => idx !== i))}
                  className="text-white p-1 rounded-lg hover:bg-red-500/50">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="absolute bottom-1 left-1 bg-black/60 rounded-md px-1 py-0.5 text-xs text-white">
                {i+1}
              </div>
            </div>
          ))}
        </div>
      )}
      {images.length > 0 && (
        <button onClick={() => onChange([])} className="btn-ghost text-sm py-2 text-red-400">
          <Trash2 className="w-4 h-4" /> Clear all photos
        </button>
      )}
    </div>
  );
}

// ─── Voice Attendance Modal ───────────────────────────────────────────────────
interface VoiceModalProps {
  subjectId: number;
  onClose: () => void;
  onResult: (session: any) => void;
}

export function VoiceAttendanceModal({ subjectId, onClose, onResult }: VoiceModalProps) {
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const handleAnalyze = async () => {
    if (!audioFile) return;
    setLoading(true); setError("");
    try {
      const session = await attendanceService.processVoice(subjectId, audioFile);
      onResult(session);
      onClose();
    } catch (err: any) {
      setError(err.response?.data?.detail || "Voice processing failed");
    } finally { setLoading(false); }
  };

  return (
    <ModalOverlay onClose={onClose}>
      <div className="flex flex-col gap-6">
        <ModalHeader title="Voice Attendance" onClose={onClose} />
        <div className="p-4 bg-primary-500/10 border border-primary-500/20 rounded-xl text-sm text-text-secondary">
          <Mic2 className="w-5 h-5 text-primary-400 mb-2" />
          Record students saying "I am present" or "My name is …". AI will identify each speaker.
        </div>
        {error && <ErrorBanner message={error} />}
        <div
          onClick={() => inputRef.current?.click()}
          className="border-2 border-dashed border-surface-border rounded-2xl p-8 text-center cursor-pointer hover:border-secondary hover:bg-secondary/5 transition-all"
        >
          <Mic className="w-8 h-8 text-secondary mx-auto mb-2" />
          <p className="text-sm text-text-secondary">{audioFile ? audioFile.name : "Upload audio file (WAV, MP3)"}</p>
          <input ref={inputRef} type="file" accept="audio/*" className="hidden"
            onChange={e => e.target.files?.[0] && setAudioFile(e.target.files[0])} />
        </div>
        <div className="flex gap-3">
          <button onClick={onClose} className="btn-ghost flex-1">Cancel</button>
          <button onClick={handleAnalyze} className="btn-primary flex-1" disabled={!audioFile || loading}>
            <Zap className="w-4 h-4" />
            {loading ? "Analyzing…" : "Analyze Audio"}
          </button>
        </div>
      </div>
    </ModalOverlay>
  );
}

// ─── Enroll Subject Modal ─────────────────────────────────────────────────────
interface EnrollModalProps { onClose: () => void; onEnrolled: () => void; }

export function EnrollSubjectModal({ onClose, onEnrolled }: EnrollModalProps) {
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleEnroll = async () => {
    if (!code.trim()) return;
    setLoading(true); setError("");
    try {
      await subjectService.enrollByCode(code.trim().toUpperCase());
      onEnrolled();
      onClose();
    } catch (err: any) {
      setError(err.response?.data?.detail || "Enrollment failed");
    } finally { setLoading(false); }
  };

  return (
    <ModalOverlay onClose={onClose}>
      <div className="flex flex-col gap-6">
        <ModalHeader title="Enroll in Subject" onClose={onClose} />
        <p className="text-sm text-text-secondary">Enter the subject code provided by your teacher.</p>
        {error && <ErrorBanner message={error} />}
        <InputField label="Subject Code" placeholder="CS101" value={code}
          onChange={v => setCode(v.toUpperCase())} />
        <div className="flex gap-3">
          <button onClick={onClose} className="btn-ghost flex-1">Cancel</button>
          <button onClick={handleEnroll} className="btn-primary flex-1" disabled={!code || loading}>
            {loading ? "Enrolling…" : "Enroll Now"}
          </button>
        </div>
      </div>
    </ModalOverlay>
  );
}

// ─── Shared sub-components ────────────────────────────────────────────────────
function ModalOverlay({ children, onClose }: { children: React.ReactNode; onClose: () => void }) {
  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4"
        style={{ background: "rgba(0,0,0,0.7)", backdropFilter: "blur(8px)" }}
        onClick={e => e.target === e.currentTarget && onClose()}
      >
        <motion.div
          initial={{ scale: 0.95, y: 12 }}
          animate={{ scale: 1, y: 0 }}
          exit={{ scale: 0.95, opacity: 0 }}
          className="glass-card p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto"
          onClick={e => e.stopPropagation()}
        >
          {children}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

function ModalHeader({ title, onClose }: { title: string; onClose: () => void }) {
  return (
    <div className="flex items-center justify-between">
      <h2 className="text-xl font-bold text-text-primary">{title}</h2>
      <button onClick={onClose} className="p-1.5 rounded-xl hover:bg-surface-border transition-colors">
        <X className="w-5 h-5 text-text-muted" />
      </button>
    </div>
  );
}

function InputField({ label, placeholder, value, onChange, type = "text" }:
  { label: string; placeholder: string; value: string; onChange: (v: string) => void; type?: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-sm font-semibold text-text-secondary">{label}</label>
      <input type={type} placeholder={placeholder} value={value}
        onChange={e => onChange(e.target.value)} className="input-field" />
    </div>
  );
}

function ErrorBanner({ message }: { message: string }) {
  return (
    <div className="flex items-start gap-2 p-3 bg-red-500/10 border border-red-500/20 rounded-xl text-sm text-red-400">
      <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
      {message}
    </div>
  );
}
