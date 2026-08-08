import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend
} from 'recharts';
import {
  Loader2, Plus, X, ArrowUpRight, ArrowDownRight, Gem, Building2, Landmark, 
  TrendingUp, Coins, PiggyBank, Wallet
} from 'lucide-react';
import { getNetWorthAssets, createNetWorthAsset, getNetWorthHistory } from '../../services/api';
import { createPortal } from 'react-dom';

function ModalPortal({ children }) {
  return createPortal(children, document.body);
}

const ASSET_TYPES = [
  { type: 'Mutual Funds', icon: TrendingUp, color: '#3b82f6' },
  { type: 'Stocks', icon: ArrowUpRight, color: '#8b5cf6' },
  { type: 'Fixed Deposits', icon: PiggyBank, color: '#10b981' },
  { type: 'Crypto', icon: Coins, color: '#f59e0b' },
  { type: 'Property', icon: Building2, color: '#ec4899' },
  { type: 'Bank', icon: Landmark, color: '#06b6d4' }
];

const COLORS = ['#00F0FF', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981', '#3b82f6', '#f43f5e'];

const formatCurrency = (amount) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
};

const formatShortDate = (dateStr) => {
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });
};

// Custom tooltip for AreaChart
const CustomAreaTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    const data = payload[0]?.payload;
    if (!data) return null;

    return (
      <div className="bg-[#0c0c14] border border-white/10 rounded-xl p-4 shadow-2xl backdrop-blur-md">
        <p className="text-xs text-gray-400 mb-2 font-medium">{formatShortDate(data.date)}</p>
        <div className="space-y-1.5">
          <div className="flex justify-between gap-6">
            <span className="text-xs text-gray-400">Net Worth</span>
            <span className="text-sm font-bold text-white">{formatCurrency(data.netWorth)}</span>
          </div>
          <div className="flex justify-between gap-6">
            <span className="text-xs text-green-400/70">Assets</span>
            <span className="text-xs font-medium text-green-400">+{formatCurrency(data.totalAssets)}</span>
          </div>
          <div className="flex justify-between gap-6">
            <span className="text-xs text-red-400/70">Liabilities</span>
            <span className="text-xs font-medium text-red-400">-{formatCurrency(data.totalLiabilities)}</span>
          </div>
        </div>
      </div>
    );
  }
  return null;
};

// Custom tooltip for PieChart
const CustomPieTooltip = ({ active, payload }) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    return (
      <div className="bg-[#0c0c14] border border-white/10 rounded-xl p-3 shadow-2xl">
        <p className="text-xs font-bold text-white mb-1">{data.type}</p>
        <p className="text-sm font-medium" style={{ color: payload[0].fill }}>
          {formatCurrency(data.value)}
        </p>
      </div>
    );
  }
  return null;
};

