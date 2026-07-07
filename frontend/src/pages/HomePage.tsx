import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { GraduationCap, BookOpen, Sparkles, Brain, Mic, QrCode } from "lucide-react";
import { useAuthStore } from "../store/authStore";
import { useEffect } from "react";
import ThemeToggle from "../components/ThemeToggle";

const features = [
  { icon: Brain, title: "AI Face Recognition", desc: "dlib + SVM identifies students from classroom photos instantly" },
  { icon: Mic, title: "Voice Attendance", desc: "Resemblyzer identifies speakers in classroom audio recordings" },
  { icon: QrCode, title: "QR Join System", desc: "Students scan a QR code to auto-enroll in your class" },
];

export default function HomePage() {
  const navigate = useNavigate();
  const { isAuthenticated, role } = useAuthStore();

  // If already logged in, redirect to the right dashboard
  useEffect(() => {
    if (isAuthenticated && role === "teacher") navigate("/teacher/dashboard");
    if (isAuthenticated && role === "student") navigate("/student/dashboard");
  }, [isAuthenticated, role, navigate]);

  return (
    <div className="min-h-screen flex flex-col">
      {/* Nav */}
      <nav className="flex items-center justify-between px-6 py-4 border-b border-themed">
        <motion.div initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-gradient-primary flex items-center justify-center">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          <span className="font-display text-xl gradient-text">SnapClass</span>
        </motion.div>
        <motion.div initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }}>
          <ThemeToggle />
        </motion.div>
      </nav>

      {/* Hero */}
      <main className="flex-1 flex flex-col items-center justify-center px-6 py-16 text-center">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="max-w-3xl mx-auto"
        >
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary-500/15 border border-primary-500/25 text-primary-400 text-sm font-semibold mb-6">
            <Sparkles className="w-3.5 h-3.5" />
            AI-Powered Attendance System
          </div>

          <h1 className="text-5xl md:text-7xl font-display gradient-text mb-6 leading-none">
            SnapClass
          </h1>

          <p className="text-lg md:text-xl text-text-secondary max-w-xl mx-auto mb-12 leading-relaxed">
            Making attendance <span className="text-primary-400 font-semibold">instant</span> using AI.
            Face recognition. Voice ID. QR enrollment. Built for modern classrooms.
          </p>

          {/* Portal buttons */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-lg mx-auto">
            <motion.button
              whileHover={{ scale: 1.03, y: -2 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => navigate("/student/login")}
              className="glass-card p-6 flex flex-col items-center gap-3 text-center cursor-pointer group"
            >
              <div className="w-14 h-14 rounded-2xl bg-primary-500/20 border border-primary-500/30 flex items-center justify-center group-hover:bg-primary-500/30 transition-colors">
                <GraduationCap className="w-7 h-7 text-primary-400" />
              </div>
              <div>
                <p className="font-bold text-lg text-text-primary">I'm a Student</p>
                <p className="text-sm text-text-muted">Login with Face ID</p>
              </div>
              <div className="btn-primary w-full text-sm py-2.5 mt-1">Student Portal →</div>
            </motion.button>

            <motion.button
              whileHover={{ scale: 1.03, y: -2 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => navigate("/teacher/login")}
              className="glass-card p-6 flex flex-col items-center gap-3 text-center cursor-pointer group"
            >
              <div className="w-14 h-14 rounded-2xl bg-secondary/20 border border-secondary/30 flex items-center justify-center group-hover:bg-secondary/30 transition-colors">
                <BookOpen className="w-7 h-7 text-secondary" />
              </div>
              <div>
                <p className="font-bold text-lg text-text-primary">I'm a Teacher</p>
                <p className="text-sm text-text-muted">Login with password</p>
              </div>
              <div className="btn-secondary w-full text-sm py-2.5 mt-1">Teacher Portal →</div>
            </motion.button>
          </div>
        </motion.div>

        {/* Features */}
        <motion.div
          initial={{ opacity: 0, y: 32 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3, duration: 0.6 }}
          className="grid grid-cols-1 md:grid-cols-3 gap-4 max-w-3xl mx-auto mt-20 w-full"
        >
          {features.map(({ icon: Icon, title, desc }) => (
            <div key={title} className="glass-card p-5 text-left">
              <div className="w-10 h-10 rounded-xl bg-gradient-primary flex items-center justify-center mb-3">
                <Icon className="w-5 h-5 text-white" />
              </div>
              <h3 className="font-bold text-text-primary mb-1">{title}</h3>
              <p className="text-sm text-text-muted leading-relaxed">{desc}</p>
            </div>
          ))}
        </motion.div>
      </main>

      <footer className="text-center py-6 text-xs text-text-muted border-t border-surface-border">
        SnapClass v2.0 — Built with FastAPI + React + AI
      </footer>
    </div>
  );
}
