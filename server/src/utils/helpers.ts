import crypto from 'crypto';

export function generateCode(prefix: string, seq?: number): string {
  const year = new Date().getFullYear();
  if (seq !== undefined) {
    return `${prefix}-${year}-${String(seq).padStart(4, '0')}`;
  }
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `${prefix}-${year}-${rand}`;
}

export function generateQrToken(): string {
  return `IPQR-${crypto.randomBytes(8).toString('hex').toUpperCase()}`;
}

export function generateReferralCode(name: string): string {
  const clean = name.replace(/[^a-zA-Z]/g, '').toUpperCase().slice(0, 4).padEnd(4, 'X');
  const num = crypto.randomInt(1000, 9999);
  return `${clean}${num}`;
}

export function calculateGstSplit(amountBeforeTax: number, gstPercent: number) {
  const totalTax = Number(((amountBeforeTax * gstPercent) / 100).toFixed(2));
  const cgstAmount = Number((totalTax / 2).toFixed(2));
  const sgstAmount = Number((totalTax - cgstAmount).toFixed(2));
  const grandTotal = Number((amountBeforeTax + totalTax).toFixed(2));
  return { totalTax, cgstAmount, sgstAmount, grandTotal };
}

export function addDays(date: Date, days: number): Date {
  const d = new Date(date.getTime());
  d.setDate(d.getDate() + days);
  return d;
}

export function startOfDay(date = new Date()): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function endOfDay(date = new Date()): Date {
  const d = new Date(date);
  d.setHours(23, 59, 59, 999);
  return d;
}

export function startOfMonth(date = new Date()): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1, 0, 0, 0, 0);
}

export function endOfMonth(date = new Date()): Date {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0, 23, 59, 59, 999);
}

export function calculateBmi(weightKg: number, heightCm: number): number {
  if (!heightCm || heightCm <= 0) return 0;
  const hM = heightCm / 100;
  return Number((weightKg / (hM * hM)).toFixed(1));
}

export function calculateDepreciation(
  purchasePrice: number,
  salvageValue: number,
  usefulLifeYears: number,
  purchaseDate: Date
) {
  const years = Math.max(1, usefulLifeYears);
  const annualDep = Math.max(0, (purchasePrice - salvageValue) / years);
  const ageYears = Math.max(0, (Date.now() - purchaseDate.getTime()) / (1000 * 60 * 60 * 24 * 365.25));
  const accumulated = Math.min(purchasePrice - salvageValue, annualDep * ageYears);
  const bookValue = Math.max(salvageValue, purchasePrice - accumulated);
  return {
    annualDepreciation: Number(annualDep.toFixed(2)),
    accumulatedDepreciation: Number(accumulated.toFixed(2)),
    currentBookValue: Number(bookValue.toFixed(2)),
    ageYears: Number(ageYears.toFixed(2)),
  };
}

export function toCsv(rows: Record<string, unknown>[]): string {
  if (rows.length === 0) return '';
  const headers = Object.keys(rows[0]);
  const escape = (val: unknown) => {
    let str = val === null || val === undefined ? '' : String(val);
    if (/^[=+\-@\t\r]/.test(str)) {
      str = `'${str}`;
    }
    if (str.includes('"') || str.includes(',') || str.includes('\n') || str.includes('\r')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const lines = [headers.join(',')];
  for (const row of rows) {
    lines.push(headers.map((h) => escape(row[h])).join(','));
  }
  return lines.join('\r\n');
}

export function parsePagination(query: Record<string, unknown>) {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(200, Math.max(1, Number(query.limit) || 20));
  const skip = (page - 1) * limit;
  return { page, limit, skip };
}
