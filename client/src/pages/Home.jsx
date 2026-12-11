import { useState, useEffect } from "react";
import HeroSection from "../components/home/HeroSection";
import RecentBlogsSection from "../components/home/RecentBlogsSection";
import CTASection from "../components/home/CTASection";
import { getCachedPosts, fetchPostsWithCache } from "../utils/postsCache";

const HOME_UNIFIED_CACHE_KEY = "home_unified_posts_11";

function Home() {
  document.title = "Blogsify — The Journal of Modern Ideas";

  const cached = getCachedPosts(HOME_UNIFIED_CACHE_KEY);
  const [allPosts, setAllPosts] = useState(cached?.posts || []);
  const [loading, setLoading] = useState(!(cached?.posts?.length > 0));

  useEffect(() => {
    let isMounted = true;
    const url = `${import.meta.env.VITE_BASE_URL}/api/posts?limit=11&mode=snippet&noCount=true`;

    fetchPostsWithCache(url, HOME_UNIFIED_CACHE_KEY, (freshData) => {
      if (!isMounted) return;
      const posts = freshData?.posts || [];
      if (posts.length > 0) {
        setAllPosts(posts);
      }
      setLoading(false);
    })
      .then((data) => {
        if (!isMounted) return;
        const posts = data?.posts || [];
        if (posts.length > 0) {
          setAllPosts(posts);
        }
        setLoading(false);
      })
      .catch(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const heroPosts = allPosts.slice(0, 5);
  const recentPosts = allPosts.length > 5 ? allPosts.slice(5, 11) : allPosts.slice(0, 6);

  return (
    <div className="min-h-screen overflow-x-clip bg-zinc-50 dark:bg-[#09090b] text-zinc-900 dark:text-zinc-100 transition-colors">
      <HeroSection sharedInitialPosts={heroPosts} sharedLoading={loading} />
      <RecentBlogsSection sharedInitialPosts={recentPosts} sharedLoading={loading} />
      <CTASection />
    </div>
  );
}

export default Home;
