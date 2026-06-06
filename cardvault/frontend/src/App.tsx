import React, { useState } from 'react';
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
  useLocation,
} from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Toaster } from 'react-hot-toast';

// Layout & Components
import { Sidebar } from './components/Sidebar';
import { Navbar } from './components/Navbar';

// Pages
import { Login } from './pages/Login';
import { Register } from './pages/Register';
import { ForgotPassword } from './pages/ForgotPassword';
import { ResetPassword } from './pages/ResetPassword';
import { Dashboard } from './pages/Dashboard';
import { CardsList } from './pages/CardsList';
import { CardDetails } from './pages/CardDetails';
import { CardholdersList } from './pages/CardholdersList';
import { TransactionsList } from './pages/TransactionsList';
import { SimulateTransaction } from './pages/SimulateTransaction';
import { FraudAlerts } from './pages/FraudAlerts';
import { ProgramsList } from './pages/ProgramsList';
import { Settings } from './pages/Settings';

// 1. Protected Route Guard
const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="w-10 h-10 border-4 border-brand-blue border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
};

// 2. Public Route Guard (Redirects to dashboard if logged in)
const PublicRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="w-10 h-10 border-4 border-brand-blue border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
};

// 3. Role-based Route Guard
const RoleGuard: React.FC<{
  children: React.ReactNode;
  allowedRoles: ('ADMIN' | 'ISSUER' | 'CARDHOLDER')[];
}> = ({ children, allowedRoles }) => {
  const { user } = useAuth();

  if (!user || !allowedRoles.includes(user.role)) {
    // If forbidden, fallback to home page dashboard
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
};

// Main Layout Wrapper
const AppLayout: React.FC = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  // Determine navbar title based on path
  const getNavbarTitle = () => {
    const path = location.pathname;
    if (path === '/') return 'System Analytics Dashboard';
    if (path === '/cards') return 'Card Inventory Management';
    if (path.startsWith('/cards/')) return 'Card Lifecycle Controls';
    if (path === '/cardholders') return 'KYC Customer Directory';
    if (path === '/transactions') return 'Financial Audit Ledger';
    if (path === '/simulate') return 'POS Terminal Simulation';
    if (path === '/fraud') return 'Risk mitigation Alerts';
    if (path === '/programs') return 'Card Product Programs';
    if (path === '/settings') return 'Account Security Settings';
    return 'CardVault';
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors duration-250 flex">
      {/* Navigation drawer sidebar */}
      <Sidebar mobileOpen={mobileOpen} setMobileOpen={setMobileOpen} />

      {/* Main panel layout area */}
      <div className="flex-1 flex flex-col lg:pl-64 min-h-screen relative overflow-hidden">
        {/* Top Navbar */}
        <Navbar setMobileOpen={setMobileOpen} title={getNavbarTitle()} />

        {/* Viewport page container */}
        <main className="flex-1 p-6 md:p-8 max-w-7xl w-full mx-auto animate-fadeIn pb-16">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/cards" element={<CardsList />} />
            <Route path="/cards/:id" element={<CardDetails />} />
            
            {/* Admin & Issuer KYC onboarding routes */}
            <Route
              path="/cardholders"
              element={
                <RoleGuard allowedRoles={['ADMIN', 'ISSUER']}>
                  <CardholdersList />
                </RoleGuard>
              }
            />

            {/* Audit log ledger */}
            <Route path="/transactions" element={<TransactionsList />} />

            {/* Simulator pos route */}
            <Route
              path="/simulate"
              element={
                <RoleGuard allowedRoles={['CARDHOLDER']}>
                  <SimulateTransaction />
                </RoleGuard>
              }
            />

            {/* Fraud alerts risk registry */}
            <Route
              path="/fraud"
              element={
                <RoleGuard allowedRoles={['ADMIN', 'ISSUER']}>
                  <FraudAlerts />
                </RoleGuard>
              }
            />

            {/* Product Programs listing */}
            <Route
              path="/programs"
              element={
                <RoleGuard allowedRoles={['ADMIN', 'ISSUER']}>
                  <ProgramsList />
                </RoleGuard>
              }
            />

            {/* User Configurations profile settings */}
            <Route path="/settings" element={<Settings />} />

            {/* Catch-all redirects */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </div>
  );
};

export default function App() {
  return (
    <Router>
      <AuthProvider>
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 3000,
            style: {
              background: '#0f172a',
              color: '#f8fafc',
              fontSize: '12px',
              borderRadius: '12px',
              border: '1px solid rgba(255,255,255,0.05)',
            },
            success: {
              iconTheme: {
                primary: '#10b981',
                secondary: '#ffffff',
              },
            },
          }}
        />
        <Routes>
          {/* Public Auth Routes */}
          <Route
            path="/login"
            element={
              <PublicRoute>
                <Login />
              </PublicRoute>
            }
          />
          <Route
            path="/register"
            element={
              <PublicRoute>
                <Register />
              </PublicRoute>
            }
          />
          <Route
            path="/forgot-password"
            element={
              <PublicRoute>
                <ForgotPassword />
              </PublicRoute>
            }
          />
          <Route
            path="/reset-password"
            element={
              <PublicRoute>
                <ResetPassword />
              </PublicRoute>
            }
          />

          {/* Secure App Layout Routes */}
          <Route
            path="/*"
            element={
              <ProtectedRoute>
                <AppLayout />
              </ProtectedRoute>
            }
          />
        </Routes>
      </AuthProvider>
    </Router>
  );
}
