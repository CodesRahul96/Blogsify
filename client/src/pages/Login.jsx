import { useContext, useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";
import AuthLayout from "../components/layout/AuthLayout";
import GoogleAuthButton from "../components/auth/GoogleAuthButton";
import {
  FiUser,
  FiLock,
  FiEye,
  FiEyeOff,
  FiShield,
  FiArrowLeft,
  FiCheck,
  FiAlertCircle,
} from "react-icons/fi";
import { toast } from "react-toastify";

function Login() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState("");
  const navigate = useNavigate();
  const { user, login } = useContext(AuthContext);
  const [showPassword, setShowPassword] = useState(false);

  // 2FA Flow State
  const [is2FAStep, setIs2FAStep] = useState(false);
  const [twoFAUserId, setTwoFAUserId] = useState(null);
  const [twoFAMaskedEmail, setTwoFAMaskedEmail] = useState("");
  const [verificationCode, setVerificationCode] = useState("");

  useEffect(() => {
    document.title = "Sign In — Blogsify";
    if (user) {
      navigate("/blogs");
    }
  }, [user, navigate]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setFormError("");
    setLoading(true);

    try {
      const res = await axios.post(
        `${import.meta.env.VITE_BASE_URL}/api/auth/login`,
        { username: username.trim(), password }
      );

      if (res.data.requires2FA) {
        setTwoFAUserId(res.data.userId);
        setTwoFAMaskedEmail(res.data.email || "your registered email");
        setIs2FAStep(true);
        toast.info("Enter the 6-digit code from your Authenticator app.");
        return;
      }

      login(res.data.token);
      toast.success("Welcome back!");
      navigate("/blogs");
    } catch (err) {
      const msg = err.response?.data?.message || "Invalid credentials";
      setFormError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleVerify2FA = async (e) => {
    e.preventDefault();
    setFormError("");
    const clean = verificationCode.trim().replace(/[\s-]/g, "");
    if (!clean || (clean.length !== 6 && clean.length !== 8)) {
      const msg = "Enter a 6-digit authenticator code or 8-character recovery key.";
      setFormError(msg);
      return toast.warn(msg);
    }

    setLoading(true);
    try {
      const res = await axios.post(
        `${import.meta.env.VITE_BASE_URL}/api/auth/verify-2fa`,
        {
          userId: twoFAUserId,
          code: clean,
        }
      );

      login(res.data.token);
      toast.success("Two-factor authentication verified!");
      navigate("/blogs");
    } catch (err) {
      const msg = err.response?.data?.message || "Invalid or expired verification code.";
      setFormError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout hideTabs={is2FAStep}>
      {is2FAStep ? (
        <div className="space-y-5">
          <div className="text-center">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 mb-3">
              <FiShield size={12} /> Two-Step Verification
            </div>
            <h2 className="text-2xl font-bold font-serif text-zinc-950 dark:text-white tracking-tight">
              Verify Identity
            </h2>
            <p className="text-zinc-500 dark:text-zinc-400 text-xs mt-1.5 leading-relaxed">
              Enter the 6-digit code from your authenticator app for{" "}
              <span className="font-medium text-zinc-800 dark:text-zinc-200">
                {twoFAMaskedEmail}
              </span>
              .
            </p>
          </div>

          {formError && (
            <div className="flex items-start gap-2 p-3 rounded-lg bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/20 text-xs text-rose-700 dark:text-rose-300">
              <FiAlertCircle size={15} className="shrink-0 mt-0.5" />
              <span>{formError}</span>
            </div>
          )}

          <form onSubmit={handleVerify2FA} className="space-y-4">
            <div>
              <label
                htmlFor="verificationCode"
                className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5 text-center"
              >
                Authenticator Code or Recovery Key
              </label>
              <input
                type="text"
                id="verificationCode"
                maxLength={8}
                value={verificationCode}
                onChange={(e) => {
                  setVerificationCode(e.target.value.toUpperCase());
                  if (formError) setFormError("");
                }}
                className="w-full text-center tracking-[0.25em] text-lg font-mono py-2.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg text-zinc-900 dark:text-zinc-100 placeholder-zinc-300 dark:placeholder-zinc-700 focus:outline-none focus:border-emerald-500 dark:focus:border-emerald-400 transition-colors font-bold uppercase"
                placeholder="••••••"
                autoFocus
                required
                disabled={loading}
              />
              <p className="text-[11px] text-zinc-400 text-center mt-2">
                6-digit TOTP code or 8-character backup recovery key
              </p>
            </div>

            <div className="space-y-2 pt-1">
              <button
                type="submit"
                className="w-full h-10 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-semibold text-xs sm:text-sm transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                disabled={loading}
              >
                {loading ? (
                  <>
                    <span className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                    <span>Verifying...</span>
                  </>
                ) : (
                  <>
                    <FiCheck size={15} />
                    <span>Confirm & Sign In</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setIs2FAStep(false);
                  setVerificationCode("");
                  setFormError("");
                }}
                className="w-full h-10 rounded-lg border border-zinc-200 dark:border-zinc-800 text-xs font-semibold text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors flex items-center justify-center gap-2"
              >
                <FiArrowLeft size={14} /> Back to Sign In
              </button>
            </div>
          </form>
        </div>
      ) : (
        <div>
          <div className="mb-5">
            <h2 className="text-xl sm:text-2xl font-bold font-serif text-zinc-950 dark:text-white tracking-tight">
              Welcome back
            </h2>
            <p className="text-zinc-500 dark:text-zinc-400 text-xs mt-1">
              Sign in to access your writer desk, bookmarks, and dispatches.
            </p>
          </div>

          <div className="mb-5">
            <GoogleAuthButton
              text="signin_with"
              onLoginSuccess={(token) => {
                login(token);
                toast.success("Signed in with Google!");
                navigate("/blogs");
              }}
            />
            <div className="relative my-5 flex items-center justify-center">
              <div className="w-full border-t border-zinc-200 dark:border-zinc-800" />
              <span className="absolute bg-white dark:bg-zinc-900 px-3 text-[11px] font-medium uppercase tracking-wider text-zinc-400">
                Or continue with email
              </span>
            </div>
          </div>

          {formError && (
            <div className="mb-4 flex items-start gap-2 p-3 rounded-lg bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/20 text-xs text-rose-700 dark:text-rose-300">
              <FiAlertCircle size={15} className="shrink-0 mt-0.5" />
              <span>{formError}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label
                htmlFor="username"
                className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5"
              >
                Username or Email
              </label>
              <div className="relative group">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-zinc-400 dark:text-zinc-500 group-focus-within:text-zinc-900 dark:group-focus-within:text-zinc-200 transition-colors">
                  <FiUser size={15} />
                </span>
                <input
                  type="text"
                  id="username"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => {
                    setUsername(e.target.value);
                    if (formError) setFormError("");
                  }}
                  className="w-full h-10 pl-9 pr-3.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg text-xs sm:text-sm text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 dark:placeholder-zinc-600 focus:outline-none focus:border-zinc-400 dark:focus:border-zinc-600 transition-colors font-medium"
                  placeholder="name@organization.com or username"
                  required
                  disabled={loading}
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="password"
                className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5"
              >
                Password
              </label>
              <div className="relative group">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-zinc-400 dark:text-zinc-500 group-focus-within:text-zinc-900 dark:group-focus-within:text-zinc-200 transition-colors">
                  <FiLock size={15} />
                </span>
                <input
                  type={showPassword ? "text" : "password"}
                  id="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (formError) setFormError("");
                  }}
                  className="w-full h-10 pl-9 pr-10 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg text-xs sm:text-sm text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 dark:placeholder-zinc-600 focus:outline-none focus:border-zinc-400 dark:focus:border-zinc-600 transition-colors font-medium"
                  placeholder="Enter your password"
                  required
                  disabled={loading}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 transition-colors"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <FiEyeOff size={15} /> : <FiEye size={15} />}
                </button>
              </div>
            </div>

            <div className="pt-1">
              <button
                type="submit"
                className="w-full h-10 bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 rounded-lg font-semibold text-xs sm:text-sm hover:bg-zinc-800 dark:hover:bg-zinc-200 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                disabled={loading}
              >
                {loading ? (
                  <>
                    <span className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin" />
                    <span>Signing in...</span>
                  </>
                ) : (
                  <span>Sign In to Blogsify</span>
                )}
              </button>
            </div>
          </form>
        </div>
      )}
    </AuthLayout>
  );
}

export default Login;
