import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Landmark, TrendingDown, IndianRupee } from 'lucide-react';

export default function FirstLoan() {
  const navigate = useNavigate();
  const [loanName, setLoanName] = useState('');
  const [loanAmount, setLoanAmount] = useState('');

  const handleNext = (e) => {
    e?.preventDefault();
    navigate('/onboarding/complete');
  };

  return (
    <div className="min-h-screen bg-[#050507] text-white flex flex-col items-center justify-center p-6 relative font-sans">
      <div className="absolute top-1/4 left-1/4 w-[400px] h-[400px] bg-rose-500/10 blur-[100px] rounded-full pointer-events-none" />
      
      <div className="w-full max-w-lg z-10">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
          <div className="flex gap-2 mb-8 justify-center">
            <div className="h-1.5 w-12 bg-white/20 rounded-full"></div>
            <div className="h-1.5 w-12 bg-white/20 rounded-full"></div>
            <div className="h-1.5 w-12 bg-white/20 rounded-full"></div>
            <div className="h-1.5 w-12 bg-[#00F0FF] rounded-full"></div>
          </div>

          <div className="text-center mb-10">
            <div className="w-16 h-16 bg-rose-500/10 border border-rose-500/30 rounded-2xl mx-auto flex items-center justify-center mb-6">
              <Landmark size={28} className="text-rose-400" />
            </div>
            <h1 className="text-3xl font-bold mb-4">Track your debt</h1>
            <p className="text-gray-400 text-lg">
              You mentioned having a loan or EMI. Let's add it so we can help you pay it down faster.
            </p>
          </div>

          <form onSubmit={handleNext} className="bg-white/[0.03] border border-white/10 p-8 rounded-3xl backdrop-blur-xl shadow-2xl space-y-6">
            
            <div className="space-y-2">
              <label className="text-sm font-semibold text-gray-300 ml-1">Loan Name (e.g., Home Loan, Car Loan)</label>
              <div className="relative">
                <TrendingDown className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
                <input type="text" required value={loanName} onChange={(e) => setLoanName(e.target.value)} placeholder="HDFC Home Loan" className="w-full bg-black/40 border border-white/10 rounded-xl py-3 pl-12 pr-4 text-white focus:border-[#00F0FF] focus:ring-1 focus:ring-[#00F0FF] transition-all outline-none" />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold text-gray-300 ml-1">Remaining Amount</label>
              <div className="relative">
                <IndianRupee className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
                <input type="number" required value={loanAmount} onChange={(e) => setLoanAmount(e.target.value)} placeholder="500000" className="w-full bg-black/40 border border-white/10 rounded-xl py-3 pl-12 pr-4 text-white focus:border-[#00F0FF] focus:ring-1 focus:ring-[#00F0FF] transition-all outline-none" />
              </div>
            </div>

            <button type="submit" className="w-full mt-6 bg-[#00F0FF] text-[#050507] font-bold py-3.5 rounded-xl hover:shadow-[0_0_20px_rgba(0,240,255,0.4)] transition-all">
              Save Loan
            </button>
            
            <button type="button" onClick={handleNext} className="w-full text-gray-500 font-medium py-2 hover:text-gray-300 transition-colors text-sm">
              Skip for now
            </button>
          </form>
        </motion.div>
      </div>
    </div>
  );
}
