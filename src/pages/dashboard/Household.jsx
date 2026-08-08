import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Users, UserPlus, Mail, Crown, Shield, Lock, Unlock, Trash2, Loader2,
  AlertCircle, CheckCircle, X, Plus, ChevronDown, Settings, Eye,
  Home, Zap, SplitSquareHorizontal, Target, RefreshCw, User, Clock,
} from 'lucide-react';
import {
  getHousehold, inviteHouseholdMember, removeHouseholdMember,
  updateGoalSharing, createSharedExpense, updateExpenseSplit, deleteSharedExpense,
} from '../../services/api';
import { createPortal } from 'react-dom';

// ─── Helpers ─────────────────────────────────────────────────────────────────

const fmtINR = (n) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n ?? 0);

const AVATAR_COLORS = [
  'from-cyan-400 to-blue-600',
  'from-violet-400 to-purple-600',
  'from-pink-400 to-rose-600',
  'from-amber-400 to-orange-600',
];

const EXPENSE_CATEGORIES = [
  'Housing & Rent', 'Utilities', 'Groceries', 'Transportation',
  'Insurance', 'Entertainment', 'Health & Medical', 'Education', 'Miscellaneous',
];

function ModalPortal({ children }) {
  return createPortal(children, document.body);
}

function initials(name) {
  if (!name) return '?';
  return name.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase();
}

// ─── Privacy Badge ────────────────────────────────────────────────────────────

function PrivacyBadge({ isShared }) {
  return isShared ? (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-cyan-500/10 border border-cyan-500/20 rounded-full text-[10px] font-bold text-cyan-400 uppercase tracking-wider">
      <Unlock size={9} /> Shared
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-white/5 border border-white/10 rounded-full text-[10px] font-bold text-gray-500 uppercase tracking-wider">
      <Lock size={9} /> Private
    </span>
  );
}

// ─── Toggle Switch ────────────────────────────────────────────────────────────

function Toggle({ checked, onChange, disabled }) {
  return (
    <button
      onClick={() => !disabled && onChange(!checked)}
      disabled={disabled}
      className={`relative w-10 h-5 rounded-full transition-all duration-300 ${checked ? 'bg-cyan-500' : 'bg-white/10'} ${disabled ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'}`}
    >
      <span className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform duration-300 ${checked ? 'translate-x-5' : 'translate-x-0'}`} />
    </button>
  );
}

// ─── Member Avatar ────────────────────────────────────────────────────────────

function MemberAvatar({ name, index, size = 'md' }) {
  const sizeClass = size === 'sm' ? 'w-8 h-8 text-xs' : 'w-11 h-11 text-sm';
  return (
    <div className={`${sizeClass} rounded-full bg-gradient-to-br ${AVATAR_COLORS[index % AVATAR_COLORS.length]} flex items-center justify-center font-bold text-white border-2 border-[#050507] shrink-0`}>
      {initials(name)}
    </div>
  );
}

// ─── Invite Modal ─────────────────────────────────────────────────────────────

function InviteModal({ onClose, onSuccess }) {
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  const handleSend = async () => {
    if (!email || !email.includes('@')) { setError('Enter a valid email address.'); return; }
    setIsLoading(true); setError('');
    const res = await inviteHouseholdMember(email);
    setIsLoading(false);
    if (res.success) { setSent(true); setTimeout(() => { onSuccess(); onClose(); }, 1600); }
    else { setError(res.message || 'Failed to send invite.'); }
  };

  return (
    <ModalPortal>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/80 backdrop-blur-md z-40" onClick={onClose} />
      <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }} className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
        <div className="bg-[#08080f] border border-white/10 rounded-2xl w-full max-w-md shadow-2xl" onClick={(e) => e.stopPropagation()}>
          <div className="p-6 border-b border-white/5 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-cyan-500/20 flex items-center justify-center">
                <UserPlus size={17} className="text-cyan-400" />
              </div>
              <div>
                <h3 className="font-bold text-white">Invite a Member</h3>
                <p className="text-xs text-gray-500">They'll get an email to join your household</p>
              </div>
            </div>
            <button onClick={onClose} className="p-2 rounded-lg hover:bg-white/10 text-gray-400 hover:text-white transition-colors">
              <X size={16} />
            </button>
          </div>

          <div className="p-6 space-y-4">
            {sent ? (
              <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}
                className="flex flex-col items-center gap-3 py-6">
                <div className="w-14 h-14 rounded-2xl bg-green-500/20 border border-green-500/30 flex items-center justify-center">
                  <CheckCircle size={28} className="text-green-400" />
                </div>
                <p className="font-bold text-white">Invite sent!</p>
                <p className="text-sm text-gray-400 text-center">We've sent an invitation to <span className="text-cyan-400">{email}</span></p>
              </motion.div>
            ) : (
              <>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-gray-400 uppercase tracking-wider">Email Address</label>
                  <div className="relative">
                    <Mail size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" />
                    <input type="email" value={email} onChange={(e) => setEmail(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                      placeholder="partner@example.com"
                      className="w-full bg-black/50 border border-white/10 rounded-lg py-3 pl-9 pr-4 text-sm text-white placeholder:text-gray-600 focus:outline-none focus:border-[#00F0FF] transition-all" />
                  </div>
                </div>

                {error && (
                  <div className="flex items-center gap-2 bg-red-500/10 border border-red-500/20 text-red-400 text-sm p-3 rounded-xl">
                    <AlertCircle size={14} /> {error}
                  </div>
                )}

                <div className="flex items-start gap-2 p-3 bg-amber-500/5 border border-amber-500/15 rounded-xl text-xs text-amber-300/80">
                  <Shield size={13} className="mt-0.5 shrink-0 text-amber-400" />
                  <p>Their private goals and transactions remain invisible to you unless they choose to share them.</p>
                </div>

                <button onClick={handleSend} disabled={isLoading}
                  className="w-full bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-bold py-3 rounded-xl text-sm transition-all hover:shadow-[0_0_20px_rgba(0,240,255,0.3)] flex items-center justify-center gap-2 disabled:opacity-60">
                  {isLoading ? <Loader2 size={16} className="animate-spin" /> : <Mail size={16} />}
                  {isLoading ? 'Sending…' : 'Send Invite'}
                </button>
              </>
            )}
          </div>
        </div>
      </motion.div>
    </ModalPortal>
  );
}

