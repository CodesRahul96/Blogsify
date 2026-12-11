import { useState, useContext, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import PasswordChecker from "../components/auth/PasswordChecker";
import AuthLayout from "../components/layout/AuthLayout";
import GoogleAuthButton from "../components/auth/GoogleAuthButton";
import { AuthContext } from "../context/AuthContext";
import { FiUser, FiMail, FiLock, FiEye, FiEyeOff, FiAlertCircle } from "react-icons/fi";
import { toast } from "react-toastify";

function SignUp() {
  const { user, login } = useContext(AuthContext) || {};
  const [formData, setFormData] = useState({
    username: "",
    email: "",
    password: "",
  });
  const [passwordStrength, setPasswordStrength] = useState("");
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    document.title = "Create Account — Blogsify";
    if (user) {
      navigate("/blogs");
    }
  }, [user, navigate]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    if (formError) setFormError("");
  };

  const cleanHandlePreview = formData.username
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, "");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError("");

    if (formData.username.trim().length < 3) {
      const msg = "Username must be at least 3 characters.";
      setFormError(msg);
      return toast.warn(msg);
    }
    if (passwordStrength !== "Strong") {
      const msg = "Password must be strong (include uppercase, lowercase, number, and symbol).";
      setFormError(msg);
      return toast.warn(msg);
    }

    setLoading(true);
    try {
      const res = await axios.post(
        `${import.meta.env.VITE_BASE_URL}/api/auth/register`,
        formData
      );
      const assignedUsername = res.data?.user?.username;
      if (assignedUsername) {
        toast.success(`Account registered as @${assignedUsername}! Please sign in.`);
      } else {
        toast.success("Account created! Please sign in.");
      }
      navigate("/login");
    } catch (err) {
      const msg = err.response?.data?.message || "Registration failed";
      setFormError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout>
      <div>
        <div className="mb-5">
          <h2 className="text-xl sm:text-2xl font-bold font-serif text-zinc-950 dark:text-white tracking-tight">
            Create your account
          </h2>
          <p className="text-zinc-500 dark:text-zinc-400 text-xs mt-1">
            Publish stories, bookmark essays, and join high-signal discussions.
          </p>
        </div>

        <div className="mb-5">
          <GoogleAuthButton
            text="signup_with"
            onLoginSuccess={(token) => {
              if (login) login(token);
              else localStorage.setItem("token", token);
              toast.success("Account created and verified with Google!");
              navigate("/blogs");
            }}
          />
          <div className="relative my-5 flex items-center justify-center">
            <div className="w-full border-t border-zinc-200 dark:border-zinc-800" />
            <span className="absolute bg-white dark:bg-zinc-900 px-3 text-[11px] font-medium uppercase tracking-wider text-zinc-400">
              Or register with email
            </span>
          </div>
        </div>

        {formError && (
          <div className="mb-4 flex items-start gap-2 p-3 rounded-lg bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/20 text-xs text-rose-700 dark:text-rose-300">
            <FiAlertCircle size={15} className="shrink-0 mt-0.5" />
            <span>{formError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="username"
                className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
              >
                Username
              </label>
              {cleanHandlePreview && (
                <span className="text-[11px] font-mono text-zinc-500 dark:text-zinc-400">
                  @{cleanHandlePreview}
                </span>
              )}
            </div>
            <div className="relative group">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-zinc-400 dark:text-zinc-500 group-focus-within:text-zinc-900 dark:group-focus-within:text-zinc-200 transition-colors">
                <FiUser size={15} />
              </span>
              <input
                type="text"
                name="username"
                id="username"
                autoComplete="username"
                value={formData.username}
                onChange={handleChange}
                placeholder="e.g. alex_editor"
                className="w-full h-10 pl-9 pr-3.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg text-xs sm:text-sm text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 dark:placeholder-zinc-600 focus:outline-none focus:border-zinc-400 dark:focus:border-zinc-600 transition-colors font-medium"
                required
                disabled={loading}
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="email"
              className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5"
            >
              Email Address
            </label>
            <div className="relative group">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-zinc-400 dark:text-zinc-500 group-focus-within:text-zinc-900 dark:group-focus-within:text-zinc-200 transition-colors">
                <FiMail size={15} />
              </span>
              <input
                type="email"
                name="email"
                id="email"
                autoComplete="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="name@organization.com"
                className="w-full h-10 pl-9 pr-3.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg text-xs sm:text-sm text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 dark:placeholder-zinc-600 focus:outline-none focus:border-zinc-400 dark:focus:border-zinc-600 transition-colors font-medium"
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
                name="password"
                id="password"
                autoComplete="new-password"
                value={formData.password}
                onChange={handleChange}
                placeholder="Create a strong password"
                className="w-full h-10 pl-9 pr-10 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg text-xs sm:text-sm text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 dark:placeholder-zinc-600 focus:outline-none focus:border-zinc-400 dark:focus:border-zinc-600 transition-colors font-medium"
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

          <PasswordChecker
            password={formData.password}
            setPasswordStrength={setPasswordStrength}
          />

          <div className="pt-1">
            <button
              type="submit"
              className="w-full h-10 bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 rounded-lg font-semibold text-xs sm:text-sm hover:bg-zinc-800 dark:hover:bg-zinc-200 transition-colors disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              disabled={loading || passwordStrength !== "Strong"}
            >
              {loading ? (
                <>
                  <span className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin" />
                  <span>Creating account...</span>
                </>
              ) : (
                <span>Create Account</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </AuthLayout>
  );
}

export default SignUp;
