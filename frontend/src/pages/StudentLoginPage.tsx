import { useRef, useState, useCallback, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Camera, GraduationCap, Sparkles, ArrowLeft, Loader2, UserPlus, RefreshCw, Mic } from "lucide-react";
import { authService } from "../services/authService";
import ThemeToggle from "../components/ThemeToggle";

type Stage = "camera" | "recognizing" | "not_found" | "registering";

export default function StudentLoginPage() {
  const navigate = useNavigate();
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [stage, setStage] = useState<Stage>("camera");
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [error, setError] = useState("");
  const [capturedBlob, setCapturedBlob] = useState<Blob | null>(null);
  const [capturedDataUrl, setCapturedDataUrl] = useState<string>("");

  // Registration form state
  const [regName, setRegName] = useState("");
  const [voiceFile, setVoiceFile] = useState<File | null>(null);
  const [regLoading, setRegLoading] = useState(false);
  const voiceRef = useRef<HTMLInputElement>(null);

  // Start webcam
  const startCamera = useCallback(async () => {
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480, facingMode: "user" } });
      setStream(s);
      if (videoRef.current) videoRef.current.srcObject = s;
    } catch {
      setError("Camera access denied. Please allow camera permissions.");
    }
  }, []);

  useEffect(() => {
    startCamera();
    return () => stream?.getTracks().forEach(t => t.stop());
  }, []);

  const stopCamera = () => stream?.getTracks().forEach(t => t.stop());

  // Capture snapshot → attempt face login
  const capture = async () => {
    if (!videoRef.current || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d")!;
    canvas.width = videoRef.current.videoWidth;
    canvas.height = videoRef.current.videoHeight;
    ctx.drawImage(videoRef.current, 0, 0);

    canvas.toBlob(async (blob) => {
      if (!blob) return;
      const dataUrl = canvas.toDataURL("image/jpeg");
      setCapturedBlob(blob);
      setCapturedDataUrl(dataUrl);
      setStage("recognizing");
      setError("");

      try {
        const file = new File([blob], "face.jpg", { type: "image/jpeg" });
        const result = await authService.studentFaceLogin(file);
        if (result.recognized) {
          stopCamera();
          navigate("/student/dashboard");
        } else {
          setStage("not_found");
        }
      } catch (e: any) {
        const msg = e.response?.data?.detail || "Recognition failed";
        setError(msg);
        setStage("not_found");
      }
    }, "image/jpeg", 0.95);
  };

  const retryCapture = () => {
    setCapturedBlob(null);
    setCapturedDataUrl("");
    setError("");
    setStage("camera");
    startCamera();
  };

  // Register new student
  const handleRegister = async () => {
    if (!regName.trim() || !capturedBlob) return;
    setRegLoading(true); setError("");
    try {
      const imageFile = new File([capturedBlob], "face.jpg", { type: "image/jpeg" });
      await authService.studentRegister(regName.trim(), imageFile, voiceFile || undefined);
      stopCamera();
      navigate("/student/dashboard");
    } catch (e: any) {
      setError(e.response?.data?.detail || "Registration failed");
    } finally { setRegLoading(false); }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      {/* Floating theme toggle */}
      <div className="fixed top-4 right-4 z-50">
        <ThemeToggle />
      </div>
      <div className="w-full max-w-lg">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <Link to="/" className="inline-flex items-center gap-1.5 text-sm text-text-muted hover:text-text-primary mb-8 transition-colors">
            <ArrowLeft className="w-4 h-4" /> Back to Home
          </Link>

          <div className="flex items-center gap-3 mb-8">
            <div className="w-12 h-12 rounded-2xl bg-primary-500/20 border border-primary-500/30 flex items-center justify-center">
              <GraduationCap className="w-6 h-6 text-primary-400" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-primary-400" />
                <span className="text-xs font-bold text-primary-400 uppercase tracking-widest">SnapClass</span>
              </div>
              <h1 className="text-2xl font-display text-text-primary">Student Portal</h1>
            </div>
          </div>

          {error && (
            <div className="mb-4 p-3 bg-red-500/10 border border-red-500/20 rounded-xl text-sm text-red-400">{error}</div>
          )}

          {/* Camera view */}
          <AnimatePresence mode="wait">
            {stage === "camera" && (
              <motion.div key="camera" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="glass-card overflow-hidden">
                <div className="relative aspect-video bg-surface">
                  <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
                  {/* Face guide overlay */}
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <div className="w-48 h-56 border-2 border-primary-400/60 rounded-[50%] border-dashed animate-pulse-slow" />
                  </div>
                  <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/80 to-transparent">
                    <p className="text-sm text-white/80 text-center mb-3">Centre your face in the oval</p>
                    <button onClick={capture} className="btn-primary w-full">
                      <Camera className="w-4 h-4" /> Capture & Login
                    </button>
                  </div>
                </div>
                <canvas ref={canvasRef} className="hidden" />
              </motion.div>
            )}

            {stage === "recognizing" && (
              <motion.div key="recognizing" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                className="glass-card overflow-hidden">
                <img src={capturedDataUrl} alt="captured" className="w-full aspect-video object-cover opacity-50" />
                <div className="p-6 flex flex-col items-center gap-3">
                  <Loader2 className="w-8 h-8 text-primary-400 animate-spin" />
                  <p className="text-text-secondary font-medium">AI is scanning your face…</p>
                </div>
              </motion.div>
            )}

            {stage === "not_found" && (
              <motion.div key="notfound" initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }}
                className="glass-card p-6 flex flex-col gap-5">
                <div className="flex gap-3">
                  <img src={capturedDataUrl} alt="captured" className="w-24 h-24 rounded-2xl object-cover border border-surface-border" />
                  <div>
                    <h3 className="font-bold text-text-primary mb-1">Face not recognized</h3>
                    <p className="text-sm text-text-secondary">You might be a new student. Register below or retry.</p>
                  </div>
                </div>
                <button onClick={retryCapture} className="btn-ghost text-sm py-2.5">
                  <RefreshCw className="w-4 h-4" /> Try Again
                </button>
                <button onClick={() => setStage("registering")} className="btn-primary">
                  <UserPlus className="w-4 h-4" /> Register New Profile
                </button>
              </motion.div>
            )}

            {stage === "registering" && (
              <motion.div key="registering" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
                className="glass-card p-6 flex flex-col gap-5">
                <div className="flex items-center gap-3">
                  <img src={capturedDataUrl} alt="captured" className="w-16 h-16 rounded-2xl object-cover border border-primary-500/30" />
                  <div>
                    <h3 className="font-bold text-text-primary">Register New Profile</h3>
                    <p className="text-xs text-text-muted">Your face photo is ready</p>
                  </div>
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-semibold text-text-secondary">Your Full Name</label>
                  <input value={regName} onChange={e => setRegName(e.target.value)}
                    placeholder="E.g. Hamza Rizvi" className="input-field" />
                </div>
                <div className="p-4 bg-surface-card rounded-xl border border-surface-border">
                  <div className="flex items-center gap-2 mb-2">
                    <Mic className="w-4 h-4 text-secondary" />
                    <span className="text-sm font-semibold text-text-primary">Voice Enrollment (Optional)</span>
                  </div>
                  <p className="text-xs text-text-muted mb-3">Record audio to enable voice attendance</p>
                  <button onClick={() => voiceRef.current?.click()} className="btn-ghost text-sm py-2 w-full">
                    {voiceFile ? `✓ ${voiceFile.name}` : "Upload Voice Sample (WAV/MP3)"}
                  </button>
                  <input ref={voiceRef} type="file" accept="audio/*" className="hidden"
                    onChange={e => e.target.files?.[0] && setVoiceFile(e.target.files[0])} />
                </div>
                <button onClick={handleRegister} disabled={!regName.trim() || regLoading} className="btn-primary w-full">
                  {regLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Create Profile & Login"}
                </button>
                <button onClick={() => setStage("not_found")} className="text-sm text-text-muted hover:text-text-primary transition-colors">← Back</button>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </div>
    </div>
  );
}
