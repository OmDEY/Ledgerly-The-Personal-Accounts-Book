import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Area, AreaChart,
} from 'recharts';
import {
  FileText, Download, Sparkles, Calendar, Filter, ChevronDown,
  ArrowUpRight, ArrowDownRight, Loader2, AlertCircle,
  PieChart as PieChartIcon, TrendingUp, Crown, CheckCircle,
  Search, X, RefreshCw, Eye,
} from 'lucide-react';
import { getStatements, downloadStatement, generateCustomReport } from '../../services/api';
import { createPortal } from 'react-dom';

const fmtINR = (n) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n ?? 0);

const fmtShort = (n) => {
  if (Math.abs(n) >= 1_00_000) return `₹${(n / 1_00_000).toFixed(1)}L`;
  if (Math.abs(n) >= 1_000) return `₹${(n / 1_000).toFixed(1)}k`;
  return `₹${n.toFixed(0)}`;
};

const CHART_COLORS = ['#00F0FF', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981', '#3b82f6', '#f43f5e', '#a3e635', '#fb923c'];

function ModalPortal({ children }) {
  return createPortal(children, document.body);
}

const BarTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-[#0c0c14] border border-white/10 rounded-xl p-3 shadow-2xl text-xs">
      <p className="text-gray-400 mb-2 font-medium">{label}</p>
      {payload.map((p) => (
        <div key={p.name} className="flex justify-between gap-4">
          <span style={{ color: p.fill || p.color }}>{p.name}</span>
          <span className="font-bold text-white">{fmtShort(p.value)}</span>
        </div>
      ))}
    </div>
  );
};

const PieTooltip = ({ active, payload }) => {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div className="bg-[#0c0c14] border border-white/10 rounded-xl p-3 shadow-2xl text-xs">
      <p className="font-bold text-white mb-1">{d.category || d.merchant}</p>
      <p style={{ color: payload[0].fill }} className="font-medium">{fmtINR(d.amount)}</p>
    </div>
  );
};

function StatementRow({ stmt, onView, onDownload, isDownloading }) {
  const savingsColor = stmt.netSavings >= 0 ? 'text-green-400' : 'text-red-400';
  const savingsIcon = stmt.netSavings >= 0
    ? <ArrowUpRight size={14} className="text-green-400" />
    : <ArrowDownRight size={14} className="text-red-400" />;

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      className="group flex items-center gap-4 p-4 bg-black/30 border border-white/5 rounded-xl hover:border-white/10 hover:bg-white/[0.02] transition-all"
    >
      <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-cyan-500/20 to-blue-600/20 border border-cyan-500/20 flex flex-col items-center justify-center shrink-0">
        <span className="text-[9px] text-cyan-400 font-bold uppercase tracking-widest leading-none">
          {new Date(stmt.year, stmt.month - 1).toLocaleDateString('en-IN', { month: 'short' })}
        </span>
        <span className="text-sm font-black text-white leading-tight">{String(stmt.year).slice(2)}</span>
      </div>

      <div className="flex-1 min-w-0">
        <p className="font-semibold text-white text-sm truncate">{stmt.monthName}</p>
        <p className="text-xs text-gray-500">{stmt.transactionCount} transactions</p>
      </div>

      <div className="hidden sm:flex items-center gap-6">
        <div className="text-right">
          <p className="text-[10px] text-gray-500 uppercase tracking-wider">Income</p>
          <p className="text-sm font-bold text-green-400">{fmtShort(stmt.totalIncome)}</p>
        </div>
        <div className="text-right">
          <p className="text-[10px] text-gray-500 uppercase tracking-wider">Spent</p>
          <p className="text-sm font-bold text-red-400">{fmtShort(stmt.totalExpenses)}</p>
        </div>
        <div className="text-right">
          <p className="text-[10px] text-gray-500 uppercase tracking-wider">Saved</p>
          <p className={`text-sm font-bold flex items-center gap-0.5 ${savingsColor}`}>
            {savingsIcon}{fmtShort(Math.abs(stmt.netSavings))}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <button
          onClick={() => onView(stmt)}
          className="p-2 rounded-lg hover:bg-white/10 text-gray-400 hover:text-white transition-colors"
          title="View statement"
        >
          <Eye size={16} />
        </button>
        <button
          onClick={() => onDownload(stmt.id)}
          disabled={isDownloading === stmt.id}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-white/5 hover:bg-[#00F0FF]/10 border border-white/10 hover:border-[#00F0FF]/30 rounded-lg text-xs font-medium text-gray-300 hover:text-[#00F0FF] transition-all disabled:opacity-50"
        >
          {isDownloading === stmt.id ? <Loader2 size={12} className="animate-spin" /> : <Download size={12} />}
          CSV
        </button>
      </div>
    </motion.div>
  );
}

