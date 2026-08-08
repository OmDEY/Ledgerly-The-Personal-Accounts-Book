import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import {
  User, Shield, CreditCard, Database, Tag, ChevronRight,
  Loader2, AlertCircle, CheckCircle, X, Eye, EyeOff, Trash2,
  Download, LogOut, Bell, Lock, Plus, Crown, Zap, RefreshCw,
  AlertTriangle, ToggleLeft, ToggleRight, Store, Check,
} from 'lucide-react';
import {
  getSettingsProfile, updateSettingsProfile, changePassword,
  exportAccountData, deleteAccount,
  getSettingsCategories, deleteSettingsCategory,
  getMerchantRules, deleteMerchantRule,
  createCategory,
} from '../../services/api';
import { useAuth } from '../../context/AuthContext';

// ─── Helpers ─────────────────────────────────────────────────────────────────

function Toast({ message, type, onDismiss }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 20, scale: 0.95 }}
      className={`fixed bottom-6 right-6 z-[100] flex items-center gap-3 px-4 py-3 rounded-xl shadow-2xl border text-sm font-medium ${type === 'success'
        ? 'bg-green-500/15 border-green-500/30 text-green-300'
        : 'bg-red-500/15 border-red-500/30 text-red-300'
        }`}
    >
      {type === 'success' ? <CheckCircle size={16} /> : <AlertCircle size={16} />}
      {message}
      <button onClick={onDismiss} className="ml-2 text-gray-400 hover:text-white transition-colors"><X size={14} /></button>
    </motion.div>
  );
}

function SectionCard({ children, className = '' }) {
  return (
    <div className={`bg-white/[0.02] border border-white/5 rounded-2xl overflow-hidden ${className}`}>
      {children}
    </div>
  );
}

function SectionHeader({ title, subtitle, icon: Icon, iconColor = 'text-cyan-400', iconBg = 'bg-cyan-500/20' }) {
  return (
    <div className="px-6 py-5 border-b border-white/5 flex items-center gap-3">
      <div className={`w-8 h-8 rounded-lg ${iconBg} flex items-center justify-center shrink-0`}>
        <Icon size={16} className={iconColor} />
      </div>
      <div>
        <h3 className="font-bold text-white text-sm">{title}</h3>
        {subtitle && <p className="text-xs text-gray-500 mt-0.5">{subtitle}</p>}
      </div>
    </div>
  );
}

