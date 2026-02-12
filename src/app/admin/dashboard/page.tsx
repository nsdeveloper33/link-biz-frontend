"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Copy } from "lucide-react";

import { useAuth } from "@/lib/auth/useAuth";
import { api, authHeaders } from "@/lib/api/client";
import type { BusinessListResponse } from "@/lib/business/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function AdminDashboardPage() {
  const router = useRouter();
  const { user, token, isLoading, logout } = useAuth();

  const { data, isLoading: listLoading } = useQuery({
    queryKey: ["admin", "businesses", token],
    queryFn: async () => {
      const { data: res } = await api.get<BusinessListResponse>("/api/business", {
        headers: authHeaders(token),
      });
      return res;
    },
    enabled: !!token && user?.role === "ADMIN",
  });

  useEffect(() => {
    if (isLoading) return;
    if (!user || !token) {
      router.replace("/login");
      return;
    }
    if (user.role !== "ADMIN") {
      router.replace("/dashboard");
    }
  }, [isLoading, user, token, router]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12 text-muted-foreground">
        Loading...
      </div>
    );
  }

  if (!user || !token || user.role !== "ADMIN") {
    return null;
  }

  const businesses = data?.businesses ?? [];

  const getPublicUrl = (slug: string) => {
    if (typeof window === "undefined") return `/b/${slug}`;
    return `${window.location.origin}/b/${slug}`;
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-foreground">Admin Dashboard</h1>
        <p className="text-sm text-muted-foreground">Welcome, {user.name} (Admin).</p>
      </div>

      <section>
        <h2 className="mb-3 text-lg font-medium text-foreground">All businesses</h2>
        {listLoading ? (
          <p className="text-muted-foreground">Loading businesses...</p>
        ) : businesses.length === 0 ? (
          <p className="text-muted-foreground">No businesses yet.</p>
        ) : (
          <div className="space-y-3">
            {businesses.map((b) => (
              <Card key={b.id} className="border-border bg-card">
                <CardHeader className="py-3">
                  <CardTitle className="text-base text-card-foreground">Business details</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 py-0 pb-3 text-sm text-muted-foreground">
                  <div>
                    <p className="text-xs font-medium text-muted-foreground">Business name</p>
                    <p className="text-foreground">{b.name}</p>
                  </div>

                  {b.phone && (
                    <div>
                      <p className="text-xs font-medium text-muted-foreground">Phone</p>
                      <p className="text-foreground">{b.phone}</p>
                    </div>
                  )}

                  {b.description && (
                    <div>
                      <p className="text-xs font-medium text-muted-foreground">Description</p>
                      <p className="line-clamp-2">{b.description}</p>
                    </div>
                  )}

                  {b.owner && (
                    <div>
                      <p className="text-xs font-medium text-muted-foreground">Owner</p>
                      <p className="text-foreground">
                        {b.owner.name} ({b.owner.email})
                      </p>
                    </div>
                  )}

                  <div>
                    <p className="text-xs font-medium text-muted-foreground">Business landing page link</p>
                    <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                      <a
                        href={getPublicUrl(b.slug)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="truncate hover:underline"
                      >
                        {getPublicUrl(b.slug)}
                      </a>
                      <button
                        type="button"
                        aria-label="Copy public page link"
                        className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded border border-border bg-background text-muted-foreground hover:bg-muted"
                        onClick={() => {
                          const url = getPublicUrl(b.slug);
                          navigator.clipboard.writeText(url).catch(() => {
                            // ignore copy error in admin view
                          });
                        }}
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
