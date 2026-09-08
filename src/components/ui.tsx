"use client";

import React, { useState, useEffect } from "react";
import type { BuildStatus, ReadinessStatus } from "@/lib/types";
import { Eye, EyeOff, Copy, Check, X, Loader2 } from "lucide-react";

export function StatCard({
  label,
  value,
  tone = "idle",
  subtext,
}: {
  label: string;
  value: string | number;
  tone?: "idle" | "success" | "danger" | "building";
  subtext?: string;
}) {
  const badgeClass = {
    idle: "badge-idle",
    success: "badge-live",
    danger: "bg-rose-50 dark:bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-200 dark:border-rose-500/30",
    building: "badge-building",
  }[tone];

  const dotColor = {
    idle: "bg-slate-400",
    success: "bg-emerald-500",
    danger: "bg-rose-500",
    building: "bg-blue-500",
  }[tone];

  return (
    <div className="light-card p-5 flex flex-col justify-between">
      <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 uppercase font-semibold tracking-wider">
        <span>{label}</span>
        <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${badgeClass}`}>
          <span className={`w-1.5 h-1.5 rounded-full ${dotColor} ${tone === "building" ? "pulse-dot" : ""}`} />
          {tone.toUpperCase()}
        </span>
      </div>
      <div className="mt-3 text-3xl font-extrabold text-slate-900 dark:text-white mono tracking-tight">
        {value}
      </div>
      {subtext && (
        <div className="mt-1 text-[12px] text-slate-500 dark:text-slate-400 truncate">
          {subtext}
        </div>
      )}
    </div>
  );
}

const BUILD_STATUS_MAP: Record<
  BuildStatus,
  { badge: string; dot: string; label: string }
> = {
  queued: { badge: "badge-idle", dot: "bg-slate-400", label: "Queued" },
  running: { badge: "badge-building", dot: "bg-blue-500 pulse-dot", label: "Running" },
  success: { badge: "badge-live", dot: "bg-emerald-500", label: "Success" },
  failed: { badge: "bg-rose-50 dark:bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-200 dark:border-rose-500/30", dot: "bg-rose-500", label: "Failed" },
  cancelled: { badge: "badge-idle", dot: "bg-slate-400", label: "Cancelled" },
  blocked: { badge: "badge-warning", dot: "bg-amber-500", label: "Blocked" },
};

export function BuildStatusBadge({ status }: { status: BuildStatus }) {
  const info = BUILD_STATUS_MAP[status] ?? {
    badge: "badge-idle",
    dot: "bg-slate-400",
    label: status,
  };

  return (
    <span className={`inline-flex items-center gap-1.5 text-[12px] font-semibold px-2.5 py-0.5 rounded-full border ${info.badge}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${info.dot}`} />
      {info.label}
    </span>
  );
}

export function ReadinessBar({
  label,
  pct,
}: {
  label: string;
  pct: number;
}) {
  const status: ReadinessStatus =
    pct >= 90 ? "ready" : pct >= 60 ? "warning" : "blocked";
  const barColor = {
    ready: "bg-[#00C853]",
    warning: "bg-amber-500",
    blocked: "bg-rose-500",
  }[status];

  return (
    <div>
      <div className="flex items-center justify-between text-[12px] mb-1.5">
        <span className="text-slate-600 dark:text-slate-400 font-medium">{label}</span>
        <span className="mono text-slate-900 dark:text-white font-bold">{pct}%</span>
      </div>
      <div className="h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden border border-slate-200/80 dark:border-slate-700/80">
        <div
          className={`h-full rounded-full transition-all duration-500 ease-out ${barColor}`}
          style={{ width: `${Math.max(pct, 4)}%` }}
        />
      </div>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
  icon,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
  icon?: React.ReactNode;
}) {
  return (
    <div className="border-2 border-dashed border-slate-200 dark:border-[#232a3b] bg-white/70 dark:bg-[#161b26]/50 px-6 py-12 text-center rounded-2xl transition-colors hover:border-slate-300 dark:hover:border-slate-700">
      {icon && <div className="mb-3 flex justify-center text-slate-400 dark:text-slate-500">{icon}</div>}
      <p className="text-[15px] text-slate-900 dark:text-white font-bold">{title}</p>
      <p className="text-[13px] text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto leading-relaxed">
        {description}
      </p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Button({
  children,
  variant = "primary",
  size = "md",
  loading = false,
  className = "",
  disabled,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "danger" | "success" | "ghost";
  size?: "sm" | "md" | "lg";
  loading?: boolean;
}) {
  const sizeStyles = {
    sm: "px-3 py-1.5 text-[12px] rounded-lg",
    md: "px-4 py-2 text-[13px] rounded-[10px]",
    lg: "px-5 py-2.5 text-[14px] rounded-[12px]",
  }[size];

  const variantStyles = {
    primary:
      "bg-gradient-to-r from-[#00C853] via-[#4285F4] to-[#0071E3] text-white font-semibold shadow-md shadow-blue-500/25 hover:shadow-lg hover:shadow-blue-500/35 hover:-translate-y-0.5 active:translate-y-0",
    secondary:
      "bg-white dark:bg-[#181c26] border border-slate-200 dark:border-[#262c3b] text-slate-800 dark:text-slate-200 font-medium shadow-xs hover:bg-slate-50 dark:hover:bg-[#202636] hover:border-slate-300 dark:hover:border-[#384259] active:bg-slate-100",
    danger:
      "bg-rose-600 text-white font-semibold shadow-md shadow-rose-500/25 hover:bg-rose-700 active:bg-rose-800",
    success:
      "bg-[#00C853] text-white font-semibold shadow-md shadow-emerald-500/25 hover:bg-emerald-600 active:bg-emerald-700",
    ghost:
      "bg-transparent text-slate-600 dark:text-slate-400 font-medium hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-[#181c26]",
  }[variant];

  return (
    <button
      {...props}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 font-sans transition-all duration-150 active:scale-[0.98] disabled:opacity-45 disabled:cursor-not-allowed disabled:transform-none cursor-pointer select-none ${sizeStyles} ${variantStyles} ${className}`}
    >
      {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
      {children}
    </button>
  );
}