function Toggle({ checked, onChange }) {
  return (
    <button
      onClick={() => onChange(!checked)}
      className={`relative w-11 h-6 rounded-full transition-all duration-300 ${checked ? 'bg-cyan-500' : 'bg-white/10'}`}
    >
      <span className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full shadow transition-transform duration-300 ${checked ? 'translate-x-5' : 'translate-x-0'}`} />
    </button>
  );
}

function PasswordInput({ value, onChange, placeholder }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input
        type={show ? 'text' : 'password'}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className="w-full bg-black/50 border border-white/10 rounded-lg py-2.5 pl-4 pr-10 text-sm text-white placeholder:text-gray-600 focus:outline-none focus:border-[#00F0FF] transition-all"
      />
      <button type="button" onClick={() => setShow(s => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300 transition-colors">
        {show ? <EyeOff size={14} /> : <Eye size={14} />}
      </button>
    </div>
  );
}

// ─── SUB-PAGES ────────────────────────────────────────────────────────────────

// 1. Profile & Preferences
function ProfilePage({ showToast }) {
  const [profile, setProfile] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [form, setForm] = useState({ name: '' });
  const [prefs, setPrefs] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      const res = await getSettingsProfile();
      if (res.success) {
        setProfile(res.data);
        setForm({ name: res.data.name });
        setPrefs(res.data.preferences?.notifications || {});
      }
      setIsLoading(false);
    })();
  }, []);

  const handleSaveName = async () => {
    setSaving(true);
    const res = await updateSettingsProfile({ name: form.name });
    setSaving(false);
    if (res.success) {
      if (res.token) { localStorage.setItem('token', res.token); }
      showToast('Profile updated successfully.', 'success');
    } else {
      showToast(res.message || 'Failed to update profile.', 'error');
    }
  };

  if (isLoading) return <div className="flex items-center justify-center py-20"><Loader2 size={28} className="animate-spin text-[#00F0FF]" /></div>;

  const notifItems = [
    { key: 'weeklyDigest', label: 'Weekly financial digest', desc: 'A summary of your week every Monday morning' },
    { key: 'monthlyStatement', label: 'Monthly statement ready', desc: 'Email when your monthly PDF is generated' },
    { key: 'budgetAlerts', label: 'Budget alerts', desc: 'When you approach or exceed a budget category' },
    { key: 'goalMilestones', label: 'Goal milestones', desc: '25%, 50%, 75%, 100% goal completion' },
    { key: 'unusualActivity', label: 'Unusual activity alerts', desc: 'Large or suspicious transactions flagged by AI' },
  ];

  return (
    <div className="space-y-6">
      {/* Profile info */}
      <SectionCard>
        <SectionHeader title="Personal Information" subtitle="Your name and account identity" icon={User} />
        <div className="p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-gray-400 uppercase tracking-wider">Display Name</label>
              <input value={form.name} onChange={(e) => setForm(p => ({ ...p, name: e.target.value }))}
                className="w-full bg-black/50 border border-white/10 rounded-lg py-2.5 px-4 text-sm text-white placeholder:text-gray-600 focus:outline-none focus:border-[#00F0FF] transition-all" />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-gray-400 uppercase tracking-wider">Email Address</label>
              <input value={profile?.email || ''} disabled
                className="w-full bg-black/30 border border-white/5 rounded-lg py-2.5 px-4 text-sm text-gray-500 cursor-not-allowed" />
              <p className="text-[10px] text-gray-600">Email cannot be changed after signup</p>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-gray-400 uppercase tracking-wider">Currency</label>
              <select className="w-full bg-black/50 border border-white/10 rounded-lg py-2.5 px-4 text-sm text-white focus:outline-none focus:border-[#00F0FF] transition-all appearance-none">
                <option value="INR">₹ INR — Indian Rupee</option>
                <option value="USD">$ USD — US Dollar</option>
                <option value="EUR">€ EUR — Euro</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-gray-400 uppercase tracking-wider">Income Type</label>
              <select className="w-full bg-black/50 border border-white/10 rounded-lg py-2.5 px-4 text-sm text-white focus:outline-none focus:border-[#00F0FF] transition-all appearance-none">
                <option value="salaried">Salaried (fixed monthly)</option>
                <option value="freelance">Freelance / Variable</option>
                <option value="business">Business Owner</option>
                <option value="retired">Retired / Investment income</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end">
            <button onClick={handleSaveName} disabled={saving}
              className="flex items-center gap-2 px-5 py-2.5 bg-[#00F0FF] text-[#050507] font-bold rounded-xl text-sm hover:shadow-[0_0_15px_rgba(0,240,255,0.4)] transition-all disabled:opacity-60">
              {saving ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
              {saving ? 'Saving…' : 'Save Changes'}
            </button>
          </div>
        </div>
      </SectionCard>

      {/* Notification Preferences */}
      <SectionCard>
        <SectionHeader title="Notification Preferences" subtitle="Choose what to hear about and how" icon={Bell} iconColor="text-violet-400" iconBg="bg-violet-500/20" />
        <div className="divide-y divide-white/5">
          {notifItems.map((item) => (
            <div key={item.key} className="flex items-center justify-between px-6 py-4 hover:bg-white/[0.01] transition-colors">
              <div>
                <p className="text-sm font-medium text-white">{item.label}</p>
                <p className="text-xs text-gray-500 mt-0.5">{item.desc}</p>
              </div>
              <Toggle checked={!!prefs[item.key]} onChange={(v) => setPrefs(p => ({ ...p, [item.key]: v }))} />
            </div>
          ))}
          <div className="flex items-center justify-between px-6 py-4">
            <div>
              <p className="text-sm font-medium text-white">Push Notifications</p>
              <p className="text-xs text-gray-500 mt-0.5">Browser / mobile push (requires app)</p>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] bg-gradient-to-r from-amber-500/20 to-orange-500/20 border border-amber-500/30 text-amber-400 px-2 py-0.5 rounded font-bold uppercase">Premium</span>
              <Toggle checked={false} onChange={() => { }} />
            </div>
          </div>
        </div>
      </SectionCard>
    </div>
  );
}

// 2. Security
function SecurityPage({ showToast }) {
  const [form, setForm] = useState({ current: '', new: '', confirm: '' });
  const [saving, setSaving] = useState(false);

  const handleChangePassword = async () => {
    if (!form.current || !form.new) { showToast('All fields are required.', 'error'); return; }
    if (form.new !== form.confirm) { showToast('New passwords do not match.', 'error'); return; }
    if (form.new.length < 8) { showToast('Password must be at least 8 characters.', 'error'); return; }
    setSaving(true);
    const res = await changePassword(form.current, form.new);
    setSaving(false);
    if (res.success) { setForm({ current: '', new: '', confirm: '' }); showToast('Password changed successfully.', 'success'); }
    else showToast(res.message || 'Failed to change password.', 'error');
  };

  const sessions = [
    { device: 'Chrome on macOS', location: 'Mumbai, IN', lastActive: 'Active now', current: true },
    { device: 'Safari on iPhone 15', location: 'Mumbai, IN', lastActive: '2 hours ago', current: false },
    { device: 'Ledgerly Android App', location: 'Pune, IN', lastActive: '3 days ago', current: false },
  ];

  return (
    <div className="space-y-6">
      {/* Password Change */}
      <SectionCard>
        <SectionHeader title="Change Password" subtitle="Use a strong, unique password" icon={Lock} iconColor="text-green-400" iconBg="bg-green-500/20" />
        <div className="p-6 space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-gray-400 uppercase tracking-wider">Current Password</label>
            <PasswordInput value={form.current} onChange={(e) => setForm(p => ({ ...p, current: e.target.value }))} placeholder="Your current password" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-gray-400 uppercase tracking-wider">New Password</label>
              <PasswordInput value={form.new} onChange={(e) => setForm(p => ({ ...p, new: e.target.value }))} placeholder="At least 8 characters" />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-gray-400 uppercase tracking-wider">Confirm New Password</label>
              <PasswordInput value={form.confirm} onChange={(e) => setForm(p => ({ ...p, confirm: e.target.value }))} placeholder="Repeat new password" />
            </div>
          </div>
          {/* Strength indicator */}
          {form.new && (
            <div className="space-y-1.5">
              <div className="flex gap-1 h-1.5">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className={`flex-1 rounded-full transition-colors ${form.new.length >= i * 3
                    ? i <= 1 ? 'bg-red-500' : i <= 2 ? 'bg-amber-500' : i <= 3 ? 'bg-yellow-400' : 'bg-green-400'
                    : 'bg-white/10'
                    }`} />
                ))}
              </div>
              <p className="text-[10px] text-gray-600">
                {form.new.length < 4 ? 'Weak' : form.new.length < 8 ? 'Fair' : form.new.length < 12 ? 'Good' : 'Strong'} password
              </p>
            </div>
          )}
          <div className="flex justify-end">
            <button onClick={handleChangePassword} disabled={saving}
              className="flex items-center gap-2 px-5 py-2.5 bg-green-500 text-black font-bold rounded-xl text-sm hover:bg-green-400 transition-all disabled:opacity-60">
              {saving ? <Loader2 size={14} className="animate-spin" /> : <Lock size={14} />}
              {saving ? 'Changing…' : 'Change Password'}
            </button>
          </div>
        </div>
      </SectionCard>

      {/* 2FA */}
      <SectionCard>
        <SectionHeader title="Two-Factor Authentication" subtitle="Add a second layer of protection" icon={Shield} iconColor="text-purple-400" iconBg="bg-purple-500/20" />
        <div className="p-6 flex items-center justify-between">
          <div>
            <p className="text-sm text-white font-medium">Authenticator App (TOTP)</p>
            <p className="text-xs text-gray-500 mt-0.5">Use Google Authenticator, Authy, or 1Password</p>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-[10px] bg-gradient-to-r from-amber-500/20 to-orange-500/20 border border-amber-500/30 text-amber-400 px-2 py-0.5 rounded font-bold uppercase">Premium</span>
            <button className="px-3 py-2 bg-purple-500/10 border border-purple-500/20 text-purple-400 text-xs font-bold rounded-lg hover:bg-purple-500/20 transition-all">
              Enable 2FA
            </button>
          </div>
        </div>
      </SectionCard>

      {/* Active Sessions */}
      <SectionCard>
        <SectionHeader title="Active Sessions" subtitle="Devices currently logged into your account" icon={Shield} iconColor="text-cyan-400" iconBg="bg-cyan-500/20" />
        <div className="divide-y divide-white/5">
          {sessions.map((s, i) => (
            <div key={i} className="flex items-center justify-between px-6 py-4">
              <div className="flex items-center gap-3">
                <div className={`w-2 h-2 rounded-full shrink-0 ${s.current ? 'bg-green-400' : 'bg-gray-600'}`} />
                <div>
                  <p className="text-sm font-medium text-white">{s.device}</p>
                  <p className="text-xs text-gray-500">{s.location} · {s.lastActive}</p>
                </div>
              </div>
              {s.current ? (
                <span className="text-[10px] bg-green-500/15 border border-green-500/25 text-green-400 px-2 py-1 rounded font-bold uppercase">Current</span>
              ) : (
                <button className="text-xs text-red-400 hover:text-red-300 bg-red-500/10 hover:bg-red-500/15 border border-red-500/20 px-3 py-1.5 rounded-lg font-medium transition-all">
                  Revoke
                </button>
              )}
            </div>
          ))}
        </div>
        <div className="px-6 py-4 border-t border-white/5">
          <button onClick={() => showToast('Logged out from all other devices.', 'success')}
            className="flex items-center gap-2 text-sm text-red-400 hover:text-red-300 font-medium transition-colors">
            <LogOut size={14} /> Log out everywhere else
          </button>
        </div>
      </SectionCard>
    </div>
  );
}

// 3. Billing & Subscription
function BillingPage({ showToast }) {
  const plans = [
    { id: 'free', name: 'Free', price: '₹0', period: '/mo', features: ['Basic transactions', 'Manual entry', 'CSV export', '3 goals'], current: true, color: 'border-white/10' },
    { id: 'premium', name: 'Premium', price: '₹299', period: '/mo', features: ['Everything in Free', 'AI Coach', 'Net Worth tracking', 'Household (4 members)', 'Excel / Tally export', 'Email statement auto-send'], current: false, color: 'border-violet-500/40', highlight: true },
    { id: 'pro', name: 'Pro', price: '₹599', period: '/mo', features: ['Everything in Premium', 'Priority support', 'Custom merchant rules', 'API access', 'Dedicated CA portal'], current: false, color: 'border-cyan-500/30' },
  ];

  const invoices = [
    { date: 'Jul 1, 2026', amount: '₹299', plan: 'Premium', status: 'Paid' },
    { date: 'Jun 1, 2026', amount: '₹299', plan: 'Premium', status: 'Paid' },
    { date: 'May 1, 2026', amount: '₹299', plan: 'Premium', status: 'Paid' },
  ];

  return (
    <div className="space-y-6">
      {/* Current Plan */}
      <SectionCard>
        <SectionHeader title="Current Plan" subtitle="Manage your Ledgerly subscription" icon={Crown} iconColor="text-amber-400" iconBg="bg-amber-500/20" />
        <div className="p-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {plans.map((plan) => (
              <motion.div key={plan.id} whileHover={{ scale: 1.01 }}
                className={`relative border rounded-2xl p-5 cursor-pointer transition-all ${plan.current ? 'border-[#00F0FF]/40 bg-cyan-500/5' : plan.color + ' bg-white/[0.02] hover:bg-white/[0.04]'}`}>
                {plan.highlight && (
                  <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 text-[9px] bg-gradient-to-r from-violet-500 to-indigo-500 text-white px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider whitespace-nowrap">Most Popular</span>
                )}
                {plan.current && (
                  <span className="absolute -top-2.5 right-4 text-[9px] bg-[#00F0FF] text-[#050507] px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider">Current</span>
                )}
                <p className="font-bold text-white text-base mb-0.5">{plan.name}</p>
                <div className="flex items-baseline gap-0.5 mb-4">
                  <span className="text-2xl font-black text-white">{plan.price}</span>
                  <span className="text-xs text-gray-500">{plan.period}</span>
                </div>
                <ul className="space-y-1.5 mb-4">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-center gap-2 text-xs text-gray-400">
                      <Check size={11} className="text-cyan-400 shrink-0" /> {f}
                    </li>
                  ))}
                </ul>
                {!plan.current && (
                  <button onClick={() => showToast('Redirecting to checkout…', 'success')}
                    className={`w-full py-2 rounded-xl text-xs font-bold transition-all ${plan.highlight ? 'bg-gradient-to-r from-violet-500 to-indigo-500 text-white hover:opacity-90' : 'bg-white/5 text-gray-300 hover:bg-white/10'}`}>
                    {plan.id === 'free' ? 'Downgrade' : 'Upgrade'}
                  </button>
                )}
              </motion.div>
            ))}
          </div>
        </div>
      </SectionCard>

      {/* Payment Method */}
      <SectionCard>
        <SectionHeader title="Payment Method" subtitle="Manage your billing card" icon={CreditCard} iconColor="text-pink-400" iconBg="bg-pink-500/20" />
        <div className="p-6 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-12 h-8 bg-gradient-to-br from-blue-600 to-violet-600 rounded-lg flex items-center justify-center">
              <span className="text-white text-[9px] font-black">VISA</span>
            </div>
            <div>
              <p className="text-sm font-medium text-white">•••• •••• •••• 4242</p>
              <p className="text-xs text-gray-500">Expires 08/27</p>
            </div>
          </div>
          <button onClick={() => showToast('Payment method update coming soon.', 'success')}
            className="text-xs text-cyan-400 hover:text-cyan-300 border border-cyan-500/20 bg-cyan-500/10 hover:bg-cyan-500/15 px-3 py-1.5 rounded-lg font-medium transition-all">
            Update Card
          </button>
        </div>
      </SectionCard>

      {/* Invoice History */}
      <SectionCard>
        <SectionHeader title="Invoice History" subtitle="Download past invoices for your records" icon={Download} iconColor="text-green-400" iconBg="bg-green-500/20" />
        <div className="divide-y divide-white/5">
          {invoices.map((inv, i) => (
            <div key={i} className="flex items-center justify-between px-6 py-4">
              <div>
                <p className="text-sm font-medium text-white">{inv.plan} Plan</p>
                <p className="text-xs text-gray-500">{inv.date}</p>
              </div>
              <div className="flex items-center gap-4">
                <span className="font-bold text-white text-sm">{inv.amount}</span>
                <span className="text-[10px] bg-green-500/15 border border-green-500/25 text-green-400 px-2 py-0.5 rounded font-bold uppercase">{inv.status}</span>
                <button onClick={() => showToast('Invoice download coming soon.', 'success')}
                  className="text-gray-400 hover:text-white transition-colors">
                  <Download size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </SectionCard>
    </div>
  );
}

// 4. Data & Privacy
function PrivacyPage({ showToast }) {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [deleteConfirm, setDeleteConfirm] = useState('');
  const [deletePassword, setDeletePassword] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [showDeleteFlow, setShowDeleteFlow] = useState(false);

  const handleExport = async () => {
    setExporting(true);
    const res = await exportAccountData();
    setExporting(false);
    if (res.success) showToast('Data export downloaded successfully.', 'success');
    else showToast(res.message || 'Export failed.', 'error');
  };

  const handleDelete = async () => {
    if (deleteConfirm !== 'DELETE MY ACCOUNT') { showToast('Please type the confirmation phrase exactly.', 'error'); return; }
    if (!deletePassword) { showToast('Password is required.', 'error'); return; }
    setDeleting(true);
    const res = await deleteAccount(deletePassword);
    setDeleting(false);
    if (res.success) {
      showToast('Account deleted. Goodbye.', 'success');
      setTimeout(() => { logout(); navigate('/'); }, 1500);
    } else {
      showToast(res.message || 'Deletion failed.', 'error');
    }
  };

  const retentionToggles = [
    { label: 'Raw email receipt retention', desc: 'Keep original email bodies for 90 days (used for re-parsing if category changes)', default: true },
    { label: `AI training opt-in, desc: Allow anonymised transactions to improve Ledgerly's AI categorisation model`, default: false },
    { label: 'Analytics cookies', desc: 'Help us understand app usage with anonymous analytics', default: true },
  ];
  const [toggles, setToggles] = useState(() => Object.fromEntries(retentionToggles.map((t, i) => [i, t.default])));

  return (
    <div className="space-y-6">
      {/* Data Export */}
      <SectionCard>
        <SectionHeader title="Download My Data" subtitle="DPDP Act 2023 (India) · GDPR Article 20 — Data Portability" icon={Download} iconColor="text-cyan-400" iconBg="bg-cyan-500/20" />
        <div className="p-6">
          <p className="text-sm text-gray-400 mb-4">
            Download a full export of all your personal and financial data held by Ledgerly — including transactions, goals, loans, assets, and account details — in machine-readable JSON format.
          </p>
          <div className="flex items-center gap-3 mb-4 p-3 bg-cyan-500/5 border border-cyan-500/15 rounded-xl text-xs text-cyan-300/80">
            <Database size={13} className="shrink-0 text-cyan-400" />
            Export includes: transactions, goals, loans, assets, categories, net worth history
          </div>
          <button onClick={handleExport} disabled={exporting}
            className="flex items-center gap-2 px-5 py-2.5 bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/25 text-cyan-400 font-bold rounded-xl text-sm transition-all disabled:opacity-60">
            {exporting ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
            {exporting ? 'Preparing export…' : 'Export All My Data'}
          </button>
        </div>
      </SectionCard>

      {/* Retention Preferences */}
      <SectionCard>
        <SectionHeader title="Data Retention Preferences" subtitle="Control what Ledgerly stores on your behalf" icon={Database} iconColor="text-violet-400" iconBg="bg-violet-500/20" />
        <div className="divide-y divide-white/5">
          {retentionToggles.map((item, i) => (
            <div key={i} className="flex items-center justify-between px-6 py-4">
              <div>
                <p className="text-sm font-medium text-white">{item.label}</p>
                <p className="text-xs text-gray-500 mt-0.5">{item.desc}</p>
              </div>
              <Toggle checked={toggles[i]} onChange={(v) => setToggles(p => ({ ...p, [i]: v }))} />
            </div>
          ))}
        </div>
      </SectionCard>

      {/* Delete Account */}
      <div className="border border-red-500/20 rounded-2xl overflow-hidden bg-red-500/[0.03]">
        <div className="px-6 py-5 border-b border-red-500/15 flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-red-500/20 flex items-center justify-center">
            <Trash2 size={16} className="text-red-400" />
          </div>
          <div>
            <h3 className="font-bold text-red-300 text-sm">Delete Account</h3>
            <p className="text-xs text-red-500/70 mt-0.5">This is irreversible — all data will be permanently erased</p>
          </div>
        </div>
        <div className="p-6">
          {!showDeleteFlow ? (
            <div className="flex items-start gap-4">
              <div className="flex-1 text-sm text-gray-400">
                <p>Permanently deletes your account and all associated data — transactions, goals, loans, household membership, and billing history. This action cannot be undone.</p>
                <p className="mt-2 text-xs text-gray-500">Under DPDP Act 2023 §10 and GDPR Article 17, you have the right to erasure. This performs a real, cascading hard-delete — not a soft-delete.</p>
              </div>
              <button onClick={() => setShowDeleteFlow(true)}
                className="shrink-0 flex items-center gap-2 px-4 py-2.5 bg-red-500/10 hover:bg-red-500/20 border border-red-500/25 text-red-400 font-bold rounded-xl text-sm transition-all">
                <Trash2 size={14} /> Delete My Account
              </button>
            </div>
          ) : (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
              <div className="flex items-center gap-2 p-3 bg-red-500/10 border border-red-500/20 rounded-xl text-xs text-red-400">
                <AlertTriangle size={13} className="shrink-0" />
                You are about to permanently delete everything. This cannot be reversed.
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-gray-400 uppercase tracking-wider">
                  Type <span className="font-mono text-red-400">DELETE MY ACCOUNT</span> to confirm
                </label>
                <input value={deleteConfirm} onChange={(e) => setDeleteConfirm(e.target.value)}
                  placeholder="DELETE MY ACCOUNT"
                  className="w-full bg-black/50 border border-red-500/20 rounded-lg py-2.5 px-4 text-sm text-white placeholder:text-gray-700 focus:outline-none focus:border-red-500/50 transition-all font-mono" />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-gray-400 uppercase tracking-wider">Confirm with your password</label>
                <PasswordInput value={deletePassword} onChange={(e) => setDeletePassword(e.target.value)} placeholder="Your current password" />
              </div>
              <div className="flex items-center gap-3">
                <button onClick={() => { setShowDeleteFlow(false); setDeleteConfirm(''); setDeletePassword(''); }}
                  className="flex-1 py-2.5 bg-white/5 hover:bg-white/10 border border-white/10 text-gray-300 font-bold rounded-xl text-sm transition-all">
                  Cancel
                </button>
                <button onClick={handleDelete} disabled={deleting || deleteConfirm !== 'DELETE MY ACCOUNT' || !deletePassword}
                  className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-red-600 hover:bg-red-500 text-white font-bold rounded-xl text-sm transition-all disabled:opacity-40 disabled:cursor-not-allowed">
                  {deleting ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
                  {deleting ? 'Deleting…' : 'Permanently Delete Account'}
                </button>
              </div>
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
}

// 5. Categories & Rules
function CategoriesPage({ showToast }) {
  const [data, setData] = useState(null);
  const [rules, setRules] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [newCatName, setNewCatName] = useState('');
  const [adding, setAdding] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [deletingMerchant, setDeletingMerchant] = useState(null);
  const [activeView, setActiveView] = useState('custom'); // custom | defaults | rules

  const fetchAll = useCallback(async () => {
    setIsLoading(true);
    const [catRes, ruleRes] = await Promise.all([getSettingsCategories(), getMerchantRules()]);
    if (catRes.success) setData(catRes.data);
    if (ruleRes.success) setRules(ruleRes.data);
    setIsLoading(false);
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const handleAddCategory = async () => {
    if (!newCatName.trim()) return;
    setAdding(true);
    const res = await createCategory(newCatName.trim(), '🏷️');
    setAdding(false);
    if (res.success) { setNewCatName(''); fetchAll(); showToast('Category created.', 'success'); }
    else showToast(res.message || 'Failed to create category.', 'error');
  };

  const handleDeleteCategory = async (id) => {
    setDeletingId(id);
    const res = await deleteSettingsCategory(id);
    setDeletingId(null);
    if (res.success) { fetchAll(); showToast('Category deleted. Transactions reassigned to Uncategorized.', 'success'); }
    else showToast(res.message || 'Failed to delete category.', 'error');
  };

  const handleDeleteRule = async (merchant) => {
    setDeletingMerchant(merchant);
    const res = await deleteMerchantRule(merchant);
    setDeletingMerchant(null);
    if (res.success) { fetchAll(); showToast(`Rule for "${merchant}" cleared.`, 'success'); }
    else showToast(res.message || 'Failed to delete rule.', 'error');
  };

  if (isLoading) return <div className="flex items-center justify-center py-20"><Loader2 size={28} className="animate-spin text-[#00F0FF]" /></div>;

  const views = [
    { id: 'custom', label: 'Custom', count: data?.custom?.length },
    { id: 'defaults', label: 'Defaults', count: data?.defaults?.length },
    { id: 'rules', label: 'Merchant Rules', count: rules.length },
  ];

  return (
    <div className="space-y-6">
      <SectionCard>
        <SectionHeader title="Categories & Merchant Rules" subtitle="Manage how transactions are classified" icon={Tag} iconColor="text-orange-400" iconBg="bg-orange-500/20" />
        <div className="p-6">
          {/* View Tabs */}
          <div className="flex items-center gap-1 bg-black/40 border border-white/5 rounded-xl p-1 mb-6">
            {views.map((v) => (
              <button key={v.id} onClick={() => setActiveView(v.id)}
                className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-medium transition-all ${activeView === v.id ? 'bg-white/10 text-white' : 'text-gray-500 hover:text-gray-300'}`}>
                {v.label}
                {v.count > 0 && <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${activeView === v.id ? 'bg-white/20 text-white' : 'bg-white/5 text-gray-600'}`}>{v.count}</span>}
              </button>
            ))}
          </div>

          <AnimatePresence mode="wait">
            {activeView === 'custom' && (
              <motion.div key="custom" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-4">
                {/* Add new */}
                <div className="flex gap-2">
                  <input value={newCatName} onChange={(e) => setNewCatName(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleAddCategory()}
                    placeholder="New category name…"
                    className="flex-1 bg-black/50 border border-white/10 rounded-lg py-2.5 px-4 text-sm text-white placeholder:text-gray-600 focus:outline-none focus:border-[#00F0FF] transition-all" />
                  <button onClick={handleAddCategory} disabled={adding || !newCatName.trim()}
                    className="flex items-center gap-1.5 px-4 py-2.5 bg-orange-500/10 hover:bg-orange-500/20 border border-orange-500/20 text-orange-400 font-bold rounded-lg text-xs transition-all disabled:opacity-50">
                    {adding ? <Loader2 size={13} className="animate-spin" /> : <Plus size={13} />} Add
                  </button>
                </div>

                {data?.custom?.length === 0 ? (
                  <div className="text-center py-10 text-gray-500 text-sm">
                    <Tag size={24} className="mx-auto mb-3 opacity-40" />
                    No custom categories yet. Create one above.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {data.custom.map((cat) => (
                      <div key={cat.id} className="flex items-center justify-between p-3 bg-black/30 border border-white/5 rounded-xl hover:border-white/10 group transition-all">
                        <div className="flex items-center gap-3">
                          <span className="text-lg">{cat.icon || '🏷️'}</span>
                          <div>
                            <p className="text-sm font-medium text-white">{cat.name}</p>
                            <p className="text-[10px] text-gray-600">Custom · Created {new Date(cat.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</p>
                          </div>
                        </div>
                        <button onClick={() => handleDeleteCategory(cat.id)} disabled={deletingId === cat.id}
                          className="p-1.5 rounded-lg text-gray-600 hover:text-red-400 hover:bg-red-500/10 transition-all opacity-0 group-hover:opacity-100">
                          {deletingId === cat.id ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </motion.div>
            )}

            {activeView === 'defaults' && (
              <motion.div key="defaults" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                <p className="text-xs text-gray-500 mb-4">These are Ledgerly's built-in categories. They cannot be deleted but you can add custom ones above.</p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {(data?.defaults || []).map((cat) => (
                    <div key={cat} className="flex items-center gap-2 p-2.5 bg-black/20 border border-white/5 rounded-lg">
                      <div className="w-2 h-2 rounded-full bg-cyan-400/50 shrink-0" />
                      <span className="text-xs text-gray-400 truncate">{cat}</span>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}

            {activeView === 'rules' && (
              <motion.div key="rules" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-3">
                <p className="text-xs text-gray-500">Merchant rules are learned automatically from your confirmed transactions. Delete a rule to reset future categorisation for that merchant.</p>
                {rules.length === 0 ? (
                  <div className="text-center py-10 text-gray-500 text-sm">
                    <Store size={24} className="mx-auto mb-3 opacity-40" />
                    No merchant rules yet. Rules are learned as you categorise transactions.
                  </div>
                ) : (
                  rules.map((rule) => (
                    <div key={rule.merchant} className="flex items-center justify-between p-3 bg-black/30 border border-white/5 rounded-xl hover:border-white/10 group transition-all">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-8 h-8 rounded-lg bg-white/5 border border-white/5 flex items-center justify-center shrink-0">
                          <Store size={14} className="text-gray-400" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-white truncate">{rule.merchant}</p>
                          <p className="text-[10px] text-gray-500">{rule.category} · {rule.transactionCount} txns · {rule.confidence}% confidence</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <div className="flex items-center gap-1.5">
                          <div className="h-1.5 w-16 bg-white/5 rounded-full overflow-hidden">
                            <div className="h-full rounded-full bg-cyan-400/60" style={{ width: `${rule.confidence}%` }} />
                          </div>
                          <span className="text-[10px] text-gray-500 w-7 text-right">{rule.confidence}%</span>
                        </div>
                        <button onClick={() => handleDeleteRule(rule.merchant)} disabled={deletingMerchant === rule.merchant}
                          className="p-1.5 rounded-lg text-gray-600 hover:text-red-400 hover:bg-red-500/10 transition-all opacity-0 group-hover:opacity-100">
                          {deletingMerchant === rule.merchant ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </SectionCard>
    </div>
  );
}

// ─── Main Settings Shell ──────────────────────────────────────────────────────

const SETTINGS_TABS = [
  { id: 'profile', label: 'Profile & Preferences', icon: User, desc: 'Name, currency, notifications' },
  { id: 'security', label: 'Security', icon: Shield, desc: 'Password, 2FA, sessions' },
  { id: 'billing', label: 'Billing & Subscription', icon: CreditCard, desc: 'Plans, invoices, payment' },
  { id: 'privacy', label: 'Data & Privacy', icon: Database, desc: 'Export data, delete account' },
  { id: 'categories', label: 'Categories & Rules', icon: Tag, desc: 'Custom categories, merchant rules' },
];

export default function Settings() {
  const [activeTab, setActiveTab] = useState('profile');
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const renderPage = () => {
    switch (activeTab) {
      case 'profile': return <ProfilePage showToast={showToast} />;
      case 'security': return <SecurityPage showToast={showToast} />;
      case 'billing': return <BillingPage showToast={showToast} />;
      case 'privacy': return <PrivacyPage showToast={showToast} />;
      case 'categories': return <CategoriesPage showToast={showToast} />;
      default: return null;
    }
  };

  return (
    <div className="flex gap-8 max-w-6xl mx-auto pb-12 min-h-full">

      {/* ── Sidebar Nav ── */}
      <aside className="w-64 shrink-0">
        <div className="sticky top-0 space-y-1">
          <div className="mb-6">
            <h1 className="text-2xl font-black tracking-tight">Settings</h1>
            <p className="text-xs text-gray-500 mt-1">Manage your account and preferences</p>
          </div>

          {SETTINGS_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            const isDanger = tab.id === 'privacy';
            return (
              <motion.button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                whileHover={{ x: 2 }}
                className={`w-full flex items-center gap-3 px-3 py-3 rounded-xl text-left transition-all ${isActive
                  ? isDanger
                    ? 'bg-red-500/10 border border-red-500/20 text-red-400'
                    : 'bg-[#00F0FF]/10 border border-[#00F0FF]/15 text-[#00F0FF]'
                  : 'text-gray-400 hover:text-white hover:bg-white/5 border border-transparent'
                  }`}
              >
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${isActive
                  ? isDanger ? 'bg-red-500/20' : 'bg-[#00F0FF]/20'
                  : 'bg-white/5'
                  }`}>
                  <Icon size={15} className={isActive ? (isDanger ? 'text-red-400' : 'text-[#00F0FF]') : 'text-gray-500'} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold truncate">{tab.label}</p>
                  <p className={`text-[10px] truncate ${isActive ? 'text-current opacity-60' : 'text-gray-600'}`}>{tab.desc}</p>
                </div>
                {isActive && <ChevronRight size={13} className="shrink-0 opacity-60" />}
              </motion.button>
            );
          })}
        </div>
      </aside>

      {/* ── Content Area ── */}
      <main className="flex-1 min-w-0">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -12 }}
            transition={{ duration: 0.18 }}
          >
            {renderPage()}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* ── Toast ── */}
      <AnimatePresence>
        {toast && <Toast message={toast.message} type={toast.type} onDismiss={() => setToast(null)} />}
      </AnimatePresence>
    </div>
  );
}
