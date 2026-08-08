import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import {
  Target, Plus, X, Loader2, ArrowRight,
  Car, Home, GraduationCap, Plane, Wallet, Heart
} from 'lucide-react';
import { getGoals, createGoal } from '../../services/api';
import { createPortal } from 'react-dom';

function ModalPortal({ children }) {
  return createPortal(children, document.body);
}

const TEMPLATES = [
  { name: 'Emergency Fund', icon: 'Wallet', targetAmount: 100000 },
  { name: 'Vehicle', icon: 'Car', targetAmount: 800000 },
  { name: 'Home Down Payment', icon: 'Home', targetAmount: 2000000 },
  { name: 'Education', icon: 'GraduationCap', targetAmount: 500000 },
  { name: 'Vacation', icon: 'Plane', targetAmount: 150000 },
  { name: 'Wedding / Life Event', icon: 'Heart', targetAmount: 1000000 },
  { name: 'Custom Goal', icon: 'Target', targetAmount: 0 },
];

const ICONS = {
  Wallet, Car, Home, GraduationCap, Plane, Heart, Target
};

const formatCurrency = (amount) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
};

export default function GoalsList() {
  const [goals, setGoals] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchGoals();
  }, []);

  const fetchGoals = async () => {
    setIsLoading(true);
    const res = await getGoals();
    if (res.success) {
      setGoals(res.data);
    }
    setIsLoading(false);
  };

  const getFeasibilityBadge = (score) => {
    if (score >= 0.8) return { color: 'bg-green-500/20 text-green-400 border-green-500/30', label: 'On Track' };
    if (score >= 0.5) return { color: 'bg-amber-500/20 text-amber-400 border-amber-500/30', label: 'Needs Attention' };
    return { color: 'bg-red-500/20 text-red-400 border-red-500/30', label: 'At Risk' };
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-end mb-2">
        <div>
          <h1 className="text-3xl font-bold mb-1 tracking-tight">Financial Goals</h1>
          <p className="text-gray-400">Track your progress and adjust plans to reach your targets.</p>
        </div>
        <button
          onClick={() => {
            if (goals.length >= 2) {
              setError('Free tier is capped at 2 goals. Please upgrade to Premium to add more.');
            } else {
              setShowAddModal(true);
            }
          }}
          className="bg-[#00F0FF] text-[#050507] hover:shadow-[0_0_15px_rgba(0,240,255,0.4)] px-4 py-2 rounded-lg text-sm font-bold transition-all flex items-center gap-2"
        >
          <Plus size={16} /> Add Goal
        </button>
      </div>

      {error && (
        <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-sm p-4 rounded-xl flex items-center justify-between">
          <span>{error}</span>
          <button onClick={() => setError('')} className="p-1 hover:bg-white/10 rounded">
            <X size={16} />
          </button>
        </div>
      )}

      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="animate-spin text-[#00F0FF]" size={32} />
        </div>
      ) : goals.length === 0 ? (
        <div className="bg-white/[0.02] border border-white/5 rounded-2xl flex flex-col items-center justify-center py-20 text-gray-400">
          <Target size={48} className="mb-4 opacity-40 text-[#00F0FF]" />
          <p className="text-lg font-medium mb-1">No goals set yet</p>
          <p className="text-sm">Setting specific goals increases your chance of saving successfully.</p>
          <button
            onClick={() => setShowAddModal(true)}
            className="mt-6 bg-[#00F0FF]/10 text-[#00F0FF] border border-[#00F0FF]/30 font-bold px-6 py-2.5 rounded-lg text-sm hover:bg-[#00F0FF]/20 transition-all"
          >
            Create Your First Goal
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {goals.map((goal) => {
            const Icon = ICONS[goal.icon] || Target;
            const progress = Math.min(100, Math.max(0, (goal.currentAmount / goal.targetAmount) * 100));
            const badge = getFeasibilityBadge(goal.feasibilityScore);

            return (
              <Link
                key={goal.id}
                to={`/app/goals/${goal.id}`}
                className="bg-white/[0.02] border border-white/5 rounded-2xl p-6 hover:bg-white/[0.04] hover:border-white/10 transition-all group"
              >
                <div className="flex justify-between items-start mb-4">
                  <div className="w-12 h-12 bg-white/5 rounded-xl flex items-center justify-center">
                    <Icon size={24} className="text-[#00F0FF]" />
                  </div>
                  <span className={`text-[10px] uppercase tracking-wider font-bold px-2.5 py-1 rounded-md border ${badge.color}`}>
                    {badge.label}
                  </span>
                </div>
                
                <h3 className="text-lg font-bold mb-1">{goal.name}</h3>
                <div className="flex items-end gap-2 mb-6">
                  <span className="text-2xl font-bold text-white">{formatCurrency(goal.currentAmount)}</span>
                  <span className="text-sm text-gray-500 mb-1">/ {formatCurrency(goal.targetAmount)}</span>
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between text-xs text-gray-400">
                    <span>{progress.toFixed(1)}% funded</span>
                    <span>Target: {new Date(goal.targetDate).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })}</span>
                  </div>
                  <div className="w-full h-2 bg-white/10 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${progress}%` }}
                      className="h-full bg-[#00F0FF] rounded-full"
                      transition={{ duration: 1, ease: 'easeOut' }}
                    />
                  </div>
                </div>

                <div className="mt-6 flex items-center text-sm text-[#00F0FF] font-medium opacity-0 group-hover:opacity-100 transition-opacity gap-1">
                  View Details <ArrowRight size={14} />
                </div>
              </Link>
            );
          })}

          {goals.length < 2 && (
            <button
              onClick={() => setShowAddModal(true)}
              className="border-2 border-dashed border-white/10 rounded-2xl p-6 flex flex-col items-center justify-center text-gray-500 hover:text-white hover:border-[#00F0FF]/50 hover:bg-[#00F0FF]/5 transition-all min-h-[280px]"
            >
              <div className="w-12 h-12 bg-white/5 rounded-xl flex items-center justify-center mb-4">
                <Plus size={24} />
              </div>
              <h3 className="text-lg font-bold mb-1">Add Another Goal</h3>
              <p className="text-sm text-center">You have 1 free slot remaining.</p>
            </button>
          )}

          {goals.length >= 2 && (
            <div className="border border-white/5 bg-gradient-to-br from-amber-500/10 to-orange-500/5 rounded-2xl p-6 flex flex-col items-center justify-center text-center min-h-[280px]">
              <div className="w-12 h-12 bg-amber-500/20 rounded-xl flex items-center justify-center mb-4 text-amber-400">
                <Plus size={24} />
              </div>
              <h3 className="text-lg font-bold mb-2 text-white">Unlock Unlimited Goals</h3>
              <p className="text-sm text-gray-400 mb-6">Upgrade to Premium to plan for all your life milestones.</p>
              <button className="bg-gradient-to-r from-amber-500 to-orange-500 text-white font-bold px-6 py-2 rounded-xl text-sm hover:shadow-[0_0_20px_rgba(245,158,11,0.4)] transition-all">
                Upgrade to Premium
              </button>
            </div>
          )}
        </div>
      )}

      <AnimatePresence>
        {showAddModal && (
          <AddGoalModal
            onClose={() => setShowAddModal(false)}
            onAdded={() => {
              setShowAddModal(false);
              fetchGoals();
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}


function AddGoalModal({ onClose, onAdded }) {
  const [step, setStep] = useState(1);
  const [template, setTemplate] = useState(null);
  
  const [formData, setFormData] = useState({
    name: '',
    icon: 'Target',
    targetAmount: '',
    targetDate: '',
    monthlyContribution: ''
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleTemplateSelect = (tmpl) => {
    setTemplate(tmpl);
    setFormData({
      ...formData,
      name: tmpl.name === 'Custom Goal' ? '' : tmpl.name,
      icon: tmpl.icon,
      targetAmount: tmpl.targetAmount || ''
    });
    setStep(2);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');
    const res = await createGoal(formData);
    setIsLoading(false);
    
    if (res.success) {
      onAdded();
    } else {
      setError(res.message);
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
        <div
          className="bg-[#0a0a0f] border border-white/10 rounded-2xl p-6 w-full max-w-lg shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-bold">{step === 1 ? 'Choose a Template' : 'Goal Details'}</h3>
            <button onClick={onClose} className="p-2 rounded-lg hover:bg-white/10 text-gray-400 hover:text-white transition-colors">
              <X size={18} />
            </button>
          </div>

          {error && (
            <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-sm p-3 rounded-xl mb-4">
              {error}
            </div>
          )}

          {step === 1 && (
            <div className="grid grid-cols-2 gap-3 max-h-[60vh] overflow-y-auto p-1">
              {TEMPLATES.map((tmpl) => {
                const Icon = ICONS[tmpl.icon];
                return (
                  <button
                    key={tmpl.name}
                    onClick={() => handleTemplateSelect(tmpl)}
                    className="flex flex-col items-center justify-center text-center p-4 rounded-xl border border-white/10 bg-black/40 hover:bg-white/5 hover:border-[#00F0FF]/50 transition-all gap-3"
                  >
                    <Icon size={28} className={tmpl.name === 'Custom Goal' ? 'text-gray-400' : 'text-[#00F0FF]'} />
                    <span className="text-sm font-medium">{tmpl.name}</span>
                  </button>
                )
              })}
            </div>
          )}

          {step === 2 && (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-gray-400">Goal Name</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData((p) => ({ ...p, name: e.target.value }))}
                  placeholder="e.g. Dream Car"
                  className="w-full bg-black/60 border border-white/10 rounded-lg py-2.5 px-4 text-white focus:outline-none focus:border-[#00F0FF] transition-all"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-gray-400">Target Amount (₹)</label>
                <input
                  type="number"
                  required
                  value={formData.targetAmount}
                  onChange={(e) => setFormData((p) => ({ ...p, targetAmount: e.target.value }))}
                  placeholder="0.00"
                  className="w-full bg-black/60 border border-white/10 rounded-lg py-2.5 px-4 text-white text-lg font-bold focus:outline-none focus:border-[#00F0FF] transition-all"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-gray-400">Target Date</label>
                  <input
                    type="date"
                    required
                    value={formData.targetDate}
                    onChange={(e) => setFormData((p) => ({ ...p, targetDate: e.target.value }))}
                    className="w-full bg-black/60 border border-white/10 rounded-lg py-2.5 px-4 text-white focus:outline-none focus:border-[#00F0FF] transition-all"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-gray-400">Planned Monthly Saving (₹)</label>
                  <input
                    type="number"
                    required
                    value={formData.monthlyContribution}
                    onChange={(e) => setFormData((p) => ({ ...p, monthlyContribution: e.target.value }))}
                    placeholder="0.00"
                    className="w-full bg-black/60 border border-white/10 rounded-lg py-2.5 px-4 text-white focus:outline-none focus:border-[#00F0FF] transition-all"
                  />
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="flex-1 bg-white/5 text-white py-3 rounded-xl hover:bg-white/10 transition-all text-sm font-medium"
                >
                  Back
                </button>
                <button
                  type="submit"
                  disabled={isLoading}
                  className="flex-[2] bg-[#00F0FF] text-[#050507] font-bold py-3 rounded-xl hover:shadow-[0_0_15px_rgba(0,240,255,0.4)] transition-all flex justify-center items-center gap-2 disabled:opacity-70"
                >
                  {isLoading ? <Loader2 className="animate-spin" size={18} /> : 'Create Goal'}
                </button>
              </div>
            </form>
          )}
        </div>
      </motion.div>
    </ModalPortal>
  );
}
