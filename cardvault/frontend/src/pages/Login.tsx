import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

export const Login: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      return toast.error('Please enter both email and password.');
    }

    setLoading(true);
    try {
      await login(email, password);
      toast.success('Successfully logged in!');
      navigate('/');
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Login failed. Check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickLogin = (roleMail: string, rolePass: string) => {
    setEmail(roleMail);
    setPassword(rolePass);
  };

  return (
    <div className="min-h-screen bg-slate-900 flex flex-col justify-center py-12 sm:px-6 lg:px-8 relative overflow-hidden font-sans">
      {/* Decorative gradient blur rings */}
      <div className="absolute top-0 left-0 w-[500px] h-[500px] rounded-full bg-brand-blue/10 blur-[120px] pointer-events-none -translate-x-1/2 -translate-y-1/2" />
      <div className="absolute bottom-0 right-0 w-[500px] h-[500px] rounded-full bg-purple-500/10 blur-[120px] pointer-events-none translate-x-1/2 translate-y-1/2" />

      <div className="sm:mx-auto sm:w-full sm:max-w-md relative z-10">
        {/* Brand Header */}
        <div className="flex items-center justify-center space-x-3 mb-6">
          <div className="w-12 h-12 rounded-xl bg-brand-blue flex items-center justify-center text-white shadow-lg shadow-brand-blue/30">
            <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <rect width="20" height="14" x="2" y="5" rx="2" />
              <line x1="2" x2="22" y1="10" y2="10" />
            </svg>
          </div>
          <span className="font-extrabold text-3xl tracking-tight text-white">
            Card<span className="text-brand-blue">Vault</span>
          </span>
        </div>
        
        <h2 className="text-center text-2xl font-bold tracking-tight text-white">
          Sign in to your account
        </h2>
        <p className="mt-2 text-center text-sm text-slate-400">
          Or{' '}
          <Link to="/register" className="font-semibold text-brand-blue hover:text-blue-400 transition-colors">
            create a new customer profile
          </Link>
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md relative z-10 px-4 sm:px-0">
        <div className="bg-slate-800/80 border border-slate-700/50 backdrop-blur-md py-8 px-6 shadow-2xl rounded-2xl sm:px-10">
          <form className="space-y-6" onSubmit={handleSubmit}>
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-slate-300">
                Email address
              </label>
              <div className="mt-1.5">
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="block w-full rounded-xl border border-slate-700 bg-slate-900/50 text-white placeholder-slate-500 focus:border-brand-blue focus:ring-1 focus:ring-brand-blue py-3 px-4 shadow-sm text-sm"
                  placeholder="name@company.com"
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center">
                <label htmlFor="password" className="block text-sm font-medium text-slate-300">
                  Password
                </label>
                <Link
                  to="/forgot-password"
                  className="text-xs font-semibold text-brand-blue hover:text-blue-400 transition-colors"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="mt-1.5">
                <input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="block w-full rounded-xl border border-slate-700 bg-slate-900/50 text-white placeholder-slate-500 focus:border-brand-blue focus:ring-1 focus:ring-brand-blue py-3 px-4 shadow-sm text-sm"
                  placeholder="••••••••"
                />
              </div>
            </div>

            <div>
              <button
                type="submit"
                disabled={loading}
                className="w-full flex justify-center py-3.5 px-4 border border-transparent rounded-xl shadow-md text-sm font-bold text-white bg-brand-blue hover:bg-blue-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-brand-blue disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-150 active:scale-[0.98]"
              >
                {loading ? 'Signing In...' : 'Sign In'}
              </button>
            </div>
          </form>

          {/* Quick Demo Logins Section */}
          <div className="mt-8">
            <div className="relative">
              <div className="absolute inset-0 flex items-center" aria-hidden="true">
                <div className="w-full border-t border-slate-700" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-slate-800/80 px-2.5 text-slate-400 font-bold tracking-wider">
                  Quick Demo Login
                </span>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-3 gap-2">
              <button
                onClick={() => handleQuickLogin('admin@cardvault.com', 'Admin@123')}
                className="flex flex-col items-center justify-center py-2.5 border border-slate-700 rounded-xl bg-slate-900/30 text-[10px] font-bold text-slate-300 hover:bg-slate-900/80 hover:text-white hover:border-brand-blue transition-all"
              >
                <span>Admin</span>
                <span className="text-[8px] text-slate-500 font-normal mt-0.5">Full System</span>
              </button>
              <button
                onClick={() => handleQuickLogin('issuer1@cardvault.com', 'Issuer@123')}
                className="flex flex-col items-center justify-center py-2.5 border border-slate-700 rounded-xl bg-slate-900/30 text-[10px] font-bold text-slate-300 hover:bg-slate-900/80 hover:text-white hover:border-brand-blue transition-all"
              >
                <span>Issuer</span>
                <span className="text-[8px] text-slate-500 font-normal mt-0.5">Visa Program</span>
              </button>
              <button
                onClick={() => handleQuickLogin('holder1@cardvault.com', 'Holder@123')}
                className="flex flex-col items-center justify-center py-2.5 border border-slate-700 rounded-xl bg-slate-900/30 text-[10px] font-bold text-slate-300 hover:bg-slate-900/80 hover:text-white hover:border-brand-blue transition-all"
              >
                <span>Cardholder</span>
                <span className="text-[8px] text-slate-500 font-normal mt-0.5">John Doe</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
