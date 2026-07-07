import { motion, AnimatePresence } from "framer-motion";
import { X, CheckCircle, XCircle, Save, Trash2 } from "lucide-react";
import type { AttendanceSession } from "../services/attendanceService";
import { clsx } from "clsx";

interface Props {
  session: AttendanceSession;
  onConfirm: () => void;
  onDiscard: () => void;
  isLoading?: boolean;
}

export function AttendanceResults({ session, onConfirm, onDiscard, isLoading }: Props) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-card p-6 flex flex-col gap-6"
    >
      {/* Header stats */}
      <div className="flex items-center justify-between">
        <h3 className="text-xl font-bold text-text-primary">Attendance Results</h3>
        <div className="flex gap-3">
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-green-500/15 border border-green-500/20">
            <CheckCircle className="w-4 h-4 text-green-400" />
            <span className="text-sm font-bold text-green-400">{session.total_present} Present</span>
          </div>
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-500/15 border border-red-500/20">
            <XCircle className="w-4 h-4 text-red-400" />
            <span className="text-sm font-bold text-red-400">{session.total_absent} Absent</span>
          </div>
        </div>
      </div>

      <p className="text-sm text-text-muted">
        Please review before confirming. Session: {session.timestamp}
      </p>

      {/* Table */}
      <div className="overflow-x-auto rounded-xl border border-surface-border">
        <table className="w-full">
          <thead>
            <tr className="border-b border-surface-border">
              <th className="text-left px-4 py-3 text-xs font-bold text-text-muted uppercase tracking-wider">Student</th>
              <th className="text-left px-4 py-3 text-xs font-bold text-text-muted uppercase tracking-wider">Status</th>
              <th className="text-left px-4 py-3 text-xs font-bold text-text-muted uppercase tracking-wider">Source</th>
              <th className="text-left px-4 py-3 text-xs font-bold text-text-muted uppercase tracking-wider">Confidence</th>
            </tr>
          </thead>
          <tbody>
            {session.entries.map((entry, i) => (
              <tr
                key={entry.student_id}
                className={clsx(
                  "border-b border-surface-border/50 transition-colors",
                  i % 2 === 0 ? "bg-transparent" : "bg-surface-card/30"
                )}
              >
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-full bg-primary-500/20 flex items-center justify-center text-xs font-bold text-primary-400">
                      {entry.name.charAt(0).toUpperCase()}
                    </div>
                    <span className="text-sm font-medium text-text-primary">{entry.name}</span>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <span className={clsx(
                    "badge",
                    entry.status === "present" ? "badge-present" : "badge-absent"
                  )}>
                    {entry.status === "present" ? "✅ Present" : "❌ Absent"}
                  </span>
                </td>
                <td className="px-4 py-3 text-sm text-text-secondary">{entry.source ?? "—"}</td>
                <td className="px-4 py-3 text-sm text-text-secondary">
                  {entry.confidence != null ? `${(entry.confidence * 100).toFixed(1)}%` : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Action buttons */}
      <div className="flex gap-3">
        <button onClick={onDiscard} className="btn-ghost flex-1" disabled={isLoading}>
          <Trash2 className="w-4 h-4" />
          Discard
        </button>
        <button onClick={onConfirm} className="btn-primary flex-1" disabled={isLoading}>
          <Save className="w-4 h-4" />
          {isLoading ? "Saving…" : "Confirm & Save"}
        </button>
      </div>
    </motion.div>
  );
}
