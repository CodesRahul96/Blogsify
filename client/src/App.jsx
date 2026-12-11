import { Routes, Route, Navigate } from "react-router-dom";
import { Suspense, lazy, useContext } from "react";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

import Navbar from "./components/layout/Navbar";
import Footer from "./components/layout/Footer";
import Loader from "./components/layout/Loader";
import { DashboardSkeleton, PageSuspenseSkeleton } from "./components/ui/Skeleton";
import ScrollToTop from "./components/layout/ScrollToTop";
import { AuthContext } from "./context/AuthContext";
import { useTheme } from "./context/ThemeContext";

import Home from "./pages/Home";

// Retry dynamic imports once on chunk load mismatch after a fresh deploy
const lazyWithRetry = (importer) =>
  lazy(async () => {
    const key = "blogsify_chunk_retried";
    try {
      const mod = await importer();
      sessionStorage.removeItem(key);
      return mod;
    } catch (err) {
      const hasRetried = sessionStorage.getItem(key);
      if (!hasRetried) {
        sessionStorage.setItem(key, "1");
        window.location.reload();
        return new Promise(() => {});
      }
      throw err;
    }
  });

// Lazy load secondary pages for code splitting
const Blogs = lazyWithRetry(() => import("./pages/Blogs"));
const BlogDetails = lazyWithRetry(() => import("./pages/BlogDetails"));
const Login = lazyWithRetry(() => import("./pages/Login"));
const SignUp = lazyWithRetry(() => import("./pages/SignUp"));
const UserDashboard = lazyWithRetry(() => import("./pages/UserDashboard"));
const AdminDashboard = lazyWithRetry(() => import("./pages/AdminDashboard"));
const PageNotFound = lazyWithRetry(() => import("./pages/PageNotFound"));
const About = lazyWithRetry(() => import("./pages/About"));
const Contact = lazyWithRetry(() => import("./pages/Contact"));
const Sitemap = lazyWithRetry(() => import("./pages/Sitemap"));
const Support = lazyWithRetry(() => import("./pages/Support"));
const Profile = lazyWithRetry(() => import("./pages/Profile"));
const PrivacyPolicy = lazyWithRetry(() => import("./pages/Privacy.jsx"));
const TermsOfService = lazyWithRetry(() => import("./pages/TermsOfService.jsx"));
const WritingGuidelines = lazyWithRetry(() => import("./pages/WritingGuidelines.jsx"));

// Dashboard router component that determines which dashboard to show
function DashboardRouter() {
  const { user } = useContext(AuthContext) || {};
  const token = localStorage.getItem("token");

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  if (!user) return <DashboardSkeleton />;

  // Render AdminDashboard if user is admin, otherwise UserDashboard
  return user.isAdmin ? <AdminDashboard /> : <UserDashboard />;
}

// Protected route specifically for Admin
function AdminRoute() {
  const { user } = useContext(AuthContext) || {};
  const token = localStorage.getItem("token");

  if (!token) {
    return <Navigate to="/login" replace />;
  }
  if (!user) return <DashboardSkeleton isAdmin={true} />;
  if (!user.isAdmin) {
    return <Navigate to="/dashboard" replace />;
  }
  return <AdminDashboard />;
}

function App() {
  // Sync toast theme with the app's resolved dark/light mode
  const { resolvedTheme } = useTheme();
  const toastTheme = resolvedTheme === "dark" ? "dark" : "light";

  return (
    <>
      <ScrollToTop />
      <Navbar />
      <main className="animate-fade-in overflow-x-clip">
        <Suspense fallback={<PageSuspenseSkeleton />}>
          <Routes>
            <Route exact path="/" element={<Home />} />
            <Route exact path="/about" element={<About />} />
            <Route exact path="/contact" element={<Contact />} />
            <Route exact path="/blogs" element={<Blogs />} />
            <Route exact path="/blog/:id" element={<BlogDetails />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<SignUp />} />
            <Route path="/signup" element={<Navigate to="/register" replace />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/write" element={<Navigate to="/dashboard?tab=write" replace />} />
            <Route path="/dashboard" element={<DashboardRouter />} />
            <Route path="/admin" element={<AdminRoute />} />
            <Route path="/support" element={<Support />} />
            <Route path="/sitemap" element={<Sitemap />} />
            <Route path="/privacy" element={<PrivacyPolicy />} />
            <Route path="/terms" element={<TermsOfService />} />
            <Route path="/guidelines" element={<WritingGuidelines />} />
            <Route path="*" element={<PageNotFound />} />
          </Routes>
        </Suspense>
      </main>
      <Footer />

      {/* Single globally-configured ToastContainer */}
      <ToastContainer
        position="top-right"
        theme={toastTheme}
        autoClose={2600}
        hideProgressBar
        newestOnTop
        closeOnClick
        pauseOnFocusLoss={false}
        draggable
        pauseOnHover
        limit={3}
        toastClassName="!rounded-xl !border !border-zinc-200 dark:!border-zinc-800 !shadow-lg !text-xs !font-medium !min-h-0 !py-2.5 !px-3.5"
      />
    </>
  );
}

export default App;
