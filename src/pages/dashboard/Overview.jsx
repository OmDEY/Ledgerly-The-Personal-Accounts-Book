import React from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell } from 'recharts';
import { ArrowUpRight, ArrowDownRight, TrendingUp, Wallet, CreditCard, PiggyBank } from 'lucide-react';

// --- MOCK DATA ---
const cashFlowData = [
  { month: 'Jan', in: 4000, out: 2400 },
  { month: 'Feb', in: 3000, out: 1398 },
  { month: 'Mar', in: 2000, out: 9800 },
  { month: 'Apr', in: 2780, out: 3908 },
  { month: 'May', in: 1890, out: 4800 },
  { month: 'Jun', in: 2390, out: 3800 },
  { month: 'Jul', in: 3490, out: 4300 },
];

const spendingData = [
  { name: 'Food & Dining', value: 400, color: '#00F0FF' },
  { name: 'Shopping', value: 300, color: '#A855F7' },
  { name: 'Housing', value: 800, color: '#3B82F6' },
  { name: 'Transportation', value: 200, color: '#10B981' },
];

const recentTransactions = [
  { id: 1, name: 'Amazon Prime', category: 'Entertainment', amount: -1499, date: 'Today, 10:23 AM', status: 'completed' },
  { id: 2, name: 'Salary Q1', category: 'Income', amount: 85000, date: 'Yesterday', status: 'completed' },
  { id: 3, name: 'Uber Rides', category: 'Transportation', amount: -450, date: 'Oct 24', status: 'completed' },
  { id: 4, name: 'Starbucks', category: 'Food & Dining', amount: -290, date: 'Oct 23', status: 'completed' },
];

// Custom Tooltip for Charts
const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-black/80 backdrop-blur-md border border-white/10 p-3 rounded-lg shadow-xl">
        <p className="text-white font-medium mb-2">{label}</p>
        {payload.map((entry, index) => (
          <p key={index} style={{ color: entry.color }} className="text-sm font-semibold">
            {entry.name}: ₹{entry.value}
          </p>
        ))}
      </div>
    );
  }
  return null;
};

