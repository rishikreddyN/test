import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { GraduationCap, Sparkles, LogOut, Plus, BookOpen, BarChart3, Trash2, Loader2 } from "lucide-react";
import { useAuthStore } from "../store/authStore";
import { authService } from "../services/authService";
import { studentService } from "../services/studentService";
import { subjectService } from "../services/subjectService";
import { SubjectCard } from "../components/SubjectCard";
import { StatCard } from "../components/StatCard";
import { EnrollSubjectModal } from "../components/Modals";
import ThemeToggle from "../components/ThemeToggle";

export default function StudentDashboardPage() {
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [showEnroll, setShowEnroll] = useState(false);

  const { data: subjects = [], isLoading } = useQuery({
    queryKey: ["student-subjects"],
    queryFn: studentService.getMySubjects,
  });

  const unenroll = useMutation({
    mutationFn: (subjectId: number) => subjectService.unenroll(subjectId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["student-subjects"] }),
  });

  const handleLogout = async () => {
    await authService.logout();
    navigate("/");
  };

  const totalClasses = subjects.reduce((a: number, s: any) => a + (s.total_classes || 0), 0);
  const totalAttended = subjects.reduce((a: number, s: any) => a + (s.attended || 0), 0);
  const attendanceRate = totalClasses > 0 ? Math.round((totalAttended / totalClasses) * 100) : 0;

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
          <ThemeToggle />
          <div className="flex items-center gap-2 text-sm">
            <div className="w-7 h-7 rounded-full bg-primary-500/20 border border-primary-500/30 flex items-center justify-center text-xs font-bold text-primary-400">
              {user?.name?.charAt(0).toUpperCase()}
            </div>
            <span className="text-themed-secondary hidden sm:block">{user?.name}</span>
          </div>
          <button onClick={handleLogout} className="btn-ghost text-sm py-2 px-3">
            <LogOut className="w-4 h-4" /> Logout
          </button>
        </div>
      </nav>

      <div className="flex-1 max-w-5xl mx-auto w-full px-6 py-8">
        {/* Welcome */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
          <h1 className="text-3xl font-display gradient-text mb-1">
            Welcome back, {user?.name?.split(" ")[0]}! 👋
          </h1>
          <p className="text-text-muted text-sm">Here's your attendance overview</p>
        </motion.div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <StatCard emoji="📚" label="Enrolled" value={subjects.length} />
          <StatCard emoji="🕐" label="Total Classes" value={totalClasses} />
          <StatCard emoji="✅" label="Attended" value={totalAttended} />
          <StatCard emoji="📊" label="Attendance" value={`${attendanceRate}%`} className={
            attendanceRate >= 75 ? "border-green-500/20" : attendanceRate >= 50 ? "border-yellow-500/20" : "border-red-500/20"
          } />
        </div>

        {/* Subjects header */}
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-2xl font-display text-text-primary">My Subjects</h2>
          <button onClick={() => setShowEnroll(true)} className="btn-primary text-sm">
            <Plus className="w-4 h-4" /> Enroll in Subject
          </button>
        </div>

        {/* Subject grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[1,2,3,4].map(i => <div key={i} className="glass-card h-40 animate-pulse" />)}
          </div>
        ) : subjects.length === 0 ? (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass-card p-12 text-center">
            <BookOpen className="w-14 h-14 text-text-muted mx-auto mb-4" />
            <h3 className="text-lg font-bold text-text-primary mb-2">No subjects enrolled</h3>
            <p className="text-text-secondary text-sm mb-5">Ask your teacher for the subject code or scan their QR code.</p>
            <button onClick={() => setShowEnroll(true)} className="btn-primary">
              <Plus className="w-4 h-4" /> Enroll Now
            </button>
          </motion.div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {subjects.map((s: any) => (
              <motion.div key={s.subject_id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                className="glass-card p-5 flex flex-col gap-4">
                {/* Subject info */}
                <div className="flex items-start justify-between">
                  <div>
                    <span className="text-xs font-bold tracking-widest text-primary-400 uppercase">{s.subject_code}</span>
                    <h3 className="text-lg font-bold text-text-primary mt-0.5">{s.name}</h3>
                    <p className="text-sm text-text-muted">Section {s.section}</p>
                  </div>
                  <button onClick={() => unenroll.mutate(s.subject_id)}
                    disabled={unenroll.isPending}
                    className="p-2 rounded-xl text-text-muted hover:text-red-400 hover:bg-red-500/10 transition-colors">
                    {unenroll.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                  </button>
                </div>

                {/* Attendance progress */}
                <div className="flex flex-col gap-2">
                  <div className="flex justify-between text-xs text-text-muted">
                    <span>Attendance</span>
                    <span className="font-bold text-text-primary">
                      {s.attended}/{s.total_classes} classes
                    </span>
                  </div>
                  <div className="h-2 bg-surface-border rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${s.total_classes > 0 ? (s.attended / s.total_classes) * 100 : 0}%` }}
                      transition={{ duration: 0.8, ease: "easeOut" }}
                      className={`h-full rounded-full ${
                        s.total_classes > 0 && (s.attended / s.total_classes) >= 0.75
                          ? "bg-green-500"
                          : s.total_classes > 0 && (s.attended / s.total_classes) >= 0.5
                          ? "bg-yellow-500"
                          : "bg-red-500"
                      }`}
                    />
                  </div>
                  <p className="text-xs text-text-muted">
                    {s.total_classes > 0 ? `${Math.round((s.attended / s.total_classes) * 100)}% attendance` : "No classes yet"}
                  </p>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {showEnroll && (
        <EnrollSubjectModal
          onClose={() => setShowEnroll(false)}
          onEnrolled={() => qc.invalidateQueries({ queryKey: ["student-subjects"] })}
        />
      )}
    </div>
  );
}
