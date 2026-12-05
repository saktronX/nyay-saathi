import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Scale, Eye, EyeOff, Shield, Lock, Mail, User,
  AlertTriangle, ChevronRight, Globe,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { apiRequest } from '../context/AuthContext';
import TrustPanel from '../components/auth/TrustPanel';

function Field({ id, label, labelHi, icon: Icon, error, children }) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-gray-300 mb-1.5">
        {label}
        {labelHi && <span className="hindi-label text-gray-500">{labelHi}</span>}
      </label>
      <div className="relative">
        {Icon && <Icon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 z-10 pointer-events-none" />}
        {children}
      </div>
      {error && (
        <p className="text-red-400 text-xs mt-1 flex items-center gap-1">
          <AlertTriangle className="w-3 h-3 flex-shrink-0" />{error}
        </p>
      )}
    </div>
  );
}

const INPUT_BASE = `w-full bg-navy-800 border rounded-lg py-2.5 text-sm text-white placeholder-gray-500
  focus:outline-none focus:ring-2 focus:ring-saffron-400 focus:border-transparent transition-all`;
const inputClass = (hasIcon, error) =>
  `${INPUT_BASE} ${hasIcon ? 'pl-10 pr-4' : 'px-4'} ${error ? 'border-red-500' : 'border-navy-600 hover:border-navy-500'}`;

