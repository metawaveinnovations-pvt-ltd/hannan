import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Eye,
  EyeOff,
  GraduationCap,
  KeyRound,
  Lock,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { IdhBrandMark } from '../../components/IdhBrandMark';
import { usePortalAuth } from '../../context/PortalAuthContext';
import { usePageMeta } from '../../hooks/usePageMeta';
import type { PortalRole } from '../../types/portal';

const ROLE_OPTIONS: Array<{
  role: PortalRole;
  label: string;
  shortLabel: string;
  description: string;
  placeholderIdentifier: string;
  icon: typeof GraduationCap;
}> = [
  {
    role: 'student',
    label: 'Student Login',
    shortLabel: 'Student Portal',
    description:
      'Access your PKT class timetable, live class links, attendance, published results, assignments, and study materials.',
    placeholderIdentifier: 'Username or student email',
    icon: GraduationCap,
  },
  {
    role: 'teacher',
    label: 'Teacher / Faculty Login',
    shortLabel: 'Faculty Portal',
    description:
      'Manage your teaching schedule, mark student attendance, publish assignments, grade marks, and upload course materials.',
    placeholderIdentifier: 'Faculty username or @idh.edu.pk email',
    icon: BookOpen,
  },
  {
    role: 'admin',
    label: 'Admin Login',
    shortLabel: 'Admin Control Center',
    description:
      'Full academy administration over students, faculty, courses, schedules, permissions, results publishing, and reports.',
    placeholderIdentifier: 'Admin username or email',
    icon: ShieldCheck,
  },
];

