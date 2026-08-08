import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Mail, CheckCircle2, AlertCircle } from 'lucide-react';

export default function ConnectEmail() {
  const navigate = useNavigate();
  const [connecting, setConnecting] = useState(false);
  const [connected, setConnected] = useState(false);

  const handleConnect = () => {
    setConnecting(true);
    // Simulate OAuth connection
    setTimeout(() => {
      setConnecting(false);
      setConnected(true);
      setTimeout(() => navigate('/onboarding/first-goal'), 1500);
    }, 2000);
  };

  const handleSkip = () => {
    navigate('/onboarding/first-goal');
  };

  return (
    <div className="min-h-screen bg-[#050507] text-white flex flex-col items-center justify-center p-6 relative font-sans">
      <div className="absolute top-1/4 right-1/4 w-[400px] h-[400px] bg-purple-600/10 blur-[100px] rounded-full pointer-events-none" />
      
      <div className="w-full max-w-lg z-10">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
          <div className="flex gap-2 mb-8 justify-center">
            <div className="h-1.5 w-12 bg-white/20 rounded-full"></div>
            <div className="h-1.5 w-12 bg-[#00F0FF] rounded-full"></div>
            <div className="h-1.5 w-12 bg-white/20 rounded-full"></div>
            <div className="h-1.5 w-12 bg-white/20 rounded-full"></div>
          </div>

          <div className="text-center mb-10">
            <div className="w-20 h-20 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-3xl mx-auto flex items-center justify-center mb-6 shadow-[0_0_40px_rgba(168,85,247,0.4)]">
              <Mail size={32} className="text-white" />
            </div>
            <h1 className="text-3xl font-bold mb-4">Connect your inbox</h1>
            <p className="text-gray-400 text-lg">
              Ledgerly securely parses transaction emails (like "Money spent on card") to update your ledger automatically. Zero manual entry.
            </p>
          </div>

          <div className="bg-white/[0.03] border border-white/10 p-8 rounded-3xl backdrop-blur-xl shadow-2xl space-y-6">
            
            <div className="bg-blue-500/10 border border-blue-500/20 p-4 rounded-xl flex items-start gap-3 text-blue-200">
              <AlertCircle size={20} className="shrink-0 mt-0.5 text-blue-400" />
              <p className="text-sm">We only ask for read-only access to your emails. We never read personal emails, only automated banking notifications.</p>
            </div>

            <button 
              onClick={handleConnect} 
              disabled={connecting || connected}
              className="w-full bg-white text-[#050507] font-bold py-4 rounded-xl hover:bg-gray-200 transition-all flex justify-center items-center gap-2"
            >
              {connecting ? (
                <>Connecting securely...</>
              ) : connected ? (
                <><CheckCircle2 size={20} className="text-green-500" /> Connected Successfully</>
              ) : (
                <>Connect Gmail / Outlook</>
              )}
            </button>

            <button 
              onClick={handleSkip} 
              className="w-full text-gray-500 font-medium py-3 hover:text-gray-300 transition-colors text-sm"
            >
              Skip for now (you can add this later, but you'll be entering everything by hand until you do)
            </button>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
