import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { useAuth as useAuthHook } from '../context/AuthContext';
import { LogIn, Activity, Stethoscope, Users, Eye, EyeOff, AlertCircle } from 'lucide-react';

const Login = () => {
  const { login, user } = useAuthHook();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  // Selected portal: 'patient', 'doctor', or 'admin'
  const [portal, setPortal] = useState('patient');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [pendingStatus, setPendingStatus] = useState(false);
  const [loadingLocal, setLoadingLocal] = useState(false);

  useEffect(() => {
    // Read pre-selected portal from URL parameters
    const urlPortal = searchParams.get('portal');
    if (urlPortal && ['patient', 'doctor', 'admin'].includes(urlPortal)) {
      setPortal(urlPortal);
    }
  }, [searchParams]);

  useEffect(() => {
    // If already logged in, redirect to correct dashboard
    if (user && user.status === 'APPROVED') {
      redirectUser(user.role);
    }
  }, [user]);

  const redirectUser = (role) => {
    if (role === 'ADMIN') navigate('/admin');
    if (role === 'DOCTOR') navigate('/doctor');
    if (role === 'PATIENT') navigate('/patient');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setPendingStatus(false);
    setLoadingLocal(true);

    try {
      const loggedUser = await login(email, password);
      
      // Ensure the logged in user role matches the selected portal
      const expectedRole = portal === 'admin' ? 'ADMIN' : portal === 'doctor' ? 'DOCTOR' : 'PATIENT';
      
      if (loggedUser.role !== expectedRole) {
        throw new Error(`Invalid credentials for the ${portal.toUpperCase()} portal.`);
      }

      if (loggedUser.status === 'APPROVED') {
        redirectUser(loggedUser.role);
      }
    } catch (err) {
      console.error('Login error details:', err);
      const resMsg = err.response?.data?.message || err.message || 'Login failed. Please check your credentials.';
      setErrorMsg(resMsg);
      if (err.response?.status === 403 && err.response?.data?.status === 'PENDING') {
        setPendingStatus(true);
      }
    } finally {
      setLoadingLocal(false);
    }
  };

  // Theme styling based on active portal tab
  const getThemeColor = () => {
    if (portal === 'admin') return { bg: 'bg-blue-600', text: 'text-blue-600', hover: 'hover:bg-blue-700', border: 'border-blue-500', focus: 'focus:ring-blue-500' };
    if (portal === 'doctor') return { bg: 'bg-teal-600', text: 'text-teal-600', hover: 'hover:bg-teal-700', border: 'border-teal-500', focus: 'focus:ring-teal-500' };
    return { bg: 'bg-emerald-600', text: 'text-emerald-600', hover: 'hover:bg-emerald-700', border: 'border-emerald-500', focus: 'focus:ring-emerald-500' };
  };

  const theme = getThemeColor();

  return (
    <div className="min-h-[calc(100vh-80px)] flex items-center justify-center bg-slate-50 px-4 py-12 sm:px-6 lg:px-8">
      <div className="max-w-md w-full bg-white p-10 rounded-3xl shadow-premium border border-slate-100 relative">
        
        {/* Portal Header Selection */}
        <div className="flex justify-center mb-8 border-b border-slate-100 pb-4">
          <div className="grid grid-cols-3 gap-2 bg-slate-100 p-1.5 rounded-2xl w-full">
            <button
              onClick={() => { setPortal('patient'); setErrorMsg(''); setPendingStatus(false); }}
              className={`py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${portal === 'patient' ? 'bg-white text-emerald-600 shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}
            >
              <Users size={14} />
              Patient
            </button>
            <button
              onClick={() => { setPortal('doctor'); setErrorMsg(''); setPendingStatus(false); }}
              className={`py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${portal === 'doctor' ? 'bg-white text-teal-600 shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}
            >
              <Stethoscope size={14} />
              Doctor
            </button>
            <button
              onClick={() => { setPortal('admin'); setErrorMsg(''); setPendingStatus(false); }}
              className={`py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${portal === 'admin' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}
            >
              <Activity size={14} />
              Admin
            </button>
          </div>
        </div>

        <div className="text-center mb-8">
          <h2 className="text-2xl font-extrabold text-brand-navy">
            Sanjeevani AI {portal === 'admin' ? 'Administrator' : portal === 'doctor' ? 'Doctor Portal' : 'Patient Portal'}
          </h2>
          <p className="text-slate-400 text-xs mt-1.5">Enter your registered email and password to log in.</p>
        </div>

        {/* Error Warning Banner */}
        {errorMsg && (
          <div className={`p-4 mb-6 rounded-2xl flex items-start gap-3 text-xs leading-normal ${pendingStatus ? 'bg-amber-50 text-amber-800 border border-amber-200' : 'bg-red-50 text-red-800 border border-red-200'}`}>
            <AlertCircle size={18} className="flex-shrink-0 mt-0.5" />
            <div>
              <span className="font-bold">{pendingStatus ? 'Registration Awaiting Review' : 'Authentication Error'}</span>
              <p className="mt-0.5">{errorMsg}</p>
            </div>
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1.5">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={`w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:border-transparent text-sm transition-all ${theme.focus}`}
              placeholder="e.g., mail@example.com"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1.5">Password</label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={`w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:border-transparent text-sm transition-all pr-10 ${theme.focus}`}
                placeholder="••••••••"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600"
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loadingLocal}
            className={`w-full py-3.5 px-4 border border-transparent rounded-xl text-sm font-bold text-white transition-all shadow-md mt-6 flex items-center justify-center gap-2 ${theme.bg} ${theme.hover} hover:scale-[1.02] disabled:opacity-50 disabled:hover:scale-100`}
          >
            {loadingLocal ? (
              <span className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
            ) : (
              <>
                <LogIn size={16} />
                Secure Log In
              </>
            )}
          </button>
        </form>

        {/* Register Footer Redirect */}
        {portal !== 'admin' && (
          <div className="text-center mt-6 pt-4 border-t border-slate-100">
            <span className="text-xs text-slate-400">
              Don't have an account?{' '}
              <Link 
                to={`/register?portal=${portal}`} 
                className={`font-semibold hover:underline ${theme.text}`}
              >
                Sign up here
              </Link>
            </span>
          </div>
        )}

      </div>
    </div>
  );
};

export default Login;
