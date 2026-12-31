import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, Info, Lock, Mail, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import AuthLayout from '../components/auth/AuthLayout';
import AuthField from '../components/auth/AuthField';
import LegalLink from '../components/LegalLink';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState('');
  const [notice, setNotice] = useState(false);
  const [loading, setLoading] = useState(false);

  const { login, cancelSignIn } = useAuth();
  const navigate = useNavigate();
  useEffect(() => cancelSignIn, [cancelSignIn]);

  const validateField = (name, value) => {
    if (name === 'email') {
      if (!value.trim()) return 'Email is required';
      if (!EMAIL_PATTERN.test(value.trim())) return 'Enter a valid email address';
      return '';
    }
    if (name === 'password') {
      if (!value) return 'Password is required';
      return '';
    }
    return '';
  };

  const handleBlur = (e) => {
    const { name, value } = e.target;
    setFieldErrors((prev) => ({ ...prev, [name]: validateField(name, value) }));
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setError('');
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: validateField(name, value) }));
    }
    if (name === 'email') setEmail(value);
    if (name === 'password') setPassword(value);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;
    setError('');

    const errors = {
      email: validateField('email', email),
      password: validateField('password', password),
    };
    setFieldErrors(errors);

    if (errors.email || errors.password) return;

    setLoading(true);
    try {
      const session = await login({ email: email.trim(), password }, rememberMe);
      if (session) navigate('/feed');
    } catch (err) {
      if (err.response?.data?.msg) {
        setError(err.response.data.msg);
      } else if (err.request) {
        setError('Could not reach the server. Check your connection and try again.');
      } else {
        setError('Failed to log in. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Log in to pick up where you left off on campus."
      footer={
        <p className="text-center text-[15px] text-gray-500">
          New to Unifye?{' '}
          <Link
            to="/signup"
            className="inline-flex items-center gap-1 font-semibold text-(--clay) transition-colors hover:text-(--forest)"
          >
            Create an account
            <ArrowRight className="h-4 w-4" />
          </Link>
        </p>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="animate-[authFadeUp_0.5s_ease-out_0.06s_both] space-y-5">
        {error && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-xl border border-red-100 bg-red-50 p-3.5"
          >
            <AlertCircle className="mt-0.5 h-[18px] w-[18px] shrink-0 text-red-500" />
            <p className="text-sm font-medium text-red-700">{error}</p>
          </div>
        )}

        <AuthField
          label="Email address"
          name="email"
          type="email"
          icon={Mail}
          autoComplete="email"
          inputMode="email"
          placeholder="you@college.edu"
          value={email}
          error={fieldErrors.email}
          onChange={handleChange}
          onBlur={handleBlur}
        />

        <AuthField
          label="Password"
          name="password"
          type={showPassword ? 'text' : 'password'}
          icon={Lock}
          autoComplete="current-password"
          placeholder="Enter your password"
          value={password}
          error={fieldErrors.password}
          showPasswordToggle
          showPassword={showPassword}
          onTogglePassword={() => setShowPassword((prev) => !prev)}
          onChange={handleChange}
          onBlur={handleBlur}
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <label
            htmlFor="remember-me"
            className="flex cursor-pointer select-none items-center gap-2.5 text-sm font-medium text-gray-600"
          >
            <input
              id="remember-me"
              name="remember-me"
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="h-4 w-4 rounded border-gray-300 text-(--clay) focus:ring-2 focus:ring-(--clay)/40"
            />
            Remember me
          </label>

          <button
            type="button"
            onClick={() => setNotice((prev) => !prev)}
            className="text-sm font-semibold text-(--clay) transition-colors hover:text-(--forest)"
          >
            Forgot password?
          </button>
        </div>

        {notice && (
          <div className="flex items-start gap-3 rounded-xl border border-(--line) bg-(--sage) p-3.5">
            <Info className="mt-0.5 h-[18px] w-[18px] shrink-0 text-(--pine)" />
            <p className="text-sm text-(--forest)">
              Password reset isn’t available yet. Please contact your campus administrator to
              reset your password.
            </p>
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-(--forest) px-5 py-3.5 text-[15px] font-semibold text-white shadow-lg shadow-(--forest)/10 transition-all duration-200 hover:bg-(--pine) hover:shadow-xl hover:shadow-(--forest)/10 focus:outline-none focus:ring-2 focus:ring-(--clay) focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 disabled:shadow-none"
        >
          {loading ? (
            <>
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
              Signing you in…
            </>
          ) : (
            <>
              Sign in
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </button>

        <nav aria-label="Legal" className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 rounded-xl border border-(--line) bg-(--sage) px-3.5 py-3 text-sm">
          <ShieldCheck aria-hidden="true" className="h-4 w-4 shrink-0 text-(--pine)" />
          <LegalLink policy="terms" newTab />
          <LegalLink policy="privacy" newTab />
        </nav>
      </form>
    </AuthLayout>
  );
};

export default Login;
