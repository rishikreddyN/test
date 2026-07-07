import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, useScroll, useTransform, useInView } from "framer-motion";
import {
  Brain, Mic, QrCode, Camera, Zap, Shield,
  Users, CheckCircle, Sparkles, GraduationCap, BookOpen,
  ArrowRight, ChevronDown, Star, BarChart3, Wifi, Lock,
} from "lucide-react";
import ThemeToggle from "../components/ThemeToggle";

/* ── Floating particle ── */
function Particle({ style }: { style: React.CSSProperties }) {
  return (
    <motion.div
      className="absolute rounded-full pointer-events-none"
      style={style}
      animate={{ y: [0, -30, 0], opacity: [0.1, 0.3, 0.1], scale: [1, 1.2, 1] }}
      transition={{ duration: Math.random() * 4 + 3, repeat: Infinity, ease: "easeInOut", delay: Math.random() * 3 }}
    />
  );
}

/* ── Animated counter ── */
function Counter({ target, suffix = "" }: { target: number; suffix?: string }) {
  const [count, setCount] = useState(0);
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  useEffect(() => {
    if (!inView) return;
    let v = 0;
    const step = target / 60;
    const t = setInterval(() => {
      v += step;
      if (v >= target) { setCount(target); clearInterval(t); }
      else setCount(Math.floor(v));
    }, 16);
    return () => clearInterval(t);
  }, [inView, target]);
  return <span ref={ref}>{count}{suffix}</span>;
}

/* ── Feature card ── */
function FeatureCard({ icon: Icon, title, desc, gradient, delay, badge }: {
  icon: typeof Brain; title: string; desc: string; gradient: string; delay: number; badge?: string;
}) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-60px" });
  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 40 }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.6, delay, ease: "easeOut" }}
      whileHover={{ y: -6, scale: 1.02 }}
      className="glass-card p-7 flex flex-col gap-4 group relative overflow-hidden cursor-default"
    >
      <div className={`absolute -top-12 -right-12 w-36 h-36 rounded-full blur-3xl opacity-0 group-hover:opacity-25 transition-opacity duration-500 ${gradient}`} />
      {badge && (
        <span className="absolute top-4 right-4 text-xs font-bold px-2.5 py-1 rounded-full bg-primary-500/20 text-primary-400 border border-primary-500/30">{badge}</span>
      )}
      <div className={`w-14 h-14 rounded-2xl flex items-center justify-center ${gradient} shadow-lg`}>
        <Icon className="w-7 h-7 text-white" />
      </div>
      <div>
        <h3 className="text-xl font-bold text-themed-primary mb-2">{title}</h3>
        <p className="text-themed-secondary leading-relaxed text-sm">{desc}</p>
      </div>
      <div className="flex items-center gap-1.5 text-xs font-semibold text-primary-400 mt-auto">
        <CheckCircle className="w-3.5 h-3.5" />Production ready
      </div>
    </motion.div>
  );
}

/* ── Step card ── */
function StepCard({ step, title, desc, icon: Icon, delay }: { step: number; title: string; desc: string; icon: typeof Camera; delay: number }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-40px" });
  return (
    <motion.div ref={ref}
      initial={{ opacity: 0, x: -40 }} animate={inView ? { opacity: 1, x: 0 } : {}}
      transition={{ duration: 0.6, delay, ease: "easeOut" }}
      className="flex gap-5 items-start"
    >
      <div className="flex-shrink-0 w-12 h-12 rounded-2xl bg-gradient-primary flex items-center justify-center shadow-glow-primary">
        <Icon className="w-5 h-5 text-white" />
      </div>
      <div>
        <div className="text-xs font-bold text-primary-400 uppercase tracking-widest mb-1">Step {step}</div>
        <h4 className="text-lg font-bold text-themed-primary mb-1">{title}</h4>
        <p className="text-themed-secondary text-sm leading-relaxed">{desc}</p>
      </div>
    </motion.div>
  );
}

/* ── Data ── */
const PARTICLES = Array.from({ length: 18 }, (_, i) => ({
  style: {
    width: `${Math.random() * 8 + 4}px`, height: `${Math.random() * 8 + 4}px`,
    left: `${Math.random() * 100}%`, top: `${Math.random() * 100}%`,
    background: i % 3 === 0 ? "#5865F2" : i % 3 === 1 ? "#EB459E" : "#8B5CF6",
  } as React.CSSProperties,
}));

