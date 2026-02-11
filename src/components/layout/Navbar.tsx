"use client";

import Link from "next/link";
import { useAuth } from "@/lib/auth/useAuth";

export function Navbar() {
  const { user, token, logout, isLoading } = useAuth();

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/80">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="font-semibold text-foreground hover:text-primary">
          LinkBiz
        </Link>
        <nav className="flex items-center gap-4">
          {!isLoading && (
            <>
              {user && token ? (
                <>
                  <span className="text-sm text-muted-foreground">{user.name}</span>
                  <button
                    type="button"
                    onClick={logout}
                    className="text-sm font-medium text-muted-foreground hover:text-foreground"
                  >
                    Log out
                  </button>
                </>
              ) : (
                <>
                  <Link
                    href="/login"
                    className="text-sm font-medium text-muted-foreground hover:text-foreground"
                  >
                    Login
                  </Link>
                  <Link
                    href="/register"
                    className="rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground hover:bg-primary/90"
                  >
                    Sign up
                  </Link>
                </>
              )}
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
