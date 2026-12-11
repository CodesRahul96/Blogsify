import { useContext, useEffect, useState, useCallback, useMemo } from "react";
import axios from "axios";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { DashboardSkeleton } from "../components/ui/Skeleton";
import { AuthContext } from "../context/AuthContext";
import WriteScreen from "../components/dashboard/WriteScreen";
import DashboardShell from "../components/dashboard/DashboardShell";
import { invalidatePostsCache } from "../utils/postsCache";
import PosterTemp from "../assets/poster_temp.jpg";
import { toast } from "react-toastify";
import {
  FiLayout,
  FiUser,
  FiPlus,
  FiFileText,
  FiHeart,
  FiMessageCircle,
  FiEye,
  FiEdit2,
  FiTrash2,
  FiExternalLink,
  FiCheck,
  FiX,
  FiClock,
  FiSearch,
  FiRefreshCw,
} from "react-icons/fi";

const relativeTime = (date) => {
  const d = new Date(date);
  if (isNaN(d)) return "";
  const s = Math.floor((Date.now() - d) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 2592000) return `${Math.floor(s / 86400)}d ago`;
  return d.toLocaleDateString();
};

function DeleteButton({ onConfirm }) {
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
          title="Cancel"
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
      title="Delete story"
    >
      <FiTrash2 size={14} />
    </button>
  );
}

