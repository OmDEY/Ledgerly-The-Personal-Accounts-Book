import React, { useEffect } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Sparkles, ArrowRight } from 'lucide-react';
import confetti from 'canvas-confetti';

export default function Complete() {
  const navigate = useNavigate();

  useEffect(() => {
    // Fire confetti on load
    const duration = 3 * 1000;
    const animationEnd = Date.now() + duration;
    const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 0 };

    const randomInRange = (min, max) => Math.random() * (max - min) + min;

    const interval = setInterval(function() {
      const timeLeft = animationEnd - Date.now();
      if (timeLeft <= 0) return clearInterval(interval);
      const particleCount = 50 * (timeLeft / duration);
      confetti({ ...defaults, particleCount, origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 } });
      confetti({ ...defaults, particleCount, origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 } });
    }, 250);

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="min-h-screen bg-[#050507] text-white flex flex-col items-center justify-center p-6 relative font-sans overflow-hidden">
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-cyan-500/20 blur-[150px] rounded-full pointer-events-none" />
      
      <div className="w-full max-w-lg z-10 text-center">
        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }} 
          animate={{ opacity: 1, scale: 1 }} 
          transition={{ duration: 0.7, ease: "easeOut" }}
        >
          <div className="w-24 h-24 bg-gradient-to-br from-[#00F0FF] to-purple-600 rounded-full mx-auto flex items-center justify-center mb-8 shadow-[0_0_60px_rgba(0,240,255,0.4)]">
            <Sparkles size={40} className="text-[#050507]" />
          </div>
          
          <h1 className="text-4xl md:text-5xl font-bold mb-6 tracking-tight">You're all set!</h1>
          <p className="text-gray-400 text-xl mb-12 max-w-md mx-auto leading-relaxed">
            Your ledger is configured and ready to go. Welcome to the future of personal finance.
          </p>

          <button 
            onClick={() => navigate('/app/overview')} 
            className="w-full max-w-sm mx-auto bg-white text-[#050507] font-bold py-4 rounded-xl hover:shadow-[0_0_30px_rgba(255,255,255,0.3)] transition-all flex justify-center items-center gap-2 group text-lg"
          >
            Enter Dashboard <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform" />
          </button>
        </motion.div>
      </div>
    </div>
  );
}
