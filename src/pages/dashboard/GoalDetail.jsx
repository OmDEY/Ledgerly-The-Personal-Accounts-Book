import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft, Edit3, Trash2, Plus, Loader2, AlertTriangle, Target, CheckCircle2, SlidersHorizontal, ArrowUpRight, TrendingUp, X
} from 'lucide-react';
import { getGoal, updateGoal, deleteGoal, addGoalContribution } from '../../services/api';
import { createPortal } from 'react-dom';

function ModalPortal({ children }) {
  return createPortal(children, document.body);
}

const formatCurrency = (amount) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
};

export default function GoalDetail() {
  const { goalId } = useParams();
  const navigate = useNavigate();

  const [goal, setGoal] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showContributeModal, setShowContributeModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);

  // Simulator State
  const [simTarget, setSimTarget] = useState(0);
  const [simMonthly, setSimMonthly] = useState(0);

  useEffect(() => {
    fetchGoal();
  }, [goalId]);

  const fetchGoal = async () => {
    setIsLoading(true);
    const res = await getGoal(goalId);
    if (res.success) {
      setGoal(res.data);
      setSimTarget(res.data.targetAmount);
      setSimMonthly(res.data.monthlyContribution || 0);
    }
    setIsLoading(false);
  };

  const handleDelete = async () => {
    if (window.confirm('Are you sure you want to delete this goal? This cannot be undone.')) {
      const res = await deleteGoal(goalId);
      if (res.success) {
        navigate('/app/goals');
      }
    }
  };

  // Client-side what-if simulator
  const calculateSimulatedFeasibility = () => {
    if (!goal) return { score: 0, monthsRemaining: 0 };
    const remainingAmount = simTarget - goal.currentAmount;
    if (remainingAmount <= 0) return { score: 1.0, monthsRemaining: 0, trace: "Target reached!" };

    const today = new Date();
    const target = new Date(goal.targetDate);
    let monthsRemaining = (target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24 * 30.44);
    monthsRemaining = Math.max(1, monthsRemaining);

    const requiredMonthly = remainingAmount / monthsRemaining;
    const score = simMonthly > 0 ? Math.min(1.0, simMonthly / requiredMonthly) : 0;

    return { score, requiredMonthly, monthsRemaining };
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="animate-spin text-[#00F0FF]" size={32} />
      </div>
    );
  }

  if (!goal) {
    return (
      <div className="text-center py-20">
        <h2 className="text-xl font-bold mb-2">Goal not found</h2>
        <button onClick={() => navigate('/app/goals')} className="text-[#00F0FF] hover:underline">Return to Goals</button>
      </div>
    );
  }

  const progress = Math.min(100, Math.max(0, (goal.currentAmount / goal.targetAmount) * 100));
  const simData = calculateSimulatedFeasibility();
  const simProgress = Math.min(100, Math.max(0, (goal.currentAmount / simTarget) * 100));

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate('/app/goals')}
            className="p-2 bg-white/5 border border-white/10 rounded-lg hover:bg-white/10 transition-colors"
          >
            <ArrowLeft size={16} />
          </button>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">{goal.name}</h1>
            <p className="text-gray-400">Target: {new Date(goal.targetDate).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}</p>
          </div>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setShowEditModal(true)}
            className="p-2 bg-white/5 border border-white/10 rounded-lg hover:bg-white/10 text-gray-300 transition-colors"
            title="Edit Goal"
          >
            <Edit3 size={16} />
          </button>
          <button
            onClick={handleDelete}
            className="p-2 bg-red-500/10 border border-red-500/20 rounded-lg hover:bg-red-500/20 text-red-400 transition-colors"
            title="Delete Goal"
          >
            <Trash2 size={16} />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Main Status Card */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white/[0.02] border border-white/5 rounded-2xl p-6 relative overflow-hidden">
            {/* Background glow based on feasibility */}
            <div className={`absolute top-0 right-0 w-64 h-64 blur-[100px] opacity-20 pointer-events-none ${goal.feasibility.score >= 0.8 ? 'bg-green-500' : goal.feasibility.score >= 0.5 ? 'bg-amber-500' : 'bg-red-500'
              }`} />

            <div className="relative z-10">
              <div className="flex justify-between items-end mb-8">
                <div>
                  <p className="text-sm font-medium text-gray-400 mb-1">Current Balance</p>
                  <div className="text-5xl font-bold text-white mb-2">{formatCurrency(goal.currentAmount)}</div>
                  <p className="text-sm text-gray-500">of {formatCurrency(goal.targetAmount)} target</p>
                </div>
                <div className="text-right">
                  <div className="inline-flex items-center justify-center w-16 h-16 rounded-full border-4 mb-2"
                    style={{ borderColor: goal.feasibility.score >= 0.8 ? '#4ade80' : goal.feasibility.score >= 0.5 ? '#fbbf24' : '#f87171' }}
                  >
                    <span className="text-xl font-bold">{Math.round(goal.feasibility.score * 100)}%</span>
                  </div>
                  <p className="text-xs font-medium text-gray-400 uppercase tracking-wider">Feasibility Score</p>
                </div>
              </div>

              {/* Progress Bar */}
              <div className="mb-6">
                <div className="flex justify-between text-sm font-bold mb-2">
                  <span className="text-[#00F0FF]">{progress.toFixed(1)}% Funded</span>
                  <span className="text-gray-400">{formatCurrency(goal.targetAmount - goal.currentAmount)} left</span>
                </div>
                <div className="w-full h-3 bg-white/10 rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${progress}%` }}
                    className="h-full bg-[#00F0FF] rounded-full"
                    transition={{ duration: 1, ease: 'easeOut' }}
                  />
                </div>
              </div>

              {/* Feasibility Trace */}
              <div className={`p-4 rounded-xl border ${goal.feasibility.score >= 0.8 ? 'bg-green-500/10 border-green-500/20 text-green-100' :
                  goal.feasibility.score >= 0.5 ? 'bg-amber-500/10 border-amber-500/20 text-amber-100' :
                    'bg-red-500/10 border-red-500/20 text-red-100'
                }`}>
                <div className="flex gap-3">
                  {goal.feasibility.score >= 0.8 ? <CheckCircle2 className="text-green-400 shrink-0" /> : <AlertTriangle className="text-amber-400 shrink-0" />}
                  <p className="text-sm leading-relaxed">{goal.feasibility.trace}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Contributions Table */}
          <div className="bg-white/[0.02] border border-white/5 rounded-2xl p-6">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-bold">Contribution History</h3>
              <button
                onClick={() => setShowContributeModal(true)}
                className="bg-white/5 hover:bg-white/10 border border-white/10 text-white px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2"
              >
                <Plus size={14} /> Add Funds
              </button>
            </div>

            {goal.contributions.length === 0 ? (
              <div className="text-center py-10 text-gray-500">
                <TrendingUp size={32} className="mx-auto mb-3 opacity-30" />
                <p className="text-sm">No contributions yet.</p>
              </div>
            ) : (
              <div className="overflow-hidden rounded-xl border border-white/5">
                <table className="w-full text-sm text-left">
                  <thead className="text-xs text-gray-400 uppercase bg-black/20 border-b border-white/5">
                    <tr>
                      <th className="px-4 py-3 font-medium">Date</th>
                      <th className="px-4 py-3 font-medium text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {goal.contributions.map((c) => (
                      <tr key={c.id} className="border-b border-white/5 hover:bg-white/[0.02] transition-colors">
                        <td className="px-4 py-3 text-gray-300">{new Date(c.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</td>
                        <td className="px-4 py-3 text-right font-bold text-green-400">+{formatCurrency(c.amount)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Sidebar: Simulator */}
        <div className="space-y-6">
          <div className="bg-gradient-to-b from-[#111116] to-[#0a0a0f] border border-[#00F0FF]/20 rounded-2xl p-6 shadow-[0_0_30px_rgba(0,240,255,0.05)]">
            <div className="flex items-center gap-2 mb-6">
              <SlidersHorizontal className="text-[#00F0FF]" size={20} />
              <h3 className="text-lg font-bold text-[#00F0FF]">What-If Simulator</h3>
            </div>

            <p className="text-sm text-gray-400 mb-6">
              Adjust your target or monthly contribution to see how it impacts your feasibility instantly.
            </p>

            <div className="space-y-6">
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <label className="text-gray-300 font-medium">Target Amount</label>
                  <span className="font-bold">{formatCurrency(simTarget)}</span>
                </div>
                <input
                  type="range"
                  min={Math.max(10000, goal.currentAmount)}
                  max={goal.targetAmount * 2}
                  step={10000}
                  value={simTarget}
                  onChange={(e) => setSimTarget(Number(e.target.value))}
                  className="w-full accent-[#00F0FF]"
                />
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <label className="text-gray-300 font-medium">Monthly Saving</label>
                  <span className="font-bold">{formatCurrency(simMonthly)}</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={simData.requiredMonthly * 2 || 100000}
                  step={1000}
                  value={simMonthly}
                  onChange={(e) => setSimMonthly(Number(e.target.value))}
                  className="w-full accent-[#00F0FF]"
                />
              </div>
            </div>

            <div className="mt-8 p-4 bg-black/40 border border-white/5 rounded-xl">
              <p className="text-xs text-gray-500 uppercase tracking-wider mb-2 font-bold">Simulated Outcome</p>

              <div className="flex items-center justify-between mb-4">
                <span className="text-sm text-gray-300">Feasibility</span>
                <span className={`text-lg font-bold ${simData.score >= 0.8 ? 'text-green-400' : simData.score >= 0.5 ? 'text-amber-400' : 'text-red-400'}`}>
                  {Math.round(simData.score * 100)}%
                </span>
              </div>

              <div className="mb-4">
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-gray-400">Completion Status</span>
                  <span className="font-medium text-white">{simProgress.toFixed(1)}%</span>
                </div>
                <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
                  <div className="h-full bg-white rounded-full transition-all duration-300" style={{ width: `${simProgress}%` }} />
                </div>
              </div>

              <p className="text-xs text-gray-400 leading-relaxed">
                {simData.score >= 1.0
                  ? "At this rate, you will comfortably reach your target."
                  : `You need approximately ${formatCurrency(simData.requiredMonthly)}/mo to reach this target on time.`}
              </p>
            </div>

            <button
              onClick={async () => {
                const res = await updateGoal(goal.id, { targetAmount: simTarget, monthlyContribution: simMonthly });
                if (res.success) fetchGoal();
              }}
              disabled={simTarget === goal.targetAmount && simMonthly === (goal.monthlyContribution || 0)}
              className="w-full mt-4 bg-white/5 hover:bg-white/10 border border-white/10 text-white font-medium py-2.5 rounded-xl text-sm transition-all disabled:opacity-30 disabled:cursor-not-allowed"
            >
              Apply Changes
            </button>
          </div>
        </div>

      </div>

      {/* Modals */}
      <AnimatePresence>
        {showContributeModal && (
          <ContributeModal
            onClose={() => setShowContributeModal(false)}
            onAdded={() => {
              setShowContributeModal(false);
              fetchGoal();
            }}
            goalId={goal.id}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showEditModal && (
          <EditGoalModal
            goal={goal}
            onClose={() => setShowEditModal(false)}
            onUpdated={() => {
              setShowEditModal(false);
              fetchGoal();
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

// ---------------------------
// Modals
// ---------------------------

function ContributeModal({ onClose, onAdded, goalId }) {
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!amount || Number(amount) <= 0) return setError('Enter a valid amount');
    setIsLoading(true);
    const res = await addGoalContribution(goalId, Number(amount), date);
    setIsLoading(false);
    if (res.success) onAdded();
    else setError(res.message || 'Failed to add contribution');
  };

  return (
    <ModalPortal>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/75 backdrop-blur-md z-40" onClick={onClose} />
      <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div className="bg-[#0a0a0f] border border-white/10 rounded-2xl p-6 w-full max-w-sm shadow-2xl">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-bold">Add Funds</h3>
            <button onClick={onClose} className="p-1 hover:bg-white/10 rounded"><X size={16} /></button>
          </div>
          {error && <div className="text-red-400 text-sm mb-4">{error}</div>}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-xs text-gray-400 mb-1 block">Amount (₹)</label>
              <input type="number" required value={amount} onChange={e => setAmount(e.target.value)} className="w-full bg-black/60 border border-white/10 rounded-lg py-2 px-3 text-white focus:outline-none focus:border-[#00F0FF]" />
            </div>
            <div>
              <label className="text-xs text-gray-400 mb-1 block">Date</label>
              <input type="date" required value={date} onChange={e => setDate(e.target.value)} className="w-full bg-black/60 border border-white/10 rounded-lg py-2 px-3 text-white focus:outline-none focus:border-[#00F0FF]" />
            </div>
            <button type="submit" disabled={isLoading} className="w-full bg-green-500/20 text-green-400 border border-green-500/30 font-bold py-2.5 rounded-lg mt-4 hover:bg-green-500/30 transition-all">
              {isLoading ? 'Adding...' : 'Confirm'}
            </button>
          </form>
        </div>
      </motion.div>
    </ModalPortal>
  );
}

function EditGoalModal({ goal, onClose, onUpdated }) {
  const [formData, setFormData] = useState({
    name: goal.name,
    targetAmount: goal.targetAmount,
    targetDate: new Date(goal.targetDate).toISOString().split('T')[0],
    monthlyContribution: goal.monthlyContribution
  });
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    const res = await updateGoal(goal.id, formData);
    setIsLoading(false);
    if (res.success) onUpdated();
  };

  return (
    <ModalPortal>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/75 backdrop-blur-md z-40" onClick={onClose} />
      <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div className="bg-[#0a0a0f] border border-white/10 rounded-2xl p-6 w-full max-w-md shadow-2xl">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-bold">Edit Goal</h3>
            <button onClick={onClose} className="p-1 hover:bg-white/10 rounded"><X size={16} /></button>
          </div>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-xs text-gray-400 mb-1 block">Goal Name</label>
              <input type="text" required value={formData.name} onChange={e => setFormData(p => ({ ...p, name: e.target.value }))} className="w-full bg-black/60 border border-white/10 rounded-lg py-2 px-3 text-white focus:outline-none focus:border-[#00F0FF]" />
            </div>
            <div>
              <label className="text-xs text-gray-400 mb-1 block">Target Amount (₹)</label>
              <input type="number" required value={formData.targetAmount} onChange={e => setFormData(p => ({ ...p, targetAmount: e.target.value }))} className="w-full bg-black/60 border border-white/10 rounded-lg py-2 px-3 text-white focus:outline-none focus:border-[#00F0FF]" />
            </div>
            <div>
              <label className="text-xs text-gray-400 mb-1 block">Target Date</label>
              <input type="date" required value={formData.targetDate} onChange={e => setFormData(p => ({ ...p, targetDate: e.target.value }))} className="w-full bg-black/60 border border-white/10 rounded-lg py-2 px-3 text-white focus:outline-none focus:border-[#00F0FF]" />
            </div>
            <div>
              <label className="text-xs text-gray-400 mb-1 block">Monthly Contribution (₹)</label>
              <input type="number" required value={formData.monthlyContribution} onChange={e => setFormData(p => ({ ...p, monthlyContribution: e.target.value }))} className="w-full bg-black/60 border border-white/10 rounded-lg py-2 px-3 text-white focus:outline-none focus:border-[#00F0FF]" />
            </div>
            <button type="submit" disabled={isLoading} className="w-full bg-[#00F0FF] text-black font-bold py-2.5 rounded-lg mt-4 hover:shadow-[0_0_15px_rgba(0,240,255,0.4)] transition-all">
              {isLoading ? 'Saving...' : 'Save Changes'}
            </button>
          </form>
        </div>
      </motion.div>
    </ModalPortal>
  );
}
