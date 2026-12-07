import { useState, useEffect, useRef } from "react";
import axios from "axios";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import LabelPicker from "../ui/LabelPicker";
import { invalidatePostsCache } from "../../utils/postsCache";
import { toast } from "react-toastify";
import {
  FiArrowLeft,
  FiSend,
  FiClock,
  FiChevronDown,
  FiEye,
  FiEdit3,
  FiColumns,
  FiBold,
  FiItalic,
  FiCode,
  FiLink,
  FiImage,
  FiList,
  FiHelpCircle,
  FiCheck,
  FiMaximize2,
  FiMinimize2,
  FiRotateCcw,
  FiFileText,
  FiVideo,
  FiSliders,
  FiX,
} from "react-icons/fi";

const isValidUrl = (s) => !s || /^https?:\/\//i.test(s);
const wordCount = (text) => (text || "").trim().split(/\s+/).filter(Boolean).length;
const readTime = (text) => `${Math.max(1, Math.round(wordCount(text) / 200))} min read`;

const CATEGORIES = [
  "General",
  "Technology",
  "Artificial Intelligence",
  "Cybersecurity",
  "Design",
  "Startups",
  "Engineering",
  "Culture",
];

const TEMPLATES = [
  {
    name: "Tech Breakdown",
    content: `## Architecture Overview\n\nExplain the high-level system architecture and problem statement here.\n\n### Key Components\n\n- **Service A:** Handles real-time traffic.\n- **Service B:** Processes background worker jobs.\n\n\`\`\`javascript\n// Sample implementation\nasync function handleWorkflow() {\n  const result = await processTask();\n  return result;\n}\n\`\`\`\n\n> "Simplicity is a prerequisite for reliability." — Edsger W. Dijkstra\n\n### Key Takeaways\n\n1. Measure before optimizing\n2. Design for failure modes\n`,
  },
  {
    name: "Thought Editorial",
    content: `> An exploration of how modern technology and human culture intersect.\n\n## The Premise\n\nStart with an engaging observation that challenges conventional wisdom. Why does this matter today?\n\n### The Shift\n\nDescribe the change that has occurred over recent years. What factors contributed to this new reality?\n\n### Looking Forward\n\nWhat should builders and thinkers anticipate in the next decade?\n`,
  },
  {
    name: "Tutorial Guide",
    content: `## Prerequisites\n\nBefore you begin, ensure you have:\n- Node.js installed (v18+)\n- Basic knowledge of REST APIs\n\n---\n\n### Step 1: Initialization\n\nInstall the required dependencies:\n\n\`\`\`bash\nnpm install express dotenv\n\`\`\`\n\n### Step 2: Implementation\n\nWrite your core logic here with concise explanations.\n\n### Conclusion\n\nSummarize what was achieved and link to further resources.\n`,
  },
];

