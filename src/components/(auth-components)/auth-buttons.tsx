
"use client";

import { FormEvent, useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";

export default function CredentialsLogin() {
  const router = useRouter();

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (loading) return;

    setError("");
    setLoading(true);

    try {
      const result = await signIn("credentials", {
        identifier: identifier.trim(),
        password,
        redirect: false,
        redirectTo: "/dashboard",
      });

      if (!result || result.error || !result.ok) {
        setError("Invalid email/username or password.");
        return;
      }

      router.push(result.url || "/dashboard");
      router.refresh();
    } catch {
      setError("Unable to sign in. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">

      {/* Identifier */}
      <div>
        <label
          htmlFor="identifier"
          className="mb-2 block text-xs font-semibold text-slate-700"
        >
          Email or Username
        </label>

        <div className="relative">
          <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-slate-400">
            <svg viewBox="0 0 24 24" fill="none" className="h-[18px] w-[18px]" stroke="currentColor" strokeWidth="1.7">
              <rect x="3" y="5" width="18" height="14" rx="3" />
              <path d="m4 7 8 6 8-6" />
            </svg>
          </span>

          <input
            id="identifier"
            name="identifier"
            type="text"
            autoComplete="username"
            value={identifier}
            onChange={(event) => setIdentifier(event.target.value)}
            placeholder="Enter your email or username"
            required
            disabled={loading}
            className="h-11 w-full rounded-lg border border-slate-200 bg-white pl-10 pr-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 hover:border-purple-300 focus:border-purple-500 focus:ring-4 focus:ring-purple-100 disabled:cursor-not-allowed disabled:bg-slate-50"
          />
        </div>
      </div>

      {/* Password */}
      <div>
        <div className="mb-2 flex items-center justify-between">
          <label
            htmlFor="password"
            className="block text-xs font-semibold text-slate-700"
          >
            Password
          </label>

          <a
            href="/forgot-password"
            className="text-xs font-semibold text-purple-700 transition hover:text-pink-600"
          >
            Forgot password?
          </a>
        </div>

        <div className="relative">
          <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-slate-400">
            <svg viewBox="0 0 24 24" fill="none" className="h-[18px] w-[18px]" stroke="currentColor" strokeWidth="1.7">
              <rect x="4" y="10" width="16" height="11" rx="2" />
              <path d="M8 10V7a4 4 0 0 1 8 0v3" />
            </svg>
          </span>

          <input
            id="password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Enter your password"
            required
            disabled={loading}
            className="h-11 w-full rounded-lg border border-slate-200 bg-white pl-10 pr-11 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 hover:border-purple-300 focus:border-purple-500 focus:ring-4 focus:ring-purple-100 disabled:cursor-not-allowed disabled:bg-slate-50"
          />

          <button
            type="button"
            onClick={() => setShowPassword((previous) => !previous)}
            disabled={loading}
            aria-label={showPassword ? "Hide password" : "Show password"}
            aria-pressed={showPassword}
            className="absolute inset-y-0 right-3 flex items-center text-slate-400 transition hover:text-purple-700"
          >
            {showPassword ? (
              <svg viewBox="0 0 24 24" fill="none" className="h-[18px] w-[18px]" stroke="currentColor" strokeWidth="1.7">
                <path d="M3 3l18 18" />
                <path d="M10.6 10.6a2 2 0 0 0 2.8 2.8" />
                <path d="M9.9 5.2A10.8 10.8 0 0 1 12 5c5 0 9 5 9 7s-1.5 3.8-4 5.2M6.2 6.2C3.5 7.7 2 10.2 2 12c0 2 4 7 10 7 1.2 0 2.3-.2 3.3-.6" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" fill="none" className="h-[18px] w-[18px]" stroke="currentColor" strokeWidth="1.7">
                <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
                <circle cx="12" cy="12" r="3" />
              </svg>
            )}
          </button>
        </div>
      </div>

      {/* Error message */}
      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-100 bg-red-50 px-3 py-2.5 text-xs font-medium text-red-600"
        >
          {error}
        </div>
      )}

      {/* Submit */}
      <button
        type="submit"
        disabled={loading || !identifier.trim() || !password}
        className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-purple-700 to-purple-600 text-sm font-semibold text-white shadow-md shadow-purple-200 transition hover:from-purple-800 hover:to-pink-600 hover:shadow-lg focus:outline-none focus:ring-4 focus:ring-purple-200 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {loading ? (
          <>
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
            Signing in...
          </>
        ) : (
          <>
            Sign in to your account

            <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4" stroke="currentColor" strokeWidth="2">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </>
        )}
      </button>
    </form>
  );
}



 
 


export function AzureLoginButton() {
  const [loading, setLoading] = useState(false);

  const callbackUrl = "/dashboard";

  async function handleAzureLogin() {
    if (loading) return;

    setLoading(true);

    try {
      await signIn("azure-ad", { callbackUrl });
    } catch (error) {
      console.error("Microsoft login failed:", error);
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleAzureLogin}
      disabled={loading}
      className="
        group flex w-full items-center justify-center gap-3
        rounded-lg border border-gray-200
        bg-white px-5 py-3.5
        text-sm font-semibold text-gray-700
        shadow-sm
        transition-all duration-200
        hover:border-purple-300
        hover:bg-purple-50/40
        hover:text-purple-700
        hover:shadow-md
        active:scale-[0.99]
        disabled:cursor-not-allowed
        disabled:opacity-60
        focus:outline-none
        focus:ring-4 focus:ring-purple-100
      "
    >
      {loading ? (
        <>
          <svg
            className="h-5 w-5 animate-spin text-purple-600"
            viewBox="0 0 24 24"
            fill="none"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
            />
          </svg>

          <span>Connecting to Microsoft...</span>
        </>
      ) : (
        <>
          <svg
            viewBox="0 0 24 24"
            className="h-5 w-5 shrink-0"
            aria-hidden="true"
          >
            <path fill="#F25022" d="M1 1h10.5v10.5H1z" />
            <path fill="#7FBA00" d="M12.5 1H23v10.5H12.5z" />
            <path fill="#00A4EF" d="M1 12.5h10.5V23H1z" />
            <path fill="#FFB900" d="M12.5 12.5H23V23H12.5z" />
          </svg>

          <span>Continue with Microsoft</span>

          <svg
            className="ml-auto h-4 w-4 text-gray-400 transition-transform duration-200 group-hover:translate-x-1 group-hover:text-purple-600"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M5 12h14m-6-6 6 6-6 6"
            />
          </svg>
        </>
      )}
    </button>
  );
}
