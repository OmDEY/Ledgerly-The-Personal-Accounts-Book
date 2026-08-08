import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Target, ShieldAlert, Car, Home as HomeIcon, Plus } from 'lucide-react';

const GOAL_TEMPLATES = [
  { id: 'emergency', icon: ShieldAlert, title: 'Emergency Fund', desc: '6 months of expenses', color: 'text-orange-400', bg: 'bg-orange-500/10', border: 'border-orange-500/30' },
  { id: 'vehicle', icon: Car, title: 'Vehicle', desc: 'Car or bike downpayment', color: 'text-blue-400', bg: 'bg-blue-500/10', border: 'border-blue-500/30' },
  { id: 'house', icon: HomeIcon, title: 'House', desc: 'Home downpayment', color: 'text-green-400', bg: 'bg-green-500/10', border: 'border-green-500/30' },
  { id: 'custom', icon: Plus, title: 'Custom Goal', desc: 'Vacation, gadget, etc.', color: 'text-[#00F0FF]', bg: 'bg-cyan-500/10', border: 'border-cyan-500/30' },
];

export default function FirstGoal() {
  const navigate = useNavigate();
  const [selected, setSelected] = useState(null);

  const handleNext = () => {
    const hasLoan = localStorage.getItem('onboarding_loan') === 'yes';
    if (hasLoan) {
      navigate('/onboarding/first-loan');
    } else {
      navigate('/onboarding/complete');
    }
  };

  return (
    <div className="min-h-screen bg-[#050507] text-white flex flex-col items-center justify-center p-6 relative font-sans">
      <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[500px] h-[500px] bg-green-500/10 blur-[120px] rounded-full pointer-events-none" />
      
      <div className="w-full max-w-2xl z-10">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
          <div className="flex gap-2 mb-8 justify-center">
            <div className="h-1.5 w-12 bg-white/20 rounded-full"></div>
            <div className="h-1.5 w-12 bg-white/20 rounded-full"></div>
            <div className="h-1.5 w-12 bg-[#00F0FF] rounded-full"></div>
            <div className="h-1.5 w-12 bg-white/20 rounded-full"></div>
          </div>

          <div className="text-center mb-10">
            <h1 className="text-3xl font-bold mb-4">Set your first goal</h1>
            <p className="text-gray-400 text-lg">
              Money is just a tool. What are you building with it?
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-10">
            {GOAL_TEMPLATES.map((tmpl) => {
              const Icon = tmpl.icon;
              const isSelected = selected === tmpl.id;
              return (
                <button
                  key={tmpl.id}
                  onClick={() => setSelected(tmpl.id)}
                  className={`flex items-start gap-4 p-5 rounded-2xl border text-left transition-all ${
                    isSelected 
                      ? `border-[#00F0FF] bg-[#00F0FF]/5 shadow-[0_0_20px_rgba(0,240,255,0.15)]` 
                      : `border-white/10 bg-white/[0.02] hover:bg-white/[0.05]`
                  }`}
                >
                  <div className={`p-3 rounded-xl ${tmpl.bg} ${tmpl.border} border`}>
                    <Icon size={24} className={tmpl.color} />
                  </div>
                  <div>
                    <h3 className="font-bold text-lg mb-1">{tmpl.title}</h3>
                    <p className="text-sm text-gray-400">{tmpl.desc}</p>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="flex flex-col gap-4 max-w-sm mx-auto">
            <button 
              onClick={handleNext} 
              disabled={!selected}
              className="w-full bg-[#00F0FF] text-[#050507] font-bold py-3.5 rounded-xl hover:shadow-[0_0_20px_rgba(0,240,255,0.4)] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Continue
            </button>
            <button 
              onClick={handleNext} 
              className="w-full text-gray-500 font-medium py-2 hover:text-gray-300 transition-colors text-sm"
            >
              Skip for now
            </button>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
