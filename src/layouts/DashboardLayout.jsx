import React from 'react';
import { Outlet, NavLink, Link, useNavigate } from 'react-router-dom';
import { 
  Search, Bell, RefreshCw, User, LayoutDashboard, ListTodo, Target, 
  TrendingDown, Activity, Sparkles, PieChart, FileText, Link as LinkIcon, 
  Users, Settings, HelpCircle, ChevronRight, LogOut
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const SIDEBAR_ITEMS = [
  { name: 'Overview', icon: LayoutDashboard, path: '/app/overview' },
  { name: 'Transactions', icon: ListTodo, path: '/app/transactions' },
  { name: 'Goals', icon: Target, path: '/app/goals' },
  { name: 'Debts & EMIs', icon: TrendingDown, path: '/app/debts' },
  { name: 'Cash Flow', icon: Activity, path: '/app/cashflow', pro: true },
  { name: 'AI Coach', icon: Sparkles, path: '/app/ai-coach', pro: true },
  { name: 'Net Worth', icon: PieChart, path: '/app/networth', pro: true },
  { name: 'Statements & Reports', icon: FileText, path: '/app/reports' },
  { name: 'Connected Accounts', icon: LinkIcon, path: '/app/accounts' },
  { name: 'Household', icon: Users, path: '/app/household', pro: true },
];

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-[#050507] text-white flex font-sans">
      
      {/* Sidebar */}
      <aside className="w-64 border-r border-white/10 flex flex-col bg-black/40 backdrop-blur-xl">
        <div className="p-6 flex items-center gap-3 border-b border-white/5">
          <div className="w-8 h-8 bg-white rounded-lg flex items-center justify-center">
            <span className="text-[#050507] font-bold font-mono">₹</span>
          </div>
          <span className="font-bold text-xl tracking-tight">Ledgerly</span>
        </div>

        <nav className="flex-1 overflow-y-auto py-6 px-4 space-y-1 custom-scrollbar">
          {SIDEBAR_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.name}
                to={item.path}
                className={({ isActive }) => `
                  flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all text-sm font-medium
                  ${isActive ? 'bg-[#00F0FF]/10 text-[#00F0FF]' : 'text-gray-400 hover:text-white hover:bg-white/5'}
                `}
              >
                <Icon size={18} />
                <span className="flex-1">{item.name}</span>
                {item.pro && (
                  <span className="text-[9px] uppercase tracking-wider font-bold bg-gradient-to-r from-purple-500 to-indigo-500 px-1.5 py-0.5 rounded text-white">
                    PRO
                  </span>
                )}
              </NavLink>
            );
          })}
          
          <div className="pt-6 pb-2">
            <div className="h-px w-full bg-white/10 mb-4"></div>
            <NavLink to="/app/settings" className={({ isActive }) => `flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all text-sm font-medium ${isActive ? 'bg-[#00F0FF]/10 text-[#00F0FF]' : 'text-gray-400 hover:text-white hover:bg-white/5'}`}>
              <Settings size={18} /> Settings
            </NavLink>
            <NavLink to="/app/support" className={({ isActive }) => `flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all text-sm font-medium ${isActive ? 'bg-[#00F0FF]/10 text-[#00F0FF]' : 'text-gray-400 hover:text-white hover:bg-white/5'}`}>
              <HelpCircle size={18} /> Help & Support
            </NavLink>
            <button
              onClick={handleLogout}
              className="flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all text-sm font-medium text-red-400 hover:text-red-300 hover:bg-red-500/10 w-full"
            >
              <LogOut size={18} /> Logout
            </button>
          </div>
        </nav>

        <div className="p-4 border-t border-white/10">
          <div className="bg-gradient-to-br from-indigo-500/20 to-purple-600/20 border border-purple-500/30 p-4 rounded-xl relative overflow-hidden group cursor-pointer hover:border-purple-500/50 transition-colors">
            <div className="absolute top-0 right-0 w-32 h-32 bg-purple-500/20 blur-2xl rounded-full" />
            <h4 className="font-bold text-white text-sm mb-1">Upgrade to Premium</h4>
            <p className="text-xs text-purple-200/70 mb-3">Unlock AI Coach, Net Worth tracking, and more.</p>
            <div className="flex items-center text-xs font-bold text-[#00F0FF] group-hover:translate-x-1 transition-transform">
              Explore Plans <ChevronRight size={14} className="ml-1" />
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col h-screen overflow-hidden relative">
        {/* Background glow for the main area */}
        <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-cyan-500/5 blur-[150px] rounded-full pointer-events-none" />
        
        {/* Top bar */}
        <header className="h-16 border-b border-white/10 flex items-center justify-between px-8 bg-black/20 backdrop-blur-md z-10 shrink-0">
          <div className="flex-1 max-w-md relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={16} />
            <input 
              type="text" 
              placeholder="Search transactions, goals, or loans..." 
              className="w-full bg-white/5 border border-white/10 rounded-lg py-1.5 pl-9 pr-4 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:border-[#00F0FF] focus:bg-black/40 transition-all"
            />
          </div>

          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2 text-xs text-gray-400">
              <RefreshCw size={12} className="text-green-400" />
              Synced 3 min ago
            </div>
            
            <button className="relative text-gray-400 hover:text-white transition-colors">
              <Bell size={18} />
              <span className="absolute -top-1 -right-1 w-2 h-2 bg-red-500 rounded-full border-2 border-[#050507]"></span>
            </button>

            <div className="flex items-center gap-3">
              <button className="w-8 h-8 rounded-full bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center border border-white/20">
                <User size={16} className="text-white" />
              </button>
              {user && <span className="text-sm text-gray-300 font-medium">{user.name}</span>}
            </div>
          </div>
        </header>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto z-10 p-8">
          <Outlet />
        </div>
      </main>

    </div>
  );
}
