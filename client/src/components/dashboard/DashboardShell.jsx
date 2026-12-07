import { Link } from "react-router-dom";
import { FiExternalLink, FiHome } from "react-icons/fi";

/**
 * Shared developer-grade workspace shell for UserDashboard and AdminDashboard.
 * Desktop: Fixed-width left sidebar + scrollable main workspace.
 * Mobile/Tablet: Compact top tab bar.
 */
export default function DashboardShell({
  title,
  subtitle,
  badge,
  navItems = [],
  activeTab,
  onTabChange,
  headerActions,
  sidebarFooter,
  children,
}) {
  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-[#09090b] text-zinc-900 dark:text-zinc-100 transition-colors">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {/* Mobile & Tablet Horizontal Tab Bar */}
        <div className="lg:hidden mb-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              {badge && (
                <span className="inline-block px-2 py-0.5 rounded-md text-[10px] font-semibold uppercase tracking-wider bg-zinc-200/80 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 mb-1.5">
                  {badge}
                </span>
              )}
              <h1 className="text-xl sm:text-2xl font-bold font-serif text-zinc-950 dark:text-white tracking-tight">
                {title}
              </h1>
              {subtitle && (
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">{subtitle}</p>
              )}
            </div>
            {headerActions && <div className="flex items-center gap-2">{headerActions}</div>}
          </div>

          <nav
            className="flex items-center gap-1 overflow-x-auto pb-1 scrollbar-none border-b border-zinc-200 dark:border-zinc-800"
            aria-label="Dashboard navigation"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onTabChange(item.id)}
                  className={`flex items-center gap-2 whitespace-nowrap px-3.5 py-2 text-xs font-semibold border-b-2 transition-colors ${
                    isActive
                      ? "border-zinc-950 dark:border-white text-zinc-950 dark:text-white"
                      : "border-transparent text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200"
                  }`}
                >
                  {Icon && <Icon size={14} />}
                  <span>{item.label}</span>
                  {typeof item.count === "number" && (
                    <span className="px-1.5 py-0.5 rounded-md text-[10px] font-mono bg-zinc-200/70 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300">
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Desktop 2-Column Workspace Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-[240px_minmax(0,1fr)] gap-8 items-start">
          {/* Left Sidebar (Desktop) */}
          <aside className="hidden lg:flex flex-col sticky top-28 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-3 shadow-xs">
            {badge && (
              <div className="px-2.5 pt-1 pb-2.5 mb-2 border-b border-zinc-100 dark:border-zinc-800">
                <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  {badge}
                </span>
              </div>
            )}

            <nav className="space-y-1" aria-label="Workspace navigation">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onTabChange(item.id)}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold transition-colors ${
                      isActive
                        ? "bg-zinc-950 dark:bg-white text-white dark:text-zinc-950"
                        : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800/70"
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      {Icon && <Icon size={15} />}
                      <span>{item.label}</span>
                    </span>
                    {typeof item.count === "number" && (
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-mono ${
                          isActive
                            ? "bg-white/20 dark:bg-zinc-900/15 text-white dark:text-zinc-950"
                            : "bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400"
                        }`}
                      >
                        {item.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            <div className="my-3 border-t border-zinc-100 dark:border-zinc-800" />

            <div className="space-y-1">
              <Link
                to="/blogs"
                className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800/70 transition-colors"
              >
                <span className="flex items-center gap-2.5">
                  <FiHome size={14} />
                  <span>Live Publication</span>
                </span>
                <FiExternalLink size={12} className="opacity-60" />
              </Link>
              {sidebarFooter}
            </div>
          </aside>

          {/* Main Workspace Content */}
          <div className="min-w-0 space-y-6">
            {/* Desktop Top Workspace Header */}
            <div className="hidden lg:flex items-center justify-between gap-4 pb-5 border-b border-zinc-200 dark:border-zinc-800">
              <div>
                <h1 className="text-2xl font-bold font-serif text-zinc-950 dark:text-white tracking-tight">
                  {title}
                </h1>
                {subtitle && (
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">{subtitle}</p>
                )}
              </div>
              {headerActions && <div className="flex items-center gap-2.5">{headerActions}</div>}
            </div>

            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
