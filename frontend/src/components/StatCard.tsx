import { motion } from "framer-motion";
import { clsx } from "clsx";

interface Props {
  emoji?: string;
  label: string;
  value: string | number;
  className?: string;
}

export function StatCard({ emoji, label, value, className }: Props) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className={clsx("stat-card", className)}
    >
      <p className="text-text-muted text-xs font-semibold uppercase tracking-wider">
        {emoji && <span className="mr-1">{emoji}</span>}
        {label}
      </p>
      <p className="text-2xl font-bold text-text-primary">{value}</p>
    </motion.div>
  );
}
