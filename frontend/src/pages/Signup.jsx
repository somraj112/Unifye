import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  GraduationCap,
  Hash,
  Lock,
  Mail,
  User,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import AuthLayout from '../components/auth/AuthLayout';
import AuthField from '../components/auth/AuthField';
import AuthSelect from '../components/auth/AuthSelect';
import PasswordStrength from '../components/auth/PasswordStrength';
import LegalLink from '../components/LegalLink';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const YEARS = ['1st Year', '2nd Year', '3rd Year', '4th Year', 'Masters', 'PhD'];

const INITIAL_FORM = {
  name: '',
  email: '',
  collegeId: '',
  department: '',
  year: '',
  password: '',
  confirmPassword: '',
};

const Signup = () => {
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { register, cancelSignIn } = useAuth();
  const navigate = useNavigate();
  useEffect(() => cancelSignIn, [cancelSignIn]);

  const validateField = (name, value, values = formData) => {
    switch (name) {
      case 'name':
        if (!value.trim()) return 'Full name is required';
        if (value.trim().length < 2) return 'Please enter your full name';
        return '';
      case 'email':
        if (!value.trim()) return 'Email is required';
        if (!EMAIL_PATTERN.test(value.trim())) return 'Enter a valid email address';
        return '';
      case 'collegeId':
        if (!value.trim()) return 'College ID is required';
        if (value.trim().length < 3) return 'College ID looks too short';
        return '';
      case 'department':
        if (!value.trim()) return 'Department is required';
        return '';
      case 'year':
        if (!value) return 'Select your year';
        return '';
      case 'password':
        if (!value) return 'Password is required';
        if (value.length < 8) return 'Use at least 8 characters';
        return '';
      case 'confirmPassword':
        if (!value) return 'Confirm your password';
        if (value !== values.password) return 'Passwords do not match';
        return '';
      default:
        return '';
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setError('');
    setFormData((prev) => {
      const next = { ...prev, [name]: value };
      // Keep dependent fields in sync once the user edits the password.
      if (name === 'password' && prev.confirmPassword) {
        setFieldErrors((errors) => ({
          ...errors,
          confirmPassword: validateField('confirmPassword', prev.confirmPassword, next),
        }));
      }
      if (fieldErrors[name]) {
        setFieldErrors((errors) => ({ ...errors, [name]: validateField(name, value, next) }));
      }
      return next;
    });
  };

  const handleBlur = (e) => {
    const { name, value } = e.target;
    setFieldErrors((prev) => ({ ...prev, [name]: validateField(name, value) }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;
    setError('');

    const errors = Object.keys(INITIAL_FORM).reduce((acc, name) => {
      const message = validateField(name, formData[name]);
      if (message) acc[name] = message;
      return acc;
    }, {});

    if (!agreed) errors.terms = 'Please accept the terms to continue';
    setFieldErrors(errors);

    if (Object.keys(errors).length > 0) return;

    setLoading(true);
    try {
      const session = await register({
        name: formData.name.trim(),
        email: formData.email.trim(),
        password: formData.password,
        collegeId: formData.collegeId.trim(),
        department: formData.department.trim(),
        year: formData.year,
      });
      if (session) navigate('/feed');
    } catch (err) {
      if (err.response?.data?.msg) {
        setError(err.response.data.msg);
      } else if (err.request) {
        setError('Could not reach the server. Check your connection and try again.');
      } else {
        setError('Failed to create your account. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Join your campus community — it only takes a minute."
      footer={
        <p className="text-center text-[15px] text-gray-500">
          Already have an account?{' '}
          <Link
            to="/login"
            className="inline-flex items-center gap-1 font-semibold text-(--clay) transition-colors hover:text-(--forest)"
          >
            Sign in
            <ArrowRight className="h-4 w-4" />
          </Link>
        </p>
      }
    >
      <form
        onSubmit={handleSubmit}
        noValidate
        className="animate-[authFadeUp_0.5s_ease-out_0.06s_both] space-y-5"
      >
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
          label="Full name"
          name="name"
          type="text"
          icon={User}
          autoComplete="name"
          placeholder="John Doe"
          value={formData.name}
          error={fieldErrors.name}
          onChange={handleChange}
          onBlur={handleBlur}
        />

        <AuthField
          label="Email address"
          name="email"
          type="email"
          icon={Mail}
          autoComplete="email"
          inputMode="email"
          placeholder="you@college.edu"
          value={formData.email}
          error={fieldErrors.email}
          onChange={handleChange}
          onBlur={handleBlur}
        />

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <AuthField
            label="College ID"
            name="collegeId"
            type="text"
            icon={Hash}
            autoComplete="off"
            placeholder="ABC12345"
            value={formData.collegeId}
            error={fieldErrors.collegeId}
            onChange={handleChange}
            onBlur={handleBlur}
          />

          <AuthField
            label="Department"
            name="department"
            type="text"
            icon={GraduationCap}
            autoComplete="organization-title"
            placeholder="Computer Science"
            value={formData.department}
            error={fieldErrors.department}
            onChange={handleChange}
            onBlur={handleBlur}
          />
        </div>

        <AuthSelect
          label="Year"
          name="year"
          icon={Calendar}
          value={formData.year}
          error={fieldErrors.year}
          onChange={handleChange}
          onBlur={handleBlur}
        >
          <option value="">Select your year</option>
          {YEARS.map((year) => (
            <option key={year} value={year}>
              {year}
            </option>
          ))}
        </AuthSelect>

        <div>
          <AuthField
            label="Password"
            name="password"
            type={showPassword ? 'text' : 'password'}
            icon={Lock}
            autoComplete="new-password"
            placeholder="Create a password"
            value={formData.password}
            error={fieldErrors.password}
            showPasswordToggle
            showPassword={showPassword}
            onTogglePassword={() => setShowPassword((prev) => !prev)}
            onChange={handleChange}
            onBlur={handleBlur}
          />
          <PasswordStrength password={formData.password} />
        </div>

        <AuthField
          label="Confirm password"
          name="confirmPassword"
          type={showConfirmPassword ? 'text' : 'password'}
          icon={Lock}
          autoComplete="new-password"
          placeholder="Re-enter your password"
          value={formData.confirmPassword}
          error={fieldErrors.confirmPassword}
          showPasswordToggle
          showPassword={showConfirmPassword}
          onTogglePassword={() => setShowConfirmPassword((prev) => !prev)}
          onChange={handleChange}
          onBlur={handleBlur}
        />

        <div className="rounded-xl border border-(--line) bg-(--sage) p-3.5 text-sm leading-6 text-(--copy)">
          <div className="flex items-start gap-2.5">
            <input
              id="terms"
              name="terms"
              type="checkbox"
              required
              aria-describedby={fieldErrors.terms ? 'signup-policy-links signup-terms-error' : 'signup-policy-links'}
              aria-invalid={fieldErrors.terms ? true : undefined}
              checked={agreed}
              onChange={(e) => {
                setAgreed(e.target.checked);
                if (e.target.checked) {
                  setFieldErrors((prev) => ({ ...prev, terms: '' }));
                }
              }}
              className="mt-1 h-4 w-4 shrink-0 rounded border-gray-300 text-(--clay) focus:ring-2 focus:ring-(--clay)/40"
            />
            <div>
              <label htmlFor="terms" className="cursor-pointer">
                I agree to the terms and acknowledge the privacy policy.
              </label>
              <div id="signup-policy-links" className="mt-1 flex flex-wrap gap-x-4 gap-y-1">
                <LegalLink policy="terms" newTab />
                <LegalLink policy="privacy" newTab />
              </div>
              {fieldErrors.terms && (
                <p id="signup-terms-error" role="alert" className="mt-1.5 text-[13px] font-medium text-red-600">
                  {fieldErrors.terms}
                </p>
              )}
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-(--forest) px-5 py-3.5 text-[15px] font-semibold text-white shadow-lg shadow-(--forest)/10 transition-all duration-200 hover:bg-(--pine) hover:shadow-xl hover:shadow-(--forest)/10 focus:outline-none focus:ring-2 focus:ring-(--clay) focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 disabled:shadow-none"
        >
          {loading ? (
            <>
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
              Creating your account…
            </>
          ) : (
            <>
              Create account
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </button>
      </form>
    </AuthLayout>
  );
};

export default Signup;
