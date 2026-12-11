import { useState, useEffect, useRef } from "react";
import { GoogleLogin } from "@react-oauth/google";
import axios from "axios";
import { toast } from "react-toastify";
import { useTheme } from "../../context/ThemeContext";

export default function GoogleAuthButton({ onLoginSuccess, text = "signin_with" }) {
  const [loading, setLoading] = useState(false);
  const [btnWidth, setBtnWidth] = useState(320);
  const wrapperRef = useRef(null);
  const { resolvedTheme } = useTheme();
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

  useEffect(() => {
    const el = wrapperRef.current;
    if (!el) return;

    const updateWidth = () => {
      const w = Math.floor(el.offsetWidth);
      if (w > 0) setBtnWidth(Math.min(400, Math.max(220, w)));
    };
    updateWidth();

    if (typeof ResizeObserver !== "undefined") {
      const ro = new ResizeObserver(updateWidth);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener("resize", updateWidth);
    return () => window.removeEventListener("resize", updateWidth);
  }, []);

  const handleCredentialResponse = async (credentialResponse) => {
    if (!credentialResponse?.credential) {
      toast.error("Google authentication failed. No token received.");
      return;
    }

    setLoading(true);
    try {
      const res = await axios.post(
        `${import.meta.env.VITE_BASE_URL}/api/auth/google`,
        { credential: credentialResponse.credential }
      );

      if (res.data?.token) {
        onLoginSuccess(res.data.token, res.data.user);
      } else {
        toast.error("Google login failed. Please try again.");
      }
    } catch (err) {
      console.error("Google login error:", err);
      toast.error(
        err.response?.data?.message ||
          "Could not authenticate with Google. Please check your credentials."
      );
    } finally {
      setLoading(false);
    }
  };

  if (!clientId) {
    return (
      <button
        type="button"
        onClick={() =>
          toast.info("Please configure VITE_GOOGLE_CLIENT_ID to enable Google Sign-In.")
        }
        className="w-full h-10 flex items-center justify-center gap-2.5 px-4 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 font-semibold text-xs sm:text-sm transition-colors"
      >
        <span>Continue with Google</span>
      </button>
    );
  }

  return (
    <div ref={wrapperRef} className="w-full">
      {loading ? (
        <div className="w-full h-10 flex items-center justify-center gap-2.5 px-4 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-zinc-700 dark:text-zinc-300 text-xs font-semibold">
          <span className="w-3.5 h-3.5 border-2 border-zinc-400 border-t-zinc-900 dark:border-t-white rounded-full animate-spin" />
          <span>Verifying Google account...</span>
        </div>
      ) : (
        <div className="w-full flex justify-center overflow-hidden rounded-lg">
          <GoogleLogin
            onSuccess={handleCredentialResponse}
            onError={() => toast.error("Google sign-in was cancelled or failed.")}
            theme={resolvedTheme === "dark" ? "filled_black" : "outline"}
            size="large"
            width={btnWidth}
            text={text}
            shape="rectangular"
          />
        </div>
      )}
    </div>
  );
}