function UserDashboard() {
  const { user, updateUsername } = useContext(AuthContext) || {};
  const [searchParams, setSearchParams] = useSearchParams();
  const urlTab = searchParams.get("tab");
  const initialTab = urlTab === "write" ? "write" : urlTab === "stories" ? "stories" : "overview";

  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState(initialTab); // "overview" | "stories" | "write"
  const [editPost, setEditPost] = useState(null);

  // Filter & Sort state for Stories tab
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [sortBy, setSortBy] = useState("newest");

  // Username inline editor
  const [isEditingUsername, setIsEditingUsername] = useState(false);
  const [newUsername, setNewUsername] = useState(user?.username || "");
  const [usernameLoading, setUsernameLoading] = useState(false);

  const navigate = useNavigate();
  const token = localStorage.getItem("token");

  useEffect(() => {
    setNewUsername(user?.username || "");
  }, [user?.username]);

  useEffect(() => {
    const t = searchParams.get("tab");
    const editId = searchParams.get("edit");
    if (editId && token && user) {
      axios
        .get(`${import.meta.env.VITE_BASE_URL}/api/posts/${editId}`)
        .then((res) => {
          const post = res.data;
          const authorName =
            typeof post.author === "string" ? post.author : post.author?.username;
          if (user.isAdmin || authorName === user.username) {
            setEditPost(post);
            setActiveTab("write");
            const p = new URLSearchParams(searchParams);
            p.delete("edit");
            p.set("tab", "write");
            setSearchParams(p, { replace: true });
          } else {
            toast.error("You do not have permission to edit this story");
            const p = new URLSearchParams(searchParams);
            p.delete("edit");
            setSearchParams(p, { replace: true });
          }
        })
        .catch(() => {
          toast.error("Failed to load story for editing");
        });
      return;
    }
    if (t === "write") setActiveTab("write");
    else if (t === "stories") setActiveTab("stories");
    else if (!t) setActiveTab("overview");
  }, [searchParams, token, user, setSearchParams]);

  const switchTab = (tab) => {
    setActiveTab(tab);
    const p = new URLSearchParams(searchParams);
    if (tab === "overview") p.delete("tab");
    else p.set("tab", tab);
    setSearchParams(p);
  };

  const fetchPosts = useCallback(
    async (isManual = false) => {
      if (!user?.username) return;
      if (isManual) setRefreshing(true);
      try {
        const res = await axios.get(
          `${import.meta.env.VITE_BASE_URL}/api/posts?author=${encodeURIComponent(
            user.username
          )}&limit=50`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        setPosts(Array.isArray(res.data.posts) ? res.data.posts : []);
      } catch {
        setPosts([]);
      } finally {
        if (isManual) setRefreshing(false);
      }
    },
    [token, user?.username]
  );

  useEffect(() => {
    document.title = "Writer Workspace — Blogsify";
    if (!token) {
      navigate("/login");
      return;
    }
    setLoading(true);
    fetchPosts().finally(() => setLoading(false));
    const t = setInterval(() => {
      if (!document.hidden) fetchPosts(false);
    }, 30000);
    return () => clearInterval(t);
  }, [user, navigate, fetchPosts, token]);

  const stats = useMemo(
    () => ({
      posts: posts.length,
      views: posts.reduce((s, p) => s + (p.views || 0), 0),
      likes: posts.reduce((s, p) => s + (p.likes?.length || 0), 0),
      comments: posts.reduce((s, p) => s + (p.commentsCount ?? p.comments?.length ?? 0), 0),
    }),
    [posts]
  );

  const categories = useMemo(() => {
    const set = new Set(posts.map((p) => p.category || "General"));
    return ["All", ...Array.from(set)];
  }, [posts]);

  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return posts
      .filter((p) => {
        if (categoryFilter !== "All" && (p.category || "General") !== categoryFilter) {
          return false;
        }
        if (!q) return true;
        return (
          p.title?.toLowerCase().includes(q) ||
          p.subtitle?.toLowerCase().includes(q) ||
          (Array.isArray(p.tags) && p.tags.some((t) => t.toLowerCase().includes(q)))
        );
      })
      .sort((a, b) => {
        if (sortBy === "views") return (b.views || 0) - (a.views || 0);
        if (sortBy === "likes") return (b.likes?.length || 0) - (a.likes?.length || 0);
        return new Date(b.createdAt) - new Date(a.createdAt);
      });
  }, [posts, searchQuery, categoryFilter, sortBy]);

  if (loading || (token && !user)) return <DashboardSkeleton />;
  if (!user) return null;

  const handleSave = (savedPost, isEdit) => {
    setPosts((prev) =>
      isEdit ? prev.map((p) => (p._id === savedPost._id ? savedPost : p)) : [savedPost, ...prev]
    );
    switchTab("stories");
    setEditPost(null);
  };

  const handleEdit = (post) => {
    setEditPost(post);
    switchTab("write");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (id) => {
    try {
      await axios.delete(`${import.meta.env.VITE_BASE_URL}/api/posts/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setPosts((prev) => prev.filter((p) => p._id !== id));
      invalidatePostsCache();
      toast.success("Story deleted");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to delete");
    }
  };

  const handleUpdateUsername = async () => {
    if (!newUsername.trim()) return toast.warn("Username cannot be empty.");
    if (newUsername.trim().length < 3) return toast.warn("Minimum 3 characters.");
    setUsernameLoading(true);
    try {
      await updateUsername(newUsername.trim());
      setIsEditingUsername(false);
      toast.success("Username updated");
      fetchPosts();
    } catch (err) {
      toast.error(err?.response?.data?.message || err?.message || "Failed to update username.");
    } finally {
      setUsernameLoading(false);
    }
  };

  // Distraction-free Studio Mode
  if (activeTab === "write") {
    return (
      <WriteScreen
        key={editPost?._id || "new"}
        editPost={editPost}
        token={token}
        onSave={handleSave}
        onCancel={() => {
          switchTab("stories");
          setEditPost(null);
        }}
      />
    );
  }

  const navItems = [
    { id: "overview", label: "Overview", icon: FiLayout },
    { id: "stories", label: "Stories", icon: FiFileText, count: posts.length },
    { id: "write", label: "New Story", icon: FiPlus },
  ];

  const handleTabChange = (id) => {
    if (id === "write") setEditPost(null);
    switchTab(id);
  };

  return (
    <DashboardShell
      badge="Writer Workspace"
      title={`@${user.username}`}
      subtitle="Draft stories, manage published dispatches, and track reader engagement."
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={handleTabChange}
      headerActions={
        <>
          <button
            type="button"
            onClick={() => fetchPosts(true)}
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
            <span>New Story</span>
          </button>
        </>
      }
      sidebarFooter={
        <Link
          to="/profile"
          className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800/70 transition-colors"
        >
          <span className="flex items-center gap-2.5">
            <FiUser size={14} />
            <span>Account & 2FA</span>
          </span>
        </Link>
      }
    >
      {/* ── OVERVIEW TAB ── */}
      {activeTab === "overview" && (
        <div className="space-y-6">
          {/* 4-Card KPI Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
            {[
              { label: "Published Stories", value: stats.posts, icon: FiFileText },
              { label: "Total Reads", value: stats.views, icon: FiEye },
              { label: "Total Likes", value: stats.likes, icon: FiHeart },
              { label: "Comments", value: stats.comments, icon: FiMessageCircle },
            ].map((kpi) => (
              <div
                key={kpi.label}
                className="p-4 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-xs"
              >
                <div className="flex items-center justify-between text-zinc-500 dark:text-zinc-400 mb-2">
                  <span className="text-xs font-medium">{kpi.label}</span>
                  <kpi.icon size={14} />
                </div>
                <div className="text-2xl font-bold font-mono tabular-nums text-zinc-950 dark:text-white">
                  {kpi.value.toLocaleString()}
                </div>
              </div>
            ))}
          </div>

          {/* Author Identity Bar */}
          <div className="p-4 sm:p-5 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                Public Author Handle
              </div>
              {isEditingUsername ? (
                <div className="flex items-center gap-2 mt-1.5">
                  <div className="flex items-center bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 rounded-lg px-2.5 py-1.5">
                    <span className="text-zinc-400 text-xs mr-0.5">@</span>
                    <input
                      value={newUsername}
                      onChange={(e) => setNewUsername(e.target.value)}
                      className="bg-transparent text-xs font-semibold text-zinc-950 dark:text-white focus:outline-none w-40"
                      placeholder="new_username"
                      autoFocus
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleUpdateUsername}
                    disabled={usernameLoading}
                    className="px-3 py-1.5 rounded-lg bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 text-xs font-semibold"
                  >
                    Save
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsEditingUsername(false);
                      setNewUsername(user.username);
                    }}
                    className="px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs text-zinc-600 dark:text-zinc-300"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-sm font-bold text-zinc-950 dark:text-white">
                    @{user.username}
                  </span>
                  <span className="text-xs text-zinc-400">•</span>
                  <span className="text-xs text-zinc-500 dark:text-zinc-400">{user.email}</span>
                </div>
              )}
            </div>
            {!isEditingUsername && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsEditingUsername(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                >
                  <FiEdit2 size={12} />
                  <span>Edit Handle</span>
                </button>
                <Link
                  to="/profile"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                >
                  <span>Security & 2FA</span>
                </Link>
              </div>
            )}
          </div>

          {/* Recent Dispatches */}
          <div className="rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-xs overflow-hidden">
            <div className="px-5 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
              <h2 className="text-sm font-bold text-zinc-950 dark:text-white">
                Recent Stories
              </h2>
              {posts.length > 0 && (
                <button
                  type="button"
                  onClick={() => switchTab("stories")}
                  className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
                >
                  View all ({posts.length}) →
                </button>
              )}
            </div>

            {posts.length === 0 ? (
              <div className="p-10 text-center">
                <p className="text-sm font-semibold text-zinc-700 dark:text-zinc-300">
                  No stories published yet
                </p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 mb-4">
                  Open the editorial studio to publish your first article.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setEditPost(null);
                    switchTab("write");
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 text-xs font-semibold"
                >
                  <FiPlus size={14} /> Write First Story
                </button>
              </div>
            ) : (
              <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {posts.slice(0, 5).map((post) => (
                  <div
                    key={post._id}
                    className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-zinc-50 dark:hover:bg-zinc-800/40 transition-colors"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 text-[11px] text-zinc-500 dark:text-zinc-400 mb-0.5">
                        <span className="font-semibold text-zinc-700 dark:text-zinc-300">
                          {post.category || "General"}
                        </span>
                        <span>•</span>
                        <span>{relativeTime(post.createdAt)}</span>
                      </div>
                      <div className="text-sm font-semibold text-zinc-950 dark:text-white truncate">
                        {post.title}
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <div className="hidden sm:flex items-center gap-3 text-xs font-mono text-zinc-500 dark:text-zinc-400">
                        <span className="flex items-center gap-1">
                          <FiEye size={12} /> {post.views || 0}
                        </span>
                        <span className="flex items-center gap-1">
                          <FiHeart size={12} /> {post.likes?.length || 0}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleEdit(post)}
                        className="px-2.5 py-1 rounded-md border border-zinc-200 dark:border-zinc-700 text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                      >
                        Edit
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── STORIES TAB ── */}
      {activeTab === "stories" && (
        <div className="space-y-4">
          {/* Toolbar: Search, Category, Sort */}
          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between p-3 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-xs">
            <div className="relative flex-1">
              <FiSearch className="absolute left-3 top-2.5 text-zinc-400" size={14} />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search your stories by title or tag..."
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

          {filteredPosts.length === 0 ? (
            <div className="text-center py-16 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
              <FiFileText size={26} className="mx-auto text-zinc-400 mb-3" />
              <p className="text-sm font-semibold text-zinc-700 dark:text-zinc-300">
                {posts.length === 0 ? "No stories yet" : "No matching stories"}
              </p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 mb-5">
                {posts.length === 0
                  ? "Share your ideas with the Blogsify community."
                  : "Try clearing your search or category filter."}
              </p>
              {posts.length === 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setEditPost(null);
                    switchTab("write");
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 text-xs font-semibold"
                >
                  <FiPlus size={14} /> Write your first story
                </button>
              )}
            </div>
          ) : (
            <div className="rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-xs divide-y divide-zinc-200 dark:divide-zinc-800 overflow-hidden">
              {filteredPosts.map((post) => (
                <article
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
                      <span>{relativeTime(post.createdAt)}</span>
                      {post.readTime && (
                        <span className="flex items-center gap-1">
                          <FiClock size={10} /> {post.readTime}
                        </span>
                      )}
                    </div>
                    <h3 className="text-sm sm:text-base font-bold font-serif text-zinc-950 dark:text-white line-clamp-1">
                      {post.title}
                    </h3>
                    {(post.subtitle || post.content) && (
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 line-clamp-1 mt-0.5">
                        {post.subtitle || post.content?.replace(/[#*`_[\]]/g, "").substring(0, 120)}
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
                        className="p-1.5 rounded-md text-zinc-500 dark:text-zinc-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-500/10 transition-colors"
                        title="Edit in studio"
                      >
                        <FiEdit2 size={14} />
                      </button>
                      <DeleteButton onConfirm={() => handleDelete(post._id)} />
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}
    </DashboardShell>
  );
}

export default UserDashboard;
