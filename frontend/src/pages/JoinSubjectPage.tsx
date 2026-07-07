import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Loader2, CheckCircle, XCircle, QrCode, LogIn } from "lucide-react";
import { useAuthStore } from "../store/authStore";
import { subjectService } from "../services/subjectService";

export default function JoinSubjectPage() {
  const { subjectCode } = useParams<{ subjectCode: string }>();
  const { isAuthenticated, role } = useAuthStore();
  const navigate = useNavigate();
  const [status, setStatus] = useState<"loading" | "success" | "error" | "already" | "auth_required">("loading");
  const [subjectName, setSubjectName] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!subjectCode) { navigate("/"); return; }

    if (!isAuthenticated || role !== "student") {
      setStatus("auth_required");
      return;
    }

    (async () => {
      try {
        const result = await subjectService.enrollByCode(subjectCode.toUpperCase());
        setSubjectName(result.name || subjectCode);
        setStatus("success");
        setTimeout(() => navigate("/student/dashboard"), 2000);
      } catch (e: any) {
        const msg = e.response?.data?.detail || "";
        if (msg.toLowerCase().includes("already enrolled")) {
          setStatus("already");
          setSubjectName(subjectCode);
          setTimeout(() => navigate("/student/dashboard"), 2000);
        } else if (msg.toLowerCase().includes("not found")) {
          setStatus("error");
          setMessage("Subject not found. Check the code and try again.");
        } else {
          setStatus("error");
          setMessage(msg || "Enrollment failed");
        }
      }
    })();
  }, [subjectCode, isAuthenticated, role]);

  const icon = {
    loading: <Loader2 className="w-12 h-12 text-primary-400 animate-spin" />,
    success: <CheckCircle className="w-12 h-12 text-green-400" />,
    already: <CheckCircle className="w-12 h-12 text-primary-400" />,
    error: <XCircle className="w-12 h-12 text-red-400" />,
    auth_required: <LogIn className="w-12 h-12 text-secondary" />,
  }[status];

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
        className="glass-card p-10 max-w-sm w-full text-center flex flex-col items-center gap-5">
        <div className="w-16 h-16 rounded-2xl bg-surface-card border border-surface-border flex items-center justify-center">
          <QrCode className="w-8 h-8 text-primary-400" />
        </div>
        {icon}
        <div>
          <h2 className="text-xl font-bold text-text-primary mb-1">
            {status === "loading" && "Enrolling you…"}
            {status === "success" && `Joined ${subjectName}!`}
            {status === "already" && "Already enrolled"}
            {status === "error" && "Enrollment failed"}
            {status === "auth_required" && "Login required"}
          </h2>
          <p className="text-sm text-text-muted">
            {status === "loading" && "Processing your QR enrollment…"}
            {status === "success" && "Redirecting to your dashboard…"}
            {status === "already" && "You're already in this subject. Redirecting…"}
            {status === "error" && message}
            {status === "auth_required" && "Please log in as a student first to join this subject."}
          </p>
        </div>
        {status === "auth_required" && (
          <button onClick={() => navigate(`/student/login`)} className="btn-primary w-full">
            <LogIn className="w-4 h-4" /> Login as Student
          </button>
        )}
        {status === "error" && (
          <button onClick={() => navigate("/")} className="btn-ghost w-full">Back to Home</button>
        )}
      </motion.div>
    </div>
  );
}
