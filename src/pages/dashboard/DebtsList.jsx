import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import {
  WalletCards, Plus, X, Loader2, ArrowRight, Home, Car, CreditCard, Banknote
} from 'lucide-react';
import { getLoans, createLoan } from '../../services/api';
import { createPortal } from 'react-dom';

function ModalPortal({ children }) {
  return createPortal(children, document.body);
}

const LOAN_TYPES = [
  { type: 'Home', icon: Home, label: 'Home Loan' },
  { type: 'Car', icon: Car, label: 'Car Loan' },
  { type: 'Personal', icon: Banknote, label: 'Personal Loan' },
  { type: 'Credit Card', icon: CreditCard, label: 'Credit Card EMI' }
];

const formatCurrency = (amount) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
};

export default function DebtsList() {
  const [loans, setLoans] = useState([]);
  const [summary, setSummary] = useState({ totalMonthlyOutflow: 0, totalOutstanding: 0 });
  const [isLoading, setIsLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchLoans();
  }, []);

  const fetchLoans = async () => {
    setIsLoading(true);
    const res = await getLoans();
    if (res.success) {
      setLoans(res.data);
      setSummary(res.summary);
    } else {
      setError('Failed to load loans.');
    }
    setIsLoading(false);
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="flex justify-between items-end mb-2">
        <div>
          <h1 className="text-3xl font-bold mb-1 tracking-tight">Debts & EMIs</h1>
          <p className="text-gray-400">Track loans, optimize prepayments, and become debt-free faster.</p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="bg-[#00F0FF] text-[#050507] hover:shadow-[0_0_15px_rgba(0,240,255,0.4)] px-4 py-2 rounded-lg text-sm font-bold transition-all flex items-center gap-2"
        >
          <Plus size={16} /> Add Loan
        </button>
      </div>

      {error && (
        <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-sm p-4 rounded-xl flex items-center justify-between">
          <span>{error}</span>
          <button onClick={() => setError('')} className="p-1 hover:bg-white/10 rounded"><X size={16} /></button>
        </div>
      )}

      {/* Aggregate Summary */}
      {!isLoading && loans.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-gradient-to-br from-red-500/10 to-orange-500/5 border border-red-500/20 rounded-2xl p-6 relative overflow-hidden">
            <div className="absolute -right-4 -top-4 w-32 h-32 bg-red-500/20 rounded-full blur-3xl"></div>
            <p className="text-sm font-medium text-red-200/70 uppercase tracking-wider mb-2">Total Outstanding Debt</p>
            <h2 className="text-4xl font-bold text-white">{formatCurrency(summary.totalOutstanding)}</h2>
          </div>
          
          <div className="bg-gradient-to-br from-purple-500/10 to-indigo-500/5 border border-purple-500/20 rounded-2xl p-6 relative overflow-hidden">
            <div className="absolute -right-4 -top-4 w-32 h-32 bg-purple-500/20 rounded-full blur-3xl"></div>
            <p className="text-sm font-medium text-purple-200/70 uppercase tracking-wider mb-2">Monthly EMI Outflow</p>
            <h2 className="text-4xl font-bold text-white">{formatCurrency(summary.totalMonthlyOutflow)}</h2>
          </div>
        </div>
      )}

      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="animate-spin text-[#00F0FF]" size={32} />
        </div>
      ) : loans.length === 0 ? (
        <div className="bg-white/[0.02] border border-white/5 rounded-2xl flex flex-col items-center justify-center py-20 text-gray-400">
          <WalletCards size={48} className="mb-4 opacity-40 text-[#00F0FF]" />
          <p className="text-lg font-medium mb-1">No debts tracked</p>
          <p className="text-sm">Link an account or add your loans to start optimizing your repayments.</p>
          <button
            onClick={() => setShowAddModal(true)}
            className="mt-6 bg-[#00F0FF]/10 text-[#00F0FF] border border-[#00F0FF]/30 font-bold px-6 py-2.5 rounded-lg text-sm hover:bg-[#00F0FF]/20 transition-all"
          >
            Add Your First Loan
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
          {loans.map(loan => {
            const loanTypeMatch = LOAN_TYPES.find(t => t.type === loan.loanType);
            const Icon = loanTypeMatch ? loanTypeMatch.icon : WalletCards;

            return (
              <Link
                key={loan.id}
                to={`/app/debts/${loan.id}`}
                className="bg-white/[0.02] border border-white/5 rounded-2xl p-6 hover:bg-white/[0.04] hover:border-white/10 transition-all group"
              >
                <div className="flex justify-between items-start mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-white/5 rounded-xl flex items-center justify-center">
                      <Icon size={24} className="text-[#00F0FF]" />
                    </div>
                    <div>
                      <h3 className="font-bold text-white text-lg leading-tight">{loan.lenderName}</h3>
                      <p className="text-xs text-gray-400">{loan.loanType}</p>
                    </div>
                  </div>
                  <span className="text-xs font-bold px-2 py-1 bg-red-500/10 text-red-400 rounded-md border border-red-500/20">
                    {loan.interestRate}% p.a.
                  </span>
                </div>
                
                <div className="space-y-4">
                  <div>
                    <p className="text-xs text-gray-500 mb-1">Outstanding Balance</p>
                    <div className="text-2xl font-bold text-white">{formatCurrency(loan.currentBalance)}</div>
                  </div>
                  
                  <div className="flex justify-between text-sm">
                    <div>
                      <p className="text-xs text-gray-500">EMI</p>
                      <p className="font-medium text-gray-300">{formatCurrency(loan.emiAmount)}/mo</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-gray-500">Next Due</p>
                      <p className="font-medium text-gray-300">
                        {loan.nextDueDate ? new Date(loan.nextDueDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : 'Paid off'}
                      </p>
                    </div>
                  </div>

                  <div className="pt-2">
                    <div className="flex justify-between text-xs text-gray-400 mb-1.5">
                      <span>{loan.progress.toFixed(1)}% Repaid</span>
                      <span>{formatCurrency(loan.principalAmount)} Total</span>
                    </div>
                    <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${loan.progress}%` }}
                        className="h-full bg-green-400 rounded-full"
                        transition={{ duration: 1, ease: 'easeOut' }}
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-white/5 flex items-center text-sm text-[#00F0FF] font-medium opacity-0 group-hover:opacity-100 transition-opacity gap-1">
                  View Amortization Schedule <ArrowRight size={14} />
                </div>
              </Link>
            );
          })}
        </div>
      )}

      <AnimatePresence>
        {showAddModal && (
          <AddLoanModal
            onClose={() => setShowAddModal(false)}
            onAdded={() => {
              setShowAddModal(false);
              fetchLoans();
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function AddLoanModal({ onClose, onAdded }) {
  const [formData, setFormData] = useState({
    lenderName: '',
    loanType: 'Home',
    principalAmount: '',
    interestRate: '',
    tenureMonths: '',
    startDate: new Date().toISOString().split('T')[0],
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');
    
    const res = await createLoan(formData);
    setIsLoading(false);
    
    if (res.success) {
      onAdded();
    } else {
      setError(res.message || 'Failed to create loan');
    }
  };

  return (
    <ModalPortal>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/75 backdrop-blur-md z-40"
        onClick={onClose}
      />
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4"
        onClick={onClose}
      >
        <div className="bg-[#0a0a0f] border border-white/10 rounded-2xl p-6 w-full max-w-lg shadow-2xl" onClick={e => e.stopPropagation()}>
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-bold">Add New Loan</h3>
            <button onClick={onClose} className="p-2 rounded-lg hover:bg-white/10 text-gray-400 hover:text-white transition-colors">
              <X size={18} />
            </button>
          </div>

          {error && (
            <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-sm p-3 rounded-xl mb-4">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-gray-400">Lender Name</label>
                <input type="text" required value={formData.lenderName} onChange={e => setFormData(p => ({ ...p, lenderName: e.target.value }))} placeholder="e.g. HDFC Bank" className="w-full bg-black/60 border border-white/10 rounded-lg py-2.5 px-4 text-white focus:outline-none focus:border-[#00F0FF] transition-all" />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-gray-400">Loan Type</label>
                <select value={formData.loanType} onChange={e => setFormData(p => ({ ...p, loanType: e.target.value }))} className="w-full bg-black/60 border border-white/10 rounded-lg py-2.5 px-4 text-white focus:outline-none focus:border-[#00F0FF] transition-all appearance-none">
                  {LOAN_TYPES.map(t => <option key={t.type} value={t.type} className="bg-[#0a0a0f]">{t.label}</option>)}
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-gray-400">Original Principal Amount (₹)</label>
              <input type="number" required value={formData.principalAmount} onChange={e => setFormData(p => ({ ...p, principalAmount: e.target.value }))} placeholder="0.00" className="w-full bg-black/60 border border-white/10 rounded-lg py-2.5 px-4 text-white text-lg font-bold focus:outline-none focus:border-[#00F0FF] transition-all" />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-gray-400">Interest Rate (% p.a.)</label>
                <input type="number" step="0.01" required value={formData.interestRate} onChange={e => setFormData(p => ({ ...p, interestRate: e.target.value }))} placeholder="e.g. 8.5" className="w-full bg-black/60 border border-white/10 rounded-lg py-2.5 px-4 text-white focus:outline-none focus:border-[#00F0FF] transition-all" />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-gray-400">Tenure (Months)</label>
                <input type="number" required value={formData.tenureMonths} onChange={e => setFormData(p => ({ ...p, tenureMonths: e.target.value }))} placeholder="e.g. 240 for 20 years" className="w-full bg-black/60 border border-white/10 rounded-lg py-2.5 px-4 text-white focus:outline-none focus:border-[#00F0FF] transition-all" />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-gray-400">Loan Start Date</label>
              <input type="date" required value={formData.startDate} onChange={e => setFormData(p => ({ ...p, startDate: e.target.value }))} className="w-full bg-black/60 border border-white/10 rounded-lg py-2.5 px-4 text-white focus:outline-none focus:border-[#00F0FF] transition-all" />
            </div>

            <button type="submit" disabled={isLoading} className="w-full mt-4 bg-[#00F0FF] text-[#050507] font-bold py-3 rounded-xl hover:shadow-[0_0_15px_rgba(0,240,255,0.4)] transition-all flex justify-center items-center gap-2 disabled:opacity-70">
              {isLoading ? <Loader2 className="animate-spin" size={18} /> : 'Add Loan'}
            </button>
          </form>
        </div>
      </motion.div>
    </ModalPortal>
  );
}
