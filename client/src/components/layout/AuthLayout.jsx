import { motion } from "framer-motion";
import { Link, useLocation } from "react-router-dom";
import Logo from "../../assets/lettering.png";
import { FiCheckCircle, FiShield, FiFeather, FiTrendingUp } from "react-icons/fi";

function AuthLayout({ children, hideTabs = false }) {
  const location = useLocation();
  const isRegister = location.pathname === "/register" || location.pathname === "/signup";

  return (
    <div className="min-h-[calc(100vh-80px)] bg-zinc-50 dark:bg-[#09090b] text-zinc-900 dark:text-zinc-100 flex items-center justify-center py-8 sm:py-12 px-4 sm:px-6 lg:px-8 transition-colors duration-200 overflow-x-clip">
      <div className="w-full max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        {/* Left Editorial Mission Column (Desktop) */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="hidden lg:flex lg:col-span-6 flex-col justify-center space-y-6 min-w-0"
        >
          <div className="space-y-3">
            <Link to="/" className="inline-flex items-center gap-3">
              <img
                src={Logo}
                alt="Blogsify"
                className="h-7 object-contain filter contrast-125 dark:brightness-100 invert dark:invert-0"
              />
              <span className="pl-3 border-l border-zinc-300 dark:border-zinc-700 text-xs font-serif tracking-wide text-zinc-500 dark:text-zinc-400">
                The Journal of Modern Ideas
              </span>
            </Link>
            <h1 className="text-4xl font-serif font-bold text-zinc-950 dark:text-white tracking-tight leading-tight">
              Where curious minds share perspectives.
            </h1>
            <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed max-w-lg">
              Join an independent publication community of developers, designers, security analysts, and storytellers producing insightful commentary.
            </p>
          </div>

          <div className="space-y-2.5 pt-1">
            {[
              {
                icon: FiFeather,
                title: "Distraction-Free Editorial Desk",
                desc: "Full Markdown composition, live split preview, video embeds, and curated tagging.",
              },
              {
                icon: FiShield,
                title: "Verified Reader Community",
                desc: "High-signal discourse with 2FA protection and zero algorithm noise.",
              },
              {
                icon: FiTrendingUp,
                title: "Front Page Editorial Shelves",
                desc: "Dispatches published directly to thousands of curious readers.",
              },
            ].map((item, idx) => (
              <div
                key={idx}
                className="flex items-start gap-3.5 p-3.5 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700 transition-colors"
              >
                <div className="w-8 h-8 rounded-lg bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200 flex items-center justify-center shrink-0 mt-0.5">
                  <item.icon size={15} />
                </div>
                <div className="min-w-0">
                  <h2 className="text-xs font-semibold text-zinc-950 dark:text-white">
                    {item.title}
                  </h2>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed mt-0.5">
                    {item.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <div className="pt-1 flex flex-wrap items-center gap-3 text-xs text-zinc-500 dark:text-zinc-400">
            <span className="flex items-center gap-1.5">
              <FiCheckCircle className="text-emerald-500" size={13} /> Free reader account
            </span>
            <span>•</span>
            <span className="flex items-center gap-1.5">
              <FiCheckCircle className="text-emerald-500" size={13} /> Instant publication
            </span>
            <span>•</span>
            <span className="flex items-center gap-1.5">
              <FiCheckCircle className="text-emerald-500" size={13} /> Dark & light themes
            </span>
          </div>
        </motion.div>

        {/* Right Form Column (Mobile & Desktop) */}
        <div className="lg:col-span-6 flex flex-col items-center justify-center w-full min-w-0">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
            className="w-full max-w-md p-5 sm:p-7 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm transition-colors duration-200"
          >
            {/* Interactive Auth Mode Switcher */}
            {!hideTabs && (
              <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 mb-6">
                <Link
                  to="/login"
                  className={`py-2 text-center rounded-md text-xs font-semibold transition-colors ${
                    !isRegister
                      ? "bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-2xs"
                      : "text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200"
                  }`}
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className={`py-2 text-center rounded-md text-xs font-semibold transition-colors ${
                    isRegister
                      ? "bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-2xs"
                      : "text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200"
                  }`}
                >
                  Create Account
                </Link>
              </div>
            )}

            {children}
          </motion.div>
        </div>
      </div>
    </div>
  );
}

export default AuthLayout;