const FEATURES = [
  { icon: Brain, title: "AI Face Recognition", desc: "dlib + SVM-powered recognition identifies every student in milliseconds. Supports multiple face angles and webcam captures for bulletproof accuracy.", gradient: "bg-gradient-to-br from-blue-500 to-primary-600", badge: "Core AI" },
  { icon: Mic, title: "Voice Attendance", desc: "Resemblyzer voice encoder identifies unique vocal signatures. Upload classroom audio and let the AI mark attendance by voice alone.", gradient: "bg-gradient-to-br from-pink-500 to-secondary" },
  { icon: QrCode, title: "QR Code Enrollment", desc: "Generate shareable QR codes for any subject. Students scan once to auto-enroll — no usernames, no passwords, no friction.", gradient: "bg-gradient-to-br from-violet-500 to-purple-600", badge: "Instant" },
  { icon: Camera, title: "Classroom Photo Scan", desc: "Upload a single classroom photo and the AI detects all present students simultaneously using multi-face non-maximum suppression.", gradient: "bg-gradient-to-br from-emerald-500 to-teal-600" },
  { icon: BarChart3, title: "Real-time Analytics", desc: "Live dashboards show attendance rates, subject breakdowns, and historical trends. Teachers and students both get beautiful insight.", gradient: "bg-gradient-to-br from-orange-500 to-amber-500" },
  { icon: Shield, title: "JWT-Secured Auth", desc: "Teachers log in with credentials. Students log in with their face. All sessions protected by refresh-token rotation and role-based guards.", gradient: "bg-gradient-to-br from-red-500 to-rose-600", badge: "Secure" },
];

const STEPS = [
  { icon: GraduationCap, title: "Student registers once", desc: "Snap a selfie. The AI extracts a 128-dimension face embedding and stores it securely in Supabase." },
  { icon: QrCode, title: "Teacher creates a subject", desc: "Generate a unique QR code for your class. Students scan it to enroll — one tap, done." },
  { icon: Camera, title: "Teacher uploads class photo", desc: "Take one photo of the classroom. The AI scans every face at once using multi-face detection." },
  { icon: CheckCircle, title: "Attendance marked instantly", desc: "Results appear in seconds. Confirm or adjust, then save — attendance is logged automatically." },
];

const STATS = [
  { value: 99, suffix: "%", label: "Recognition accuracy" },
  { value: 2, suffix: "s", label: "Avg. recognition time" },
  { value: 128, suffix: "D", label: "Face embedding dims" },
  { value: 100, suffix: "+", label: "Students per class" },
];

const WORDS = ["Instant.", "Accurate.", "Effortless.", "AI-Powered."];

