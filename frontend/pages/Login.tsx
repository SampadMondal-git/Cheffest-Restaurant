import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useRef, useState } from "react";
import { CircleAlert, Eye, EyeOff, X } from "lucide-react";
import { useAuth } from "../src/contexts/useAuth";

const Login = () => {
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { login } = useAuth();
  const isSessionExpired = searchParams.get("reason") === "expired";
  const requiresSignIn = searchParams.get("reason") === "required";

  const showToast = (message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 4000);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (!identifier.trim() || !password.trim()) {
      showToast("Please enter your email/phone and password.");
      return;
    }

    try {
      await login(identifier.trim(), password, rememberMe);
      setIdentifier("");
      setPassword("");
      setRememberMe(false);
      navigate("/");
    } catch (error: unknown) {
      const responseMessage =
        typeof error === "object" &&
        error !== null &&
        "response" in error &&
        typeof (error as { response?: { data?: { message?: string } } }).response?.data?.message === "string"
          ? (error as { response?: { data?: { message?: string } } }).response?.data?.message
          : null;

      const message = responseMessage || "Login failed. Please check your email/number and password.";
      console.error(error);
      showToast(message);
    }
  };

  return (
    <div className="flex min-h-[70vh] w-full flex-col items-center justify-center px-4 py-8 text-center sm:px-6 lg:px-8">
      {(isSessionExpired || requiresSignIn) && (
        <div
          role="status"
          aria-live="polite"
          className="mb-5 flex w-full max-w-3xl items-start gap-3 rounded-xl border border-orange-100 bg-orange-50 p-4 text-left shadow-sm sm:px-5"
        >
          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-orange-100 text-[#ff9900]">
            <CircleAlert className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <p className="font-semibold text-gray-800">
              {isSessionExpired ? "Your session has expired" : "Sign-in required"}
            </p>
            <p className="mt-1 text-sm leading-5 text-gray-600">
              {isSessionExpired
                ? "Please sign in again to continue."
                : "Please sign in to access the page you requested."}
            </p>
          </div>
        </div>
      )}
      {toastMessage && (
        <div
          role="alert"
          aria-live="assertive"
          className="fixed left-1/2 top-6 z-50 flex w-[min(92vw,440px)] -translate-x-1/2 items-start gap-3 rounded-2xl border border-red-200 bg-white p-4 text-red-700 shadow-xl shadow-red-950/10"
        >
          <CircleAlert className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <div className="flex-1">
            <p className="font-semibold">Unable to sign in</p>
            <p className="mt-1 text-sm text-gray-600">{toastMessage}</p>
          </div>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            aria-label="Close login error"
            className="rounded-lg p-1 text-gray-400 transition hover:bg-red-50 hover:text-red-700"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Login form – unchanged except the heading */}
      <div className="w-full max-w-3xl flex flex-col gap-6 rounded-md border border-orange-100 bg-[#fff6ea] p-6 shadow-lg sm:p-8 lg:p-12">
        {/* ========== UPDATED HEADING – simple, fresh, no extra stuff ========== */}
        <div className="mx-auto flex w-fit items-center gap-3">
          <div className="h-8 w-1 rounded-full bg-[#ff9900]" />

          <h3 className="text-xl font-extrabold uppercase tracking-[0.3rem] text-gray-800">
            <span className="text-[#ff9900]">Log</span>in
          </h3>
        </div>
        {/* ================================================================== */}

        <h1 className="text-2xl text-center font-bold sm:text-2xl lg:text-3xl">
          Sign in to your account
        </h1>

        <div className="form w-full">
          <form
            className="mx-auto flex w-full max-w-sm flex-col gap-4"
            onSubmit={handleSubmit}
          >
            <input
              type="text"
              placeholder="Email or Phone number"
              name="email"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              className="w-full border border-gray-300 rounded-md px-4 py-3 focus:outline-none focus:ring-2 focus:ring-orange-400"
              required
            />

            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                placeholder="Password"
                name="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full border border-gray-300 rounded-md px-4 py-3 pr-12 focus:outline-none focus:ring-2 focus:ring-orange-400"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                title={showPassword ? "Hide password" : "Show password"}
                className="absolute inset-y-0 right-0 flex items-center px-4 text-gray-500 hover:text-gray-800 cursor-pointer"
              >
                {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
              </button>
            </div>

            <div className="flex flex-col gap-3 text-sm sm:flex-row sm:items-center sm:justify-between">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  name="remember"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                />
                Remember me
              </label>

              <Link
                to="/forgot-password"
                className="text-orange-500 hover:underline text-sm"
              >
                Forgot password?
              </Link>
            </div>

            <button
              type="submit"
              className="mt-4 bg-[#ff9900] text-white font-semibold py-3 rounded-md hover:bg-[#ff8800] transition cursor-pointer"
            >
              Sign In
            </button>

            <p className="text-sm">
              Don&apos;t have an account?{" "}
              <Link
                to="/signup"
                className="text-orange-500 hover:underline"
              >
                Sign Up
              </Link>
            </p>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Login;