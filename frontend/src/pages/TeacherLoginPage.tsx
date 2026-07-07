import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { BookOpen, Sparkles, Eye, EyeOff, ArrowLeft, Loader2 } from "lucide-react";
import { authService } from "../services/authService";
import ThemeToggle from "../components/ThemeToggle";

const loginSchema = z.object({
  username: z.string().min(1, "Username required"),
  password: z.string().min(1, "Password required"),
});

const registerSchema = z.object({
  username: z.string().min(3, "Min 3 characters"),
  name: z.string().min(2, "Name required"),
  password: z.string().min(6, "Min 6 characters"),
  password_confirm: z.string(),
}).refine(d => d.password === d.password_confirm, {
  message: "Passwords don't match",
  path: ["password_confirm"],
});

type LoginForm = z.infer<typeof loginSchema>;
type RegisterForm = z.infer<typeof registerSchema>;

export default function TeacherLoginPage() {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const loginForm = useForm<LoginForm>({ resolver: zodResolver(loginSchema) });
  const registerForm = useForm<RegisterForm>({ resolver: zodResolver(registerSchema) });

  const onLogin = async (data: LoginForm) => {
    setError("");
    try {
      await authService.teacherLogin(data);
      navigate("/teacher/dashboard");
    } catch (e: any) {
      setError(e.response?.data?.detail || "Login failed");
    }
  };

  const onRegister = async (data: RegisterForm) => {
    setError("");
    try {
      await authService.teacherRegister(data);
      navigate("/teacher/dashboard");
    } catch (e: any) {
      setError(e.response?.data?.detail || "Registration failed");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      {/* Floating theme toggle */}
      <div className="fixed top-4 right-4 z-50">
        <ThemeToggle />
      </div>
      <div className="w-full max-w-md">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>

          {/* Back link */}
          <Link to="/" className="inline-flex items-center gap-1.5 text-sm text-text-muted hover:text-text-primary mb-8 transition-colors">
            <ArrowLeft className="w-4 h-4" /> Back to Home
          </Link>

          {/* Logo */}
          <div className="flex items-center gap-3 mb-8">
            <div className="w-12 h-12 rounded-2xl bg-secondary/20 border border-secondary/30 flex items-center justify-center">
              <BookOpen className="w-6 h-6 text-secondary" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-primary-400" />
                <span className="text-xs font-bold text-primary-400 uppercase tracking-widest">SnapClass</span>
              </div>
              <h1 className="text-2xl font-display text-text-primary">Teacher Portal</h1>
            </div>
          </div>

          {/* Mode toggle */}
          <div className="flex gap-1 p-1 bg-surface-card rounded-2xl border border-surface-border mb-6">
            {(["login", "register"] as const).map(m => (
              <button key={m} onClick={() => { setMode(m); setError(""); }}
                className={`flex-1 py-2 rounded-xl text-sm font-semibold capitalize transition-all duration-200 ${
                  mode === m ? "bg-primary-500 text-white shadow-glow-primary" : "text-text-muted hover:text-text-primary"
                }`}>{m === "login" ? "Login" : "Register"}
              </button>
            ))}
          </div>

          {/* Error */}
          {error && (
            <div className="mb-4 p-3 bg-red-500/10 border border-red-500/20 rounded-xl text-sm text-red-400">
              {error}
            </div>
          )}

          {/* Login form */}
          {mode === "login" && (
            <motion.form key="login" initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }}
              onSubmit={loginForm.handleSubmit(onLogin)} className="glass-card p-6 flex flex-col gap-4">
              <FormField label="Username" error={loginForm.formState.errors.username?.message}>
                <input {...loginForm.register("username")} placeholder="ananyaroy" className="input-field" />
              </FormField>
              <FormField label="Password" error={loginForm.formState.errors.password?.message}>
                <div className="relative">
                  <input {...loginForm.register("password")} type={showPwd ? "text" : "password"}
                    placeholder="Enter password" className="input-field pr-10" />
                  <button type="button" onClick={() => setShowPwd(p => !p)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-primary">
                    {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </FormField>
              <button type="submit" disabled={loginForm.formState.isSubmitting} className="btn-secondary w-full mt-2">
                {loginForm.formState.isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : "Login →"}
              </button>
            </motion.form>
          )}

          {/* Register form */}
          {mode === "register" && (
            <motion.form key="register" initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }}
              onSubmit={registerForm.handleSubmit(onRegister)} className="glass-card p-6 flex flex-col gap-4">
              <FormField label="Username" error={registerForm.formState.errors.username?.message}>
                <input {...registerForm.register("username")} placeholder="ananyaroy" className="input-field" />
              </FormField>
              <FormField label="Full Name" error={registerForm.formState.errors.name?.message}>
                <input {...registerForm.register("name")} placeholder="Ananya Roy" className="input-field" />
              </FormField>
              <FormField label="Password" error={registerForm.formState.errors.password?.message}>
                <input {...registerForm.register("password")} type="password" placeholder="Min 6 characters" className="input-field" />
              </FormField>
              <FormField label="Confirm Password" error={registerForm.formState.errors.password_confirm?.message}>
                <input {...registerForm.register("password_confirm")} type="password" placeholder="Repeat password" className="input-field" />
              </FormField>
              <button type="submit" disabled={registerForm.formState.isSubmitting} className="btn-secondary w-full mt-2">
                {registerForm.formState.isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : "Create Account →"}
              </button>
            </motion.form>
          )}

        </motion.div>
      </div>
    </div>
  );
}

function FormField({ label, children, error }: { label: string; children: React.ReactNode; error?: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-sm font-semibold text-text-secondary">{label}</label>
      {children}
      {error && <p className="text-xs text-red-400">{error}</p>}
    </div>
  );
}