/* ══════════════════════════════════════════════════════════════ */
export default function LandingPage() {
  const navigate = useNavigate();
  const heroRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: heroRef, offset: ["start start", "end start"] });
  const heroY = useTransform(scrollYProgress, [0, 1], ["0%", "30%"]);
  const heroOpacity = useTransform(scrollYProgress, [0, 0.8], [1, 0]);

  /* Typewriter */
  const [typed, setTyped] = useState("");
  const [wordIdx, setWordIdx] = useState(0);
  const [charIdx, setCharIdx] = useState(0);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const word = WORDS[wordIdx];
    const t = setTimeout(() => {
      if (!deleting) {
        if (charIdx < word.length) { setTyped(word.slice(0, charIdx + 1)); setCharIdx(c => c + 1); }
        else setTimeout(() => setDeleting(true), 1400);
      } else {
        if (charIdx > 0) { setTyped(word.slice(0, charIdx - 1)); setCharIdx(c => c - 1); }
        else { setDeleting(false); setWordIdx(w => (w + 1) % WORDS.length); }
      }
    }, deleting ? 55 : 90);
    return () => clearTimeout(t);
  }, [charIdx, deleting, wordIdx]);

  return (
    <div className="min-h-screen overflow-x-hidden">

      {/* ── NAVBAR ── */}
      <motion.nav
        initial={{ y: -60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.6 }}
        className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-6 md:px-12 py-4 nav-bar"
      >
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-primary flex items-center justify-center shadow-glow-primary">
            <Sparkles className="w-5 h-5 text-white" />
          </div>
          <span className="font-display text-xl gradient-text">SnapClass</span>
        </div>
        <div className="hidden md:flex items-center gap-8 text-sm font-medium text-themed-secondary">
          <a href="#features" className="hover:text-primary-400 transition-colors">Features</a>
          <a href="#how-it-works" className="hover:text-primary-400 transition-colors">How it works</a>
          <a href="#stats" className="hover:text-primary-400 transition-colors">Stats</a>
        </div>
        <div className="flex items-center gap-3">
          <ThemeToggle />
          <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.97 }}
            onClick={() => navigate("/portal")} className="btn-primary text-sm py-2.5 px-5"
          >
            Get Started <ArrowRight className="w-3.5 h-3.5" />
          </motion.button>
        </div>
      </motion.nav>

      {/* ── HERO ── */}
      <section ref={heroRef} className="relative min-h-screen flex flex-col items-center justify-center text-center px-6 pt-24 pb-16 overflow-hidden">
        {/* Particles + glow orbs */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          {PARTICLES.map((p, i) => <Particle key={i} style={p.style} />)}
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary-500/10 rounded-full blur-3xl animate-pulse" />
          <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-secondary/10 rounded-full blur-3xl animate-pulse" style={{ animationDelay: "1.5s" }} />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-violet-500/8 rounded-full blur-3xl" />
        </div>
        {/* Grid dots */}
        <div className="absolute inset-0 opacity-[0.03] pointer-events-none"
          style={{ backgroundImage: `linear-gradient(var(--color-border) 1px, transparent 1px), linear-gradient(90deg, var(--color-border) 1px, transparent 1px)`, backgroundSize: "48px 48px" }}
        />

        <motion.div style={{ y: heroY, opacity: heroOpacity }} className="relative z-10 max-w-5xl mx-auto">
          {/* Badge */}
          <motion.div initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.2 }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary-500/15 border border-primary-500/25 text-primary-400 text-sm font-semibold mb-8"
          >
            <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
            Powered by dlib · SVM · Resemblyzer
            <Zap className="w-3.5 h-3.5" />
          </motion.div>

          {/* Headline */}
          <motion.h1 initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3, duration: 0.7 }}
            className="text-6xl md:text-8xl font-display leading-none mb-4"
          >
            <span className="gradient-text">Attendance</span>
            <br />
            <span className="text-themed-primary">Made </span>
            <span className="gradient-text inline-block min-w-[6ch] text-left">
              {typed}<span className="animate-pulse text-primary-400">|</span>
            </span>
          </motion.h1>

          {/* Subheading */}
          <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}
            className="text-lg md:text-xl text-themed-secondary max-w-2xl mx-auto mb-12 leading-relaxed"
          >
            SnapClass uses <span className="text-primary-400 font-semibold">AI face recognition</span>,{" "}
            <span className="text-secondary font-semibold">voice identification</span>, and{" "}
            <span className="text-violet-400 font-semibold">QR enrollment</span> to take attendance in seconds — no roll calls, no paperwork, no hassle.
          </motion.p>

          {/* CTAs */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.7 }}
            className="flex flex-col sm:flex-row items-center justify-center gap-4"
          >
            <motion.button
              whileHover={{ scale: 1.05, boxShadow: "0 0 40px rgba(88,101,242,0.55)" }}
              whileTap={{ scale: 0.97 }}
              onClick={() => navigate("/portal")}
              className="btn-primary text-lg py-4 px-10 rounded-2xl relative overflow-hidden group"
            >
              <span className="absolute inset-0 bg-white/10 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-500 skew-x-12" />
              <Camera className="w-5 h-5" />
              Start Attendance Now
              <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </motion.button>
            <motion.a href="#features" whileHover={{ scale: 1.03 }} className="btn-ghost text-base py-4 px-8">
              Explore Features <ChevronDown className="w-4 h-4" />
            </motion.a>
          </motion.div>

          {/* Trust row */}
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1 }}
            className="flex flex-wrap items-center justify-center gap-6 mt-14 text-xs text-themed-muted font-medium"
          >
            {[{ icon: Wifi, label: "Runs locally" }, { icon: Lock, label: "No cloud upload" }, { icon: Zap, label: "< 2s per photo" }, { icon: Users, label: "Unlimited students" }, { icon: Shield, label: "JWT secured" }].map(({ icon: Icon, label }) => (
              <div key={label} className="flex items-center gap-1.5"><Icon className="w-3.5 h-3.5 text-primary-400" />{label}</div>
            ))}
          </motion.div>
        </motion.div>

        {/* Scroll bounce */}
        <motion.div className="absolute bottom-8 left-1/2 -translate-x-1/2" animate={{ y: [0, 10, 0] }} transition={{ repeat: Infinity, duration: 1.8 }}>
          <ChevronDown className="w-6 h-6 text-themed-muted" />
        </motion.div>
      </section>

      {/* ── STATS ── */}
      <section id="stats" className="py-20 px-6">
        <div className="max-w-5xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-6">
          {STATS.map(({ value, suffix, label }, i) => (
            <motion.div key={label} initial={{ opacity: 0, scale: 0.8 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true }} transition={{ delay: i * 0.1 }}
              className="glass-card p-6 text-center"
            >
              <div className="text-4xl md:text-5xl font-display gradient-text font-bold mb-2">
                <Counter target={value} suffix={suffix} />
              </div>
              <div className="text-sm text-themed-secondary">{label}</div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ── FEATURES ── */}
      <section id="features" className="py-24 px-6 relative">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-lg h-px bg-gradient-to-r from-transparent via-primary-500/50 to-transparent" />
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-secondary/15 border border-secondary/25 text-secondary text-sm font-semibold mb-5"
            >
              <Star className="w-3.5 h-3.5" /> Everything you need
            </motion.div>
            <motion.h2 initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: 0.1 }}
              className="text-4xl md:text-6xl font-display gradient-text mb-4"
            >
              Packed with AI Features
            </motion.h2>
            <motion.p initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: 0.2 }}
              className="text-lg text-themed-secondary max-w-xl mx-auto"
            >
              Six powerful modules work together to make attendance seamless for both teachers and students.
            </motion.p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {FEATURES.map((f, i) => <FeatureCard key={f.title} {...f} delay={i * 0.08} />)}
          </div>
        </div>
      </section>

      {/* ── HOW IT WORKS ── */}
      <section id="how-it-works" className="py-24 px-6 relative">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-lg h-px bg-gradient-to-r from-transparent via-secondary/50 to-transparent" />
        <div className="max-w-5xl mx-auto grid md:grid-cols-2 gap-16 items-center">
          {/* Steps */}
          <div>
            <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-violet-500/15 border border-violet-500/25 text-violet-400 text-sm font-semibold mb-5"
            >
              <Zap className="w-3.5 h-3.5" /> Simple 4-step workflow
            </motion.div>
            <motion.h2 initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: 0.1 }}
              className="text-4xl md:text-5xl font-display gradient-text mb-10"
            >
              How It Works
            </motion.h2>
            <div className="flex flex-col gap-10">
              {STEPS.map((s, i) => <StepCard key={s.title} step={i + 1} {...s} delay={i * 0.12} />)}
            </div>
          </div>

          {/* Mock demo card */}
          <motion.div initial={{ opacity: 0, x: 60 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ duration: 0.7 }} className="relative">
            <div className="glass-card p-6 relative overflow-hidden">
              <div className="absolute -top-16 -right-16 w-48 h-48 bg-primary-500/20 rounded-full blur-3xl" />
              <div className="absolute -bottom-16 -left-16 w-48 h-48 bg-secondary/20 rounded-full blur-3xl" />
              <div className="relative z-10">
                <div className="flex items-center gap-2 mb-5">
                  <div className="w-7 h-7 rounded-lg bg-gradient-primary flex items-center justify-center">
                    <Sparkles className="w-3.5 h-3.5 text-white" />
                  </div>
                  <span className="font-display text-sm gradient-text">AI Attendance Live</span>
                  <span className="ml-auto flex items-center gap-1 text-xs text-green-400">
                    <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />Live
                  </span>
                </div>
                {/* Fake webcam */}
                <div className="relative aspect-video bg-surface-muted rounded-2xl overflow-hidden mb-4 flex items-center justify-center border border-themed">
                  <div className="absolute inset-0 bg-gradient-to-br from-primary-500/5 to-secondary/5" />
                  <div className="flex flex-col items-center gap-3 text-themed-muted">
                    <Camera className="w-10 h-10 opacity-40" /><span className="text-sm">Webcam Feed</span>
                  </div>
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <motion.div
                      animate={{ opacity: [0.4, 0.9, 0.4], scale: [0.97, 1.02, 0.97] }}
                      transition={{ repeat: Infinity, duration: 2.5 }}
                      className="w-28 h-36 border-2 border-primary-400 border-dashed rounded-[50%]"
                    />
                  </div>
                  <motion.div
                    className="absolute left-0 right-0 h-0.5 bg-gradient-to-r from-transparent via-primary-400 to-transparent"
                    animate={{ top: ["20%", "80%", "20%"] }}
                    transition={{ repeat: Infinity, duration: 2, ease: "linear" }}
                  />
                </div>
                <motion.div animate={{ opacity: [0.7, 1, 0.7] }} transition={{ repeat: Infinity, duration: 2.8 }}
                  className="p-3 rounded-xl bg-green-500/10 border border-green-500/25 flex items-center gap-3"
                >
                  <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0" />
                  <div>
                    <div className="text-sm font-semibold text-green-400">Student recognized!</div>
                    <div className="text-xs text-themed-muted">Confidence: 94.2% · 0.8s</div>
                  </div>
                </motion.div>
              </div>
            </div>
            <motion.div animate={{ y: [0, -8, 0] }} transition={{ repeat: Infinity, duration: 3 }}
              className="absolute -bottom-4 -left-4 glass-card px-4 py-2.5 flex items-center gap-2 shadow-card"
            >
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-pink-500 to-secondary flex items-center justify-center">
                <Mic className="w-4 h-4 text-white" />
              </div>
              <div>
                <div className="text-xs font-bold text-themed-primary">Voice ID Ready</div>
                <div className="text-xs text-themed-muted">256-D embedding</div>
              </div>
            </motion.div>
            <motion.div animate={{ y: [0, 8, 0] }} transition={{ repeat: Infinity, duration: 3.5, delay: 0.5 }}
              className="absolute -top-4 -right-4 glass-card px-4 py-2.5 flex items-center gap-2 shadow-card"
            >
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center">
                <QrCode className="w-4 h-4 text-white" />
              </div>
              <div>
                <div className="text-xs font-bold text-themed-primary">QR Generated</div>
                <div className="text-xs text-themed-muted">Scan to enroll</div>
              </div>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* ── FINAL CTA ── */}
      <section className="py-28 px-6 relative">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-lg h-px bg-gradient-to-r from-transparent via-primary-500/40 to-transparent" />
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="w-96 h-96 bg-primary-500/10 rounded-full blur-3xl" />
        </div>
        <motion.div initial={{ opacity: 0, scale: 0.9 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true }} transition={{ duration: 0.6 }}
          className="max-w-3xl mx-auto text-center relative z-10"
        >
          <div className="text-6xl mb-6">🎓</div>
          <h2 className="text-4xl md:text-6xl font-display gradient-text mb-6">
            Ready to Transform<br />Your Classroom?
          </h2>
          <p className="text-lg text-themed-secondary mb-10 max-w-xl mx-auto">
            Join the AI revolution in attendance tracking. Setup takes under 2 minutes.
          </p>
          <motion.button
            whileHover={{ scale: 1.06, boxShadow: "0 0 50px rgba(88,101,242,0.5)" }}
            whileTap={{ scale: 0.97 }}
            onClick={() => navigate("/portal")}
            className="btn-primary text-xl py-5 px-12 rounded-2xl relative overflow-hidden group"
          >
            <span className="absolute inset-0 bg-white/10 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-500 skew-x-12" />
            <Sparkles className="w-5 h-5" />
            Start Attendance
            <ArrowRight className="w-5 h-5 group-hover:translate-x-2 transition-transform" />
          </motion.button>
          <div className="flex items-center justify-center gap-6 mt-10 text-xs text-themed-muted">
            <span className="flex items-center gap-1.5"><CheckCircle className="w-3.5 h-3.5 text-green-400" />No signup needed</span>
            <span className="flex items-center gap-1.5"><CheckCircle className="w-3.5 h-3.5 text-green-400" />100% local AI</span>
            <span className="flex items-center gap-1.5"><CheckCircle className="w-3.5 h-3.5 text-green-400" />Open source ready</span>
          </div>
        </motion.div>
      </section>

      {/* ── FOOTER ── */}
      <footer className="py-8 px-6 border-t border-themed text-center">
        <div className="flex items-center justify-center gap-2 mb-2">
          <div className="w-6 h-6 rounded-lg bg-gradient-primary flex items-center justify-center">
            <Sparkles className="w-3 h-3 text-white" />
          </div>
          <span className="font-display text-sm gradient-text">SnapClass</span>
        </div>
        <p className="text-xs text-themed-muted">SnapClass v2.0 — Built with FastAPI · React · dlib · Resemblyzer · Supabase</p>
      </footer>
    </div>
  );
}
