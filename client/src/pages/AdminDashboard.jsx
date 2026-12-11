import { useContext, useEffect, useState, useMemo, useCallback } from "react";
import axios from "axios";
import { useNavigate, useSearchParams } from "react-router-dom";
import { DashboardSkeleton } from "../components/ui/Skeleton";
import { AuthContext } from "../context/AuthContext";
import PosterTemp from "../assets/poster_temp.jpg";
import AdminDashboardStats from "../components/dashboard/AdminDashboardStats";
import DashboardShell from "../components/dashboard/DashboardShell";
import WriteScreen from "../components/dashboard/WriteScreen";
import { invalidatePostsCache } from "../utils/postsCache";
import {
  FiLayout,
  FiFileText,
  FiUsers,
  FiPlus,
  FiHeart,
  FiMessageCircle,
  FiEye,
  FiSearch,
  FiEdit2,
  FiTrash2,
  FiRefreshCw,
  FiExternalLink,
  FiCheck,
  FiX,
  FiKey,
  FiShield,
} from "react-icons/fi";
import { toast } from "react-toastify";

function InlineDelete({ onConfirm, title = "Delete" }) {
  const [ask, setAsk] = useState(false);
  if (ask) {
    return (
      <span className="inline-flex items-center gap-1">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onConfirm();
            setAsk(false);
          }}
          className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-rose-600 text-white text-[11px] font-semibold hover:bg-rose-700 transition-colors"
        >
          <FiCheck size={11} /> Confirm
        </button>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setAsk(false);
          }}
          className="p-1 rounded-md bg-zinc-200 dark:bg-zinc-700 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-300 dark:hover:bg-zinc-600 transition-colors"
        >
          <FiX size={12} />
        </button>
      </span>
    );
  }
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        setAsk(true);
      }}
      className="p-1.5 rounded-md text-zinc-500 dark:text-zinc-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors"
      title={title}
    >
      <FiTrash2 size={14} />
    </button>
  );
}

