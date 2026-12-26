export function formatINR(amount: number | null | undefined): string {
  const val = Number(amount || 0);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: val % 1 === 0 ? 0 : 2,
  }).format(val);
}

export function formatDate(date: string | Date | null | undefined): string {
  if (!date) return '—';
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function formatDateTime(date: string | Date | null | undefined): string {
  if (!date) return '—';
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
}

export function daysUntil(date: string | Date | null | undefined): number {
  if (!date) return 0;
  const diff = new Date(date).getTime() - Date.now();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

export function statusColor(status: string): string {
  const s = (status || '').toUpperCase();
  if (['ACTIVE', 'COMPLETED', 'PAID', 'ALLOWED', 'APPROVED', 'CONFIRMED', 'EXCELLENT', 'RESOLVED', 'PRESENT', 'SENT'].includes(s)) {
    return 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30';
  }
  if (['FROZEN', 'PARTIAL', 'SCHEDULED', 'PENDING', 'IN_REVIEW', 'GOOD', 'WAITLISTED', 'LATE', 'HALF_DAY', 'UNREAD'].includes(s)) {
    return 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30';
  }
  if (['EXPIRED', 'CANCELLED', 'DENIED_EXPIRED', 'DENIED_FROZEN', 'REFUNDED', 'REJECTED', 'UNDER_REPAIR', 'NEEDS_SERVICE', 'OPEN', 'FAILED', 'ABSENT', 'URGENT', 'HIGH'].includes(s)) {
    return 'bg-red-500/15 text-red-600 dark:text-red-400 border-red-500/30';
  }
  return 'bg-zinc-500/15 text-zinc-600 dark:text-zinc-300 border-zinc-500/30';
}

export function downloadCsv(filename: string, rows: Record<string, unknown>[]) {
  if (!rows.length) return;
  const headers = Object.keys(rows[0]);
  const esc = (v: unknown) => {
    const s = v === null || v === undefined ? '' : String(v);
    return s.includes(',') || s.includes('"') || s.includes('\n') ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const csv = [headers.join(','), ...rows.map((r) => headers.map((h) => esc(r[h])).join(','))].join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function getBmiCategory(bmi: number): { label: string; color: string } {
  if (bmi < 18.5) return { label: 'Underweight', color: 'text-sky-400' };
  if (bmi < 25) return { label: 'Normal', color: 'text-emerald-400' };
  if (bmi < 30) return { label: 'Overweight', color: 'text-amber-400' };
  return { label: 'Obese', color: 'text-red-400' };
}
