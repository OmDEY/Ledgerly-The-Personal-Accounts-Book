import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft, Loader2, Sparkles, TrendingDown, Target, Calculator, ChevronDown, ChevronRight, AlertTriangle
} from 'lucide-react';
import { getLoan, simulatePrepayment, getLinkedTransactions } from '../../services/api';

const formatCurrency = (amount) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
};

export default function DebtDetail() {
  const { loanId } = useParams();
  const navigate = useNavigate();

  const [loan, setLoan] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  
  // Simulator State
  const [lumpSum, setLumpSum] = useState('');
  const [simResult, setSimResult] = useState(null);
  const [isSimulating, setIsSimulating] = useState(false);

  // Amortization Table State (grouped by year)
  const [expandedYears, setExpandedYears] = useState({});

  useEffect(() => {
    fetchData();
  }, [loanId]);

  const fetchData = async () => {
    setIsLoading(true);
    const [loanRes, txRes] = await Promise.all([
      getLoan(loanId),
      getLinkedTransactions(loanId)
    ]);
    
    if (loanRes.success) setLoan(loanRes.data);
    if (txRes.success) setTransactions(txRes.data);
    
    setIsLoading(false);
  };

  const handleSimulate = async (e) => {
    e.preventDefault();
    if (!lumpSum || isNaN(lumpSum) || Number(lumpSum) <= 0) return;
    
    setIsSimulating(true);
    const res = await simulatePrepayment(loanId, lumpSum);
    setIsSimulating(false);
    
    if (res.success) {
      setSimResult(res.data);
    }
  };

  const toggleYear = (year) => {
    setExpandedYears(prev => ({ ...prev, [year]: !prev[year] }));
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="animate-spin text-[#00F0FF]" size={32} />
      </div>
    );
  }

  if (!loan) {
    return (
      <div className="text-center py-20">
        <h2 className="text-xl font-bold mb-2">Loan not found</h2>
        <button onClick={() => navigate('/app/debts')} className="text-[#00F0FF] hover:underline">Return to Debts</button>
      </div>
    );
  }

  // Group schedule by year
  const scheduleByYear = {};
  if (loan.schedule) {
    loan.schedule.forEach(inst => {
      const year = new Date(inst.date).getFullYear();
      if (!scheduleByYear[year]) scheduleByYear[year] = [];
      scheduleByYear[year].push(inst);
    });
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-4 mb-4">
        <button
          onClick={() => navigate('/app/debts')}
          className="p-2 bg-white/5 border border-white/10 rounded-lg hover:bg-white/10 transition-colors"
        >
          <ArrowLeft size={16} />
        </button>
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{loan.lenderName} <span className="text-gray-400 font-normal text-xl">| {loan.loanType}</span></h1>
          <p className="text-[#00F0FF] font-medium">{loan.interestRate}% p.a. • {formatCurrency(loan.emiAmount)} EMI</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Column: Schedule & Transactions */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Amortization Schedule */}
          <div className="bg-white/[0.02] border border-white/5 rounded-2xl p-6">
            <h3 className="text-xl font-bold mb-6">Amortization Schedule</h3>
            
            <div className="grid grid-cols-3 gap-4 mb-8">
              <div className="bg-black/40 border border-white/5 p-4 rounded-xl">
                <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Total Principal</p>
                <p className="text-lg font-bold">{formatCurrency(loan.totalPrincipal)}</p>
              </div>
              <div className="bg-black/40 border border-white/5 p-4 rounded-xl">
                <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Total Interest</p>
                <p className="text-lg font-bold text-red-400">{formatCurrency(loan.totalInterest)}</p>
              </div>
              <div className="bg-black/40 border border-white/5 p-4 rounded-xl">
                <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Total Amount Payable</p>
                <p className="text-lg font-bold">{formatCurrency(loan.totalPrincipal + loan.totalInterest)}</p>
              </div>
            </div>

            <div className="space-y-2">
              {Object.keys(scheduleByYear).map(year => {
                const yearData = scheduleByYear[year];
                const yearPrincipal = yearData.reduce((acc, curr) => acc + curr.principal, 0);
                const yearInterest = yearData.reduce((acc, curr) => acc + curr.interest, 0);
                const isExpanded = expandedYears[year];

                return (
                  <div key={year} className="border border-white/5 rounded-xl overflow-hidden">
                    <button
                      onClick={() => toggleYear(year)}
                      className="w-full flex items-center justify-between p-4 bg-white/[0.02] hover:bg-white/[0.05] transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        {isExpanded ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
                        <span className="font-bold text-lg">{year}</span>
                      </div>
                      <div className="flex items-center gap-6 text-sm">
                        <span className="text-gray-400">Principal: <span className="text-white font-medium">{formatCurrency(yearPrincipal)}</span></span>
                        <span className="text-gray-400">Interest: <span className="text-red-400 font-medium">{formatCurrency(yearInterest)}</span></span>
                      </div>
                    </button>
                    
                    <AnimatePresence>
                      {isExpanded && (
                        <motion.div
                          initial={{ height: 0 }}
                          animate={{ height: 'auto' }}
                          exit={{ height: 0 }}
                          className="overflow-hidden bg-black/20"
                        >
                          <table className="w-full text-sm text-left">
                            <thead className="text-xs text-gray-500 uppercase border-b border-white/5">
                              <tr>
                                <th className="px-6 py-3 font-medium">Month</th>
                                <th className="px-6 py-3 font-medium text-right">Principal</th>
                                <th className="px-6 py-3 font-medium text-right">Interest</th>
                                <th className="px-6 py-3 font-medium text-right">Balance</th>
                              </tr>
                            </thead>
                            <tbody>
                              {yearData.map((inst, idx) => (
                                <tr key={idx} className="border-b border-white/5 hover:bg-white/[0.02] transition-colors">
                                  <td className="px-6 py-3 text-gray-300">
                                    {new Date(inst.date).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })}
                                  </td>
                                  <td className="px-6 py-3 text-right text-green-400/80">
                                    {formatCurrency(inst.principal)}
                                  </td>
                                  <td className="px-6 py-3 text-right text-red-400/80">
                                    {formatCurrency(inst.interest)}
                                  </td>
                                  <td className="px-6 py-3 text-right font-medium">
                                    {formatCurrency(inst.balance)}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Linked Transactions */}
          <div className="bg-white/[0.02] border border-white/5 rounded-2xl p-6">
            <h3 className="text-xl font-bold mb-4">Linked EMI Transactions</h3>
            {transactions.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <p className="text-sm">No transactions linked to this loan yet.</p>
                <p className="text-xs mt-1">When the parser detects an EMI payment, it will appear here.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {transactions.map(tx => (
                  <div key={tx.id} className="flex justify-between items-center p-3 bg-black/40 border border-white/5 rounded-xl">
                    <div>
                      <p className="font-medium text-sm">{tx.merchant || tx.description || 'EMI Payment'}</p>
                      <p className="text-xs text-gray-500">{new Date(tx.date).toLocaleDateString('en-IN')}</p>
                    </div>
                    <span className="font-bold text-red-400">-{formatCurrency(tx.amount)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
          
        </div>

        {/* Right Column: Premium Tools */}
        <div className="space-y-6">
          
          {/* Prepayment Simulator */}
          <div className="bg-gradient-to-br from-[#1a1a24] to-[#0f0f15] border border-purple-500/30 rounded-2xl p-6 shadow-[0_0_30px_rgba(168,85,247,0.05)] relative overflow-hidden">
            <div className="absolute -top-10 -right-10 w-40 h-40 bg-purple-500/10 blur-3xl rounded-full"></div>
            
            <div className="flex items-center gap-2 mb-2 relative z-10">
              <Calculator className="text-purple-400" size={20} />
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                Prepayment Simulator 
                <span className="bg-gradient-to-r from-amber-400 to-orange-500 text-black text-[10px] uppercase font-bold px-1.5 py-0.5 rounded-sm">Premium</span>
              </h3>
            </div>
            
            <p className="text-sm text-gray-400 mb-6 relative z-10">
              Enter a lump sum amount you're considering prepaying to see how much interest and time you'll save.
            </p>

            <form onSubmit={handleSimulate} className="relative z-10 space-y-4">
              <div>
                <label className="text-xs font-medium text-gray-400 mb-1.5 block">Lump Sum Amount (₹)</label>
                <input
                  type="number"
                  required
                  value={lumpSum}
                  onChange={e => setLumpSum(e.target.value)}
                  placeholder="e.g. 50000"
                  className="w-full bg-black/60 border border-white/10 rounded-lg py-3 px-4 text-white font-bold focus:outline-none focus:border-purple-500 transition-all"
                />
              </div>
              <button
                type="submit"
                disabled={isSimulating || !lumpSum}
                className="w-full bg-purple-500 text-white font-bold py-3 rounded-xl hover:shadow-[0_0_20px_rgba(168,85,247,0.4)] transition-all flex justify-center items-center gap-2 disabled:opacity-50"
              >
                {isSimulating ? <Loader2 className="animate-spin" size={18} /> : 'Simulate Savings'}
              </button>
            </form>

            {simResult && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-6 p-5 bg-white/5 border border-white/10 rounded-xl relative z-10"
              >
                <div className="flex items-center gap-2 mb-4 text-green-400">
                  <Sparkles size={18} />
                  <span className="font-bold text-sm">Incredible Savings!</span>
                </div>
                
                <div className="space-y-4">
                  <div>
                    <p className="text-xs text-gray-400 uppercase tracking-wider mb-1">Interest Saved</p>
                    <p className="text-3xl font-bold text-white">{formatCurrency(simResult.interestSaved)}</p>
                  </div>
                  
                  <div className="flex items-center justify-between border-t border-white/5 pt-4">
                    <div>
                      <p className="text-xs text-gray-400 uppercase tracking-wider mb-1">Tenure Reduced</p>
                      <p className="text-lg font-bold text-white flex items-center gap-2">
                        {simResult.monthsSaved} months <TrendingDown className="text-green-400" size={16} />
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-gray-400 uppercase tracking-wider mb-1">New Total Interest</p>
                      <p className="font-medium text-gray-300">{formatCurrency(simResult.newTotalInterest)}</p>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </div>

          {/* Debt-Goal Crossover Optimizer */}
          <div className="bg-gradient-to-br from-[#1a1a14] to-[#0f0f0a] border border-amber-500/30 rounded-2xl p-6 shadow-[0_0_30px_rgba(245,158,11,0.05)] relative overflow-hidden">
            <div className="absolute -bottom-10 -right-10 w-40 h-40 bg-amber-500/10 blur-3xl rounded-full"></div>
            
            <div className="flex items-center gap-2 mb-4 relative z-10">
              <Target className="text-amber-500" size={20} />
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                Opportunity Cost 
                <span className="bg-gradient-to-r from-amber-400 to-orange-500 text-black text-[10px] uppercase font-bold px-1.5 py-0.5 rounded-sm">Premium</span>
              </h3>
            </div>

            <div className="relative z-10 space-y-4">
              {loan.interestRate > 7.0 ? (
                <>
                  <div className="bg-amber-500/10 border border-amber-500/20 p-4 rounded-xl flex gap-3 text-amber-200/90 text-sm">
                    <AlertTriangle className="shrink-0 text-amber-500" size={20} />
                    <p>
                      <strong>Prepay this loan first.</strong> Its {loan.interestRate}% interest rate is higher than standard investment returns (~7%). Every ₹1000 put here saves you more than investing it would earn.
                    </p>
                  </div>
                </>
              ) : (
                <>
                  <div className="bg-green-500/10 border border-green-500/20 p-4 rounded-xl flex gap-3 text-green-200/90 text-sm">
                    <Sparkles className="shrink-0 text-green-500" size={20} />
                    <p>
                      <strong>Invest instead.</strong> This loan is cheap ({loan.interestRate}%). If you can earn ~7% or more in the market, your money works harder in investments than paying this off early.
                    </p>
                  </div>
                </>
              )}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
