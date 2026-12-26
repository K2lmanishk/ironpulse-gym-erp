import React from 'react';
import { Printer, X } from 'lucide-react';
import { formatDate, formatINR } from '../../utils/format';

export function PrintableInvoiceModal({ invoice, onClose }: { invoice: any; onClose: () => void }) {
  if (!invoice) return null;
  let items: Array<{ description: string; qty: number; unitPrice: number; total: number }> = [];
  try {
    items = typeof invoice.lineItems === 'string' ? JSON.parse(invoice.lineItems) : invoice.lineItems || [];
  } catch {
    items = [];
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm overflow-y-auto">
      <div className="bg-white text-slate-900 rounded-2xl max-w-2xl w-full shadow-2xl overflow-hidden">
        <div className="no-print flex items-center justify-between px-6 py-3 bg-zinc-900 text-white">
          <span className="text-sm font-semibold">GST Tax Invoice — {invoice.invoiceNumber}</span>
          <div className="flex items-center gap-2">
            <button onClick={() => window.print()} className="btn-primary !py-1.5 !text-xs">
              <Printer className="w-4 h-4" /> Print / Save PDF
            </button>
            <button onClick={onClose} className="p-1.5 hover:bg-zinc-800 rounded-lg">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-8 space-y-6">
          <div className="flex justify-between items-start border-b border-slate-200 pb-5">
            <div>
              <h1 className="text-2xl font-black tracking-tight">
                IRON<span className="text-red-600">PULSE</span> FITNESS
              </h1>
              <p className="text-xs text-slate-500 mt-1">{invoice.branch?.name || 'Flagship Branch'}</p>
              <p className="text-xs text-slate-500">{invoice.branch?.address}</p>
              <p className="text-xs text-slate-600 font-medium mt-1">GSTIN: {invoice.branch?.gstNumber || '29AABCI1234F1Z5'}</p>
            </div>
            <div className="text-right">
              <p className="text-xs font-bold uppercase tracking-wider text-red-600">TAX INVOICE</p>
              <p className="text-lg font-bold mt-0.5">{invoice.invoiceNumber}</p>
              <p className="text-xs text-slate-500">Date: {formatDate(invoice.issueDate)}</p>
              <p className="text-xs font-semibold mt-1 uppercase text-emerald-700">{invoice.status}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 text-xs">
            <div>
              <p className="font-semibold uppercase text-slate-400">Billed To</p>
              <p className="font-bold text-sm mt-1">{invoice.member?.fullName}</p>
              <p className="text-slate-600">ID: {invoice.member?.memberCode}</p>
              <p className="text-slate-600">{invoice.member?.phone}</p>
              <p className="text-slate-600">{invoice.member?.email}</p>
            </div>
            <div className="text-right">
              <p className="font-semibold uppercase text-slate-400">Due Date</p>
              <p className="font-medium mt-1">{formatDate(invoice.dueDate || invoice.issueDate)}</p>
            </div>
          </div>

          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="bg-slate-100 text-left text-xs uppercase text-slate-600">
                <th className="p-2.5 border-b">Description</th>
                <th className="p-2.5 border-b text-center">Qty</th>
                <th className="p-2.5 border-b text-right">Rate</th>
                <th className="p-2.5 border-b text-right">Amount</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item, i) => (
                <tr key={i} className="border-b border-slate-100">
                  <td className="p-2.5 font-medium">{item.description}</td>
                  <td className="p-2.5 text-center">{item.qty}</td>
                  <td className="p-2.5 text-right">{formatINR(item.unitPrice)}</td>
                  <td className="p-2.5 text-right font-semibold">{formatINR(item.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="flex justify-end">
            <div className="w-72 space-y-1.5 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span>{formatINR(invoice.subtotal)}</span>
              </div>
              {invoice.discountAmount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Discount</span>
                  <span>-{formatINR(invoice.discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-slate-600">
                <span>CGST (9%)</span>
                <span>{formatINR(invoice.cgstAmount)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>SGST (9%)</span>
                <span>{formatINR(invoice.sgstAmount)}</span>
              </div>
              <div className="flex justify-between font-bold text-base border-t border-slate-300 pt-2">
                <span>Grand Total</span>
                <span>{formatINR(invoice.grandTotal)}</span>
              </div>
              <div className="flex justify-between text-emerald-700 font-medium">
                <span>Paid</span>
                <span>{formatINR(invoice.amountPaid)}</span>
              </div>
              {invoice.balanceDue > 0 && (
                <div className="flex justify-between text-red-600 font-bold">
                  <span>Balance Due</span>
                  <span>{formatINR(invoice.balanceDue)}</span>
                </div>
              )}
            </div>
          </div>

          <p className="text-[11px] text-slate-400 border-t border-slate-200 pt-4 text-center">
            This is a computer-generated GST invoice issued by IronPulse Fitness ERP. Thank you for training with us!
          </p>
        </div>
      </div>
    </div>
  );
}
