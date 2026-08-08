import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import WealthHomepage from './pages/Wealthhomepage';
import Login from './pages/Login';
import Signup from './pages/Signup';
import './index.css';

// Onboarding Pages
import Profile from './pages/onboarding/Profile';
import ConnectEmail from './pages/onboarding/ConnectEmail';
import FirstGoal from './pages/onboarding/FirstGoal';
import FirstLoan from './pages/onboarding/FirstLoan';
import Complete from './pages/onboarding/Complete';

// Dashboard Layout & Pages
import DashboardLayout from './layouts/DashboardLayout';
import Overview from './pages/dashboard/Overview';
import Transactions from './pages/dashboard/Transactions';
import GoalsList from './pages/dashboard/GoalsList';
import GoalDetail from './pages/dashboard/GoalDetail';
import DebtsList from './pages/dashboard/DebtsList';
import DebtDetail from './pages/dashboard/DebtDetail';
import CashFlow from './pages/dashboard/CashFlow';
import NetWorth from './pages/dashboard/NetWorth';
import StatementsReports from './pages/dashboard/StatementsReports';
import Household from './pages/dashboard/Household';
import Settings from './pages/dashboard/Settings';

// Placeholder for unimplemented dashboard routes
const Placeholder = ({ title }) => (
  <div className="flex items-center justify-center h-full">
    <h2 className="text-2xl font-bold text-gray-500">{title} Component Coming Soon</h2>
  </div>
);

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Routes — accessible without login */}
          <Route path="/" element={<WealthHomepage />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />

          {/* Protected Onboarding Wizard Routes */}
          <Route path="/onboarding/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
          <Route path="/onboarding/connect-email" element={<ProtectedRoute><ConnectEmail /></ProtectedRoute>} />
          <Route path="/onboarding/first-goal" element={<ProtectedRoute><FirstGoal /></ProtectedRoute>} />
          <Route path="/onboarding/first-loan" element={<ProtectedRoute><FirstLoan /></ProtectedRoute>} />
          <Route path="/onboarding/complete" element={<ProtectedRoute><Complete /></ProtectedRoute>} />

          {/* Protected Dashboard Routes */}
          <Route path="/app" element={<ProtectedRoute><DashboardLayout /></ProtectedRoute>}>
            <Route index element={<Navigate to="/app/overview" replace />} />
            <Route path="overview" element={<Overview />} />
            <Route path="transactions" element={<Transactions />} />
            <Route path="goals" element={<GoalsList />} />
            <Route path="goals/:goalId" element={<GoalDetail />} />
            <Route path="debts" element={<DebtsList />} />
            <Route path="debts/:loanId" element={<DebtDetail />} />
            <Route path="cashflow" element={<CashFlow />} />
            <Route path="ai-coach" element={<Placeholder title="AI Coach [PRO]" />} />
            <Route path="networth" element={<NetWorth />} />
            <Route path="reports" element={<StatementsReports />} />
            <Route path="accounts" element={<Placeholder title="Connected Accounts" />} />
            <Route path="household" element={<Household />} />
            <Route path="settings" element={<Settings />} />
            <Route path="support" element={<Placeholder title="Help & Support" />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