export default function NetWorth() {
  const [data, setData] = useState(null);
  const [history, setHistory] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);

  const fetchData = async () => {
    setIsLoading(true);
    const [assetsRes, historyRes] = await Promise.all([
      getNetWorthAssets(),
      getNetWorthHistory()
    ]);
    
    if (assetsRes.success) setData(assetsRes.data);
    if (historyRes.success) setHistory(historyRes.data);
    
    setIsLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, []);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="animate-spin text-[#00F0FF]" size={32} />
      </div>
    );
  }

  // Aggregate assets by type for the Pie chart
  const assetBreakdown = {};
  data?.assets.forEach(asset => {
    if (!assetBreakdown[asset.type]) assetBreakdown[asset.type] = 0;
    assetBreakdown[asset.type] += asset.value;
  });
  
  const pieData = Object.keys(assetBreakdown).map(type => ({
    type,
    value: assetBreakdown[type]
  })).sort((a, b) => b.value - a.value);

  // If there's no history but there are current assets/liabilities, 
  // append today's state so the chart isn't empty (assuming backend returned empty array for brand new user)
  let chartData = [...history];
  if (chartData.length === 0 && (data.totalAssets > 0 || data.totalLiabilities > 0)) {
    chartData = [{
      date: new Date().toISOString(),
      netWorth: data.netWorth,
      totalAssets: data.totalAssets,
      totalLiabilities: data.totalLiabilities
    }];
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-10">
      {/* Header */}
      <div className="flex justify-between items-end mb-2">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <h1 className="text-3xl font-bold tracking-tight">Net Worth</h1>
            <span className="bg-gradient-to-r from-amber-400 to-orange-500 text-black text-[10px] uppercase font-bold px-2 py-0.5 rounded-sm">Premium</span>
          </div>
          <p className="text-gray-400">Track your overall wealth trajectory. Assets minus liabilities.</p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="bg-[#00F0FF] text-[#050507] hover:shadow-[0_0_15px_rgba(0,240,255,0.4)] px-4 py-2 rounded-lg text-sm font-bold transition-all flex items-center gap-2"
        >
          <Plus size={16} /> Add Asset
        </button>
      </div>

      {/* Top Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-gradient-to-br from-[#1a1a24] to-[#0f0f15] border border-purple-500/30 rounded-2xl p-6 shadow-[0_0_30px_rgba(168,85,247,0.05)] relative overflow-hidden">
          <div className="absolute -right-4 -top-4 w-32 h-32 bg-purple-500/20 rounded-full blur-3xl"></div>
          <div className="flex items-center gap-2 mb-2 text-purple-200/70">
            <Gem size={16} />
            <p className="text-sm font-medium uppercase tracking-wider">Total Net Worth</p>
          </div>
          <h2 className="text-4xl font-bold text-white">{formatCurrency(data.netWorth)}</h2>
        </div>
        
        <div className="bg-white/[0.02] border border-white/5 rounded-2xl p-6 relative overflow-hidden">
          <p className="text-sm font-medium text-gray-400 uppercase tracking-wider mb-2">Total Assets</p>
          <h2 className="text-3xl font-bold text-green-400">{formatCurrency(data.totalAssets)}</h2>
        </div>

        <div className="bg-white/[0.02] border border-white/5 rounded-2xl p-6 relative overflow-hidden">
          <p className="text-sm font-medium text-gray-400 uppercase tracking-wider mb-2 flex justify-between">
            Total Liabilities <span className="text-[10px] bg-white/10 px-1.5 py-0.5 rounded text-gray-500 normal-case">From Debts</span>
          </p>
          <h2 className="text-3xl font-bold text-red-400">{formatCurrency(data.totalLiabilities)}</h2>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Main Trend Chart */}
        <div className="lg:col-span-2 bg-white/[0.02] border border-white/5 rounded-2xl p-6">
          <h3 className="text-lg font-bold mb-6">Wealth Trend</h3>
          
          {chartData.length > 0 ? (
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="netWorthLine" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#00F0FF" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#00F0FF" stopOpacity={0.05} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" vertical={false} />
                  <XAxis 
                    dataKey="date" 
                    tickFormatter={formatShortDate}
                    tick={{ fill: '#6b7280', fontSize: 11 }} 
                    stroke="rgba(255,255,255,0.05)"
                  />
                  <YAxis 
                    tickFormatter={(v) => `₹${(v/1000).toFixed(0)}k`}
                    tick={{ fill: '#6b7280', fontSize: 11 }}
                    stroke="rgba(255,255,255,0.05)"
                    width={60}
                  />
                  <Tooltip content={<CustomAreaTooltip />} />
                  
                  <Area 
                    type="monotone" 
                    dataKey="netWorth" 
                    stroke="#00F0FF" 
                    strokeWidth={3}
                    fill="url(#netWorthLine)" 
                    isAnimationActive={true}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-[300px] flex items-center justify-center text-gray-500 text-sm">
              Not enough data to show trend.
            </div>
          )}
        </div>

        {/* Breakdown Chart */}
        <div className="bg-white/[0.02] border border-white/5 rounded-2xl p-6 flex flex-col">
          <h3 className="text-lg font-bold mb-4">Asset Allocation</h3>
          
          {pieData.length > 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center">
              <div className="h-[200px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={5}
                      dataKey="value"
                      stroke="none"
                    >
                      {pieData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip content={<CustomPieTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="w-full mt-4 space-y-2">
                {pieData.map((entry, index) => (
                  <div key={entry.type} className="flex justify-between items-center text-sm">
                    <div className="flex items-center gap-2">
                      <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }}></div>
                      <span className="text-gray-300">{entry.type}</span>
                    </div>
                    <span className="font-medium text-white">{((entry.value / data.totalAssets) * 100).toFixed(1)}%</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex-1 flex items-center justify-center text-gray-500 text-sm">
              No assets tracked.
            </div>
          )}
        </div>
      </div>

      {/* Asset List */}
      <div className="bg-white/[0.02] border border-white/5 rounded-2xl p-6">
        <h3 className="text-lg font-bold mb-4">Your Assets</h3>
        
        {data.assets.length === 0 ? (
          <div className="text-center py-10 text-gray-500">
            <Wallet size={32} className="mx-auto mb-3 opacity-40 text-[#00F0FF]" />
            <p>No assets tracked yet.</p>
            <p className="text-xs mt-1">Add your mutual funds, stocks, or property to see your net worth.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {data.assets.map(asset => {
              const typeConfig = ASSET_TYPES.find(t => t.type === asset.type) || { icon: Wallet, color: '#9ca3af' };
              const Icon = typeConfig.icon;

              return (
                <div key={asset.id} className="flex justify-between items-center p-4 bg-black/40 border border-white/5 rounded-xl hover:bg-white/[0.02] transition-colors">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ backgroundColor: `${typeConfig.color}20`, color: typeConfig.color }}>
                      <Icon size={18} />
                    </div>
                    <div>
                      <p className="font-bold text-white flex items-center gap-2">
                        {asset.name}
                        {asset.isAuto && <span className="bg-white/10 text-gray-400 text-[10px] px-1.5 py-0.5 rounded uppercase">Auto</span>}
                      </p>
                      <p className="text-xs text-gray-400">{asset.type}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-lg text-white">{formatCurrency(asset.value)}</p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <AnimatePresence>
        {showAddModal && (
          <AddAssetModal
            onClose={() => setShowAddModal(false)}
            onAdded={() => {
              setShowAddModal(false);
              fetchData();
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function AddAssetModal({ onClose, onAdded }) {
  const [formData, setFormData] = useState({
    name: '',
    type: 'Mutual Funds',
    value: '',
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');
    
    const res = await createNetWorthAsset(formData);
    setIsLoading(false);
    
    if (res.success) {
      onAdded();
    } else {
      setError(res.message || 'Failed to create asset');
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
        <div className="bg-[#0a0a0f] border border-white/10 rounded-2xl p-6 w-full max-w-md shadow-2xl" onClick={e => e.stopPropagation()}>
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-bold">Add Manual Asset</h3>
            <button onClick={onClose} className="p-2 rounded-lg hover:bg-white/10 text-gray-400 hover:text-white transition-colors">
              <X size={18} />
            </button>
          </div>

          {error && (
            <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-sm p-3 rounded-xl mb-4">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-gray-400">Asset Name</label>
              <input type="text" required value={formData.name} onChange={e => setFormData(p => ({ ...p, name: e.target.value }))} placeholder="e.g. Zerodha Portfolio" className="w-full bg-black/60 border border-white/10 rounded-lg py-2.5 px-4 text-white focus:outline-none focus:border-[#00F0FF] transition-all" />
            </div>
            
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-gray-400">Asset Class</label>
              <select value={formData.type} onChange={e => setFormData(p => ({ ...p, type: e.target.value }))} className="w-full bg-black/60 border border-white/10 rounded-lg py-2.5 px-4 text-white focus:outline-none focus:border-[#00F0FF] transition-all appearance-none">
                {ASSET_TYPES.filter(t => t.type !== 'Bank').map(t => (
                  <option key={t.type} value={t.type} className="bg-[#0a0a0f]">{t.type}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-gray-400">Current Value (₹)</label>
              <input type="number" required value={formData.value} onChange={e => setFormData(p => ({ ...p, value: e.target.value }))} placeholder="0.00" className="w-full bg-black/60 border border-white/10 rounded-lg py-2.5 px-4 text-white text-lg font-bold focus:outline-none focus:border-[#00F0FF] transition-all" />
            </div>

            <button type="submit" disabled={isLoading} className="w-full mt-4 bg-[#00F0FF] text-[#050507] font-bold py-3 rounded-xl hover:shadow-[0_0_15px_rgba(0,240,255,0.4)] transition-all flex justify-center items-center gap-2 disabled:opacity-70">
              {isLoading ? <Loader2 className="animate-spin" size={18} /> : 'Save Asset'}
            </button>
          </form>
        </div>
      </motion.div>
    </ModalPortal>
  );
}
