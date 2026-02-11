"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";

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
                  <CardTitle className="text-base text-card-foreground">{b.name}</CardTitle>
                  <p className="text-sm text-muted-foreground">/{b.slug}</p>
                </CardHeader>
                <CardContent className="space-y-1 py-0 pb-3 text-sm text-muted-foreground">
                  {b.phone && <p>Phone: {b.phone}</p>}
                  {b.description && <p className="line-clamp-2">{b.description}</p>}
                  {b.owner && (
                    <p className="mt-1">
                      Owner: {b.owner.name} ({b.owner.email})
                    </p>
                  )}
                  <a
                    href={`/b/${b.slug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block font-medium text-primary hover:underline"
                  >
                    View public page →
                  </a>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
