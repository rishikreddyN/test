import { motion } from "framer-motion";
import { Users, BookOpen, Share2, Trash2 } from "lucide-react";
import type { Subject } from "../services/subjectService";

interface Props {
  subject: Subject;
  onShare?: (subject: Subject) => void;
  onDelete?: (subject: Subject) => void;
  onClick?: (subject: Subject) => void;
}

export function SubjectCard({ subject, onShare, onDelete, onClick }: Props) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -3 }}
      className="glass-card p-5 cursor-pointer flex flex-col gap-4"
      onClick={() => onClick?.(subject)}
    >
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <span className="text-xs font-bold tracking-widest text-primary-400 uppercase">
            {subject.subject_code}
          </span>
          <h3 className="text-lg font-bold text-text-primary mt-0.5 leading-tight">
            {subject.name}
          </h3>
          <p className="text-sm text-text-muted">Section {subject.section}</p>
        </div>
        <div className="w-10 h-10 rounded-2xl bg-primary-500/15 border border-primary-500/25 flex items-center justify-center">
          <BookOpen className="w-5 h-5 text-primary-400" />
        </div>
      </div>

      {/* Stats */}
      <div className="flex gap-4">
        <div className="flex items-center gap-1.5 text-sm text-text-secondary">
          <Users className="w-4 h-4 text-primary-400" />
          <span>{subject.total_students} students</span>
        </div>
        <div className="flex items-center gap-1.5 text-sm text-text-secondary">
          <BookOpen className="w-4 h-4 text-secondary" />
          <span>{subject.total_classes} classes</span>
        </div>
      </div>

      {/* Progress bar */}
      <div className="h-1 bg-surface-border rounded-full overflow-hidden">
        <div
          className="h-full rounded-full bg-gradient-primary"
          style={{ width: subject.total_classes > 0 ? "60%" : "0%" }}
        />
      </div>

      {/* Actions */}
      {(onShare || onDelete) && (
        <div className="flex gap-2 pt-1" onClick={(e) => e.stopPropagation()}>
          {onShare && (
            <button
              onClick={() => onShare(subject)}
              className="btn-ghost flex-1 text-sm py-2 px-3"
            >
              <Share2 className="w-4 h-4" />
              Share QR
            </button>
          )}
          {onDelete && (
            <button
              onClick={() => onDelete(subject)}
              className="btn-ghost text-sm py-2 px-3 text-red-400 hover:border-red-500 hover:bg-red-500/10"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      )}
    </motion.div>
  );
}