export default function Overview() {
  return (
    <div className="space-y-6">
      
      {/* Header Area */}
      <div className="flex justify-between items-end mb-8">
        <div>
          <h1 className="text-3xl font-bold mb-1 tracking-tight">Overview</h1>
          <p className="text-gray-400">Here's what's happening with your money today.</p>
        </div>
        <div className="flex gap-3">
          <button className="bg-white/5 border border-white/10 hover:bg-white/10 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors">
            Download Report
          </button>
          <button className="bg-[#00F0FF] text-[#050507] hover:shadow-[0_0_15px_rgba(0,240,255,0.4)] px-4 py-2 rounded-lg text-sm font-bold transition-all">
            + Add Transaction
          </button>
        </div>
      </div>

      {/* Top Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        
        <div className="bg-white/[0.02] border border-white/5 rounded-2xl p-6 relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/10 blur-2xl rounded-full group-hover:bg-blue-500/20 transition-all" />
          <div className="flex justify-between items-start mb-4">
            <div className="p-2.5 bg-blue-500/10 rounded-xl text-blue-400"><Wallet size={20} /></div>
            <span className="flex items-center text-xs font-medium text-green-400 bg-green-400/10 px-2 py-1 rounded-md">
              <ArrowUpRight size={14} className="mr-1" /> +12.5%
            </span>
          </div>
          <p className="text-gray-400 text-sm font-medium mb-1">Total Balance</p>
          <h3 className="text-3xl font-bold tracking-tight">₹1,24,500</h3>
        </div>

        <div className="bg-white/[0.02] border border-white/5 rounded-2xl p-6 relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-32 h-32 bg-purple-500/10 blur-2xl rounded-full group-hover:bg-purple-500/20 transition-all" />
          <div className="flex justify-between items-start mb-4">
            <div className="p-2.5 bg-purple-500/10 rounded-xl text-purple-400"><TrendingUp size={20} /></div>
            <span className="flex items-center text-xs font-medium text-green-400 bg-green-400/10 px-2 py-1 rounded-md">
              <ArrowUpRight size={14} className="mr-1" /> +8.2%
            </span>
          </div>
          <p className="text-gray-400 text-sm font-medium mb-1">Monthly Income</p>
          <h3 className="text-3xl font-bold tracking-tight">₹85,000</h3>
        </div>

        <div className="bg-white/[0.02] border border-white/5 rounded-2xl p-6 relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-32 h-32 bg-rose-500/10 blur-2xl rounded-full group-hover:bg-rose-500/20 transition-all" />
          <div className="flex justify-between items-start mb-4">
            <div className="p-2.5 bg-rose-500/10 rounded-xl text-rose-400"><CreditCard size={20} /></div>
            <span className="flex items-center text-xs font-medium text-rose-400 bg-rose-400/10 px-2 py-1 rounded-md">
              <ArrowDownRight size={14} className="mr-1" /> -4.1%
            </span>
          </div>
          <p className="text-gray-400 text-sm font-medium mb-1">Monthly Expenses</p>
          <h3 className="text-3xl font-bold tracking-tight">₹32,450</h3>
        </div>

        <div className="bg-white/[0.02] border border-white/5 rounded-2xl p-6 relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-32 h-32 bg-cyan-500/10 blur-2xl rounded-full group-hover:bg-cyan-500/20 transition-all" />
          <div className="flex justify-between items-start mb-4">
            <div className="p-2.5 bg-cyan-500/10 rounded-xl text-[#00F0FF]"><PiggyBank size={20} /></div>
            <span className="flex items-center text-xs font-medium text-green-400 bg-green-400/10 px-2 py-1 rounded-md">
              <ArrowUpRight size={14} className="mr-1" /> +2.4%
            </span>
          </div>
          <p className="text-gray-400 text-sm font-medium mb-1">Savings Goal</p>
          <h3 className="text-3xl font-bold tracking-tight">₹52,550</h3>
        </div>

      </div>

      {/* Main Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Cash Flow Chart */}
        <div className="lg:col-span-2 bg-white/[0.02] border border-white/5 rounded-2xl p-6">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-lg font-bold">Cash Flow Overview</h3>
            <select className="bg-black/50 border border-white/10 rounded-lg text-xs px-2 py-1 text-gray-300 outline-none">
              <option>Last 6 Months</option>
              <option>This Year</option>
            </select>
          </div>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={cashFlowData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorIn" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#00F0FF" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#00F0FF" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorOut" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#A855F7" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#A855F7" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                <XAxis dataKey="month" stroke="rgba(255,255,255,0.2)" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="rgba(255,255,255,0.2)" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(val) => `₹${val/1000}k`} />
                <Tooltip content={<CustomTooltip />} />
                <Area type="monotone" dataKey="in" name="Income" stroke="#00F0FF" strokeWidth={3} fillOpacity={1} fill="url(#colorIn)" />
                <Area type="monotone" dataKey="out" name="Expenses" stroke="#A855F7" strokeWidth={3} fillOpacity={1} fill="url(#colorOut)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Spending by Category */}
        <div className="bg-white/[0.02] border border-white/5 rounded-2xl p-6 flex flex-col">
          <h3 className="text-lg font-bold mb-6">Top Spending</h3>
          <div className="flex-1 min-h-[200px] flex items-center justify-center relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={spendingData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                  stroke="none"
                >
                  {spendingData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
              </PieChart>
            </ResponsiveContainer>
            {/* Center text for donut */}
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-gray-400 text-xs">Total</span>
              <span className="font-bold text-lg">₹1.7k</span>
            </div>
          </div>
          <div className="mt-4 space-y-3">
            {spendingData.map((item, idx) => (
              <div key={idx} className="flex justify-between items-center text-sm">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }}></div>
                  <span className="text-gray-300">{item.name}</span>
                </div>
                <span className="font-bold">₹{item.value}</span>
              </div>
            ))}
          </div>
        </div>

      </div>

      {/* Recent Transactions List */}
      <div className="bg-white/[0.02] border border-white/5 rounded-2xl p-6">
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-lg font-bold">Recent Transactions</h3>
          <button className="text-sm text-[#00F0FF] hover:underline">View All</button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-gray-400 uppercase bg-black/20 border-y border-white/5">
              <tr>
                <th className="px-4 py-3 rounded-tl-lg font-medium">Transaction</th>
                <th className="px-4 py-3 font-medium">Category</th>
                <th className="px-4 py-3 font-medium">Date</th>
                <th className="px-4 py-3 rounded-tr-lg font-medium text-right">Amount</th>
              </tr>
            </thead>
            <tbody>
              {recentTransactions.map((tx) => (
                <tr key={tx.id} className="border-b border-white/5 hover:bg-white/[0.02] transition-colors group">
                  <td className="px-4 py-4 font-medium text-white">{tx.name}</td>
                  <td className="px-4 py-4 text-gray-400">
                    <span className="bg-white/5 px-2 py-1 rounded text-xs">{tx.category}</span>
                  </td>
                  <td className="px-4 py-4 text-gray-400">{tx.date}</td>
                  <td className={`px-4 py-4 text-right font-bold ${tx.amount > 0 ? 'text-green-400' : 'text-white'}`}>
                    {tx.amount > 0 ? '+' : ''}₹{Math.abs(tx.amount).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}
