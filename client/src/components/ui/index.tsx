import React from 'react';
import { X, Loader2 } from 'lucide-react';
import { statusColor } from '../../utils/format';

export function Badge({ label, className = '' }: { label: string; className?: string }) {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold uppercase tracking-wide border ${statusColor(
        label
      )} ${className}`}
    >
      {label.replace(/_/g, ' ')}
    </span>
  );
}

export function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  accent = 'red',
  trend,
}: {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: React.ComponentType<{ className?: string }>;
  accent?: 'red' | 'emerald' | 'amber' | 'sky' | 'purple' | 'zinc';
  trend?: string;
}) {
  const accentMap = {
    red: {
      icon: 'bg-red-500/15 text-red-500 border-red-500/25',
      glow: 'from-red-500/10',
      border: 'hover:border-red-500/35',
    },
    emerald: {
      icon: 'bg-emerald-500/15 text-emerald-500 border-emerald-500/25',
      glow: 'from-emerald-500/10',
      border: 'hover:border-emerald-500/35',
    },
    amber: {
      icon: 'bg-amber-500/15 text-amber-500 border-amber-500/25',
      glow: 'from-amber-500/10',
      border: 'hover:border-amber-500/35',
    },
    sky: {
      icon: 'bg-sky-500/15 text-sky-500 border-sky-500/25',
      glow: 'from-sky-500/10',
      border: 'hover:border-sky-500/35',
    },
    purple: {
      icon: 'bg-purple-500/15 text-purple-500 border-purple-500/25',
      glow: 'from-purple-500/10',
      border: 'hover:border-purple-500/35',
    },
    zinc: {
      icon: 'bg-zinc-500/15 text-zinc-500 dark:text-zinc-400 border-zinc-500/25',
      glow: 'from-zinc-500/10',
      border: 'hover:border-zinc-500/35',
    },
  }[accent];

  return (
    <div className={`card-interactive relative overflow-hidden p-5 group ${accentMap.border}`}>
      <div
        className={`pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full bg-gradient-to-br ${accentMap.glow} to-transparent blur-2xl opacity-70 group-hover:opacity-100 transition-opacity`}
      />
      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400 truncate">
            {title}
          </p>
          <p className="text-2xl font-extrabold mt-1.5 text-slate-900 dark:text-white tracking-tight truncate">
            {value}
          </p>
          {(subtitle || trend) && (
            <p className="text-xs mt-1.5 text-slate-500 dark:text-zinc-400 flex items-center gap-1.5">
              {trend && <span className="text-emerald-500 font-semibold">{trend}</span>}
              <span className="truncate">{subtitle}</span>
            </p>
          )}
        </div>
        <div
          className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105 ${accentMap.icon}`}
        >
          <Icon className="w-5 h-5" />
        </div>
      </div>
    </div>
  );
}

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
      <div>
        <h1 className="text-2xl sm:text-[1.65rem] font-extrabold tracking-tight text-slate-900 dark:text-white">
          {title}
        </h1>
        {subtitle && (
          <p className="text-sm text-slate-500 dark:text-zinc-400 mt-1">{subtitle}</p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  size = 'md',
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  children: React.ReactNode;
}) {
  if (!open) return null;
  const maxW = { sm: 'max-w-md', md: 'max-w-xl', lg: 'max-w-3xl', xl: 'max-w-5xl' }[size];
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm overflow-y-auto">
      <div className={`card w-full ${maxW} max-h-[90vh] flex flex-col overflow-hidden animate-modal-in`}>
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-slate-200 dark:border-zinc-800">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">{title}</h2>
            {subtitle && <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">{subtitle}</p>}
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-500 dark:text-zinc-400 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6 overflow-y-auto flex-1">{children}</div>
      </div>
    </div>
  );
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = 'Confirm',
  loading = false,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmLabel?: string;
  loading?: boolean;
}) {
  return (
    <Modal open={open} onClose={onClose} title={title} size="sm">
      <p className="text-sm text-slate-600 dark:text-zinc-300 mb-6">{message}</p>
      <div className="flex justify-end gap-2.5">
        <button className="btn-secondary" onClick={onClose} disabled={loading}>
          Cancel
        </button>
        <button className="btn-primary" onClick={onConfirm} disabled={loading}>
          {loading && <Loader2 className="w-4 h-4 animate-spin" />}
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}

export function LoadingState({ text = 'Loading data...' }: { text?: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-slate-500 dark:text-zinc-400 gap-3">
      <Loader2 className="w-7 h-7 animate-spin text-red-500" />
      <p className="text-sm font-medium">{text}</p>
    </div>
  );
}

export function EmptyState({ title, description }: { title: string; description?: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center px-4">
      <p className="text-sm font-semibold text-slate-700 dark:text-zinc-200">{title}</p>
      {description && <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1 max-w-sm">{description}</p>}
    </div>
  );
}

export function Tabs({
  tabs,
  active,
  onChange,
}: {
  tabs: Array<{ id: string; label: string; count?: number }>;
  active: string;
  onChange: (id: string) => void;
}) {
  return (
    <div className="flex items-center gap-1.5 overflow-x-auto pb-2 mb-5 border-b border-slate-200/80 dark:border-zinc-800/80">
      {tabs.map((t) => (
        <button
          key={t.id}
          onClick={() => onChange(t.id)}
          className={`px-3.5 py-2 rounded-xl text-sm font-semibold whitespace-nowrap transition-all duration-200 flex items-center gap-2 ${
            active === t.id
              ? 'bg-gradient-to-r from-red-600 to-rose-600 text-white shadow-sm'
              : 'text-slate-600 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-zinc-800/80'
          }`}
        >
          {t.label}
          {t.count !== undefined && (
            <span
              className={`text-[11px] px-1.5 py-0.5 rounded-md ${
                active === t.id
                  ? 'bg-white/20 text-white'
                  : 'bg-slate-200 dark:bg-zinc-700 text-slate-700 dark:text-zinc-300'
              }`}
            >
              {t.count}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}