function AdminDashboard() {
  const token = localStorage.getItem("token");
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useContext(AuthContext) || {};

  const urlTab = searchParams.get("tab");
  const initialTab = ["write", "posts", "users"].includes(urlTab) ? urlTab : "overview";

  const [posts, setPosts] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState(initialTab); // overview | posts | write | users
  const [editPost, setEditPost] = useState(null);
  const [loadingEditId, setLoadingEditId] = useState(null);

  // Filters
  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [sortBy, setSortBy] = useState("newest");
  const [userQuery, setUserQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");

  // Reset Password Modal
  const [resetTarget, setResetTarget] = useState(null); // { _id, username }
  const [newPasswordInput, setNewPasswordInput] = useState("");
  const [resetLoading, setResetLoading] = useState(false);

  const switchTab = useCallback(
    (tab) => {
      setActiveTab(tab);
      const p = new URLSearchParams(searchParams);
      if (tab === "overview") p.delete("tab");
      else p.set("tab", tab);
      setSearchParams(p);
    },
    [searchParams, setSearchParams]
  );

  useEffect(() => {
    const editId = searchParams.get("edit");
    if (editId && token && user?.isAdmin) {
      axios
        .get(`${import.meta.env.VITE_BASE_URL}/api/posts/${editId}`)
        .then((res) => {
          setEditPost(res.data);
          setActiveTab("write");
          const p = new URLSearchParams(searchParams);
          p.delete("edit");
          p.set("tab", "write");
          setSearchParams(p, { replace: true });
        })
        .catch(() => {
          toast.error("Failed to load article for editing");
        });
      return;
    }

    const t = searchParams.get("tab");
    if (t === "write") {
      setActiveTab("write");
    } else if (t === "posts" || t === "users") {
      setActiveTab(t);
    } else if (!t) {
      setActiveTab("overview");
    }
  }, [searchParams, token, user?.isAdmin, setSearchParams]);

  const fetchPosts = useCallback(async () => {
    try {
      const res = await axios.get(
        `${import.meta.env.VITE_BASE_URL}/api/posts?page=1&limit=100&mode=snippet`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setPosts(Array.isArray(res.data.posts) ? res.data.posts : []);
    } catch (err) {
      toast.error("Failed to load posts: " + (err.response?.data?.message || err.message));
      setPosts([]);
    }
  }, [token]);

  const fetchUsers = useCallback(async () => {
    try {
      const res = await axios.get(`${import.meta.env.VITE_BASE_URL}/api/auth/users`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setUsers(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      toast.error("Failed to load users: " + (err.response?.data?.message || err.message));
      setUsers([]);
    }
  }, [token]);

  const refreshAll = async () => {
    setRefreshing(true);
    await Promise.all([fetchPosts(), fetchUsers()]);
    setRefreshing(false);
  };

  useEffect(() => {
    document.title = "Admin Console — Blogsify";
    if (!token) {
      navigate("/login");
      return;
    }
    setLoading(true);
    Promise.all([fetchPosts(), fetchUsers()]).finally(() => setLoading(false));

    const interval = setInterval(() => {
      if (!document.hidden) {
        Promise.all([fetchPosts(), fetchUsers()]);
      }
    }, 30000);

    return () => clearInterval(interval);
  }, [token, navigate, fetchPosts, fetchUsers]);

  const stats = useMemo(() => {
    const totalPosts = posts.length;
    const totalComments = posts.reduce(
      (sum, p) => sum + (p.commentsCount ?? p.comments?.length ?? 0),
      0
    );
    const totalLikes = posts.reduce((sum, p) => sum + (p.likes?.length || 0), 0);
    const totalViews = posts.reduce((sum, p) => sum + (p.views || 0), 0);
    const totalUsers = users.length;
    const totalAdmins = users.filter((u) => u.isAdmin).length;
    return { totalPosts, totalComments, totalLikes, totalViews, totalUsers, totalAdmins };
  }, [posts, users]);

  const categories = useMemo(() => {
    const set = new Set(posts.map((p) => p.category || "General"));
    return ["All", ...Array.from(set)];
  }, [posts]);

  const filteredPosts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return posts
      .filter((p) => {
        if (categoryFilter !== "All" && (p.category || "General") !== categoryFilter) {
          return false;
        }
        if (!q) return true;
        const authorName = typeof p.author === "string" ? p.author : p.author?.username || "";
        return (
          p.title?.toLowerCase().includes(q) ||
          p.subtitle?.toLowerCase().includes(q) ||
          authorName.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (sortBy === "views") return (b.views || 0) - (a.views || 0);
        if (sortBy === "likes") return (b.likes?.length || 0) - (a.likes?.length || 0);
        return new Date(b.createdAt) - new Date(a.createdAt);
      });
  }, [posts, query, categoryFilter, sortBy]);

  const filteredUsers = useMemo(() => {
    const q = userQuery.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter === "admin" && !u.isAdmin) return false;
      if (roleFilter === "contributor" && u.isAdmin) return false;
      if (!q) return true;
      return (
        u.username?.toLowerCase().includes(q) || u.email?.toLowerCase().includes(q)
      );
    });
  }, [users, userQuery, roleFilter]);

  // Fetch full post before opening WriteScreen so content is never truncated
  const handleEdit = async (post) => {
    setLoadingEditId(post._id);
    try {
      const res = await axios.get(`${import.meta.env.VITE_BASE_URL}/api/posts/${post._id}`);
      setEditPost(res.data);
      switchTab("write");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      toast.error("Failed to load full article for editing");
    } finally {
      setLoadingEditId(null);
    }
  };

  const handleSave = (savedPost, isEdit) => {
    const normalized = {
      ...savedPost,
      commentsCount: Array.isArray(savedPost.comments)
        ? savedPost.comments.length
        : savedPost.commentsCount || 0,
    };
    setPosts((prev) =>
      isEdit
        ? prev.map((p) => (p._id === normalized._id ? normalized : p))
        : [normalized, ...prev]
    );
    setEditPost(null);
    switchTab("posts");
  };

  const handleDelete = async (id) => {
    try {
      await axios.delete(`${import.meta.env.VITE_BASE_URL}/api/posts/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setPosts((prev) => prev.filter((post) => post._id !== id));
      invalidatePostsCache();
      toast.success("Post deleted");
    } catch (err) {
      toast.error("Failed to delete post: " + (err.response?.data?.message || err.message));
    }
  };

  const handleResetPasswordSubmit = async (e) => {
    e.preventDefault();
    if (!resetTarget) return;
    if (newPasswordInput.length < 6) {
      toast.warn("Password must be at least 6 characters");
      return;
    }
    setResetLoading(true);
    try {
      await axios.put(
        `${import.meta.env.VITE_BASE_URL}/api/auth/reset-password/${resetTarget._id}`,
        { newPassword: newPasswordInput },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success(`Password reset for @${resetTarget.username}`);
      setResetTarget(null);
      setNewPasswordInput("");
    } catch (err) {
      toast.error("Failed to reset password: " + (err.response?.data?.message || err.message));
    } finally {
      setResetLoading(false);
    }
  };

  const handleDeleteUser = async (userId) => {
    try {
      await axios.delete(`${import.meta.env.VITE_BASE_URL}/api/auth/user/${userId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setUsers((prev) => prev.filter((u) => u._id !== userId));
      fetchPosts();
      toast.success("User removed");
    } catch (err) {
      toast.error("Failed to delete user: " + (err.response?.data?.message || err.message));
    }
  };

  if (!token || !user) return null;

  if (!user.isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-zinc-50 dark:bg-[#09090b]">
        <div className="max-w-md w-full p-6 rounded-xl bg-white dark:bg-zinc-900 border border-rose-200 dark:border-rose-900/50 text-center">
          <FiShield size={28} className="mx-auto text-rose-500 mb-3" />
          <p className="text-base font-bold text-zinc-950 dark:text-white">Access Denied</p>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
            You do not have administrator privileges.
          </p>
        </div>
      </div>
    );
  }

  if (loading) return <DashboardSkeleton isAdmin={true} />;

  // Full Studio View for Creating/Editing Dispatches
  if (activeTab === "write") {
    return (
      <WriteScreen
        key={editPost?._id || "admin-new"}
        editPost={editPost}
        token={token}
        onSave={handleSave}
        onCancel={() => {
          setEditPost(null);
          switchTab("posts");
        }}
      />
    );
  }

  const navItems = [
    { id: "overview", label: "Overview", icon: FiLayout },
    { id: "posts", label: "Dispatches", icon: FiFileText, count: posts.length },
    { id: "write", label: "New Dispatch", icon: FiPlus },
    { id: "users", label: "Members", icon: FiUsers, count: users.length },
  ];

  const handleTabChange = (id) => {
    if (id === "write") setEditPost(null);
    switchTab(id);
  };

  return (
    <DashboardShell
      badge="Admin Console"
      title="Publication Operations"
      subtitle="Manage dispatches, editorial permissions, and registered members."
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={handleTabChange}
      headerActions={
        <>
          <button
            type="button"
            onClick={refreshAll}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
          >
            <FiRefreshCw size={13} className={refreshing ? "animate-spin" : ""} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setEditPost(null);
              switchTab("write");
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 hover:bg-zinc-800 dark:hover:bg-zinc-200 font-semibold text-xs transition-colors"
          >
            <FiPlus size={14} />
            <span>New Dispatch</span>
          </button>
        </>
      }
    >
      {/* ── OVERVIEW TAB ── */}
      {activeTab === "overview" && (
        <div className="space-y-6">
          <AdminDashboardStats stats={stats} />

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Engagement Summary */}
            <div className="lg:col-span-2 p-5 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-xs">
              <h2 className="text-sm font-bold text-zinc-950 dark:text-white mb-4">
                Engagement Metrics
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { label: "Total Reads", val: stats.totalViews.toLocaleString() },
                  {
                    label: "Avg Likes / Post",
                    val: posts.length > 0 ? (stats.totalLikes / posts.length).toFixed(1) : "0",
                  },
                  {
                    label: "Avg Comments",
                    val: posts.length > 0 ? (stats.totalComments / posts.length).toFixed(1) : "0",
                  },
                  {
                    label: "Posts / Member",
                    val: stats.totalUsers > 0 ? (stats.totalPosts / stats.totalUsers).toFixed(1) : "0",
                  },
                ].map((m) => (
                  <div
                    key={m.label}
                    className="p-3.5 rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200/80 dark:border-zinc-800"
                  >
                    <div className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                      {m.label}
                    </div>
                    <div className="text-xl font-bold font-mono tabular-nums text-zinc-950 dark:text-white mt-1">
                      {m.val}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Quick Actions */}
            <div className="p-5 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-xs flex flex-col justify-between">
              <h2 className="text-sm font-bold text-zinc-950 dark:text-white mb-3">
                Quick Actions
              </h2>
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditPost(null);
                    switchTab("write");
                  }}
                  className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg bg-zinc-50 dark:bg-zinc-950 hover:bg-zinc-100 dark:hover:bg-zinc-800 border border-zinc-200 dark:border-zinc-800 text-xs font-semibold text-zinc-800 dark:text-zinc-200 transition-colors"
                >
                  <span>Write New Dispatch</span>
                  <FiPlus size={14} />
                </button>
                <button
                  type="button"
                  onClick={() => switchTab("posts")}
                  className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg bg-zinc-50 dark:bg-zinc-950 hover:bg-zinc-100 dark:hover:bg-zinc-800 border border-zinc-200 dark:border-zinc-800 text-xs font-semibold text-zinc-800 dark:text-zinc-200 transition-colors"
                >
                  <span>Manage All Dispatches</span>
                  <FiFileText size={14} />
                </button>
                <button
                  type="button"
                  onClick={() => switchTab("users")}
                  className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg bg-zinc-50 dark:bg-zinc-950 hover:bg-zinc-100 dark:hover:bg-zinc-800 border border-zinc-200 dark:border-zinc-800 text-xs font-semibold text-zinc-800 dark:text-zinc-200 transition-colors"
                >
                  <span>Member Registry</span>
                  <FiUsers size={14} />
                </button>
              </div>
            </div>
          </div>

          {/* Latest Dispatches Preview */}
          <div className="rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-xs overflow-hidden">
            <div className="px-5 py-3.5 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
              <h2 className="text-sm font-bold text-zinc-950 dark:text-white">
                Latest Dispatches
              </h2>
              <button
                type="button"
                onClick={() => switchTab("posts")}
                className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
              >
                Manage all →
              </button>
            </div>
            <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {posts.slice(0, 5).map((post) => (
                <div
                  key={post._id}
                  className="px-5 py-3 flex items-center justify-between gap-4 hover:bg-zinc-50 dark:hover:bg-zinc-800/30 transition-colors"
                >
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold text-zinc-950 dark:text-white truncate">
                      {post.title}
                    </div>
                    <div className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                      By @{post.author?.username || post.author} • {post.category || "General"}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0 text-xs font-mono text-zinc-500 dark:text-zinc-400">
                    <span className="hidden sm:inline-flex items-center gap-1">
                      <FiEye size={12} /> {post.views || 0}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleEdit(post)}
                      disabled={loadingEditId === post._id}
                      className="px-2.5 py-1 rounded-md border border-zinc-200 dark:border-zinc-700 text-xs font-sans font-semibold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                    >
                      {loadingEditId === post._id ? "Loading..." : "Edit"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── POSTS / DISPATCHES TAB ── */}
      {activeTab === "posts" && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between p-3 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-xs">
            <div className="relative flex-1">
              <FiSearch className="absolute left-3 top-2.5 text-zinc-400" size={14} />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter dispatches by title or author..."
                className="w-full pl-9 pr-3 py-1.5 rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-xs text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 focus:outline-none focus:border-zinc-400 dark:focus:border-zinc-600"
              />
            </div>
            <div className="flex items-center gap-2">
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="px-3 py-1.5 rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-xs text-zinc-700 dark:text-zinc-300 focus:outline-none"
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat === "All" ? "All Categories" : cat}
                  </option>
                ))}
              </select>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="px-3 py-1.5 rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-xs text-zinc-700 dark:text-zinc-300 focus:outline-none"
              >
                <option value="newest">Newest</option>
                <option value="views">Most Read</option>
                <option value="likes">Most Liked</option>
              </select>
            </div>
          </div>

          <div className="rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-xs divide-y divide-zinc-200 dark:divide-zinc-800 overflow-hidden">
            {filteredPosts.length === 0 ? (
              <div className="p-12 text-center text-xs text-zinc-500 dark:text-zinc-400">
                No dispatches match your filters.
              </div>
            ) : (
              filteredPosts.map((post) => (
                <div
                  key={post._id}
                  className="p-4 flex flex-col sm:flex-row sm:items-center gap-4 hover:bg-zinc-50/80 dark:hover:bg-zinc-800/30 transition-colors"
                >
                  <img
                    src={post.imageUrl || PosterTemp}
                    alt={post.title}
                    className="hidden sm:block w-24 h-16 rounded-lg object-cover bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 shrink-0"
                    onError={(e) => (e.target.src = PosterTemp)}
                  />

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 text-[11px] text-zinc-500 dark:text-zinc-400 mb-1 flex-wrap">
                      <span className="px-2 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 font-semibold">
                        {post.category || "General"}
                      </span>
                      <span>By @{post.author?.username || post.author}</span>
                      <span>•</span>
                      <span>{new Date(post.createdAt).toLocaleDateString()}</span>
                    </div>
                    <h3 className="text-sm sm:text-base font-bold font-serif text-zinc-950 dark:text-white line-clamp-1">
                      {post.title}
                    </h3>
                    {(post.subtitle || post.content) && (
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 line-clamp-1 mt-0.5">
                        {post.subtitle || post.content?.replace(/[#*`_]/g, "")}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-zinc-100 dark:border-zinc-800">
                    <div className="flex items-center gap-3 text-xs font-mono text-zinc-500 dark:text-zinc-400">
                      <span className="flex items-center gap-1" title="Views">
                        <FiEye size={12} /> {post.views || 0}
                      </span>
                      <span className="flex items-center gap-1" title="Likes">
                        <FiHeart size={12} /> {post.likes?.length || 0}
                      </span>
                      <span className="flex items-center gap-1" title="Comments">
                        <FiMessageCircle size={12} />{" "}
                        {post.commentsCount ?? post.comments?.length ?? 0}
                      </span>
                    </div>

                    <div className="flex items-center gap-1">
                      <a
                        href={`/blog/${post._id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-1.5 rounded-md text-zinc-500 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                        title="View live"
                      >
                        <FiExternalLink size={14} />
                      </a>
                      <button
                        type="button"
                        onClick={() => handleEdit(post)}
                        disabled={loadingEditId === post._id}
                        className="p-1.5 rounded-md text-zinc-500 dark:text-zinc-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-500/10 transition-colors disabled:opacity-50"
                        title="Edit in studio"
                      >
                        <FiEdit2 size={14} />
                      </button>
                      <InlineDelete
                        onConfirm={() => handleDelete(post._id)}
                        title="Delete dispatch"
                      />
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* ── USERS / MEMBERS TAB ── */}
      {activeTab === "users" && (
        <div className="rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-zinc-200 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="text-sm font-bold text-zinc-950 dark:text-white">
              Member Registry ({filteredUsers.length})
            </h2>
            <div className="flex items-center gap-2">
              <div className="relative flex-1 sm:w-64">
                <FiSearch className="absolute left-3 top-2.5 text-zinc-400" size={14} />
                <input
                  value={userQuery}
                  onChange={(e) => setUserQuery(e.target.value)}
                  placeholder="Filter by username or email..."
                  className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-xs text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 focus:outline-none"
                />
              </div>
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="px-3 py-1.5 rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-xs text-zinc-700 dark:text-zinc-300 focus:outline-none"
              >
                <option value="all">All Roles</option>
                <option value="admin">Admins</option>
                <option value="contributor">Contributors</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="text-zinc-500 dark:text-zinc-400 text-[11px] border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/40">
                  <th className="py-3 px-4 font-semibold uppercase tracking-wider">Member</th>
                  <th className="py-3 px-4 font-semibold uppercase tracking-wider">Role</th>
                  <th className="py-3 px-4 font-semibold uppercase tracking-wider text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="text-xs divide-y divide-zinc-100 dark:divide-zinc-800">
                {filteredUsers.map((u) => (
                  <tr
                    key={u._id}
                    className="hover:bg-zinc-50 dark:hover:bg-zinc-800/30 transition-colors"
                  >
                    <td className="py-3 px-4">
                      <div className="font-semibold text-zinc-950 dark:text-white">
                        @{u.username}
                      </div>
                      <div className="text-zinc-500 dark:text-zinc-400 text-[11px]">{u.email}</div>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-semibold uppercase tracking-wider border ${
                          u.isAdmin
                            ? "bg-amber-50 dark:bg-amber-500/10 border-amber-200 dark:border-amber-500/20 text-amber-700 dark:text-amber-300"
                            : "bg-zinc-100 dark:bg-zinc-800 border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300"
                        }`}
                      >
                        {u.isAdmin ? "Admin" : "Contributor"}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setResetTarget({ _id: u._id, username: u.username });
                            setNewPasswordInput("");
                          }}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300 font-medium text-xs transition-colors"
                        >
                          <FiKey size={12} />
                          <span>Reset Password</span>
                        </button>
                        {user.id !== u._id && (
                          <InlineDelete
                            onConfirm={() => handleDeleteUser(u._id)}
                            title="Delete member"
                          />
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── Reset Password Modal ── */}
      {resetTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <form
            onSubmit={handleResetPasswordSubmit}
            className="w-full max-w-sm bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between pb-2 border-b border-zinc-200 dark:border-zinc-800">
              <h3 className="text-sm font-bold text-zinc-950 dark:text-white">
                Reset Password for @{resetTarget.username}
              </h3>
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                className="p-1 text-zinc-400 hover:text-zinc-900 dark:hover:text-white"
              >
                <FiX size={16} />
              </button>
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5">
                New Password (min 6 characters)
              </label>
              <input
                type="password"
                value={newPasswordInput}
                onChange={(e) => setNewPasswordInput(e.target.value)}
                placeholder="Enter new password"
                minLength={6}
                required
                autoFocus
                className="w-full px-3 py-2 rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-zinc-400"
              />
            </div>
            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                className="px-3.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs font-semibold text-zinc-600 dark:text-zinc-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={resetLoading}
                className="px-4 py-1.5 rounded-lg bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 text-xs font-semibold disabled:opacity-50"
              >
                {resetLoading ? "Saving..." : "Update Password"}
              </button>
            </div>
          </form>
        </div>
      )}
    </DashboardShell>
  );
}

export default AdminDashboard;