export default function WriteScreen({ editPost, onSave, onCancel, token }) {
  const [title, setTitle] = useState(editPost?.title || "");
  const [subtitle, setSubtitle] = useState(editPost?.subtitle || "");
  const [content, setContent] = useState(editPost?.content || "");
  const [category, setCategory] = useState(editPost?.category || "General");
  const [tags, setTags] = useState(Array.isArray(editPost?.tags) ? editPost.tags : []);
  const [imageUrl, setImageUrl] = useState(editPost?.imageUrl || "");
  const [videoUrl, setVideoUrl] = useState(editPost?.videoUrl || "");
  const [saving, setSaving] = useState(false);

  // View modes: "write" | "split" | "preview"
  const [viewMode, setViewMode] = useState("split");
  const [fontFamily, setFontFamily] = useState("sans"); // "sans" | "serif" | "mono"
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showCheatsheet, setShowCheatsheet] = useState(false);
  const [showInspector, setShowInspector] = useState(true);
  const [showTemplates, setShowTemplates] = useState(false);
  const [lastSavedTime, setLastSavedTime] = useState(null);

  const textareaRef = useRef(null);
  const containerRef = useRef(null);
  const templateRef = useRef(null);

  const isEditing = Boolean(editPost?._id);
  const draftKey = `blogsify_draft_${editPost?._id || "new"}`;

  // Sync state if editPost changes
  useEffect(() => {
    if (editPost) {
      setTitle(editPost.title || "");
      setSubtitle(editPost.subtitle || "");
      setContent(editPost.content || "");
      setCategory(editPost.category || "General");
      setTags(Array.isArray(editPost.tags) ? editPost.tags : []);
      setImageUrl(editPost.imageUrl || "");
      setVideoUrl(editPost.videoUrl || "");
    }
  }, [editPost]);

  // Load draft if available on initial mount (for new posts)
  useEffect(() => {
    if (!isEditing) {
      try {
        const savedDraft = localStorage.getItem(draftKey);
        if (savedDraft) {
          const parsed = JSON.parse(savedDraft);
          if (parsed.title || parsed.content) {
            setTitle(parsed.title || "");
            setSubtitle(parsed.subtitle || "");
            setContent(parsed.content || "");
            setCategory(parsed.category || "General");
            setTags(parsed.tags || []);
            setImageUrl(parsed.imageUrl || "");
            setVideoUrl(parsed.videoUrl || "");
            setLastSavedTime(parsed.savedAt ? new Date(parsed.savedAt) : null);
          }
        }
      } catch {
        // Ignore JSON parse errors
      }
    }
  }, [draftKey, isEditing]);

  // Auto-save draft every 10 seconds if content changed
  useEffect(() => {
    if (isEditing) return;

    const timer = setInterval(() => {
      if (title.trim() || content.trim()) {
        const payload = {
          title,
          subtitle,
          content,
          category,
          tags,
          imageUrl,
          videoUrl,
          savedAt: new Date().toISOString(),
        };
        localStorage.setItem(draftKey, JSON.stringify(payload));
        setLastSavedTime(new Date());
      }
    }, 10000);

    return () => clearInterval(timer);
  }, [title, subtitle, content, category, tags, imageUrl, videoUrl, draftKey, isEditing]);

  // Close templates menu on outside click
  useEffect(() => {
    const handleOutside = (e) => {
      if (templateRef.current && !templateRef.current.contains(e.target)) {
        setShowTemplates(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  // Sync fullscreen state on Esc
  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  const clearDraft = () => {
    if (window.confirm("Clear current draft and start fresh?")) {
      setTitle("");
      setSubtitle("");
      setContent("");
      setImageUrl("");
      setVideoUrl("");
      setTags([]);
      localStorage.removeItem(draftKey);
      setLastSavedTime(null);
      toast.info("Draft reset");
    }
  };

  const applyTemplate = (template) => {
    setShowTemplates(false);
    if (content.trim() && !window.confirm("Replace current content with template?")) {
      return;
    }
    setContent(template.content);
    toast.success(`Applied ${template.name} template`);
  };

  const insertFormatting = (prefix, suffix = "", defaultText = "") => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selectedText = content.substring(start, end) || defaultText;
    const replacement = `${prefix}${selectedText}${suffix}`;

    const newContent =
      content.substring(0, start) + replacement + content.substring(end);
    setContent(newContent);

    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(
        start + prefix.length,
        start + prefix.length + selectedText.length
      );
    }, 0);
  };

  const handleEditorKeyDown = (e) => {
    // Support Tab indentation inside Markdown editor
    if (e.key === "Tab") {
      e.preventDefault();
      insertFormatting("  ", "", "");
    }
    // Support Cmd/Ctrl + Enter to publish/update
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
      e.preventDefault();
      if (!saving && title.trim() && content.trim()) {
        handleSubmit();
      }
    }
    // Support Cmd/Ctrl + S to save draft locally
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
      e.preventDefault();
      if (!isEditing) {
        localStorage.setItem(
          draftKey,
          JSON.stringify({
            title,
            subtitle,
            content,
            category,
            tags,
            imageUrl,
            videoUrl,
            savedAt: new Date().toISOString(),
          })
        );
        setLastSavedTime(new Date());
        toast.info("Draft saved locally");
      }
    }
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      containerRef.current?.requestFullscreen?.();
    } else {
      document.exitFullscreen?.();
    }
  };

  const handleSubmit = async () => {
    if (!title.trim()) {
      toast.warn("Please provide an article headline");
      return;
    }
    if (!content.trim()) {
      toast.warn("Please write some article content");
      return;
    }
    if (imageUrl && !isValidUrl(imageUrl)) {
      toast.warn("Cover image must be a valid URL starting with http:// or https://");
      return;
    }
    if (videoUrl && !isValidUrl(videoUrl)) {
      toast.warn("Video must be a valid URL (YouTube, Vimeo, MP4)");
      return;
    }

    setSaving(true);
    const payload = {
      title: title.trim(),
      subtitle: subtitle.trim(),
      category,
      tags,
      content: content.trim(),
      imageUrl: imageUrl.trim() || "",
      videoUrl: videoUrl.trim() || "",
    };

    try {
      const BASE = import.meta.env.VITE_BASE_URL;
      const headers = {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      };
      const res = isEditing
        ? await axios.put(`${BASE}/api/posts/${editPost._id}`, payload, { headers })
        : await axios.post(`${BASE}/api/posts`, payload, { headers });

      if (!isEditing) {
        localStorage.removeItem(draftKey);
      }

      invalidatePostsCache();
      toast.success(isEditing ? "Story updated successfully" : "Story published");
      onSave(res.data, isEditing);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to save story");
    } finally {
      setSaving(false);
    }
  };

  const wc = wordCount(content);
  const rt = readTime(content);

  const fontClass =
    fontFamily === "serif"
      ? "font-serif"
      : fontFamily === "mono"
      ? "font-mono"
      : "font-sans";

  return (
    <div
      ref={containerRef}
      className={`min-h-screen bg-zinc-50 dark:bg-[#09090b] text-zinc-900 dark:text-zinc-100 flex flex-col transition-colors ${
        isFullscreen ? "overflow-y-auto" : ""
      }`}
    >
      {/* ── Studio Command Bar ── */}
      <div className="bg-white dark:bg-zinc-950 border-b border-zinc-200 dark:border-zinc-800 px-4 sm:px-6 lg:px-8 py-3">
        <div className="max-w-[1440px] mx-auto flex flex-wrap items-center justify-between gap-3">
          {/* Left: Back & Status */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onCancel}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 transition-colors"
            >
              <FiArrowLeft size={14} />
              <span>Workspace</span>
            </button>
            <div className="hidden sm:flex items-center gap-2 text-xs">
              <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                {isEditing ? "Edit Article" : "New Article"}
              </span>
              {lastSavedTime && (
                <span className="text-[11px] font-mono text-zinc-500 dark:text-zinc-400 flex items-center gap-1">
                  <FiCheck size={11} className="text-emerald-500" />
                  Saved {lastSavedTime.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                </span>
              )}
            </div>
          </div>

          {/* Center: View Switcher */}
          <div className="hidden md:flex items-center p-0.5 rounded-lg bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-xs font-semibold">
            {[
              { id: "write", icon: FiEdit3, label: "Write" },
              { id: "split", icon: FiColumns, label: "Split" },
              { id: "preview", icon: FiEye, label: "Preview" },
            ].map((mode) => (
              <button
                key={mode.id}
                type="button"
                onClick={() => setViewMode(mode.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md transition-colors ${
                  viewMode === mode.id
                    ? "bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-2xs"
                    : "text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200"
                }`}
              >
                <mode.icon size={12} />
                <span>{mode.label}</span>
              </button>
            ))}
          </div>

          {/* Right: Inspector Toggle & Publish */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowInspector((s) => !s)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                showInspector
                  ? "bg-zinc-100 dark:bg-zinc-800 border-zinc-300 dark:border-zinc-700 text-zinc-950 dark:text-white"
                  : "bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white"
              }`}
              title="Toggle Publish Settings"
            >
              <FiSliders size={13} />
              <span className="hidden sm:inline">Settings</span>
            </button>

            <button
              type="button"
              onClick={handleSubmit}
              disabled={saving || !title.trim() || !content.trim()}
              className="inline-flex items-center gap-2 px-4 py-1.5 rounded-lg bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 hover:bg-zinc-800 dark:hover:bg-zinc-200 font-semibold text-xs transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {saving ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <FiSend size={13} />
                  <span>{isEditing ? "Update" : "Publish"}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* ── Markdown Toolbar & Metrics Bar ── */}
      <div className="bg-zinc-50 dark:bg-zinc-950/60 border-b border-zinc-200 dark:border-zinc-800 px-4 sm:px-6 lg:px-8 py-2">
        <div className="max-w-[1440px] mx-auto flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-1 overflow-x-auto scrollbar-none py-0.5">
            <button
              type="button"
              onClick={() => insertFormatting("**", "**", "bold text")}
              className="p-1.5 rounded-md text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-200/70 dark:hover:bg-zinc-800 transition-colors"
              title="Bold"
            >
              <FiBold size={14} />
            </button>
            <button
              type="button"
              onClick={() => insertFormatting("*", "*", "italic text")}
              className="p-1.5 rounded-md text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-200/70 dark:hover:bg-zinc-800 transition-colors"
              title="Italic"
            >
              <FiItalic size={14} />
            </button>
            <button
              type="button"
              onClick={() => insertFormatting("## ", "", "Section Heading")}
              className="px-2 py-1 rounded-md text-xs font-serif font-bold text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-200/70 dark:hover:bg-zinc-800 transition-colors"
              title="Heading 2"
            >
              H2
            </button>
            <button
              type="button"
              onClick={() => insertFormatting("### ", "", "Subheading")}
              className="px-2 py-1 rounded-md text-xs font-serif font-bold text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-200/70 dark:hover:bg-zinc-800 transition-colors"
              title="Heading 3"
            >
              H3
            </button>
            <button
              type="button"
              onClick={() => insertFormatting("> ", "", "Quote text here")}
              className="px-2 py-1 rounded-md text-xs font-serif italic text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-200/70 dark:hover:bg-zinc-800 transition-colors"
              title="Blockquote"
            >
              “ Quote
            </button>
            <button
              type="button"
              onClick={() => insertFormatting("- ", "", "List item")}
              className="p-1.5 rounded-md text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-200/70 dark:hover:bg-zinc-800 transition-colors"
              title="Bullet list"
            >
              <FiList size={14} />
            </button>
            <button
              type="button"
              onClick={() => insertFormatting("`", "`", "code")}
              className="p-1.5 rounded-md text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-200/70 dark:hover:bg-zinc-800 transition-colors font-mono"
              title="Inline Code"
            >
              <FiCode size={14} />
            </button>
            <button
              type="button"
              onClick={() => insertFormatting("```javascript\n", "\n```", "// code here")}
              className="px-2 py-1 rounded-md text-xs font-mono text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-200/70 dark:hover:bg-zinc-800 transition-colors"
              title="Code Block"
            >
              {"{ }"} Code
            </button>
            <button
              type="button"
              onClick={() => insertFormatting("[", "](https://example.com)", "link title")}
              className="p-1.5 rounded-md text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-200/70 dark:hover:bg-zinc-800 transition-colors"
              title="Add Link"
            >
              <FiLink size={14} />
            </button>
            <button
              type="button"
              onClick={() => insertFormatting("![Alt text](", ")", "https://images.unsplash.com/photo-...")}
              className="p-1.5 rounded-md text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-200/70 dark:hover:bg-zinc-800 transition-colors"
              title="Embed Image"
            >
              <FiImage size={14} />
            </button>

            <div className="h-4 w-px bg-zinc-200 dark:bg-zinc-800 mx-1" />

            {/* Template Dropdown */}
            <div className="relative" ref={templateRef}>
              <button
                type="button"
                onClick={() => setShowTemplates((s) => !s)}
                className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-zinc-200/70 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white transition-colors"
              >
                <FiFileText size={12} />
                <span>Templates</span>
                <FiChevronDown size={11} />
              </button>
              {showTemplates && (
                <div className="absolute left-0 top-full mt-1 w-48 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg shadow-lg py-1 z-50">
                  {TEMPLATES.map((tmpl) => (
                    <button
                      type="button"
                      key={tmpl.name}
                      onClick={() => applyTemplate(tmpl)}
                      className="w-full text-left px-3 py-2 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-200 text-xs transition-colors"
                    >
                      {tmpl.name}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowCheatsheet(true)}
              className="p-1.5 rounded-md text-zinc-500 hover:text-zinc-950 dark:hover:text-white transition-colors"
              title="Markdown Cheatsheet"
            >
              <FiHelpCircle size={14} />
            </button>

            {!isEditing && (title.trim() || content.trim()) && (
              <button
                type="button"
                onClick={clearDraft}
                className="p-1.5 rounded-md text-zinc-400 hover:text-rose-500 transition-colors"
                title="Reset Draft"
              >
                <FiRotateCcw size={13} />
              </button>
            )}
          </div>

          {/* Right: Font Selector & Live Metrics */}
          <div className="flex items-center gap-3 text-zinc-500 dark:text-zinc-400 text-xs">
            <div className="flex items-center gap-0.5 bg-zinc-200/70 dark:bg-zinc-900 p-0.5 rounded-md border border-zinc-200 dark:border-zinc-800">
              {[
                { id: "sans", label: "Sans", cls: "font-sans" },
                { id: "serif", label: "Serif", cls: "font-serif" },
                { id: "mono", label: "Mono", cls: "font-mono" },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFontFamily(f.id)}
                  className={`px-2 py-0.5 rounded text-[11px] font-medium transition-colors ${f.cls} ${
                    fontFamily === f.id
                      ? "bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-2xs"
                      : "text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <span className="font-mono tabular-nums">{wc} words</span>
            <span className="hidden sm:flex items-center gap-1 font-mono tabular-nums">
              <FiClock size={11} /> {rt}
            </span>

            <button
              type="button"
              onClick={toggleFullscreen}
              className="p-1.5 rounded-md text-zinc-500 hover:text-zinc-950 dark:hover:text-white transition-colors"
              title={isFullscreen ? "Exit Fullscreen" : "Fullscreen Mode"}
            >
              {isFullscreen ? <FiMinimize2 size={13} /> : <FiMaximize2 size={13} />}
            </button>
          </div>
        </div>
      </div>

      {/* ── Markdown Cheatsheet Modal ── */}
      {showCheatsheet && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="w-full max-w-md bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-200 dark:border-zinc-800">
              <h3 className="font-serif font-bold text-base text-zinc-950 dark:text-white flex items-center gap-2">
                <FiHelpCircle className="text-zinc-500" /> Markdown Reference
              </h3>
              <button
                type="button"
                onClick={() => setShowCheatsheet(false)}
                className="p-1 rounded-md text-zinc-400 hover:text-zinc-900 dark:hover:text-white"
              >
                <FiX size={16} />
              </button>
            </div>
            <div className="space-y-1.5 text-xs font-mono">
              {[
                ["# Heading 1", "Title"],
                ["## Heading 2", "Section"],
                ["**Bold**", "Strong"],
                ["*Italic*", "Emphasis"],
                ["> Quote", "Blockquote"],
                ["- List item", "Bullet list"],
                ["`inline code`", "Code"],
                ["[Label](https://...)", "Link"],
              ].map(([syntax, desc]) => (
                <div
                  key={syntax}
                  className="flex justify-between px-3 py-2 rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200/70 dark:border-zinc-800"
                >
                  <span className="text-zinc-900 dark:text-zinc-100">{syntax}</span>
                  <span className="text-zinc-500">{desc}</span>
                </div>
              ))}
            </div>
            <div className="text-[11px] text-zinc-500 flex items-center justify-between pt-1">
              <span>Tip: Ctrl/Cmd + Enter to publish</span>
              <button
                type="button"
                onClick={() => setShowCheatsheet(false)}
                className="px-4 py-1.5 bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 font-semibold rounded-lg text-xs"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Main Studio Grid ── */}
      <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Mobile View Toggle */}
        <div className="md:hidden flex items-center justify-center mb-4">
          <div className="inline-flex p-1 rounded-lg bg-zinc-200/70 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-xs font-semibold">
            {["write", "preview"].map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setViewMode(m)}
                className={`px-4 py-1.5 rounded-md capitalize transition-colors ${
                  viewMode === m
                    ? "bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-2xs"
                    : "text-zinc-500"
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        <div
          className={`grid grid-cols-1 gap-6 items-start ${
            showInspector ? "xl:grid-cols-[minmax(0,1fr)_320px]" : ""
          }`}
        >
          {/* Left: Editor / Preview Workspace */}
          <div
            className={`grid grid-cols-1 gap-6 items-start ${
              viewMode === "split" ? "md:grid-cols-2" : ""
            }`}
          >
            {/* Write Pane */}
            {(viewMode === "write" || viewMode === "split") && (
              <div className="p-5 sm:p-7 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-xs space-y-4">
                <textarea
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Article headline..."
                  maxLength={200}
                  rows={2}
                  className="w-full text-2xl sm:text-3xl font-bold font-serif text-zinc-950 dark:text-white bg-transparent border-none outline-none resize-none placeholder-zinc-300 dark:placeholder-zinc-700 leading-tight focus:ring-0"
                />

                <textarea
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  placeholder="Subtitle or brief excerpt (optional)..."
                  maxLength={500}
                  rows={2}
                  className="w-full text-sm text-zinc-600 dark:text-zinc-400 bg-transparent border-none outline-none resize-none placeholder-zinc-300 dark:placeholder-zinc-700 leading-relaxed focus:ring-0"
                />

                <div className="h-px bg-zinc-200 dark:bg-zinc-800" />

                <textarea
                  ref={textareaRef}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  onKeyDown={handleEditorKeyDown}
                  placeholder={
                    "Write your story in Markdown...\n\nSupports headings, code blocks, tables, quotes, and links."
                  }
                  rows={22}
                  className={`w-full text-sm sm:text-[15px] ${fontClass} text-zinc-900 dark:text-zinc-100 bg-transparent border-none outline-none resize-y placeholder-zinc-400 dark:placeholder-zinc-600 leading-relaxed focus:ring-0`}
                />
              </div>
            )}

            {/* Preview Pane */}
            {(viewMode === "preview" || viewMode === "split") && (
              <div className="p-5 sm:p-7 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-xs min-h-[540px]">
                <div className="flex items-center justify-between pb-3.5 mb-5 border-b border-zinc-200 dark:border-zinc-800">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                    Preview
                  </span>
                  <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                    <span className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300">
                      {category}
                    </span>
                    <span>•</span>
                    <span className="font-mono text-[11px]">{rt}</span>
                  </div>
                </div>

                {imageUrl && isValidUrl(imageUrl) && (
                  <div className="relative aspect-[16/9] rounded-lg overflow-hidden mb-5 bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800">
                    <img
                      src={imageUrl}
                      alt="Story preview"
                      className="w-full h-full object-cover"
                      onError={(e) => (e.target.style.display = "none")}
                    />
                  </div>
                )}

                <h1 className="text-2xl sm:text-3xl font-bold font-serif text-zinc-950 dark:text-white leading-tight mb-3">
                  {title || <span className="text-zinc-300 dark:text-zinc-700">Untitled Story</span>}
                </h1>

                {subtitle && (
                  <p className="text-sm sm:text-base text-zinc-600 dark:text-zinc-400 leading-relaxed mb-6 border-l-2 border-zinc-300 dark:border-zinc-700 pl-3">
                    {subtitle}
                  </p>
                )}

                <div className="prose prose-zinc dark:prose-invert max-w-none text-zinc-800 dark:text-zinc-300 leading-relaxed prose-headings:font-serif prose-headings:font-bold prose-headings:text-zinc-950 dark:prose-headings:text-white prose-blockquote:border-l-2 prose-blockquote:border-blue-600 dark:prose-blockquote:border-blue-500 prose-blockquote:pl-4 prose-code:text-blue-700 dark:prose-code:text-sky-300 prose-code:bg-zinc-100 dark:prose-code:bg-zinc-800/60 prose-code:px-1.5 prose-code:py-0.5 prose-code:rounded prose-pre:bg-zinc-950 prose-pre:border prose-pre:border-zinc-800 prose-img:rounded-lg">
                  {content ? (
                    <ReactMarkdown
                      remarkPlugins={[remarkGfm]}
                      components={{
                        a: ({ href, children, ...props }) => {
                          const safeHref =
                            typeof href === "string" && /^(https?:\/\/|\/|#)/i.test(href)
                              ? href
                              : "#";
                          return (
                            <a
                              href={safeHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-blue-600 dark:text-blue-400 underline underline-offset-4 hover:text-blue-700"
                              {...props}
                            >
                              {children} ↗
                            </a>
                          );
                        },
                      }}
                    >
                      {content}
                    </ReactMarkdown>
                  ) : (
                    <p className="text-zinc-400 dark:text-zinc-600 italic text-sm">
                      Start typing in the editor to see the live rendered output...
                    </p>
                  )}
                </div>

                {tags.length > 0 && (
                  <div className="mt-8 pt-4 border-t border-zinc-200 dark:border-zinc-800 flex flex-wrap gap-1.5">
                    {tags.map((t) => (
                      <span
                        key={t}
                        className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400"
                      >
                        #{t}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right: Publish & Metadata Inspector Sidebar */}
          {showInspector && (
            <aside className="p-5 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-xs space-y-5 xl:sticky xl:top-24">
              <div className="flex items-center justify-between pb-3 border-b border-zinc-200 dark:border-zinc-800">
                <span className="text-xs font-bold uppercase tracking-wider text-zinc-700 dark:text-zinc-300">
                  Publish Settings
                </span>
                <button
                  type="button"
                  onClick={() => setShowInspector(false)}
                  className="text-xs text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
                >
                  Hide
                </button>
              </div>

              {/* Category */}
              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5">
                  Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg text-xs bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-zinc-400 dark:focus:border-zinc-600 transition-colors"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              {/* Cover Image URL */}
              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5">
                  Cover Image URL
                </label>
                <div className="relative">
                  <FiImage className="absolute left-3 top-2.5 text-zinc-400" size={13} />
                  <input
                    type="url"
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    placeholder="https://images.unsplash.com/..."
                    className={`w-full pl-8 pr-3 py-2 rounded-lg text-xs bg-zinc-50 dark:bg-zinc-950 border transition-colors ${
                      imageUrl && !isValidUrl(imageUrl)
                        ? "border-rose-400 dark:border-rose-500"
                        : "border-zinc-200 dark:border-zinc-800"
                    } text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 focus:outline-none focus:border-zinc-400 dark:focus:border-zinc-600`}
                  />
                </div>
                {imageUrl && isValidUrl(imageUrl) && (
                  <div className="mt-2 relative rounded-lg overflow-hidden h-28 border border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-950">
                    <img
                      src={imageUrl}
                      alt="Cover Preview"
                      className="w-full h-full object-cover"
                      onError={(e) => (e.target.style.display = "none")}
                    />
                    <button
                      type="button"
                      onClick={() => setImageUrl("")}
                      className="absolute top-1.5 right-1.5 p-1 rounded-md bg-zinc-950/80 text-white hover:bg-zinc-950"
                      title="Remove cover image"
                    >
                      <FiX size={12} />
                    </button>
                  </div>
                )}
              </div>

              {/* Video URL */}
              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5">
                  Video URL <span className="font-normal text-zinc-400">(optional)</span>
                </label>
                <div className="relative">
                  <FiVideo className="absolute left-3 top-2.5 text-zinc-400" size={13} />
                  <input
                    type="url"
                    value={videoUrl}
                    onChange={(e) => setVideoUrl(e.target.value)}
                    placeholder="YouTube, Vimeo, or MP4 link..."
                    className={`w-full pl-8 pr-3 py-2 rounded-lg text-xs bg-zinc-50 dark:bg-zinc-950 border transition-colors ${
                      videoUrl && !isValidUrl(videoUrl)
                        ? "border-rose-400 dark:border-rose-500"
                        : "border-zinc-200 dark:border-zinc-800"
                    } text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 focus:outline-none focus:border-zinc-400 dark:focus:border-zinc-600`}
                  />
                </div>
                {videoUrl && isValidUrl(videoUrl) && (
                  <p className="mt-1.5 text-[11px] text-emerald-600 dark:text-emerald-400 font-medium flex items-center gap-1">
                    <FiCheck size={11} /> Video link valid
                  </p>
                )}
              </div>

              {/* Tags Picker */}
              <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800">
                <LabelPicker selectedLabels={tags} onChange={setTags} />
              </div>

              {/* Document Metrics */}
              <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800 grid grid-cols-2 gap-2 text-xs">
                <div className="p-2.5 rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800">
                  <div className="text-[10px] uppercase tracking-wider text-zinc-400 font-semibold">
                    Words
                  </div>
                  <div className="font-mono font-bold text-zinc-900 dark:text-white mt-0.5">
                    {wc}
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800">
                  <div className="text-[10px] uppercase tracking-wider text-zinc-400 font-semibold">
                    Read Time
                  </div>
                  <div className="font-mono font-bold text-zinc-900 dark:text-white mt-0.5">
                    {rt}
                  </div>
                </div>
              </div>
            </aside>
          )}
        </div>
      </main>
    </div>
  );
}