export function PortalLoginPage() {
  usePageMeta({
    title: 'Academy Management Portal — Innovative Design Hub (IDH)',
    description:
      'Role-separated login for IDH Students, Faculty, and Administration to access PKT schedules, attendance, assignments, results, and course materials.',
  });

  const { user, adminClaimRequired, loadingBootstrap, login, claimAdmin, logout } =
    usePortalAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const initialRoleParam = searchParams.get('role');
  const initialRole: PortalRole =
    initialRoleParam === 'teacher' || initialRoleParam === 'admin'
      ? initialRoleParam
      : 'student';

  const [selectedRole, setSelectedRole] = useState<PortalRole>(initialRole);
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Forgot password state
  const [forgotMode, setForgotMode] = useState(false);
  const [forgotIdentifier, setForgotIdentifier] = useState('');
  const [forgotStatus, setForgotStatus] = useState('');

  // First-run Admin Claim form state
  const [claimName, setClaimName] = useState('');
  const [claimUsername, setClaimUsername] = useState('');
  const [claimEmail, setClaimEmail] = useState('');
  const [claimPassword, setClaimPassword] = useState('');
  const [claimConfirm, setClaimConfirm] = useState('');
  const [showClaimPw, setShowClaimPw] = useState(false);

  const activeConfig =
    ROLE_OPTIONS.find((r) => r.role === selectedRole) ?? ROLE_OPTIONS[0];
  const ActiveIcon = activeConfig.icon;

  const showAdminClaimForm =
    selectedRole === 'admin' && !loadingBootstrap && adminClaimRequired;

  async function handleLoginSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);
    try {
      const loggedUser = await login({
        identifier: identifier.trim(),
        password,
        role: selectedRole,
        rememberMe,
      });
      navigate(`/portal/${loggedUser.role}`, { replace: true });
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to sign in right now.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleClaimSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg('');
    if (claimPassword !== claimConfirm) {
      setErrorMsg('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    try {
      const adminUser = await claimAdmin({
        fullName: claimName,
        username: claimUsername,
        email: claimEmail,
        password: claimPassword,
      });
      navigate(`/portal/${adminUser.role}`, { replace: true });
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Failed to configure admin account.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleForgotSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg('');
    setForgotStatus('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/portal/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: forgotIdentifier.trim(),
          role: selectedRole,
        }),
      });
      const data = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        throw new Error(data.error || 'Could not submit reset request.');
      }
      setForgotStatus(
        data.message ||
          'Reset request logged. Please contact the IDH Administrator for password reset.'
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to submit reset request.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F5F5F3] flex flex-col">
      {/* Top Portal Access Header */}
      <header className="bg-[#080808] text-white border-b border-white/10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-3 min-w-0">
            <IdhBrandMark variant="light" className="h-9 w-9 shrink-0" />
            <div className="min-w-0">
              <p className="font-display text-sm sm:text-base font-bold tracking-tight text-white truncate">
                Innovative Design Hub
              </p>
              <p className="text-[11px] font-medium text-[#B8B8B5] truncate">
                Academy Management Portal
              </p>
            </div>
          </Link>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/5 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/15 transition-colors shrink-0"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Website</span>
          </Link>
        </div>
      </header>

      {/* Main Centered Auth Workspace */}
      <main className="flex-1 flex items-center justify-center px-4 py-8 sm:py-12">
        <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 rounded-2xl overflow-hidden bg-white border border-[#B8B8B5]/60 shadow-[0_20px_60px_rgba(7,27,54,0.12)]">
          {/* Left Navy Brand & Role Context Panel */}
          <div className="lg:col-span-5 bg-[#080808] text-white p-6 sm:p-8 flex flex-col justify-between gap-8 relative overflow-hidden">
            <div className="space-y-6 relative z-10">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-md bg-[#414340]/40 border border-[#B8B8B5]/40 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-[#B8B8B5]">
                  <Lock className="h-3 w-3" />
                  <span>Role-Separated Access</span>
                </span>
                <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight mt-4 text-white">
                  IDH Academy Portal
                </h1>
                <p className="text-sm text-[#B8B8B5] mt-2 leading-relaxed">
                  Select your assigned portal role to view schedules in Pakistan
                  Standard Time (PKT), academic records, and course resources.
                </p>
              </div>

              <div className="space-y-2.5">
                {ROLE_OPTIONS.map((option) => {
                  const Icon = option.icon;
                  const active = option.role === selectedRole;
                  return (
                    <button
                      key={option.role}
                      type="button"
                      onClick={() => {
                        setSelectedRole(option.role);
                        setErrorMsg('');
                        setForgotMode(false);
                        setForgotStatus('');
                      }}
                      className={`w-full text-left rounded-xl p-3.5 border transition-all flex items-start gap-3 ${
                        active
                          ? 'bg-[#414340] border-[#B8B8B5]/60 text-white shadow-md'
                          : 'bg-[#080808]/70 border-white/10 text-[#B8B8B5] hover:bg-white/[0.08] hover:text-white'
                      }`}
                    >
                      <div
                        className={`h-9 w-9 rounded-lg flex items-center justify-center shrink-0 ${
                          active ? 'bg-white/20 text-white' : 'bg-white/10 text-[#B8B8B5]'
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="font-display text-sm font-bold">
                          {option.label}
                        </p>
                        <p
                          className={`text-xs mt-0.5 leading-snug ${
                            active ? 'text-[#F5F5F3]' : 'text-[#B8B8B5]'
                          }`}
                        >
                          {option.shortLabel}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="rounded-xl bg-[#080808] border border-white/10 p-4 text-xs text-[#B8B8B5] space-y-1">
              <p className="font-semibold text-[#B8B8B5]">
                Academic Timezone & Security
              </p>
              <p>
                All timetables operate in PKT (UTC+5). Accounts are strictly
                scoped by role on the server.
              </p>
            </div>
          </div>

          {/* Right Form Panel */}
          <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-center bg-white">
            {/* Active Session Notice */}
            {user && (
              <div className="mb-6 rounded-xl bg-[#F5F5F3] border border-[#414340]/30 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <UserCheck className="h-5 w-5 text-[#414340] shrink-0 mt-0.5" />
                  <div className="text-xs sm:text-sm">
                    <p className="font-bold text-[#080808]">
                      Signed in as {user.fullName} ({user.role.toUpperCase()})
                    </p>
                    <p className="text-[#414340]">
                      Continue directly to your dashboard or log out to switch
                      accounts.
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => navigate(`/portal/${user.role}`)}
                    className="rounded-lg bg-[#080808] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#414340]"
                  >
                    Open Dashboard
                  </button>
                  <button
                    type="button"
                    onClick={() => void logout()}
                    className="rounded-lg border border-[#B8B8B5] bg-white px-3 py-1.5 text-xs font-semibold text-[#080808] hover:bg-slate-50"
                  >
                    Logout
                  </button>
                </div>
              </div>
            )}

            {/* Header */}
            <div className="flex items-center gap-3 mb-6">
              <div className="h-11 w-11 rounded-xl bg-[#F5F5F3] border border-[#B8B8B5]/60 flex items-center justify-center text-[#414340]">
                <ActiveIcon className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-display text-xl font-bold text-[#080808]">
                  {showAdminClaimForm
                    ? 'Activate Primary Administrator Account'
                    : forgotMode
                      ? `Reset ${activeConfig.shortLabel} Password`
                      : activeConfig.label}
                </h2>
                <p className="text-xs sm:text-sm text-[#414340] mt-0.5">
                  {showAdminClaimForm
                    ? 'First-time setup: create the IDH Administrator login credentials to unlock the portal.'
                    : activeConfig.description}
                </p>
              </div>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="mb-5 rounded-xl bg-red-50 border border-red-200 p-3.5 flex items-start gap-2.5 text-xs sm:text-sm text-red-800"
              >
                <AlertCircle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            {forgotStatus && (
              <div className="mb-5 rounded-xl bg-emerald-50 border border-emerald-200 p-3.5 flex items-start gap-2.5 text-xs sm:text-sm text-emerald-800">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>{forgotStatus}</span>
              </div>
            )}

            {showAdminClaimForm ? (
              <form onSubmit={handleClaimSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#080808] mb-1.5">
                      Administrator Full Name
                    </label>
                    <input
                      type="text"
                      required
                      value={claimName}
                      onChange={(e) => setClaimName(e.target.value)}
                      placeholder="e.g. Muhammad Ahmed"
                      className="w-full rounded-lg border border-[#B8B8B5] bg-[#F5F5F3] px-3.5 py-2.5 text-sm text-[#080808] focus:border-[#080808] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#080808] mb-1.5">
                      Admin Username
                    </label>
                    <input
                      type="text"
                      required
                      value={claimUsername}
                      onChange={(e) => setClaimUsername(e.target.value)}
                      placeholder="e.g. idh.admin"
                      className="w-full rounded-lg border border-[#B8B8B5] bg-[#F5F5F3] px-3.5 py-2.5 text-sm text-[#080808] focus:border-[#080808] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#080808] mb-1.5">
                    Admin Email Address
                  </label>
                  <input
                    type="email"
                    required
                    value={claimEmail}
                    onChange={(e) => setClaimEmail(e.target.value)}
                    placeholder="e.g. admin@idh.edu.pk"
                    className="w-full rounded-lg border border-[#B8B8B5] bg-[#F5F5F3] px-3.5 py-2.5 text-sm text-[#080808] focus:border-[#080808] focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#080808] mb-1.5">
                      Create Password (min 8 chars)
                    </label>
                    <div className="relative">
                      <input
                        type={showClaimPw ? 'text' : 'password'}
                        required
                        minLength={8}
                        value={claimPassword}
                        onChange={(e) => setClaimPassword(e.target.value)}
                        placeholder="Strong password"
                        className="w-full rounded-lg border border-[#B8B8B5] bg-[#F5F5F3] pl-3.5 pr-10 py-2.5 text-sm text-[#080808] focus:border-[#080808] focus:bg-white focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowClaimPw((v) => !v)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#414340] hover:text-[#080808]"
                        aria-label="Toggle password visibility"
                      >
                        {showClaimPw ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#080808] mb-1.5">
                      Confirm Password
                    </label>
                    <input
                      type={showClaimPw ? 'text' : 'password'}
                      required
                      minLength={8}
                      value={claimConfirm}
                      onChange={(e) => setClaimConfirm(e.target.value)}
                      placeholder="Re-enter password"
                      className="w-full rounded-lg border border-[#B8B8B5] bg-[#F5F5F3] px-3.5 py-2.5 text-sm text-[#080808] focus:border-[#080808] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#080808] px-5 py-3 text-sm font-semibold text-white hover:bg-[#414340] disabled:opacity-60 transition-colors"
                >
                  <ShieldCheck className="h-4 w-4" />
                  <span>
                    {submitting
                      ? 'Activating Admin Account...'
                      : 'Create Admin Account & Enter Portal'}
                  </span>
                </button>
              </form>
            ) : forgotMode ? (
              <form onSubmit={handleForgotSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[#080808] mb-1.5">
                    Registered Username or Email ({activeConfig.shortLabel})
                  </label>
                  <input
                    type="text"
                    required
                    value={forgotIdentifier}
                    onChange={(e) => setForgotIdentifier(e.target.value)}
                    placeholder={activeConfig.placeholderIdentifier}
                    className="w-full rounded-lg border border-[#B8B8B5] bg-[#F5F5F3] px-3.5 py-2.5 text-sm text-[#080808] focus:border-[#080808] focus:bg-white focus:outline-none"
                  />
                </div>
                <p className="text-xs text-[#414340]">
                  Submitting this form sends a password reset request directly to
                  the IDH Administrator queue for verification.
                </p>
                <div className="flex flex-col sm:flex-row gap-3">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex-1 inline-flex items-center justify-center gap-2 rounded-lg bg-[#080808] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#414340] disabled:opacity-60"
                  >
                    <KeyRound className="h-4 w-4" />
                    <span>{submitting ? 'Submitting...' : 'Request Password Reset'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setForgotMode(false);
                      setErrorMsg('');
                      setForgotStatus('');
                    }}
                    className="rounded-lg border border-[#B8B8B5] px-4 py-2.5 text-sm font-semibold text-[#080808] hover:bg-slate-50"
                  >
                    Back to Login
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleLoginSubmit} className="space-y-4">
                <div>
                  <label
                    htmlFor="portal-identifier"
                    className="block text-xs font-semibold text-[#080808] mb-1.5"
                  >
                    Username or Registered Email
                  </label>
                  <input
                    id="portal-identifier"
                    type="text"
                    required
                    autoComplete="username"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder={activeConfig.placeholderIdentifier}
                    className="w-full rounded-lg border border-[#B8B8B5] bg-[#F5F5F3] px-3.5 py-2.5 text-sm text-[#080808] focus:border-[#080808] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="portal-password"
                    className="block text-xs font-semibold text-[#080808] mb-1.5"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="portal-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your portal password"
                      className="w-full rounded-lg border border-[#B8B8B5] bg-[#F5F5F3] pl-3.5 pr-10 py-2.5 text-sm text-[#080808] focus:border-[#080808] focus:bg-white focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#414340] hover:text-[#080808]"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 text-xs">
                  <label className="inline-flex items-center gap-2 cursor-pointer text-[#080808] font-medium">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="h-4 w-4 rounded border-[#B8B8B5] text-[#414340] focus:ring-[#080808]"
                    />
                    <span>Remember me (7-day session)</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setForgotMode(true);
                      setForgotIdentifier(identifier);
                      setErrorMsg('');
                    }}
                    className="font-semibold text-[#414340] hover:text-[#080808]"
                  >
                    Forgot password?
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#080808] px-5 py-3 text-sm font-semibold text-white hover:bg-[#414340] disabled:opacity-60 transition-colors"
                >
                  <span>
                    {submitting
                      ? 'Authenticating...'
                      : `Sign In to ${activeConfig.shortLabel}`}
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>
            )}
          </div>
        </div>
      </main>

      <footer className="border-t border-[#B8B8B5]/60 bg-white px-4 py-4 text-center text-xs text-[#414340]">
        © 2026 Innovative Design Hub. All Rights Reserved.
      </footer>
    </div>
  );
}