function StatementDetailModal({ stmt, onClose, onDownload, isDownloading }) {
  const topCategories = stmt.categoryBreakdown?.slice(0, 6) || [];
  const topMerchants = stmt.merchantBreakdown?.slice(0, 5) || [];

  return (
    <ModalPortal>
      <motion.div
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/80 backdrop-blur-md z-40"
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
          className="bg-[#08080f] border border-white/10 rounded-2xl w-full max-w-2xl max-h-[85vh] overflow-y-auto shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="sticky top-0 bg-[#08080f] border-b border-white/5 p-6 flex items-center justify-between z-10">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500/20 to-blue-600/20 border border-cyan-500/20 flex items-center justify-center">
                <FileText size={18} className="text-cyan-400" />
              </div>
              <div>
                <h3 className="font-bold text-white text-lg">{stmt.monthName}</h3>
                <p className="text-xs text-gray-500">{stmt.transactionCount} transactions · Auto-generated</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => onDownload(stmt.id)}
                disabled={isDownloading === stmt.id}
                className="flex items-center gap-2 px-3 py-2 bg-[#00F0FF]/10 border border-[#00F0FF]/30 rounded-lg text-xs font-bold text-[#00F0FF] hover:bg-[#00F0FF]/20 transition-all disabled:opacity-50"
              >
                {isDownloading === stmt.id ? <Loader2 size={12} className="animate-spin" /> : <Download size={12} />}
                Download CSV
              </button>
              <button onClick={onClose} className="p-2 rounded-lg hover:bg-white/10 text-gray-400 hover:text-white transition-colors">
                <X size={18} />
              </button>
            </div>
          </div>

          <div className="p-6 space-y-6">
            <div className="grid grid-cols-3 gap-4">
              {[
                { label: 'Total Income', value: fmtINR(stmt.totalIncome), color: 'text-green-400', bg: 'from-green-500/10 to-emerald-600/5', border: 'border-green-500/20' },
                { label: 'Total Spent', value: fmtINR(stmt.totalExpenses), color: 'text-red-400', bg: 'from-red-500/10 to-rose-600/5', border: 'border-red-500/20' },
                { label: 'Net Savings', value: fmtINR(stmt.netSavings), color: stmt.netSavings >= 0 ? 'text-cyan-400' : 'text-orange-400', bg: 'from-cyan-500/10 to-blue-600/5', border: 'border-cyan-500/20' },
              ].map((c) => (
                <div key={c.label} className={`bg-gradient-to-br ${c.bg} border ${c.border} rounded-xl p-4`}>
                  <p className="text-[10px] text-gray-400 uppercase tracking-wider mb-1">{c.label}</p>
                  <p className={`text-lg font-black ${c.color}`}>{c.value}</p>
                </div>
              ))}
            </div>

            {topCategories.length > 0 && (
              <div>
                <h4 className="text-sm font-bold text-gray-300 mb-3">Spending by Category</h4>
                <div className="space-y-2.5">
                  {topCategories.map((cat, i) => {
                    const pct = stmt.totalExpenses > 0 ? (cat.amount / stmt.totalExpenses) * 100 : 0;
                    return (
                      <div key={cat.category} className="flex items-center gap-3">
                        <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: CHART_COLORS[i % CHART_COLORS.length] }} />
                        <div className="flex-1 min-w-0">
                          <div className="flex justify-between items-center mb-1">
                            <span className="text-xs text-gray-300 truncate">{cat.category}</span>
                            <span className="text-xs font-bold text-white ml-2 shrink-0">{fmtShort(cat.amount)}</span>
                          </div>
                          <div className="h-1 bg-white/5 rounded-full overflow-hidden">
                            <motion.div
                              initial={{ width: 0 }} animate={{ width: `${pct}%` }}
                              transition={{ delay: i * 0.05, duration: 0.6, ease: 'easeOut' }}
                              className="h-full rounded-full"
                              style={{ backgroundColor: CHART_COLORS[i % CHART_COLORS.length] }}
                            />
                          </div>
                        </div>
                        <span className="text-[10px] text-gray-500 w-8 text-right shrink-0">{pct.toFixed(0)}%</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {topMerchants.length > 0 && (
              <div>
                <h4 className="text-sm font-bold text-gray-300 mb-3">Top Merchants</h4>
                <div className="space-y-2">
                  {topMerchants.map((m) => (
                    <div key={m.merchant} className="flex items-center justify-between p-3 bg-white/[0.02] border border-white/5 rounded-lg">
                      <span className="text-sm text-gray-300">{m.merchant}</span>
                      <span className="text-sm font-bold text-white">{fmtINR(m.amount)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </motion.div>
    </ModalPortal>
  );
}

function CustomReportPanel() {
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [groupBy, setGroupBy] = useState('category');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [report, setReport] = useState(null);
  const [activeView, setActiveView] = useState('breakdown');

  useEffect(() => {
    const now = new Date();
    const firstDay = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
    const today = now.toISOString().split('T')[0];
    setStartDate(firstDay);
    setEndDate(today);
  }, []);

  const handleGenerate = async () => {
    if (!startDate || !endDate) { setError('Please select both start and end dates.'); return; }
    if (new Date(startDate) > new Date(endDate)) { setError('Start date must be before end date.'); return; }
    setError('');
    setIsLoading(true);
    const res = await generateCustomReport(startDate, endDate, groupBy);
    setIsLoading(false);
    if (res.success) { setReport(res.data); } else { setError(res.message || 'Failed to generate report.'); }
  };

  const handleExportCSV = () => {
    if (!report) return;
    const lines = [
      `Custom Report: ${new Date(report.startDate).toLocaleDateString('en-IN')} to ${new Date(report.endDate).toLocaleDateString('en-IN')}`,
      `Group By: ${report.groupBy}`, '',
      'SUMMARY',
      `Total Income,${report.summary.totalIncome}`,
      `Total Expenses,${report.summary.totalExpenses}`,
      `Net Savings,${report.summary.netSavings}`,
      `Transactions,${report.summary.transactionCount}`, '',
      report.groupBy === 'category' ? 'CATEGORY,AMOUNT' : 'MERCHANT,AMOUNT',
      ...(report.breakdown || []).map((b) =>
        report.groupBy === 'category' ? `${b.category},${b.amount}` : `${b.merchant},${b.amount}`
      ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `ledgerly_custom_report_${startDate}_to_${endDate}.csv`; a.click();
    URL.revokeObjectURL(url);
  };

  const breakdownData = report?.breakdown?.slice(0, 8) || [];
  const trendData = report?.dailyData || [];

  return (
    <div className="bg-white/[0.02] border border-white/5 rounded-2xl overflow-hidden">
      <div className="p-6 border-b border-white/5">
        <div className="flex items-center gap-3 mb-1">
          <div className="w-8 h-8 rounded-lg bg-purple-500/20 flex items-center justify-center">
            <Sparkles size={16} className="text-purple-400" />
          </div>
          <h2 className="text-lg font-bold text-white">Generate Custom Report</h2>
        </div>
        <p className="text-sm text-gray-500 ml-11">Pick any date range and get a category or merchant-level breakdown on demand.</p>
      </div>

      <div className="p-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-gray-400 uppercase tracking-wider">Start Date</label>
            <div className="relative">
              <Calendar size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" />
              <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)}
                className="w-full bg-black/50 border border-white/10 rounded-lg py-2.5 pl-9 pr-3 text-sm text-white focus:outline-none focus:border-[#00F0FF] transition-all [color-scheme:dark]" />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-gray-400 uppercase tracking-wider">End Date</label>
            <div className="relative">
              <Calendar size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" />
              <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)}
                className="w-full bg-black/50 border border-white/10 rounded-lg py-2.5 pl-9 pr-3 text-sm text-white focus:outline-none focus:border-[#00F0FF] transition-all [color-scheme:dark]" />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-gray-400 uppercase tracking-wider">Group By</label>
            <div className="relative">
              <Filter size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" />
              <select value={groupBy} onChange={(e) => setGroupBy(e.target.value)}
                className="w-full bg-black/50 border border-white/10 rounded-lg py-2.5 pl-9 pr-8 text-sm text-white focus:outline-none focus:border-[#00F0FF] transition-all appearance-none">
                <option value="category" className="bg-[#0a0a0f]">Category</option>
                <option value="merchant" className="bg-[#0a0a0f]">Merchant</option>
              </select>
              <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-transparent uppercase tracking-wider select-none">Action</label>
            <button onClick={handleGenerate} disabled={isLoading}
              className="w-full bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold py-2.5 rounded-lg text-sm transition-all hover:shadow-[0_0_20px_rgba(139,92,246,0.4)] flex items-center justify-center gap-2 disabled:opacity-60">
              {isLoading ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
              {isLoading ? 'Generating…' : 'Generate Report'}
            </button>
          </div>
        </div>

        {error && (
          <div className="flex items-center gap-2 bg-red-500/10 border border-red-500/20 text-red-400 text-sm p-3 rounded-xl mb-4">
            <AlertCircle size={14} />{error}
          </div>
        )}

        <AnimatePresence>
          {report && (
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-2 space-y-6">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {[
                  { label: 'Total Income', value: fmtINR(report.summary.totalIncome), color: 'text-green-400' },
                  { label: 'Total Spent', value: fmtINR(report.summary.totalExpenses), color: 'text-red-400' },
                  { label: 'Net Savings', value: fmtINR(report.summary.netSavings), color: report.summary.netSavings >= 0 ? 'text-cyan-400' : 'text-orange-400' },
                  { label: 'Transactions', value: report.summary.transactionCount, color: 'text-purple-400' },
                ].map((s) => (
                  <div key={s.label} className="bg-black/40 border border-white/5 rounded-xl p-4">
                    <p className="text-[10px] text-gray-500 uppercase tracking-wider mb-1">{s.label}</p>
                    <p className={`text-xl font-black ${s.color}`}>{s.value}</p>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1 bg-black/40 border border-white/5 rounded-lg p-1">
                  {[
                    { id: 'breakdown', icon: PieChartIcon, label: 'Breakdown' },
                    { id: 'trend', icon: TrendingUp, label: 'Trend' },
                  ].map((v) => {
                    const Icon = v.icon;
                    return (
                      <button key={v.id} onClick={() => setActiveView(v.id)}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all ${activeView === v.id ? 'bg-white/10 text-white' : 'text-gray-500 hover:text-gray-300'}`}>
                        <Icon size={13} /> {v.label}
                      </button>
                    );
                  })}
                </div>
                <button onClick={handleExportCSV}
                  className="flex items-center gap-2 px-3 py-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg text-xs font-medium text-gray-300 hover:text-white transition-all">
                  <Download size={13} /> Export CSV
                </button>
              </div>

              {activeView === 'breakdown' && breakdownData.length > 0 && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="bg-black/20 border border-white/5 rounded-xl p-4">
                    <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-4">
                      {groupBy === 'category' ? 'Category' : 'Merchant'} Breakdown
                    </h4>
                    <div className="h-56">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={breakdownData} margin={{ top: 0, right: 4, left: 0, bottom: 30 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" vertical={false} />
                          <XAxis dataKey={groupBy === 'category' ? 'category' : 'merchant'}
                            tick={{ fill: '#6b7280', fontSize: 9 }} stroke="rgba(255,255,255,0.03)" angle={-30} textAnchor="end" interval={0} />
                          <YAxis tick={{ fill: '#6b7280', fontSize: 10 }} stroke="rgba(255,255,255,0.03)" tickFormatter={fmtShort} width={55} />
                          <Tooltip content={<BarTooltip />} />
                          <Bar dataKey="amount" name="Amount" radius={[4, 4, 0, 0]}>
                            {breakdownData.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  <div className="bg-black/20 border border-white/5 rounded-xl p-4">
                    <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-4">Distribution</h4>
                    <div className="h-40">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie data={breakdownData} dataKey="amount" nameKey={groupBy === 'category' ? 'category' : 'merchant'}
                            cx="40%" cy="50%" innerRadius={45} outerRadius={65} paddingAngle={4} stroke="none">
                            {breakdownData.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                          </Pie>
                          <Tooltip content={<PieTooltip />} />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                    <div className="mt-2 space-y-1 max-h-24 overflow-y-auto pr-1">
                      {breakdownData.map((d, i) => (
                        <div key={i} className="flex items-center justify-between text-xs">
                          <div className="flex items-center gap-2">
                            <div className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: CHART_COLORS[i % CHART_COLORS.length] }} />
                            <span className="text-gray-400 truncate max-w-[120px]">{d.category || d.merchant}</span>
                          </div>
                          <span className="text-white font-medium ml-2">{fmtShort(d.amount)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {activeView === 'trend' && trendData.length > 0 && (
                <div className="bg-black/20 border border-white/5 rounded-xl p-4">
                  <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-4">Daily Cash Flow</h4>
                  <div className="h-56">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={trendData} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
                        <defs>
                          <linearGradient id="incomeGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} /><stop offset="95%" stopColor="#10b981" stopOpacity={0.02} />
                          </linearGradient>
                          <linearGradient id="expenseGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.3} /><stop offset="95%" stopColor="#f43f5e" stopOpacity={0.02} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" vertical={false} />
                        <XAxis dataKey="date" tick={{ fill: '#6b7280', fontSize: 10 }} stroke="rgba(255,255,255,0.03)"
                          tickFormatter={(d) => new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })} />
                        <YAxis tick={{ fill: '#6b7280', fontSize: 10 }} stroke="rgba(255,255,255,0.03)" tickFormatter={fmtShort} width={55} />
                        <Tooltip content={<BarTooltip />} />
                        <Area type="monotone" dataKey="income" name="Income" stroke="#10b981" strokeWidth={2} fill="url(#incomeGrad)" />
                        <Area type="monotone" dataKey="expense" name="Expense" stroke="#f43f5e" strokeWidth={2} fill="url(#expenseGrad)" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )}

              <div className="flex items-center gap-4 p-4 bg-gradient-to-r from-amber-500/10 to-orange-600/10 border border-amber-500/20 rounded-xl">
                <div className="w-9 h-9 rounded-lg bg-amber-500/20 flex items-center justify-center shrink-0">
                  <Crown size={18} className="text-amber-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-amber-300">Excel & Tally Export — Premium</p>
                  <p className="text-xs text-gray-400">Export in Excel or Tally-compatible format for seamless CA handoff at tax time.</p>
                </div>
                <button className="shrink-0 px-3 py-2 bg-gradient-to-r from-amber-500 to-orange-500 text-black text-xs font-black rounded-lg hover:opacity-90 transition-opacity">
                  Upgrade
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

export default function StatementsReports() {
  const [statements, setStatements] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [isDownloading, setIsDownloading] = useState(null);
  const [viewingStmt, setViewingStmt] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [yearFilter, setYearFilter] = useState('all');

  const fetchStatements = useCallback(async () => {
    setIsLoading(true);
    setError('');
    const res = await getStatements();
    setIsLoading(false);
    if (res.success) { setStatements(res.data); } else { setError(res.message || 'Failed to load statements.'); }
  }, []);

  useEffect(() => { fetchStatements(); }, [fetchStatements]);

  const handleDownload = async (id) => {
    setIsDownloading(id);
    await downloadStatement(id);
    setIsDownloading(null);
  };

  const years = [...new Set(statements.map((s) => s.year))].sort((a, b) => b - a);
  const filtered = statements.filter((s) => {
    const matchYear = yearFilter === 'all' || s.year === parseInt(yearFilter);
    const matchSearch = !searchQuery || s.monthName.toLowerCase().includes(searchQuery.toLowerCase());
    return matchYear && matchSearch;
  });

  const totalMonths = statements.length;
  const totalIncome = statements.reduce((acc, s) => acc + s.totalIncome, 0);
  const totalExpenses = statements.reduce((acc, s) => acc + s.totalExpenses, 0);
  const trendData = [...statements].reverse().slice(-6);

  return (
    <div className="space-y-8 max-w-6xl mx-auto pb-12">

      <div className="flex items-end justify-between">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-500/20 to-blue-600/20 border border-cyan-500/20 flex items-center justify-center">
              <FileText size={18} className="text-cyan-400" />
            </div>
            <h1 className="text-3xl font-black tracking-tight">Statements & Reports</h1>
          </div>
          <p className="text-gray-400 text-sm ml-12">Your financial archive — every rupee, every month, forever.</p>
        </div>
        <button onClick={fetchStatements}
          className="flex items-center gap-2 px-3 py-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg text-xs font-medium text-gray-400 hover:text-white transition-all">
          <RefreshCw size={13} /> Refresh
        </button>
      </div>

      {!isLoading && statements.length > 0 && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            { label: 'Statements Archived', value: `${totalMonths}`, suffix: ' months', icon: FileText, color: 'text-cyan-400', bg: 'from-cyan-500/10 to-blue-600/5', border: 'border-cyan-500/15' },
            { label: 'Lifetime Income Tracked', value: fmtShort(totalIncome), icon: ArrowUpRight, color: 'text-green-400', bg: 'from-green-500/10 to-emerald-600/5', border: 'border-green-500/15' },
            { label: 'Lifetime Expenses Tracked', value: fmtShort(totalExpenses), icon: ArrowDownRight, color: 'text-red-400', bg: 'from-red-500/10 to-rose-600/5', border: 'border-red-500/15' },
          ].map((s, i) => {
            const Icon = s.icon;
            return (
              <motion.div key={s.label} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}
                className={`bg-gradient-to-br ${s.bg} border ${s.border} rounded-2xl p-5 relative overflow-hidden`}>
                <div className="absolute -right-4 -top-4 w-24 h-24 bg-white/[0.02] rounded-full blur-2xl" />
                <div className="flex items-center gap-2 mb-2">
                  <Icon size={14} className={s.color} />
                  <p className="text-xs text-gray-400 uppercase tracking-wider font-medium">{s.label}</p>
                </div>
                <p className={`text-3xl font-black ${s.color}`}>{s.value}{s.suffix || ''}</p>
              </motion.div>
            );
          })}
        </motion.div>
      )}

      {!isLoading && trendData.length > 1 && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="bg-white/[0.02] border border-white/5 rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-gray-300">6-Month Cash Flow Overview</h3>
            <div className="flex items-center gap-4 text-xs text-gray-500">
              <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-green-400 inline-block" />Income</span>
              <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-red-400 inline-block" />Expenses</span>
            </div>
          </div>
          <div className="h-36">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={trendData} margin={{ top: 0, right: 8, left: 0, bottom: 0 }} barGap={4}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" vertical={false} />
                <XAxis dataKey="monthName" tick={{ fill: '#6b7280', fontSize: 10 }} stroke="rgba(255,255,255,0.03)"
                  tickFormatter={(v) => v.split(' ')[0]} />
                <YAxis tick={{ fill: '#6b7280', fontSize: 10 }} stroke="rgba(255,255,255,0.03)" tickFormatter={fmtShort} width={52} />
                <Tooltip content={<BarTooltip />} />
                <Bar dataKey="totalIncome" name="Income" fill="#10b981" radius={[3, 3, 0, 0]} />
                <Bar dataKey="totalExpenses" name="Expenses" fill="#f43f5e" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </motion.div>
      )}

      <div>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <h2 className="text-xl font-bold text-white">Monthly Statements</h2>
            {!isLoading && (
              <span className="bg-white/10 text-gray-400 text-xs px-2 py-0.5 rounded-full font-medium">{filtered.length}</span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" />
              <input type="text" placeholder="Search month…" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
                className="bg-black/40 border border-white/10 rounded-lg py-2 pl-8 pr-3 text-sm text-white placeholder:text-gray-600 focus:outline-none focus:border-white/20 w-36 transition-all" />
            </div>
            {years.length > 1 && (
              <div className="relative">
                <select value={yearFilter} onChange={(e) => setYearFilter(e.target.value)}
                  className="bg-black/40 border border-white/10 rounded-lg py-2 pl-3 pr-7 text-sm text-white focus:outline-none focus:border-white/20 appearance-none">
                  <option value="all" className="bg-[#0a0a0f]">All Years</option>
                  {years.map((y) => <option key={y} value={y} className="bg-[#0a0a0f]">{y}</option>)}
                </select>
                <ChevronDown size={12} className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" />
              </div>
            )}
          </div>
        </div>

        {isLoading && (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <Loader2 size={32} className="animate-spin text-[#00F0FF]" />
            <p className="text-sm text-gray-500">Loading your statements…</p>
          </div>
        )}

        {!isLoading && error && (
          <div className="flex items-center gap-3 bg-red-500/10 border border-red-500/20 rounded-xl p-4 text-red-400 text-sm">
            <AlertCircle size={18} />{error}
          </div>
        )}

        {!isLoading && !error && statements.length === 0 && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col items-center justify-center py-20 gap-4">
            <div className="w-16 h-16 rounded-2xl bg-white/[0.03] border border-white/5 flex items-center justify-center">
              <FileText size={28} className="text-gray-600" />
            </div>
            <div className="text-center">
              <p className="text-gray-300 font-medium">No statements yet</p>
              <p className="text-sm text-gray-500 mt-1">Statements are auto-generated once you have transactions. Add some transactions to get started!</p>
            </div>
          </motion.div>
        )}

        {!isLoading && !error && filtered.length > 0 && (
          <div className="space-y-2">
            {filtered.map((stmt, i) => (
              <motion.div key={stmt.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
                <StatementRow stmt={stmt} onView={setViewingStmt} onDownload={handleDownload} isDownloading={isDownloading} />
              </motion.div>
            ))}
          </div>
        )}

        {!isLoading && !error && statements.length > 0 && filtered.length === 0 && (
          <div className="text-center py-10 text-gray-500 text-sm">
            No statements match your filter.{' '}
            <button className="text-[#00F0FF] ml-1 hover:underline" onClick={() => { setSearchQuery(''); setYearFilter('all'); }}>Clear filters</button>
          </div>
        )}
      </div>

      <CustomReportPanel />

      <div className="flex items-start gap-3 p-4 bg-white/[0.015] border border-white/[0.06] rounded-xl text-xs text-gray-500">
        <CheckCircle size={14} className="text-cyan-500/60 mt-0.5 shrink-0" />
        <p>
          Statements are <span className="text-gray-300">auto-generated monthly</span> from your confirmed transaction data and archived here.
          Your CA can always find last month's statement in two clicks. CSV exports are free — Excel &amp; Tally formats require a Premium plan.
        </p>
      </div>

      <AnimatePresence>
        {viewingStmt && (
          <StatementDetailModal stmt={viewingStmt} onClose={() => setViewingStmt(null)} onDownload={handleDownload} isDownloading={isDownloading} />
        )}
      </AnimatePresence>
    </div>
  );
}
