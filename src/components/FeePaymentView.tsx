import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  CreditCard,
  CheckCircle2,
  Printer,
  ExternalLink,
  ShieldCheck,
  Smartphone,
  Building2,
  Receipt,
  X
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { FeeItem } from '../types';

export const FeePaymentView: React.FC = () => {
  const { feeItems, dataLoading, payFee, currentUser } = useApp();
  const [selectedFee, setSelectedFee] = useState<FeeItem | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<
    'gpay' | 'phonepe' | 'paytm' | 'bhim' | 'card' | 'netbanking'
  >('gpay');
  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [activeReceipt, setActiveReceipt] = useState<FeeItem | null>(null);
  const [filterCategory, setFilterCategory] = useState<'all' | 'pending' | 'paid'>('all');

  const pendingList = feeItems.filter((f) => f.status === 'pending');
  const paidList = feeItems.filter((f) => f.status === 'paid');
  const totalPendingAmount = pendingList.reduce((acc, curr) => acc + curr.amount, 0);
  const totalPaidAmount = paidList.reduce((acc, curr) => acc + curr.paidAmount, 0);

  const displayedList =
    filterCategory === 'all'
      ? feeItems
      : filterCategory === 'pending'
      ? pendingList
      : paidList;

  const handleExecutePayment = async () => {
    if (!selectedFee) return;
    setPaymentError(null);
    setIsProcessing(true);

    const methodNames: Record<string, string> = {
      gpay: 'Google Pay UPI',
      phonepe: 'PhonePe UPI',
      paytm: 'Paytm UPI',
      bhim: 'BHIM UPI',
      card: 'Debit / Credit Card',
      netbanking: 'Internet Banking'
    };

    const res = await payFee(selectedFee.id, methodNames[paymentMethod] || 'UPI');
    setIsProcessing(false);

    if (!res.ok || !res.receiptNo) {
      setPaymentError(res.error || 'Could not record demo payment in Firestore.');
      return;
    }

    try {
      confetti({
        particleCount: 70,
        spread: 65,
        origin: { y: 0.6 }
      });
    } catch {
      // Safe fallback
    }

    const updatedFee: FeeItem = {
      ...selectedFee,
      status: 'paid',
      paidAmount: selectedFee.amount,
      receiptNo: res.receiptNo,
      paidDate: new Date().toISOString().split('T')[0],
      paymentMethod: methodNames[paymentMethod]
    };

    setSelectedFee(null);
    setActiveReceipt(updatedFee);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-xl sm:text-2xl font-display font-bold text-[#1E1B2E] tracking-tight">
            Fee Ledger & Online Payments
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Semester tuition, hostel, lab, and examination dues with simulated UPI checkout (Demo Feature).
          </p>
        </div>

        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-xl self-start sm:self-auto">
          <ShieldCheck className="w-4 h-4 text-amber-600" />
          <span>Demo Feature · Simulated Checkout</span>
        </div>
      </div>

      {/* Demo Feature Notice */}
      <div className="p-3.5 rounded-2xl bg-violet-50/70 border border-violet-200 text-xs text-violet-900 leading-relaxed">
        <span className="font-semibold">Demo Feature:</span> Payment buttons simulate fee settlement and store demonstration receipts in Firestore. No real banking gateway or monetary transaction takes place.
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-2xl bg-white border border-[#E8E3F4]">
          <span className="text-xs font-medium text-slate-500">Outstanding Dues</span>
          <div className="text-2xl sm:text-3xl font-display font-bold text-rose-600 tabular-nums mt-1.5">
            ₹{totalPendingAmount.toLocaleString()}
          </div>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            {pendingList.length} pending items
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-[#E8E3F4]">
          <span className="text-xs font-medium text-slate-500">
            Total Paid (Sem {currentUser.semester || '—'})
          </span>
          <div className="text-2xl sm:text-3xl font-display font-bold text-[#1E1B2E] tabular-nums mt-1.5">
            ₹{totalPaidAmount.toLocaleString()}
          </div>
          <p className="text-xs text-emerald-700 font-medium mt-1 flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5" /> Demo receipts recorded
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-violet-900 text-white flex flex-col justify-between gap-3">
          <div>
            <span className="text-xs font-medium text-violet-200">Payment Simulator</span>
            <h2 className="text-base font-display font-semibold mt-1">
              Simulated UPI Checkout
            </h2>
            <p className="text-xs text-violet-200 mt-0.5">
              GPay, PhonePe, Paytm, and BHIM options (Demo Mode)
            </p>
          </div>
          <div className="text-[11px] text-violet-200">
            Simulated Settlement · Instant Demo E-Receipt
          </div>
        </div>
      </div>

      {/* Segmented Filter */}
      <div className="flex items-center gap-1 p-1 bg-[#EFEBF8] rounded-xl w-fit max-w-full overflow-x-auto no-scrollbar">
        <button
          type="button"
          onClick={() => setFilterCategory('all')}
          className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
            filterCategory === 'all'
              ? 'bg-white text-violet-700 shadow-xs'
              : 'text-slate-600 hover:text-[#1E1B2E]'
          }`}
        >
          All ({feeItems.length})
        </button>
        <button
          type="button"
          onClick={() => setFilterCategory('pending')}
          className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
            filterCategory === 'pending'
              ? 'bg-white text-violet-700 shadow-xs'
              : 'text-slate-600 hover:text-[#1E1B2E]'
          }`}
        >
          Pending ({pendingList.length})
        </button>
        <button
          type="button"
          onClick={() => setFilterCategory('paid')}
          className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
            filterCategory === 'paid'
              ? 'bg-white text-violet-700 shadow-xs'
              : 'text-slate-600 hover:text-[#1E1B2E]'
          }`}
        >
          Paid ({paidList.length})
        </button>
      </div>

      {/* Fee Ledger List */}
      <div className="bg-white rounded-2xl border border-[#E8E3F4] divide-y divide-[#EFEBF8]">
        {displayedList.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            {dataLoading && feeItems.length === 0
              ? 'Syncing fee ledger from Cloud Firestore...'
              : feeItems.length === 0
              ? currentUser.role === 'faculty'
                ? 'Fee ledger items are student-specific and visible on student accounts.'
                : 'No fee items recorded for your account yet.'
              : `No ${filterCategory} fee items found.`}
          </div>
        ) : (
          displayedList.map((fee) => {
          const isPaid = fee.status === 'paid';
          return (
            <div
              key={fee.id}
              className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span className="font-medium text-violet-700">{fee.category}</span>
                  <span aria-hidden="true">·</span>
                  <span
                    className={`font-semibold ${
                      isPaid ? 'text-emerald-700' : 'text-rose-600'
                    }`}
                  >
                    {isPaid ? 'Paid' : 'Pending'}
                  </span>
                  {fee.dueDate && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">Due {fee.dueDate}</span>
                    </>
                  )}
                </div>

                <h3 className="text-sm sm:text-base font-display font-semibold text-[#1E1B2E]">
                  {fee.title}
                </h3>

                {isPaid && (
                  <p className="text-xs text-slate-500 tabular-nums">
                    Receipt <span className="font-mono text-[#1E1B2E]">{fee.receiptNo}</span> ·{' '}
                    {fee.paidDate} · {fee.paymentMethod}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0 pt-2 sm:pt-0 border-t sm:border-0 border-[#EFEBF8]">
                <div className="sm:text-right">
                  <span className="text-[11px] text-slate-400 block">Amount</span>
                  <span className="text-lg font-mono tabular-nums font-bold text-[#1E1B2E]">
                    ₹{fee.amount.toLocaleString()}
                  </span>
                </div>

                {isPaid ? (
                  <button
                    type="button"
                    onClick={() => setActiveReceipt(fee)}
                    className="px-3.5 py-2 rounded-xl border border-[#DFD8F2] hover:bg-violet-50 text-[#1E1B2E] font-semibold text-xs flex items-center gap-1.5 transition-colors"
                  >
                    <Receipt className="w-3.5 h-3.5 text-violet-600" />
                    <span>Receipt</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setPaymentError(null);
                      setSelectedFee(fee);
                    }}
                    className="px-4 py-2 rounded-xl bg-violet-700 hover:bg-violet-800 text-white font-semibold text-xs flex items-center gap-1.5 transition-colors"
                  >
                    <Smartphone className="w-3.5 h-3.5" />
                    <span>Pay Now</span>
                  </button>
                )}
              </div>
            </div>
          );
          })
        )}
      </div>

      {/* Payment Modal */}
      {selectedFee && (
        <div className="fixed inset-0 z-50 bg-[#1E1B2E]/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-5 sm:p-6 shadow-xl border border-[#E8E3F4] space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-[#EFEBF8]">
              <div>
                <h3 className="text-base font-display font-semibold text-[#1E1B2E]">
                  Simulated Fee Payment (Demo)
                </h3>
                <p className="text-xs text-slate-500">UniSphere Bursar Portal · Demo Mode</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedFee(null)}
                aria-label="Close payment modal"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 rounded-xl bg-[#FAF8FE] border border-[#EDE8FA] flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-[11px] text-slate-500">
                  {currentUser.regNumber || 'Not assigned'} · {currentUser.name}
                </div>
                <h4 className="text-sm font-semibold text-[#1E1B2E] mt-0.5 truncate">
                  {selectedFee.title}
                </h4>
              </div>
              <div className="text-xl font-mono tabular-nums font-bold text-violet-700 shrink-0">
                ₹{selectedFee.amount.toLocaleString()}
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-700 block">
                Choose Payment Method
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {[
                  { id: 'gpay', label: 'Google Pay', sub: 'UPI App', badge: 'G' },
                  { id: 'phonepe', label: 'PhonePe', sub: 'UPI App', badge: 'Pe' },
                  { id: 'paytm', label: 'Paytm', sub: 'UPI / Wallet', badge: 'Py' },
                  { id: 'bhim', label: 'BHIM UPI', sub: 'UPI Handle', badge: 'UPI' },
                  { id: 'netbanking', label: 'NetBanking', sub: 'All Banks', icon: Building2 },
                  { id: 'card', label: 'Card', sub: 'Visa / MC', icon: CreditCard }
                ].map((opt) => {
                  const Icon = opt.icon;
                  const active = paymentMethod === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setPaymentMethod(opt.id as typeof paymentMethod)}
                      className={`p-3 rounded-xl border text-left flex items-center gap-2.5 transition-colors ${
                        active
                          ? 'border-violet-700 bg-violet-50/70'
                          : 'border-[#E8E3F4] hover:border-violet-300'
                      }`}
                    >
                      <span className="w-8 h-8 rounded-lg bg-white border border-[#E8E3F4] flex items-center justify-center text-xs font-bold text-violet-700 shrink-0">
                        {Icon ? <Icon className="w-4 h-4" /> : opt.badge}
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[#1E1B2E] truncate">
                          {opt.label}
                        </div>
                        <div className="text-[10px] text-slate-500">{opt.sub}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="p-3 rounded-xl bg-amber-50/80 border border-amber-200 text-xs text-amber-950">
              <span className="font-semibold">Simulated Demo Checkout:</span> Selecting{' '}
              {paymentMethod.toUpperCase()} records a demonstration receipt in Firestore without processing real funds.
            </div>

            {paymentError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium">
                {paymentError}
              </div>
            )}

            <div className="flex items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setSelectedFee(null)}
                className="px-4 py-2.5 rounded-xl border border-[#DFD8F2] text-slate-600 font-semibold text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isProcessing}
                onClick={handleExecutePayment}
                className="px-5 py-2.5 rounded-xl bg-violet-700 hover:bg-violet-800 text-white font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
              >
                {isProcessing ? (
                  <>
                    <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Verifying...</span>
                  </>
                ) : (
                  <>
                    <span>Authorize ₹{selectedFee.amount.toLocaleString()}</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Official Receipt Modal */}
      {activeReceipt && (
        <div className="fixed inset-0 z-50 bg-[#1E1B2E]/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-xl w-full p-5 sm:p-7 shadow-xl border border-[#E8E3F4] space-y-5 my-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-[#EFEBF8]">
              <h3 className="text-base font-display font-semibold text-[#1E1B2E] flex items-center gap-2">
                <Receipt className="w-4 h-4 text-violet-700" />
                <span>Demo Fee Receipt</span>
              </h3>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3 py-1.5 rounded-lg bg-violet-50 hover:bg-violet-100 text-violet-800 text-xs font-semibold flex items-center gap-1.5"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveReceipt(null)}
                  aria-label="Close receipt"
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="border border-slate-300 rounded-xl p-5 bg-[#FAF8FE]/40 space-y-4 print:border-black">
              <div className="text-center pb-3 border-b border-slate-200">
                <h4 className="text-base font-display font-bold text-[#1E1B2E]">
                  Apex Institute of Technology
                </h4>
                <p className="text-xs text-slate-500">
                  Student Accounts & Finance · Simulated Demo Receipt
                </p>
              </div>

              <div className="grid grid-cols-2 gap-y-2 text-xs">
                <span className="text-slate-500">Receipt Reference</span>
                <span className="font-mono font-semibold text-[#1E1B2E]">
                  {activeReceipt.receiptNo}
                </span>

                <span className="text-slate-500">Student Name</span>
                <span className="font-semibold text-[#1E1B2E]">{currentUser.name}</span>

                <span className="text-slate-500">Registration No</span>
                <span className="font-mono font-semibold text-[#1E1B2E]">
                  {currentUser.regNumber || 'Not assigned'}
                </span>

                <span className="text-slate-500">Payment Channel</span>
                <span className="font-medium text-[#1E1B2E]">{activeReceipt.paymentMethod}</span>

                <span className="text-slate-500">Date</span>
                <span className="font-mono text-[#1E1B2E]">{activeReceipt.paidDate}</span>
              </div>

              <div className="border border-slate-200 rounded-xl overflow-hidden bg-white">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#FAF8FE] border-b border-slate-200 font-semibold text-slate-600">
                    <tr>
                      <th className="p-2.5">Description</th>
                      <th className="p-2.5 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td className="p-2.5 font-medium text-[#1E1B2E]">{activeReceipt.title}</td>
                      <td className="p-2.5 text-right font-mono tabular-nums font-semibold">
                        ₹{activeReceipt.amount.toLocaleString()}.00
                      </td>
                    </tr>
                    <tr className="bg-[#FAF8FE] border-t border-slate-200 font-bold">
                      <td className="p-2.5 text-[#1E1B2E]">Total Paid</td>
                      <td className="p-2.5 text-right font-mono tabular-nums text-violet-700">
                        ₹{activeReceipt.amount.toLocaleString()}.00
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setActiveReceipt(null)}
                className="px-4 py-2 rounded-xl bg-violet-700 hover:bg-violet-800 text-white font-semibold text-xs"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
