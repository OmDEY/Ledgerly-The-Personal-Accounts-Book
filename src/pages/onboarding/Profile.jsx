import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { User, DollarSign, Briefcase, Landmark } from 'lucide-react';

export default function Profile() {
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [currency, setCurrency] = useState('INR');
  const [incomeType, setIncomeType] = useState('salaried');
  const [hasLoan, setHasLoan] = useState(false);

  const handleNext = (e) => {
    e.preventDefault();
    // Save state to context/localStorage in a real app
    localStorage.setItem('onboarding_loan', hasLoan ? 'yes' : 'no');
    navigate('/onboarding/connect-email');
  };

  return (
    <div className="min-h-screen bg-[#050507] text-white flex flex-col items-center justify-center p-6 relative font-sans">
      <div className="absolute top-1/4 left-1/4 w-[400px] h-[400px] bg-cyan-500/10 blur-[100px] rounded-full pointer-events-none" />
      
      <div className="w-full max-w-lg z-10">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
          <div className="flex gap-2 mb-8 justify-center">
            <div className="h-1.5 w-12 bg-[#00F0FF] rounded-full"></div>
            <div className="h-1.5 w-12 bg-white/20 rounded-full"></div>
            <div className="h-1.5 w-12 bg-white/20 rounded-full"></div>
            <div className="h-1.5 w-12 bg-white/20 rounded-full"></div>
          </div>

          <h1 className="text-3xl font-bold mb-2 text-center">Let's set up your profile</h1>
          <p className="text-gray-400 text-center mb-10">Tell us a bit about yourself so we can personalize your experience.</p>

          <form onSubmit={handleNext} className="bg-white/[0.03] border border-white/10 p-8 rounded-3xl backdrop-blur-xl shadow-2xl space-y-6">
            
            <div className="space-y-2">
              <label className="text-sm font-semibold text-gray-300 ml-1">What should we call you?</label>
              <div className="relative">
                <User className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
                <input type="text" required value={name} onChange={(e) => setName(e.target.value)} placeholder="First Name" className="w-full bg-black/40 border border-white/10 rounded-xl py-3 pl-12 pr-4 text-white focus:border-[#00F0FF] focus:ring-1 focus:ring-[#00F0FF] transition-all outline-none" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-semibold text-gray-300 ml-1">Base Currency</label>
                <div className="relative">
                  <DollarSign className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
                  <select value={currency} onChange={(e) => setCurrency(e.target.value)} className="w-full bg-black/40 border border-white/10 rounded-xl py-3 pl-12 pr-4 text-white focus:border-[#00F0FF] focus:ring-1 focus:ring-[#00F0FF] transition-all outline-none appearance-none">
                    <option value="INR">INR (₹)</option>
                    <option value="USD">USD ($)</option>
                    <option value="EUR">EUR (€)</option>
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-gray-300 ml-1">Income Type</label>
                <div className="relative">
                  <Briefcase className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
                  <select value={incomeType} onChange={(e) => setIncomeType(e.target.value)} className="w-full bg-black/40 border border-white/10 rounded-xl py-3 pl-12 pr-4 text-white focus:border-[#00F0FF] focus:ring-1 focus:ring-[#00F0FF] transition-all outline-none appearance-none">
                    <option value="salaried">Salaried</option>
                    <option value="freelance">Freelance / Business</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="pt-2">
              <label className="flex items-center gap-3 cursor-pointer p-4 bg-white/5 rounded-xl border border-white/10 hover:bg-white/10 transition-colors">
                <input type="checkbox" checked={hasLoan} onChange={(e) => setHasLoan(e.target.checked)} className="w-5 h-5 rounded border-gray-600 text-[#00F0FF] focus:ring-[#00F0FF] focus:ring-offset-gray-900 bg-gray-700" />
                <div className="flex flex-col">
                  <span className="text-white font-medium flex items-center gap-2"><Landmark size={16} className="text-purple-400"/> I have an existing loan or EMI</span>
                  <span className="text-xs text-gray-400">We'll help you track and pay it off faster.</span>
                </div>
              </label>
            </div>

            <button type="submit" className="w-full mt-6 bg-[#00F0FF] text-[#050507] font-bold py-3.5 rounded-xl hover:shadow-[0_0_20px_rgba(0,240,255,0.4)] transition-all">
              Continue
            </button>
          </form>
        </motion.div>
      </div>
    </div>
  );
}
