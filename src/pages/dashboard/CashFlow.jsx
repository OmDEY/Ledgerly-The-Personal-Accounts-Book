import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine
} from 'recharts';
import {
  Loader2, AlertTriangle, TrendingUp, Sparkles, Plus, X, Calendar, IndianRupee, Zap
} from 'lucide-react';
import { getCashFlowForecast } from '../../services/api';

const formatCurrency = (amount) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
};

const formatShortDate = (dateStr) => {
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
};

// Custom tooltip for the chart
const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    const data = payload[0]?.payload;
    if (!data) return null;

    return (
      <div className="bg-[#0c0c14] border border-white/10 rounded-xl p-4 shadow-2xl backdrop-blur-md">
        <p className="text-xs text-gray-400 mb-2 font-medium">{new Date(data.date).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'long' })}</p>
        <div className="space-y-1.5">
          <div className="flex justify-between gap-6">
            <span className="text-xs text-gray-400">Expected</span>
            <span className="text-sm font-bold text-white">{formatCurrency(data.expectedBalance)}</span>
          </div>
          <div className="flex justify-between gap-6">
            <span className="text-xs text-green-400/70">Upper Bound</span>
            <span className="text-xs font-medium text-green-400">{formatCurrency(data.upperBound)}</span>
          </div>
          <div className="flex justify-between gap-6">
            <span className="text-xs text-red-400/70">Lower Bound</span>
            <span className="text-xs font-medium text-red-400">{formatCurrency(data.lowerBound)}</span>
          </div>
        </div>
      </div>
    );
  }
  return null;
};