// ─── Add / Edit Shared Expense Modal ─────────────────────────────────────────

function ExpenseModal({ onClose, onSuccess, members, existingExpense }) {
  const isEdit = !!existingExpense;
  const [form, setForm] = useState({
    name: existingExpense?.name || '',
    amount: existingExpense?.amount || '',
    category: existingExpense?.category || 'Housing & Rent',
    frequency: existingExpense?.frequency || 'monthly',
    splitConfig: existingExpense?.splitConfig || {},
  });
  const [splits, setSplits] = useState(() => {
    // Build initial split state: one entry per member
    const sc = existingExpense?.splitConfig || {};
    return members.filter(m => m.status === 'active').map((m, i) => ({
      memberId: m.id,
      name: m.name || m.email,
      pct: sc[m.id] ?? Math.round(100 / members.filter(x => x.status === 'active').length),
    }));
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const totalPct = splits.reduce((s, x) => s + Number(x.pct), 0);

  const updateSplit = (memberId, pct) => {
    setSplits((prev) => prev.map((s) => s.memberId === memberId ? { ...s, pct: Number(pct) } : s));
  };

  const handleSubmit = async () => {
    if (!form.name || !form.amount) { setError('Name and amount are required.'); return; }
    if (Math.abs(totalPct - 100) > 1) { setError(`Splits must add up to 100%. Currently: ${totalPct}%`); return; }
    setIsLoading(true); setError('');

    const splitConfig = {};
    splits.forEach((s) => { splitConfig[s.memberId] = s.pct; });
    const payload = { ...form, amount: parseFloat(form.amount), splitConfig };

    let res;
    if (isEdit) { res = await updateExpenseSplit(existingExpense.id, payload); }
    else { res = await createSharedExpense(payload); }

    setIsLoading(false);
    if (res.success) { onSuccess(); onClose(); }
    else { setError(res.message || 'Failed to save expense.'); }
  };

  return (
    <ModalPortal>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/80 backdrop-blur-md z-40" onClick={onClose} />
      <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }} className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
        <div className="bg-[#08080f] border border-white/10 rounded-2xl w-full max-w-lg shadow-2xl max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
          <div className="p-6 border-b border-white/5 flex items-center justify-between sticky top-0 bg-[#08080f] z-10">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-purple-500/20 flex items-center justify-center">
                <SplitSquareHorizontal size={17} className="text-purple-400" />
              </div>
              <div>
                <h3 className="font-bold text-white">{isEdit ? 'Edit' : 'Add'} Shared Expense</h3>
                <p className="text-xs text-gray-500">Configure how costs are split between members</p>
              </div>
            </div>
            <button onClick={onClose} className="p-2 rounded-lg hover:bg-white/10 text-gray-400 hover:text-white transition-colors"><X size={16} /></button>
          </div>

          <div className="p-6 space-y-5">
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2 space-y-1.5">
                <label className="text-xs font-medium text-gray-400 uppercase tracking-wider">Expense Name</label>
                <input value={form.name} onChange={(e) => setForm(p => ({ ...p, name: e.target.value }))}
                  placeholder="e.g. Monthly Rent" className="w-full bg-black/50 border border-white/10 rounded-lg py-2.5 px-4 text-sm text-white placeholder:text-gray-600 focus:outline-none focus:border-[#00F0FF] transition-all" />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-gray-400 uppercase tracking-wider">Amount (₹)</label>
                <input type="number" value={form.amount} onChange={(e) => setForm(p => ({ ...p, amount: e.target.value }))}
                  placeholder="0" className="w-full bg-black/50 border border-white/10 rounded-lg py-2.5 px-4 text-sm text-white placeholder:text-gray-600 focus:outline-none focus:border-[#00F0FF] transition-all" />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-gray-400 uppercase tracking-wider">Frequency</label>
                <div className="relative">
                  <select value={form.frequency} onChange={(e) => setForm(p => ({ ...p, frequency: e.target.value }))}
                    className="w-full bg-black/50 border border-white/10 rounded-lg py-2.5 pl-3 pr-8 text-sm text-white focus:outline-none focus:border-[#00F0FF] transition-all appearance-none">
                    {['monthly', 'weekly', 'yearly'].map((f) => <option key={f} value={f} className="bg-[#0a0a0f] capitalize">{f.charAt(0).toUpperCase() + f.slice(1)}</option>)}
                  </select>
                  <ChevronDown size={13} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" />
                </div>
              </div>
              <div className="col-span-2 space-y-1.5">
                <label className="text-xs font-medium text-gray-400 uppercase tracking-wider">Category</label>
                <div className="relative">
                  <select value={form.category} onChange={(e) => setForm(p => ({ ...p, category: e.target.value }))}
                    className="w-full bg-black/50 border border-white/10 rounded-lg py-2.5 pl-3 pr-8 text-sm text-white focus:outline-none focus:border-[#00F0FF] transition-all appearance-none">
                    {EXPENSE_CATEGORIES.map((c) => <option key={c} value={c} className="bg-[#0a0a0f]">{c}</option>)}
                  </select>
                  <ChevronDown size={13} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" />
                </div>
              </div>
            </div>

            {/* Split Config */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <label className="text-xs font-bold text-gray-300 uppercase tracking-wider">Split Configuration</label>
                <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${Math.abs(totalPct - 100) <= 1 ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
                  Total: {totalPct}%
                </span>
              </div>
              <div className="space-y-3">
                {splits.map((s, i) => (
                  <div key={s.memberId} className="flex items-center gap-4 p-3 bg-black/30 border border-white/5 rounded-xl">
                    <div className={`w-8 h-8 rounded-full bg-gradient-to-br ${AVATAR_COLORS[i % AVATAR_COLORS.length]} flex items-center justify-center text-xs font-bold text-white shrink-0`}>
                      {initials(s.name)}
                    </div>
                    <span className="flex-1 text-sm text-gray-300 truncate">{s.name}</span>
                    <div className="flex items-center gap-2">
                      <input type="range" min="0" max="100" value={s.pct}
                        onChange={(e) => updateSplit(s.memberId, e.target.value)}
                        className="w-24 accent-cyan-400" />
                      <span className="text-sm font-bold text-white w-10 text-right">{s.pct}%</span>
                    </div>
                  </div>
                ))}
              </div>
              {form.amount && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {splits.map((s, i) => (
                    <div key={s.memberId} className="flex items-center gap-1.5 text-xs bg-white/5 border border-white/5 rounded-lg px-2.5 py-1.5">
                      <div className={`w-2 h-2 rounded-full bg-gradient-to-br ${AVATAR_COLORS[i % AVATAR_COLORS.length]}`} />
                      <span className="text-gray-400">{s.name.split(' ')[0]} pays</span>
                      <span className="font-bold text-white">{fmtINR((parseFloat(form.amount) || 0) * s.pct / 100)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {error && (
              <div className="flex items-center gap-2 bg-red-500/10 border border-red-500/20 text-red-400 text-sm p-3 rounded-xl">
                <AlertCircle size={14} /> {error}
              </div>
            )}

            <button onClick={handleSubmit} disabled={isLoading}
              className="w-full bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold py-3 rounded-xl text-sm transition-all hover:shadow-[0_0_20px_rgba(139,92,246,0.4)] flex items-center justify-center gap-2 disabled:opacity-60">
              {isLoading ? <Loader2 size={16} className="animate-spin" /> : <SplitSquareHorizontal size={16} />}
              {isLoading ? 'Saving…' : (isEdit ? 'Save Changes' : 'Add Shared Expense')}
            </button>
          </div>
        </div>
      </motion.div>
    </ModalPortal>
  );
}

// ─── Member Card ──────────────────────────────────────────────────────────────

function MemberCard({ member, index, isOwner, currentUserId, onRemove }) {
  const isCurrentUser = member.userId === currentUserId;
  const isMemberOwner = member.role === 'owner';

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.06 }}
      className="flex items-center gap-4 p-4 bg-black/30 border border-white/5 rounded-xl hover:border-white/10 hover:bg-white/[0.02] transition-all group">
      <div className="relative">
        <MemberAvatar name={member.name || member.email} index={index} />
        {member.status === 'pending' && (
          <div className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-amber-500 border-2 border-[#050507] flex items-center justify-center">
            <Clock size={8} className="text-black" />
          </div>
        )}
        {member.status === 'active' && !isMemberOwner && (
          <div className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-green-500 border-2 border-[#050507]" />
        )}
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-0.5">
          <p className="font-semibold text-white text-sm truncate">{member.name || 'Invite pending…'}</p>
          {isMemberOwner && (
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-gradient-to-r from-amber-500/20 to-orange-500/20 border border-amber-500/30 rounded text-[9px] font-bold text-amber-400 uppercase tracking-wider">
              <Crown size={8} /> Owner
            </span>
          )}
          {isCurrentUser && (
            <span className="text-[9px] bg-white/10 text-gray-400 px-1.5 py-0.5 rounded uppercase font-bold tracking-wider">You</span>
          )}
        </div>
        <p className="text-xs text-gray-500 truncate">{member.email}</p>
      </div>

      <div className="flex items-center gap-3">
        {member.status === 'pending' ? (
          <span className="text-xs text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2.5 py-1 rounded-lg font-medium">
            Invite Pending
          </span>
        ) : (
          <span className="text-xs text-green-400 bg-green-500/10 border border-green-500/20 px-2.5 py-1 rounded-lg font-medium">
            Active
          </span>
        )}
        {isOwner && !isCurrentUser && (
          <button onClick={() => onRemove(member.id)}
            className="p-1.5 rounded-lg text-gray-600 hover:text-red-400 hover:bg-red-500/10 transition-colors opacity-0 group-hover:opacity-100">
            <Trash2 size={14} />
          </button>
        )}
      </div>
    </motion.div>
  );
}

// ─── Goal Row ─────────────────────────────────────────────────────────────────

function GoalRow({ goal, onToggle, isOwner }) {
  const isShared = goal.icon?.startsWith('__shared__');
  const [toggling, setToggling] = useState(false);

  const handleToggle = async (val) => {
    setToggling(true);
    await onToggle(goal.id, val);
    setToggling(false);
  };

  const pct = Math.min(100, Math.round((goal.currentAmount / goal.targetAmount) * 100));

  return (
    <div className="flex items-center gap-4 p-4 bg-black/30 border border-white/5 rounded-xl hover:border-white/10 transition-all">
      <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-500/20 to-purple-600/20 border border-violet-500/20 flex items-center justify-center shrink-0">
        <Target size={15} className="text-violet-400" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <p className="font-semibold text-white text-sm truncate">{goal.name}</p>
          <PrivacyBadge isShared={isShared} />
        </div>
        <div className="flex items-center gap-2">
          <div className="flex-1 h-1.5 bg-white/5 rounded-full overflow-hidden">
            <div className="h-full rounded-full bg-gradient-to-r from-violet-500 to-purple-400 transition-all" style={{ width: `${pct}%` }} />
          </div>
          <span className="text-xs text-gray-500 shrink-0">{pct}%</span>
        </div>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        {toggling ? <Loader2 size={14} className="animate-spin text-cyan-400" /> : (
          <Toggle checked={isShared} onChange={handleToggle} disabled={!isOwner} />
        )}
      </div>
    </div>
  );
}

// ─── Shared Expense Row ───────────────────────────────────────────────────────

function ExpenseRow({ expense, members, isOwner, onEdit, onDelete }) {
  const [deleting, setDeleting] = useState(false);
  const splitConfig = expense.splitConfig || {};
  const activeMembers = members.filter(m => m.status === 'active');

  const handleDelete = async () => {
    setDeleting(true);
    await onDelete(expense.id);
    setDeleting(false);
  };

  return (
    <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
      className="p-4 bg-black/30 border border-white/5 rounded-xl hover:border-white/10 hover:bg-white/[0.02] transition-all group">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-pink-500/20 to-rose-600/20 border border-pink-500/20 flex items-center justify-center shrink-0">
            <SplitSquareHorizontal size={15} className="text-pink-400" />
          </div>
          <div>
            <p className="font-semibold text-white text-sm">{expense.name}</p>
            <p className="text-xs text-gray-500">{expense.category} · {expense.frequency}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <p className="font-black text-white">{fmtINR(expense.amount)}</p>
          {isOwner && (
            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
              <button onClick={() => onEdit(expense)} className="p-1.5 rounded-lg text-gray-500 hover:text-white hover:bg-white/10 transition-colors">
                <Settings size={14} />
              </button>
              <button onClick={handleDelete} disabled={deleting} className="p-1.5 rounded-lg text-gray-500 hover:text-red-400 hover:bg-red-500/10 transition-colors">
                {deleting ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Split viz */}
      <div className="space-y-2">
        <div className="flex h-2 rounded-full overflow-hidden gap-0.5">
          {activeMembers.map((m, i) => {
            const pct = splitConfig[m.id] ?? (100 / activeMembers.length);
            const colors = ['bg-cyan-400', 'bg-violet-400', 'bg-pink-400', 'bg-amber-400'];
            return <div key={m.id} className={`${colors[i % colors.length]} transition-all`} style={{ width: `${pct}%` }} />;
          })}
        </div>
        <div className="flex items-center flex-wrap gap-x-4 gap-y-1">
          {activeMembers.map((m, i) => {
            const pct = splitConfig[m.id] ?? (100 / activeMembers.length);
            const colors = ['text-cyan-400', 'text-violet-400', 'text-pink-400', 'text-amber-400'];
            const dotColors = ['bg-cyan-400', 'bg-violet-400', 'bg-pink-400', 'bg-amber-400'];
            return (
              <div key={m.id} className="flex items-center gap-1.5 text-xs">
                <div className={`w-2 h-2 rounded-full ${dotColors[i % dotColors.length]}`} />
                <span className="text-gray-400">{(m.name || m.email).split(' ')[0]}</span>
                <span className={`font-bold ${colors[i % colors.length]}`}>{fmtINR(expense.amount * pct / 100)}</span>
                <span className="text-gray-600">({pct}%)</span>
              </div>
            );
          })}
        </div>
      </div>
    </motion.div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function Household() {
  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [showInvite, setShowInvite] = useState(false);
  const [showExpenseModal, setShowExpenseModal] = useState(false);
  const [editingExpense, setEditingExpense] = useState(null);
  const [activeTab, setActiveTab] = useState('members'); // members | expenses | goals

  const fetchData = useCallback(async () => {
    setIsLoading(true); setError('');
    const res = await getHousehold();
    setIsLoading(false);
    if (res.success) setData(res.data);
    else setError(res.message || 'Failed to load household.');
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleRemoveMember = async (memberId) => {
    await removeHouseholdMember(memberId);
    fetchData();
  };

  const handleToggleGoal = async (goalId, isShared) => {
    await updateGoalSharing(goalId, isShared);
    fetchData();
  };

  const handleDeleteExpense = async (id) => {
    await deleteSharedExpense(id);
    fetchData();
  };

  const isOwner = data?.household?.ownerId === data?.currentUserId;
  const activeMembers = data?.members?.filter(m => m.status === 'active') || [];
  const pendingMembers = data?.members?.filter(m => m.status === 'pending') || [];
  const totalSharedMonthly = (data?.sharedExpenses || [])
    .filter(e => e.isShared && e.frequency === 'monthly')
    .reduce((s, e) => s + e.amount, 0);

  const TABS = [
    { id: 'members', label: 'Members', icon: Users, count: data?.members?.length },
    { id: 'expenses', label: 'Shared Expenses', icon: SplitSquareHorizontal, count: data?.sharedExpenses?.length },
    { id: 'goals', label: 'Shared Goals', icon: Target, count: data?.goals?.filter(g => g.icon?.startsWith('__shared__')).length },
  ];

  return (
    <div className="space-y-8 max-w-5xl mx-auto pb-12">

      {/* ── Header ── */}
      <div className="flex items-end justify-between">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-500/20 to-purple-600/20 border border-violet-500/20 flex items-center justify-center">
              <Home size={18} className="text-violet-400" />
            </div>
            <h1 className="text-3xl font-black tracking-tight">Household</h1>
            <span className="bg-gradient-to-r from-amber-400 to-orange-500 text-black text-[10px] uppercase font-bold px-2 py-0.5 rounded-sm">Premium</span>
          </div>
          <p className="text-gray-400 text-sm ml-12">Manage finances together — with airtight privacy controls built in.</p>
        </div>
        <button onClick={fetchData} className="flex items-center gap-2 px-3 py-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg text-xs font-medium text-gray-400 hover:text-white transition-all">
          <RefreshCw size={13} /> Refresh
        </button>
      </div>

      {/* ── Loading ── */}
      {isLoading && (
        <div className="flex flex-col items-center justify-center py-24 gap-3">
          <Loader2 size={32} className="animate-spin text-violet-400" />
          <p className="text-sm text-gray-500">Loading your household…</p>
        </div>
      )}

      {/* ── Error ── */}
      {!isLoading && error && (
        <div className="flex items-center gap-3 bg-red-500/10 border border-red-500/20 rounded-xl p-4 text-red-400 text-sm">
          <AlertCircle size={18} /> {error}
        </div>
      )}

      {!isLoading && !error && data && (
        <>
          {/* ── Household Hero Card ── */}
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
            className="relative bg-gradient-to-br from-violet-600/10 via-purple-600/5 to-indigo-600/10 border border-violet-500/20 rounded-2xl p-6 overflow-hidden">
            <div className="absolute -right-12 -top-12 w-48 h-48 bg-violet-500/10 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute -left-8 -bottom-8 w-36 h-36 bg-indigo-500/10 rounded-full blur-2xl pointer-events-none" />

            <div className="relative flex items-center justify-between flex-wrap gap-4">
              <div>
                <div className="flex items-center gap-3 mb-3">
                  <div className="flex -space-x-2">
                    {activeMembers.slice(0, 4).map((m, i) => (
                      <div key={m.id} className={`w-10 h-10 rounded-full bg-gradient-to-br ${AVATAR_COLORS[i % AVATAR_COLORS.length]} flex items-center justify-center text-xs font-bold text-white border-2 border-[#050507]`}>
                        {initials(m.name || m.email)}
                      </div>
                    ))}
                    {data.members.length < 4 && (
                      <button onClick={() => setShowInvite(true)}
                        className="w-10 h-10 rounded-full bg-white/5 border-2 border-dashed border-white/20 flex items-center justify-center hover:bg-white/10 hover:border-violet-400/40 transition-all">
                        <Plus size={14} className="text-gray-400" />
                      </button>
                    )}
                  </div>
                </div>
                <h2 className="text-2xl font-black text-white mb-1">{data.household.name}</h2>
                <p className="text-sm text-gray-400">
                  {activeMembers.length} active · {pendingMembers.length} pending invite · {data.sharedExpenses?.length || 0} shared expenses
                </p>
              </div>

              <div className="flex items-center gap-4">
                {totalSharedMonthly > 0 && (
                  <div className="text-right">
                    <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Monthly Shared</p>
                    <p className="text-2xl font-black text-pink-400">{fmtINR(totalSharedMonthly)}</p>
                  </div>
                )}
                {isOwner && (
                  <button onClick={() => setShowInvite(true)} disabled={data.members.length >= 4}
                    className="flex items-center gap-2 px-4 py-2.5 bg-white text-[#050507] font-bold rounded-xl text-sm hover:shadow-[0_0_20px_rgba(255,255,255,0.15)] transition-all disabled:opacity-40 disabled:cursor-not-allowed">
                    <UserPlus size={15} /> Invite Member
                  </button>
                )}
              </div>
            </div>

            {/* Privacy tagline */}
            <div className="relative mt-4 flex items-center gap-2 text-xs text-violet-300/70 bg-violet-500/10 border border-violet-500/15 rounded-lg px-3 py-2 w-fit">
              <Shield size={12} className="text-violet-400" />
              Private data stays private. Only shared items are visible to household members.
            </div>
          </motion.div>

          {/* ── Tabs ── */}
          <div className="flex items-center gap-1 bg-black/40 border border-white/5 rounded-xl p-1">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              return (
                <button key={tab.id} onClick={() => setActiveTab(tab.id)}
                  className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-medium transition-all ${activeTab === tab.id ? 'bg-white/10 text-white' : 'text-gray-500 hover:text-gray-300'}`}>
                  <Icon size={14} />
                  <span>{tab.label}</span>
                  {tab.count > 0 && (
                    <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${activeTab === tab.id ? 'bg-white/20 text-white' : 'bg-white/5 text-gray-500'}`}>{tab.count}</span>
                  )}
                </button>
              );
            })}
          </div>

          {/* ── Members Tab ── */}
          <AnimatePresence mode="wait">
            {activeTab === 'members' && (
              <motion.div key="members" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-gray-300">
                    Members <span className="text-gray-600 font-normal text-sm">({data.members.length}/4)</span>
                  </h3>
                  {isOwner && data.members.length < 4 && (
                    <button onClick={() => setShowInvite(true)}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-violet-500/10 hover:bg-violet-500/20 border border-violet-500/20 rounded-lg text-xs font-bold text-violet-400 transition-all">
                      <Plus size={12} /> Add Member
                    </button>
                  )}
                </div>

                <div className="space-y-2">
                  {data.members.map((member, i) => (
                    <MemberCard key={member.id} member={member} index={i} isOwner={isOwner} currentUserId={data.currentUserId} onRemove={handleRemoveMember} />
                  ))}
                </div>

                {/* Slot indicators */}
                {data.members.length < 4 && (
                  <div className="grid grid-cols-1 gap-2">
                    {Array.from({ length: 4 - data.members.length }).map((_, i) => (
                      <button key={i} onClick={() => setShowInvite(true)}
                        className="flex items-center gap-3 p-4 bg-black/10 border border-dashed border-white/10 rounded-xl hover:border-violet-400/30 hover:bg-violet-500/5 transition-all group">
                        <div className="w-11 h-11 rounded-full border-2 border-dashed border-white/10 group-hover:border-violet-400/30 flex items-center justify-center">
                          <Plus size={16} className="text-gray-600 group-hover:text-violet-400 transition-colors" />
                        </div>
                        <div className="text-left">
                          <p className="text-sm text-gray-600 group-hover:text-gray-400 font-medium transition-colors">Empty slot</p>
                          <p className="text-xs text-gray-700 group-hover:text-gray-500 transition-colors">Click to invite a member</p>
                        </div>
                      </button>
                    ))}
                  </div>
                )}

                {/* Privacy explanation */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-2">
                  {[
                    { icon: Eye, color: 'text-cyan-400', bg: 'bg-cyan-500/10', border: 'border-cyan-500/15', title: 'Visible to all members', desc: 'Shared goals, shared expenses, and the household ledger' },
                    { icon: Lock, color: 'text-gray-400', bg: 'bg-white/5', border: 'border-white/10', title: 'Always private', desc: 'Your personal transactions, private goals, individual salary & income' },
                  ].map((item) => {
                    const Icon = item.icon;
                    return (
                      <div key={item.title} className={`flex items-start gap-3 p-4 ${item.bg} border ${item.border} rounded-xl`}>
                        <Icon size={16} className={`${item.color} mt-0.5 shrink-0`} />
                        <div>
                          <p className="text-sm font-semibold text-white mb-0.5">{item.title}</p>
                          <p className="text-xs text-gray-500">{item.desc}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </motion.div>
            )}

            {/* ── Shared Expenses Tab ── */}
            {activeTab === 'expenses' && (
              <motion.div key="expenses" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-bold text-gray-300">Shared Expenses</h3>
                    <p className="text-xs text-gray-500 mt-0.5">Configure how recurring costs are split between members</p>
                  </div>
                  {isOwner && (
                    <button onClick={() => { setEditingExpense(null); setShowExpenseModal(true); }}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-pink-500/10 hover:bg-pink-500/20 border border-pink-500/20 rounded-lg text-xs font-bold text-pink-400 transition-all">
                      <Plus size={12} /> Add Expense
                    </button>
                  )}
                </div>

                {data.sharedExpenses?.length === 0 ? (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col items-center justify-center py-16 gap-4">
                    <div className="w-14 h-14 rounded-2xl bg-white/[0.03] border border-white/5 flex items-center justify-center">
                      <SplitSquareHorizontal size={24} className="text-gray-600" />
                    </div>
                    <div className="text-center">
                      <p className="text-gray-300 font-medium">No shared expenses yet</p>
                      <p className="text-sm text-gray-500 mt-1">Add recurring costs like rent, utilities, or subscriptions to split them between members.</p>
                    </div>
                    {isOwner && (
                      <button onClick={() => { setEditingExpense(null); setShowExpenseModal(true); }}
                        className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-pink-600 to-rose-600 text-white font-bold rounded-xl text-sm hover:opacity-90 transition-opacity">
                        <Plus size={14} /> Add First Expense
                      </button>
                    )}
                  </motion.div>
                ) : (
                  <div className="space-y-3">
                    {data.sharedExpenses.map((exp) => (
                      <ExpenseRow key={exp.id} expense={exp} members={data.members} isOwner={isOwner}
                        onEdit={(e) => { setEditingExpense(e); setShowExpenseModal(true); }}
                        onDelete={handleDeleteExpense} />
                    ))}
                  </div>
                )}

                {/* Summary */}
                {data.sharedExpenses?.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-2">
                    {[
                      { label: 'Monthly Shared', value: fmtINR(totalSharedMonthly), color: 'text-pink-400' },
                      { label: 'Yearly Total', value: fmtINR(totalSharedMonthly * 12), color: 'text-orange-400' },
                      { label: 'Per Member (avg)', value: fmtINR(totalSharedMonthly / Math.max(1, activeMembers.length)), color: 'text-cyan-400' },
                    ].map((s) => (
                      <div key={s.label} className="bg-black/30 border border-white/5 rounded-xl p-4">
                        <p className="text-[10px] text-gray-500 uppercase tracking-wider mb-1">{s.label}</p>
                        <p className={`text-2xl font-black ${s.color}`}>{s.value}</p>
                      </div>
                    ))}
                  </div>
                )}
              </motion.div>
            )}

            {/* ── Shared Goals Tab ── */}
            {activeTab === 'goals' && (
              <motion.div key="goals" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-4">
                <div>
                  <h3 className="font-bold text-gray-300">Goal Sharing</h3>
                  <p className="text-xs text-gray-500 mt-0.5">Toggle which goals are visible to your household members</p>
                </div>

                {data.goals?.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-16 gap-4">
                    <div className="w-14 h-14 rounded-2xl bg-white/[0.03] border border-white/5 flex items-center justify-center">
                      <Target size={24} className="text-gray-600" />
                    </div>
                    <div className="text-center">
                      <p className="text-gray-300 font-medium">No goals yet</p>
                      <p className="text-sm text-gray-500 mt-1">Create goals from the Goals page, then choose which ones to share here.</p>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {data.goals.map((goal) => (
                      <GoalRow key={goal.id} goal={goal} onToggle={handleToggleGoal} isOwner={isOwner} />
                    ))}
                  </div>
                )}

                {!isOwner && (
                  <div className="flex items-center gap-2 p-3 bg-white/[0.02] border border-white/5 rounded-xl text-xs text-gray-500">
                    <Shield size={13} className="text-gray-600 shrink-0" />
                    Only the household owner can change sharing settings.
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </>
      )}

      {/* ── Modals ── */}
      <AnimatePresence>
        {showInvite && (
          <InviteModal onClose={() => setShowInvite(false)} onSuccess={fetchData} />
        )}
        {showExpenseModal && (
          <ExpenseModal
            onClose={() => { setShowExpenseModal(false); setEditingExpense(null); }}
            onSuccess={fetchData}
            members={data?.members || []}
            existingExpense={editingExpense}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