export default function RegisterPage() {
  const { lang } = useLanguage();
  const navigate = useNavigate();

  const [form, setForm] = useState({ fullName: '', email: '', password: '', preferredLang: lang });
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [submitError, setSubmitError] = useState('');

  function update(field, value) {
    setForm((previous) => ({ ...previous, [field]: value }));
    setErrors((previous) => ({ ...previous, [field]: '' }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (loading) return;
    setSubmitError('');
    const validationErrors = {};
    if (!form.fullName.trim()) validationErrors.fullName = 'Full name is required.';
    if (!event.currentTarget.elements.email.validity.valid) validationErrors.email = 'Enter a valid email address.';
    if (form.password.length < 8) validationErrors.password = 'Password must be at least 8 characters.';
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length) return;

    setLoading(true);
    try {
      await apiRequest('/auth/register', {
        body: {
          name: form.fullName.trim(),
          email: form.email.trim(),
          password: form.password,
          language_pref: form.preferredLang,
        },
      });
      navigate('/login', { replace: true, state: { registered: true, email: form.email.trim() } });
    } catch (error) {
      setSubmitError(error.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-navy-950 flex items-stretch">
      {/* ── Left: Form panel ── */}
      <div className="flex-1 flex items-center justify-center px-4 py-10 sm:px-8 lg:px-16 overflow-y-auto">
        <div className="w-full max-w-md animate-slide-up">

          {/* Mobile logo */}
          <div className="flex items-center gap-2.5 mb-6 lg:hidden">
            <div className="w-9 h-9 bg-saffron-400 rounded-lg flex items-center justify-center">
              <Scale className="w-5 h-5 text-navy-700" />
            </div>
            <div>
              <span className="block text-white font-bold text-base">Nyay Saathi</span>
              <span className="block text-saffron-400 text-xs font-hindi">न्याय साथी</span>
            </div>
          </div>

            <div>
              <div className="mb-7">
                <h1 className="text-2xl md:text-3xl font-bold text-white">Create Account</h1>
                <p className="text-navy-300 text-xs font-hindi mt-1">मुफ्त खाता बनाएं</p>
                <p className="text-gray-400 text-sm mt-2">Free forever. No credit card required.</p>
              </div>

              <form onSubmit={handleSubmit} noValidate className="space-y-4">
                {/* Full Name */}
                <Field id="reg-name" label="Full Name" labelHi="पूरा नाम" icon={User} error={errors.fullName}>
                  <input
                    id="reg-name"
                    type="text"
                    maxLength={255}
                    autoComplete="name"
                    value={form.fullName}
                    onChange={(e) => update('fullName', e.target.value)}
                    placeholder="Rahul Kumar"
                    className={inputClass(true, errors.fullName)}
                    aria-required="true"
                  />
                </Field>

                {/* Email */}
                <Field id="reg-email" label="Email Address" labelHi="ईमेल पता" icon={Mail} error={errors.email}>
                  <input
                    id="reg-email"
                    name="email"
                    type="email"
                    required
                    maxLength={255}
                    autoComplete="email"
                    value={form.email}
                    onChange={(e) => update('email', e.target.value)}
                    placeholder="you@email.com"
                    className={inputClass(true, errors.email)}
                  />
                </Field>

                {/* Password */}
                <Field id="reg-password"
                    maxLength={128} label="Password" labelHi="पासवर्ड" icon={Lock} error={errors.password}>
                  <input
                    id="reg-password"
                    maxLength={128}
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={form.password}
                    onChange={(e) => update('password', e.target.value)}
                    placeholder="Min. 8 characters"
                    className={`${inputClass(true, errors.password)} pr-10`}
                    aria-required="true"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300 transition-colors"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                  {/* Password strength indicator */}
                  {form.password && (
                    <div className="flex gap-1 mt-1.5">
                      {[1, 2, 3, 4].map((i) => (
                        <div
                          key={i}
                          className={`h-1 flex-1 rounded-full transition-all ${
                            form.password.length >= i * 3
                              ? i <= 1 ? 'bg-red-500' : i <= 2 ? 'bg-amber-500' : i <= 3 ? 'bg-yellow-400' : 'bg-green-500'
                              : 'bg-navy-700'
                          }`}
                        />
                      ))}
                      <span className="text-[10px] text-gray-500 ml-1">
                        {form.password.length < 4 ? 'Weak' : form.password.length < 7 ? 'Fair' : form.password.length < 10 ? 'Good' : 'Strong'}
                      </span>
                    </div>
                  )}
                </Field>

                  {/* Preferred Language */}
                  <div>
                    <label htmlFor="reg-lang" className="block text-sm font-medium text-gray-300 mb-1.5">
                      Language
                      <span className="hindi-label text-gray-500">भाषा</span>
                    </label>
                    <div className="relative">
                      <Globe className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 pointer-events-none z-10" />
                      <select
                        id="reg-lang"
                        value={form.preferredLang}
                        onChange={(e) => update('preferredLang', e.target.value)}
                        className="w-full bg-navy-800 border border-navy-600 hover:border-navy-500 rounded-lg pl-9 pr-3 py-2.5 text-sm text-white
                          focus:outline-none focus:ring-2 focus:ring-saffron-400 focus:border-transparent transition-all appearance-none"
                        aria-label="Preferred language"
                      >
                        <option value="en">English</option>
                        <option value="hi">हिंदी</option>
                      </select>
                    </div>
                  </div>

                {submitError && <p role="alert" className="text-sm text-red-400">{submitError}</p>}

                {/* Submit */}
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-saffron-400 hover:bg-saffron-500 disabled:opacity-60 disabled:cursor-not-allowed
                    text-navy-900 font-bold py-3 rounded-lg text-sm transition-all
                    flex items-center justify-center gap-2 active:scale-[0.98]"
                  id="register-submit-btn"
                >
                  {loading ? (
                    <span className="w-4 h-4 border-2 border-navy-700/40 border-t-navy-700 rounded-full animate-spin" />
                  ) : (
                    <><Shield className="w-4 h-4" /> Create Account <ChevronRight className="w-4 h-4" /></>
                  )}
                </button>
              </form>

              {/* Bottom link */}
              <p className="text-center text-sm text-gray-400 mt-5">
                Already have an account?{' '}
                <Link to="/login" className="text-saffron-400 hover:text-saffron-300 font-semibold transition-colors">
                  Login <span className="font-hindi font-normal">/ लॉगिन करें</span>
                </Link>
              </p>

              {/* Disclaimer */}
              <div className="mt-5 flex items-start gap-2 bg-navy-900 border border-navy-700 rounded-lg px-3 py-2.5">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-500 flex-shrink-0 mt-0.5" />
                <p className="text-[11px] text-gray-500 leading-relaxed">
                  This is AI-assisted and for informational purposes only. It does not constitute legal advice.{' '}
                  <span className="font-hindi">यह कानूनी सलाह नहीं है।</span>
                </p>
              </div>
            </div>
        </div>
      </div>

      {/* ── Right: Trust Panel ── */}
      <div className="hidden lg:flex w-[420px] xl:w-[460px] flex-shrink-0">
        <TrustPanel />
      </div>
    </div>
  );
}
