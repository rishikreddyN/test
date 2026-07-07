import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  BookOpen, BarChart3, History, LogOut, Sparkles, Plus,
  Camera, Mic, Zap, Loader2, X, ChevronDown,
} from "lucide-react";
import { useAuthStore } from "../store/authStore";
import { authService } from "../services/authService";
import { subjectService } from "../services/subjectService";
import { attendanceService, type AttendanceSession } from "../services/attendanceService";
import { SubjectCard } from "../components/SubjectCard";
import { StatCard } from "../components/StatCard";
import { AttendanceResults } from "../components/AttendanceResults";
import { QRShareModal, CreateSubjectModal, ImageUploadZone, VoiceAttendanceModal } from "../components/Modals";
import type { Subject } from "../services/subjectService";
import ThemeToggle from "../components/ThemeToggle";

type Tab = "attendance" | "subjects" | "history";
type Modal = null | "createSubject" | "qr" | "voice";

export default function TeacherDashboardPage() {
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const [tab, setTab] = useState<Tab>("attendance");
  const [modal, setModal] = useState<Modal>(null);
  const [selectedSubject, setSelectedSubject] = useState<Subject | null>(null);
  const [qrSubject, setQrSubject] = useState<Subject | null>(null);
  const [images, setImages] = useState<File[]>([]);
  const [attendanceSession, setAttendanceSession] = useState<AttendanceSession | null>(null);

  const { data: subjects = [], isLoading: loadingSubjects } = useQuery({
    queryKey: ["teacher-subjects"],
    queryFn: subjectService.getSubjects,
  });

  const { data: history = [], isLoading: loadingHistory } = useQuery({
    queryKey: ["attendance-history"],
    queryFn: attendanceService.getHistory,
    enabled: tab === "history",
  });

  const analyzeImages = useMutation({
    mutationFn: () => {
      if (!selectedSubject) throw new Error("Select a subject first");
      return attendanceService.processImages(selectedSubject.subject_id, images);
    },
    onSuccess: (data) => setAttendanceSession(data),
  });

  const confirmAttendance = useMutation({
    mutationFn: () => {
      if (!attendanceSession) throw new Error();
      return attendanceService.confirmAttendance(
        attendanceSession.subject_id, attendanceSession.timestamp, attendanceSession.logs
      );
    },
    onSuccess: () => {
      setAttendanceSession(null);
      setImages([]);
      qc.invalidateQueries({ queryKey: ["attendance-history"] });
    },
  });

  const handleLogout = async () => {
    await authService.logout();
    navigate("/");
  };

  const tabs: { id: Tab; label: string; icon: typeof BookOpen }[] = [
    { id: "attendance", label: "Take Attendance", icon: Camera },
    { id: "subjects", label: "Manage Subjects", icon: BookOpen },
    { id: "history", label: "Records", icon: History },
  ];

  return (
    <div className="min-h-screen flex flex-col">
      {/* Nav */}
      <nav className="sticky top-0 z-40 flex items-center justify-between px-6 py-4 nav-bar">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-gradient-primary flex items-center justify-center">
            <Sparkles className="w-3.5 h-3.5 text-white" />
          </div>
          <span className="font-display text-lg gradient-text">SnapClass</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm text-themed-secondary hidden sm:block">Welcome, <strong className="text-themed-primary">{user?.name}</strong></span>
          <ThemeToggle />
          <button onClick={handleLogout} className="btn-ghost text-sm py-2 px-3">
            <LogOut className="w-4 h-4" /> Logout
          </button>
        </div>
      </nav>

      <div className="flex-1 max-w-6xl mx-auto w-full px-6 py-8">
        {/* Stats row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <StatCard emoji="📚" label="Subjects" value={subjects.length} />
          <StatCard emoji="👥" label="Total Students" value={subjects.reduce((a, s) => a + s.total_students, 0)} />
          <StatCard emoji="🕐" label="Classes Held" value={subjects.reduce((a, s) => a + s.total_classes, 0)} />
          <StatCard emoji="📊" label="Records" value={history.length} />
        </div>

        {/* Tab bar */}
        <div className="flex gap-1 p-1 bg-surface-card rounded-2xl border border-surface-border mb-8">
          {tabs.map(({ id, label, icon: Icon }) => (
            <button key={id} onClick={() => setTab(id)}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 ${
                tab === id ? "bg-primary-500 text-white shadow-glow-primary" : "text-text-muted hover:text-text-primary"
              }`}>
              <Icon className="w-4 h-4" /><span className="hidden sm:block">{label}</span>
            </button>
          ))}
        </div>

        <AnimatePresence mode="wait">
          {/* ── Take Attendance Tab ── */}
          {tab === "attendance" && (
            <motion.div key="attendance" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex flex-col gap-6">
              {subjects.length === 0 ? (
                <div className="glass-card p-10 text-center">
                  <BookOpen className="w-12 h-12 text-text-muted mx-auto mb-3" />
                  <p className="text-text-secondary">No subjects yet. Create one in the Manage Subjects tab.</p>
                </div>
              ) : (
                <>
                  {/* Subject selector */}
                  <div className="glass-card p-4">
                    <label className="text-sm font-semibold text-text-secondary block mb-2">Select Subject</label>
                    <div className="relative">
                      <select value={selectedSubject?.subject_id ?? ""}
                        onChange={e => setSelectedSubject(subjects.find(s => s.subject_id === +e.target.value) ?? null)}
                        className="input-field appearance-none pr-10">
                        <option value="">Choose a subject…</option>
                        {subjects.map(s => (
                          <option key={s.subject_id} value={s.subject_id}>{s.name} — {s.subject_code}</option>
                        ))}
                      </select>
                      <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted pointer-events-none" />
                    </div>
                  </div>

                  {selectedSubject && !attendanceSession && (
                    <div className="glass-card p-6 flex flex-col gap-5">
                      <h3 className="font-bold text-text-primary">Upload Classroom Photos</h3>
                      <ImageUploadZone images={images} onChange={setImages} />
                      <div className="flex gap-3">
                        <button
                          onClick={() => analyzeImages.mutate()}
                          disabled={images.length === 0 || analyzeImages.isPending}
                          className="btn-primary flex-1"
                        >
                          {analyzeImages.isPending ? <><Loader2 className="w-4 h-4 animate-spin" /> Scanning…</> : <><Zap className="w-4 h-4" /> Run Face Analysis</>}
                        </button>
                        <button onClick={() => setModal("voice")} className="btn-secondary px-4">
                          <Mic className="w-4 h-4" />
                        </button>
                      </div>
                      {analyzeImages.isError && (
                        <p className="text-sm text-red-400">{(analyzeImages.error as any)?.response?.data?.detail || "Analysis failed"}</p>
                      )}
                    </div>
                  )}

                  {attendanceSession && (
                    <AttendanceResults
                      session={attendanceSession}
                      onConfirm={() => confirmAttendance.mutate()}
                      onDiscard={() => { setAttendanceSession(null); setImages([]); }}
                      isLoading={confirmAttendance.isPending}
                    />
                  )}
                </>
              )}
            </motion.div>
          )}

          {/* ── Manage Subjects Tab ── */}
          {tab === "subjects" && (
            <motion.div key="subjects" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex flex-col gap-6">
              <div className="flex items-center justify-between">
                <h2 className="text-2xl font-display text-text-primary">My Subjects</h2>
                <button onClick={() => setModal("createSubject")} className="btn-primary text-sm">
                  <Plus className="w-4 h-4" /> New Subject
                </button>
              </div>
              {loadingSubjects ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {[1,2,3].map(i => <div key={i} className="glass-card h-40 animate-pulse" />)}
                </div>
              ) : subjects.length === 0 ? (
                <div className="glass-card p-10 text-center">
                  <BookOpen className="w-12 h-12 text-text-muted mx-auto mb-3" />
                  <p className="text-text-secondary mb-4">No subjects created yet.</p>
                  <button onClick={() => setModal("createSubject")} className="btn-primary text-sm">Create your first subject</button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {subjects.map(s => (
                    <SubjectCard key={s.subject_id} subject={s}
                      onShare={sub => { setQrSubject(sub); setModal("qr"); }}
                      onDelete={async (sub) => {
                        await subjectService.deleteSubject(sub.subject_id);
                        qc.invalidateQueries({ queryKey: ["teacher-subjects"] });
                      }}
                    />
                  ))}
                </div>
              )}
            </motion.div>
          )}

          {/* ── Attendance History Tab ── */}
          {tab === "history" && (
            <motion.div key="history" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex flex-col gap-4">
              <h2 className="text-2xl font-display text-text-primary">Attendance Records</h2>
              {loadingHistory ? (
                <div className="glass-card h-40 animate-pulse" />
              ) : history.length === 0 ? (
                <div className="glass-card p-10 text-center">
                  <History className="w-12 h-12 text-text-muted mx-auto mb-3" />
                  <p className="text-text-secondary">No attendance records yet.</p>
                </div>
              ) : (
                <div className="glass-card overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b border-surface-border">
                          {["Time", "Subject", "Code", "Status"].map(h => (
                            <th key={h} className="text-left px-4 py-3 text-xs font-bold text-text-muted uppercase tracking-wider">{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {history.slice(0, 100).map((r: any, i: number) => (
                          <tr key={i} className="border-b border-surface-border/30 hover:bg-surface-hover transition-colors">
                            <td className="px-4 py-3 text-sm text-text-secondary">{r.time}</td>
                            <td className="px-4 py-3 text-sm font-medium text-text-primary">{r.subject}</td>
                            <td className="px-4 py-3"><span className="badge bg-primary-500/15 text-primary-400 border border-primary-500/20">{r.subject_code}</span></td>
                            <td className="px-4 py-3"><span className={r.is_present ? "badge-present" : "badge-absent"}>{r.is_present ? "✅ Present" : "❌ Absent"}</span></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Modals */}
      {modal === "createSubject" && (
        <CreateSubjectModal onClose={() => setModal(null)} onCreated={() => qc.invalidateQueries({ queryKey: ["teacher-subjects"] })} />
      )}
      {modal === "qr" && qrSubject && (
        <QRShareModal subject={qrSubject} onClose={() => { setModal(null); setQrSubject(null); }} />
      )}
      {modal === "voice" && selectedSubject && (
        <VoiceAttendanceModal
          subjectId={selectedSubject.subject_id}
          onClose={() => setModal(null)}
          onResult={(session) => { setAttendanceSession(session); setModal(null); }}
        />
      )}
    </div>
  );
}
