import type { NextAuthConfig } from "next-auth";
import { providers } from "./providers";

export const authOptions = {
  providers,

  // Session configuration
  session: {
    strategy: "jwt",
    maxAge: 8 * 60 * 60, // 8 hours
  },

  // Custom authentication pages
  pages: {
    signIn: "/login",
    error: "/login",
  },
} satisfies NextAuthConfig;