import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../services/api';
import toast from 'react-hot-toast';

export const ForgotPassword: React.FC = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [demoToken, setDemoToken] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return toast.error('Please enter your email.');

    setLoading(true);
    try {
      const response = await api.post('/auth/forgot-password', { email });
      if (response.data.success) {
        toast.success(response.data.message);
        if (response.data.testToken) {
          setDemoToken(response.data.testToken);
        }
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to request reset link.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 flex flex-col justify-center py-12 sm:px-6 lg:px-8 relative overflow-hidden font-sans">
      <div className="absolute top-0 left-0 w-[500px] h-[500px] rounded-full bg-brand-blue/10 blur-[120px] pointer-events-none -translate-x-1/2 -translate-y-1/2" />
      <div className="absolute bottom-0 right-0 w-[500px] h-[500px] rounded-full bg-purple-500/10 blur-[120px] pointer-events-none translate-x-1/2 translate-y-1/2" />

      <div className="sm:mx-auto sm:w-full sm:max-w-md relative z-10">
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

        <h2 className="text-center text-2xl font-bold tracking-tight text-white font-sans">
          Forgot your password?
        </h2>
        <p className="mt-2 text-center text-sm text-slate-400">
          We will simulate sending a password reset link to your account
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
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="block w-full rounded-xl border border-slate-700 bg-slate-900/50 text-white placeholder-slate-500 focus:border-brand-blue focus:ring-1 focus:ring-brand-blue py-3 px-4 shadow-sm text-sm"
                  placeholder="name@company.com"
                />
              </div>
            </div>

            <div>
              <button
                type="submit"
                disabled={loading}
                className="w-full flex justify-center py-3.5 px-4 border border-transparent rounded-xl shadow-md text-sm font-bold text-white bg-brand-blue hover:bg-blue-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-brand-blue disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-150 active:scale-[0.98]"
              >
                {loading ? 'Requesting Reset...' : 'Send Reset Link'}
              </button>
            </div>
          </form>

          {demoToken && (
            <div className="mt-6 p-4 border border-brand-blue/30 rounded-xl bg-brand-blue/10 text-xs">
              <span className="font-bold text-brand-blue block mb-1">Sandbox Environment Tool:</span>
              <p className="text-slate-300 mb-3">
                Token generated: <code className="bg-slate-950 px-1 py-0.5 rounded text-yellow-400 font-mono font-bold">{demoToken}</code>
              </p>
              <Link
                to={`/reset-password?token=${demoToken}`}
                className="w-full inline-block text-center py-2 px-3 border border-transparent rounded-lg bg-brand-blue text-white font-bold hover:bg-blue-600 transition-colors"
              >
                Proceed to Reset Password with Token
              </Link>
            </div>
          )}

          <div className="mt-6 text-center">
            <Link to="/login" className="text-xs font-semibold text-slate-400 hover:text-white transition-colors">
              Back to Sign In
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
