import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Scale, Eye, EyeOff, Shield, Lock, Mail, AlertTriangle,
  ChevronRight,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import TrustPanel from '../components/auth/TrustPanel';

export default function LoginPage() {
  const { lang } = useLanguage();
  const navigate = useNavigate();
  const { state } = useLocation();
  const { login } = useAuth();
  const [submitError, setSubmitError] = useState('');

  const [form, setForm] = useState({ email: state?.email || '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const update = (field, value) => {
    setForm((p) => ({ ...p, [field]: value }));
    if (errors[field]) setErrors((p) => ({ ...p, [field]: '' }));
  };

  const validate = () => {
    const e = {};
    if (!form.email.trim()) e.email = 'Email is required.';
    if (!form.password) e.password = 'Password is required.';
    return e;
  };

  async function handleSubmit(event) {
    event.preventDefault();
    if (loading) return;
    setSubmitError('');
    const validationErrors = validate();
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length) return;

    setLoading(true);
    try {
      await login({ email: form.email.trim(), password: form.password });
      navigate('/dashboard', { replace: true });
    } catch (error) {
      setSubmitError(error.status === 401 ? 'Email or password is incorrect.' : error.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-navy-950 flex items-stretch">
      {/* ── Left: Form ── */}
      <div className="flex-1 flex items-center justify-center px-4 py-12 sm:px-8 lg:px-16">
        <div className="w-full max-w-md animate-slide-up">

          {/* Mobile logo (hidden on desktop) */}
          <div className="flex items-center gap-2.5 mb-8 lg:hidden">
            <div className="w-9 h-9 bg-saffron-400 rounded-lg flex items-center justify-center">
              <Scale className="w-5 h-5 text-navy-700" />
            </div>
            <div>
              <span className="block text-white font-bold text-base">Nyay Saathi</span>
              <span className="block text-saffron-400 text-xs font-hindi">न्याय साथी</span>
            </div>
          </div>

          {/* Heading */}
          <div className="mb-8">
            <h1 className="text-2xl md:text-3xl font-bold text-white">
              {lang === 'hi' ? 'वापस स्वागत है' : 'Welcome Back'}
            </h1>
            <p className="text-navy-300 text-xs font-hindi mt-1">
              {lang === 'hi' ? 'अपने Nyay Saathi खाते में लॉगिन करें' : 'वापस स्वागत है — अपने खाते में प्रवेश करें'}
            </p>
            <p className="text-gray-400 text-sm mt-2">
              Sign in to access your case history, AI assistant, and legal tools.
            </p>
          </div>

          {state?.registered && <p role="status" className="mb-4 text-sm text-green-400">Account created. Sign in to continue.</p>}

          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            {/* Email / Mobile */}
            <div>
              <label htmlFor="login-email" className="block text-sm font-medium text-gray-300 mb-1.5">
                Email Address
                <span className="hindi-label text-gray-500">ईमेल पता</span>
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                <input
                  id="login-email"
                  type="email"
                  inputMode="email"
                  autoComplete="username"
                  value={form.email}
                  onChange={(e) => update('email', e.target.value)}
                  placeholder="you@email.com"
                  className={`w-full bg-navy-800 border rounded-lg pl-10 pr-4 py-2.5 text-sm text-white placeholder-gray-500
                    focus:outline-none focus:ring-2 focus:ring-saffron-400 focus:border-transparent transition-all
                    ${errors.email ? 'border-red-500' : 'border-navy-600 hover:border-navy-500'}`}
                  aria-describedby={errors.email ? 'id-error' : undefined}
                />
              </div>
              {errors.email && (
                <p id="id-error" className="text-red-400 text-xs mt-1 flex items-center gap-1">
                  <AlertTriangle className="w-3 h-3" />{errors.email}
                </p>
              )}
            </div>

            {/* Password */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="login-password" className="text-sm font-medium text-gray-300">
                  Password
                  <span className="hindi-label text-gray-500">पासवर्ड</span>
                </label>

              </div>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={form.password}
                  onChange={(e) => update('password', e.target.value)}
                  placeholder="Enter your password"
                  className={`w-full bg-navy-800 border rounded-lg pl-10 pr-10 py-2.5 text-sm text-white placeholder-gray-500
                    focus:outline-none focus:ring-2 focus:ring-saffron-400 focus:border-transparent transition-all
                    ${errors.password ? 'border-red-500' : 'border-navy-600 hover:border-navy-500'}`}
                  aria-describedby={errors.password ? 'pw-error' : undefined}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300 transition-colors"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {errors.password && (
                <p id="pw-error" className="text-red-400 text-xs mt-1 flex items-center gap-1">
                  <AlertTriangle className="w-3 h-3" />{errors.password}
                </p>
              )}
            </div>

            {submitError && <p role="alert" className="text-sm text-red-400">{submitError}</p>}

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-saffron-400 hover:bg-saffron-500 disabled:opacity-60 disabled:cursor-not-allowed
                text-navy-900 font-bold py-3 rounded-lg text-sm transition-all duration-200
                flex items-center justify-center gap-2 active:scale-[0.98] shadow-sm"
              id="login-submit-btn"
            >
              {loading ? (
                <>
                  <span className="w-4 h-4 border-2 border-navy-700/40 border-t-navy-700 rounded-full animate-spin" />
                  Verifying...
                </>
              ) : (
                <>
                  <Shield className="w-4 h-4" />
                  {lang === 'hi' ? 'सुरक्षित लॉगिन करें' : 'Login Securely'}
                  <ChevronRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Bottom link */}
          <p className="text-center text-sm text-gray-400 mt-6">
            Don't have an account?{' '}
            <Link to="/register" className="text-saffron-400 hover:text-saffron-300 font-semibold transition-colors">
              Register free <span className="font-hindi font-normal">/ मुफ्त रजिस्टर करें</span>
            </Link>
          </p>

          {/* Disclaimer */}
          <div className="mt-6 flex items-start gap-2 bg-navy-900 border border-navy-700 rounded-lg px-3 py-2.5">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-500 flex-shrink-0 mt-0.5" />
            <p className="text-[11px] text-gray-500 leading-relaxed">
              This is AI-assisted and for informational purposes only. It does not constitute legal advice.{' '}
              <span className="font-hindi">यह कानूनी सलाह नहीं है।</span>
            </p>
          </div>
        </div>
      </div>

      {/* ── Right: Trust Panel (desktop only) ── */}
      <div className="hidden lg:flex w-[420px] xl:w-[460px] flex-shrink-0">
        <TrustPanel />
      </div>
    </div>
  );
}