export function SecretInput({
  value,
  onChange,
  placeholder,
  className = "",
  disabled = false,
  allowCopy = true,
}: {
  value: string;
  onChange?: (val: string) => void;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
  allowCopy?: boolean;
}) {
  const [show, setShow] = useState(false);
  const [copied, setCopied] = useState(false);

  function handleCopy() {
    if (!value) return;
    navigator.clipboard.writeText(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <div className={`relative flex items-center ${className}`}>
      <input
        type={show ? "text" : "password"}
        value={value}
        onChange={(e) => onChange?.(e.target.value)}
        placeholder={placeholder}
        disabled={disabled}
        className="w-full bg-white dark:bg-[#141722] border border-slate-200 dark:border-[#262c3b] px-3.5 py-2 text-[13px] text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 mono focus:outline-none focus:border-[#0071E3] focus:ring-2 focus:ring-blue-100 dark:focus:ring-blue-900/30 rounded-xl pr-20 transition-all shadow-xs"
      />
      <div className="absolute right-2.5 flex items-center gap-1">
        {allowCopy && value && (
          <button
            type="button"
            onClick={handleCopy}
            title="Copy to clipboard"
            className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded transition-colors cursor-pointer"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
          </button>
        )}
        <button
          type="button"
          onClick={() => setShow(!show)}
          title={show ? "Hide" : "Show"}
          className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded transition-colors cursor-pointer"
        >
          {show ? (
            <EyeOff className="w-3.5 h-3.5" />
          ) : (
            <Eye className="w-3.5 h-3.5" />
          )}
        </button>
      </div>
    </div>
  );
}

export function StatusBadge({
  status,
  label,
  pulsing = false,
}: {
  status: "success" | "warning" | "danger" | "idle";
  label: string;
  pulsing?: boolean;
}) {
  const styles = {
    success: {
      badge: "badge-live",
      dot: "bg-emerald-500",
    },
    warning: {
      badge: "badge-warning",
      dot: "bg-amber-500",
    },
    danger: {
      badge: "bg-rose-50 dark:bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-200 dark:border-rose-500/30",
      dot: "bg-rose-500",
    },
    idle: {
      badge: "badge-idle",
      dot: "bg-slate-400",
    },
  }[status];

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${styles.badge}`}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full ${styles.dot} ${pulsing ? "pulse-dot" : ""}`}
      />
      {label}
    </span>
  );
}

export function Toast({
  message,
  type = "info",
  onClose,
}: {
  message: string;
  type?: "info" | "success" | "error";
  onClose: () => void;
}) {
  useEffect(() => {
    const timer = setTimeout(() => onClose(), 4500);
    return () => clearTimeout(timer);
  }, [onClose]);

  const borderClass = {
    info: "border-blue-200 dark:border-blue-500/30 bg-white dark:bg-[#12151c] text-slate-900 dark:text-white shadow-xl shadow-blue-500/5",
    success: "border-emerald-200 dark:border-emerald-500/30 bg-white dark:bg-[#12151c] text-slate-900 dark:text-white shadow-xl shadow-emerald-500/5",
    error: "border-rose-200 dark:border-rose-500/30 bg-white dark:bg-[#12151c] text-slate-900 dark:text-white shadow-xl shadow-rose-500/5",
  }[type];

  return (
    <div
      className={`fixed bottom-5 right-5 z-50 flex items-center gap-3 p-4 rounded-xl border shadow-xl animate-slide-up max-w-sm ${borderClass}`}
    >
      <div className="flex-1 text-[13px] font-medium leading-snug">{message}</div>
      <button
        onClick={onClose}
        className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded transition-colors cursor-pointer"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  children,
  maxWidth = "max-w-2xl",
}: {
  open: boolean;
  onClose: () => void;
  title: React.ReactNode;
  children: React.ReactNode;
  maxWidth?: string;
}) {
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && open) onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-slate-900/50 dark:bg-black/75 backdrop-blur-sm transition-opacity animate-fade-in"
        onClick={onClose}
      />
      <div
        className={`relative z-10 w-full ${maxWidth} bg-white dark:bg-[#12151c] border border-slate-200 dark:border-[#222734] rounded-2xl shadow-2xl animate-scale-in flex flex-col max-h-[90vh] overflow-hidden`}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-[#222734] bg-slate-50/70 dark:bg-[#151924]/70">
          <div className="text-[15px] font-bold text-slate-900 dark:text-white">{title}</div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-[#181c26] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-6 overflow-y-auto custom-scrollbar flex-1">
          {children}
        </div>
      </div>
    </div>
  );
}