export default function CashFlow() {
  const [forecastData, setForecastData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [horizon, setHorizon] = useState(90);
  const [threshold, setThreshold] = useState(10000);
  const [showThresholdInput, setShowThresholdInput] = useState(false);

  // Scenario state
  const [scenarios, setScenarios] = useState([]);
  const [showScenarioForm, setShowScenarioForm] = useState(false);
  const [scenarioForm, setScenarioForm] = useState({ label: '', amount: '', date: '' });
  const [activeScenarioIdx, setActiveScenarioIdx] = useState(null); // null = base pattern

  const fetchForecast = useCallback(async () => {
    setIsLoading(true);

    let scenarioAmount = null;
    let scenarioDate = null;

    if (activeScenarioIdx !== null && scenarios[activeScenarioIdx]) {
      const s = scenarios[activeScenarioIdx];
      scenarioAmount = s.amount;
      scenarioDate = s.date;
    }

    const res = await getCashFlowForecast(horizon, scenarioAmount, scenarioDate);
    if (res.success) {
      setForecastData(res.data);
    }
    setIsLoading(false);
  }, [horizon, activeScenarioIdx, scenarios]);

  useEffect(() => {
    fetchForecast();
  }, [fetchForecast]);

  const addScenario = () => {
    if (!scenarioForm.label || !scenarioForm.amount || !scenarioForm.date) return;
    setScenarios(prev => [...prev, { ...scenarioForm, amount: parseFloat(scenarioForm.amount) }]);
    setScenarioForm({ label: '', amount: '', date: '' });
    setShowScenarioForm(false);
  };

  const removeScenario = (idx) => {
    setScenarios(prev => prev.filter((_, i) => i !== idx));
    if (activeScenarioIdx === idx) setActiveScenarioIdx(null);
    else if (activeScenarioIdx !== null && activeScenarioIdx > idx) setActiveScenarioIdx(activeScenarioIdx - 1);
  };

  // Check for low-balance warning
  const lowBalanceDays = forecastData?.forecast?.filter(d => d.lowerBound < threshold) || [];
  const hasLowBalanceWarning = lowBalanceDays.length > 0;
  const firstLowDay = hasLowBalanceWarning ? lowBalanceDays[0] : null;

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 mb-2">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <h1 className="text-3xl font-bold tracking-tight">Cash Flow Forecast</h1>
            <span className="bg-gradient-to-r from-amber-400 to-orange-500 text-black text-[10px] uppercase font-bold px-2 py-0.5 rounded-sm">Premium</span>
          </div>
          <p className="text-gray-400">Probabilistic projection of your balance — designed for irregular income.</p>
        </div>

        {/* Horizon Toggles */}
        <div className="flex gap-1 bg-white/[0.03] rounded-xl p-1 border border-white/5">
          {[30, 60, 90].map(h => (
            <button
              key={h}
              onClick={() => setHorizon(h)}
              className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${horizon === h
                ? 'bg-[#00F0FF]/20 text-[#00F0FF]'
                : 'text-gray-400 hover:text-white'
                }`}
            >
              {h} Days
            </button>
          ))}
        </div>
      </div>

      {/* Low-Balance Warning Banner */}
      <AnimatePresence>
        {hasLowBalanceWarning && !isLoading && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="bg-gradient-to-r from-red-500/15 to-orange-500/10 border border-red-500/30 rounded-2xl p-5 flex items-start gap-4"
          >
            <div className="w-10 h-10 bg-red-500/20 rounded-xl flex items-center justify-center shrink-0">
              <AlertTriangle className="text-red-400" size={20} />
            </div>
            <div className="flex-1">
              <h3 className="font-bold text-red-100 mb-1">Low Balance Warning</h3>
              <p className="text-sm text-red-200/70">
                Your projected balance may dip below {formatCurrency(threshold)} as early as <strong>{formatShortDate(firstLowDay.date)}</strong>.
                This is based on the lower confidence bound of your forecast — consider adjusting spending or building a buffer.
              </p>
            </div>
            <button
              onClick={() => setShowThresholdInput(!showThresholdInput)}
              className="text-xs text-red-300/60 hover:text-white border border-red-500/20 px-3 py-1.5 rounded-lg shrink-0 transition-colors"
            >
              Set Threshold
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Threshold Editor */}
      <AnimatePresence>
        {showThresholdInput && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="flex items-center gap-3 bg-white/[0.02] border border-white/5 rounded-xl p-4">
              <label className="text-sm text-gray-400 font-medium shrink-0">Warning Threshold (₹)</label>
              <input
                type="number"
                value={threshold}
                onChange={(e) => setThreshold(Number(e.target.value))}
                className="bg-black/60 border border-white/10 rounded-lg py-2 px-3 text-white font-bold w-40 focus:outline-none focus:border-[#00F0FF] transition-all"
              />
              <button
                onClick={() => setShowThresholdInput(false)}
                className="text-sm text-[#00F0FF] font-medium hover:underline"
              >
                Done
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="animate-spin text-[#00F0FF]" size={32} />
        </div>
      ) : !forecastData ? (
        <div className="bg-white/[0.02] border border-white/5 rounded-2xl flex flex-col items-center justify-center py-20 text-gray-400">
          <TrendingUp size={48} className="mb-4 opacity-40 text-[#00F0FF]" />
          <p className="text-lg font-medium mb-1">No forecast data available</p>
          <p className="text-sm">Add more transactions to generate a meaningful forecast.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* Chart — Main Area */}
          <div className="lg:col-span-2 space-y-6">

            {/* Stats Row */}
            <div className="grid grid-cols-3 gap-4">
              <div className="bg-white/[0.02] border border-white/5 rounded-2xl p-5">
                <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Current Balance</p>
                <p className="text-2xl font-bold">{formatCurrency(forecastData.baselineBalance)}</p>
              </div>
              <div className="bg-white/[0.02] border border-white/5 rounded-2xl p-5">
                <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Avg. Daily Flow</p>
                <p className={`text-2xl font-bold ${forecastData.avgDailyNetFlow >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                  {forecastData.avgDailyNetFlow >= 0 ? '+' : ''}{formatCurrency(forecastData.avgDailyNetFlow)}
                </p>
              </div>
              <div className="bg-white/[0.02] border border-white/5 rounded-2xl p-5">
                <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Projected ({horizon}d)</p>
                <p className="text-2xl font-bold">
                  {formatCurrency(forecastData.forecast[forecastData.forecast.length - 1]?.expectedBalance || 0)}
                </p>
              </div>
            </div>

            {/* The Chart */}
            <div className="bg-white/[0.02] border border-white/5 rounded-2xl p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-bold">Projected Balance</h3>
                <div className="flex items-center gap-4 text-xs text-gray-400">
                  <span className="flex items-center gap-1.5">
                    <span className="w-3 h-3 bg-[#00F0FF] rounded-sm inline-block"></span> Expected
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="w-3 h-3 bg-[#00F0FF]/20 rounded-sm inline-block"></span> 95% Confidence
                  </span>
                </div>
              </div>

              <ResponsiveContainer width="100%" height={380}>
                <AreaChart data={forecastData.forecast} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="confidenceBand" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#00F0FF" stopOpacity={0.15} />
                      <stop offset="95%" stopColor="#00F0FF" stopOpacity={0.02} />
                    </linearGradient>
                    <linearGradient id="expectedLine" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#00F0FF" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#00F0FF" stopOpacity={0.05} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" />
                  <XAxis
                    dataKey="date"
                    tickFormatter={formatShortDate}
                    tick={{ fill: '#6b7280', fontSize: 11 }}
                    stroke="rgba(255,255,255,0.05)"
                    interval={Math.floor(forecastData.forecast.length / 6)}
                  />
                  <YAxis
                    tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}k`}
                    tick={{ fill: '#6b7280', fontSize: 11 }}
                    stroke="rgba(255,255,255,0.05)"
                    width={60}
                  />
                  <Tooltip content={<CustomTooltip />} />

                  {/* Threshold reference line */}
                  <ReferenceLine
                    y={threshold}
                    stroke="#ef4444"
                    strokeDasharray="6 4"
                    strokeOpacity={0.5}
                    label={{ value: `Threshold: ${formatCurrency(threshold)}`, fill: '#ef4444', fontSize: 10, position: 'insideTopRight' }}
                  />

                  {/* Upper bound area (invisible, used to create the band) */}
                  <Area
                    type="monotone"
                    dataKey="upperBound"
                    stroke="none"
                    fill="url(#confidenceBand)"
                    fillOpacity={1}
                    isAnimationActive={true}
                    animationDuration={1500}
                  />

                  {/* Lower bound area (carves out the bottom of the band) */}
                  <Area
                    type="monotone"
                    dataKey="lowerBound"
                    stroke="none"
                    fill="#050507"
                    fillOpacity={1}
                    isAnimationActive={true}
                    animationDuration={1500}
                  />

                  {/* Expected balance line */}
                  <Area
                    type="monotone"
                    dataKey="expectedBalance"
                    stroke="#00F0FF"
                    strokeWidth={2.5}
                    fill="url(#expectedLine)"
                    fillOpacity={0.3}
                    isAnimationActive={true}
                    animationDuration={1500}
                    dot={false}
                  />
                </AreaChart>
              </ResponsiveContainer>

              <p className="text-[10px] text-gray-600 mt-4 text-center">
                The shaded region represents the 95% confidence interval. The further into the future, the wider the uncertainty band.
                This is not financial advice.
              </p>
            </div>
          </div>

          {/* Right Column: Scenario Sandbox */}
          <div className="space-y-6">

            {/* Mode Toggle */}
            <div className="bg-white/[0.02] border border-white/5 rounded-2xl p-5">
              <p className="text-xs text-gray-500 uppercase tracking-wider mb-3 font-bold">Forecast Mode</p>
              <div className="flex gap-2 bg-white/[0.03] rounded-xl p-1 border border-white/5">
                <button
                  onClick={() => setActiveScenarioIdx(null)}
                  className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition-all ${activeScenarioIdx === null
                    ? 'bg-[#00F0FF]/20 text-[#00F0FF]'
                    : 'text-gray-400 hover:text-white'
                    }`}
                >
                  Current Pattern
                </button>
                <button
                  onClick={() => { if (scenarios.length > 0) setActiveScenarioIdx(0); }}
                  disabled={scenarios.length === 0}
                  className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition-all disabled:opacity-30 disabled:cursor-not-allowed ${activeScenarioIdx !== null
                    ? 'bg-purple-500/20 text-purple-400'
                    : 'text-gray-400 hover:text-white'
                    }`}
                >
                  Scenario
                </button>
              </div>
            </div>

            {/* Scenario Sandbox */}
            <div className="bg-gradient-to-br from-[#14141f] to-[#0a0a12] border border-purple-500/20 rounded-2xl p-6 shadow-[0_0_30px_rgba(168,85,247,0.05)] relative overflow-hidden">
              <div className="absolute -top-10 -right-10 w-40 h-40 bg-purple-500/10 blur-3xl rounded-full"></div>

              <div className="flex items-center gap-2 mb-2 relative z-10">
                <Zap className="text-purple-400" size={20} />
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  What-If Sandbox
                  <span className="bg-gradient-to-r from-amber-400 to-orange-500 text-black text-[10px] uppercase font-bold px-1.5 py-0.5 rounded-sm">Premium</span>
                </h3>
              </div>

              <p className="text-sm text-gray-400 mb-5 relative z-10">
                Add hypothetical income or expenses to see how they shift your forecast.
              </p>

              {/* Existing scenarios */}
              <div className="space-y-2 mb-4 relative z-10">
                {scenarios.map((s, idx) => (
                  <div
                    key={idx}
                    onClick={() => setActiveScenarioIdx(idx)}
                    className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer transition-all ${activeScenarioIdx === idx
                      ? 'bg-purple-500/15 border-purple-500/40'
                      : 'bg-black/30 border-white/5 hover:border-white/10'
                      }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${s.amount >= 0 ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
                        <IndianRupee size={14} />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-white">{s.label}</p>
                        <p className="text-[10px] text-gray-500">{formatShortDate(s.date)}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`text-sm font-bold ${s.amount >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                        {s.amount >= 0 ? '+' : ''}{formatCurrency(s.amount)}
                      </span>
                      <button
                        onClick={(e) => { e.stopPropagation(); removeScenario(idx); }}
                        className="p-1 rounded hover:bg-white/10 text-gray-500"
                      >
                        <X size={12} />
                      </button>
                    </div>
                  </div>
                ))}

                {scenarios.length === 0 && !showScenarioForm && (
                  <div className="text-center py-4 text-gray-500 text-sm">
                    <p>No scenarios added yet.</p>
                  </div>
                )}
              </div>

              {/* Add Scenario Form */}
              <AnimatePresence>
                {showScenarioForm && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="overflow-hidden relative z-10"
                  >
                    <div className="space-y-3 mb-4 bg-black/40 border border-white/5 rounded-xl p-4">
                      <input
                        type="text"
                        placeholder="Label (e.g. Freelance project bonus)"
                        value={scenarioForm.label}
                        onChange={(e) => setScenarioForm(p => ({ ...p, label: e.target.value }))}
                        className="w-full bg-black/60 border border-white/10 rounded-lg py-2 px-3 text-sm text-white placeholder:text-gray-600 focus:outline-none focus:border-purple-500 transition-all"
                      />
                      <div className="grid grid-cols-2 gap-3">
                        <input
                          type="number"
                          placeholder="Amount (₹) — negative = expense"
                          value={scenarioForm.amount}
                          onChange={(e) => setScenarioForm(p => ({ ...p, amount: e.target.value }))}
                          className="w-full bg-black/60 border border-white/10 rounded-lg py-2 px-3 text-sm text-white placeholder:text-gray-600 focus:outline-none focus:border-purple-500 transition-all"
                        />
                        <input
                          type="date"
                          value={scenarioForm.date}
                          onChange={(e) => setScenarioForm(p => ({ ...p, date: e.target.value }))}
                          className="w-full bg-black/60 border border-white/10 rounded-lg py-2 px-3 text-sm text-white focus:outline-none focus:border-purple-500 transition-all"
                        />
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => setShowScenarioForm(false)}
                          className="flex-1 bg-white/5 text-white py-2 rounded-lg text-sm font-medium hover:bg-white/10 transition-all"
                        >
                          Cancel
                        </button>
                        <button
                          onClick={addScenario}
                          className="flex-[2] bg-purple-500 text-white font-bold py-2 rounded-lg text-sm hover:shadow-[0_0_15px_rgba(168,85,247,0.4)] transition-all"
                        >
                          Add Event
                        </button>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <button
                onClick={() => setShowScenarioForm(!showScenarioForm)}
                className="w-full relative z-10 bg-white/5 hover:bg-white/10 border border-white/10 text-white font-medium py-2.5 rounded-xl text-sm transition-all flex items-center justify-center gap-2"
              >
                <Plus size={14} /> Add Scenario Event
              </button>
            </div>

            {/* Info Card */}
            <div className="bg-white/[0.02] border border-white/5 rounded-2xl p-5">
              <div className="flex items-center gap-2 mb-3">
                <Sparkles className="text-[#00F0FF]" size={16} />
                <h4 className="text-sm font-bold">How This Works</h4>
              </div>
              <ul className="text-xs text-gray-400 space-y-2 leading-relaxed">
                <li className="flex gap-2">
                  <span className="text-[#00F0FF] shrink-0">•</span>
                  We analyze your transaction patterns over the last 90 days to project forward.
                </li>
                <li className="flex gap-2">
                  <span className="text-[#00F0FF] shrink-0">•</span>
                  The shaded band gets wider over time because uncertainty compounds — this is honest forecasting, not false certainty.
                </li>
                <li className="flex gap-2">
                  <span className="text-[#00F0FF] shrink-0">•</span>
                  Use the Scenario Sandbox to model upcoming events (bonuses, large purchases) and see their exact impact.
                </li>
              </ul>
            </div>

          </div>
        </div>
      )}
    </div>
  );
}
