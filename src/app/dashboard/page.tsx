"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Copy } from "lucide-react";
import * as z from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { useAuth } from "@/lib/auth/useAuth";
import axios from "axios";
import { api, authHeaders, getApiErrorMessage } from "@/lib/api/client";
import type { Business, CreateBusinessPayload, UpdateBusinessPayload } from "@/lib/business/types";
import type { BusinessResponse } from "@/lib/business/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

const createSchema = z.object({
  name: z.string().min(2, "Name at least 2 characters").max(120, "Name at most 120 characters"),
  phone: z.string().min(1, "Phone is required").max(30, "Phone at most 30 characters"),
  description: z.string().max(2000).optional(),
  logoUrl: z.string().url("Invalid URL").max(2048).optional().or(z.literal("")),
});
const updateSchema = z.object({
  name: z.string().min(2, "Name at least 2 characters").max(120, "Name at most 120 characters"),
  phone: z.string().min(1, "Phone is required").max(30, "Phone at most 30 characters"),
  description: z.string().max(2000).optional(),
  logoUrl: z.string().url("Invalid URL").max(2048).optional().or(z.literal("")),
});

type CreateValues = z.infer<typeof createSchema>;
type UpdateValues = z.infer<typeof updateSchema>;

function useMyBusiness(token: string | null) {
  return useQuery({
    queryKey: ["business", "me", token],
    queryFn: async (): Promise<Business | null> => {
      try {
        const { data } = await api.get<BusinessResponse>("/api/business/me", {
          headers: authHeaders(token),
        });
        return data.business as Business;
      } catch (err) {
        if (axios.isAxiosError(err) && err.response?.status === 404) return null;
        throw err;
      }
    },
    enabled: !!token,
  });
}

export default function DashboardPage() {
  const router = useRouter();
  const { user, token, isLoading: authLoading, logout } = useAuth();
  const queryClient = useQueryClient();
  const { data: business, isLoading: businessLoading } = useMyBusiness(token);
  const [editing, setEditing] = useState(false);

  const createLogoFileInputRef = useRef<HTMLInputElement | null>(null);
  const updateLogoFileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (editing && business) {
      updateForm.reset({
        name: business.name,
        phone: business.phone ?? "",
        description: business.description ?? "",
        logoUrl: business.logoUrl ?? "",
      });
    }
  }, [editing, business]);

  useEffect(() => {
    if (!authLoading && (!user || !token)) {
      router.replace("/login");
    }
  }, [authLoading, user, token, router]);

  const createForm = useForm<CreateValues>({
    resolver: zodResolver(createSchema),
    defaultValues: { name: "", phone: "", description: "", logoUrl: "" },
  });

  const updateForm = useForm<UpdateValues>({
    resolver: zodResolver(updateSchema),
    defaultValues: {},
  });

  const createLogoUrlValue = createForm.watch("logoUrl");
  const updateLogoUrlValue = updateForm.watch("logoUrl");

  const createMutation = useMutation({
    mutationFn: async (payload: CreateBusinessPayload) => {
      const { data } = await api.post<BusinessResponse>("/api/business", payload, {
        headers: authHeaders(token),
      });
      return data.business as Business;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["business", "me"] });
      toast.success("Business created");
      setEditing(false);
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, payload }: { id: string; payload: UpdateBusinessPayload }) => {
      const { data } = await api.put<BusinessResponse>(`/api/business/${id}`, payload, {
        headers: authHeaders(token),
      });
      return data.business as Business;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["business", "me"] });
      toast.success("Business updated");
      setEditing(false);
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  const uploadLogoMutation = useMutation({
    mutationFn: async ({ file }: { file: File }) => {
      const formData = new FormData();
      formData.append("file", file);

      const { data } = await api.post<{ success: boolean; url: string }>(
        "/api/upload/logo",
        formData,
        {
          headers: {
            ...authHeaders(token),
          },
        }
      );

      return data;
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err));
    },
  });

  const handleLogoFileSelect = async (
    e: React.ChangeEvent<HTMLInputElement>,
    mode: "create" | "update"
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Optional size limit: 5MB
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image must be 5MB or smaller.");
      return;
    }

    try {
      const result = await uploadLogoMutation.mutateAsync({ file });
      if (!result?.url) {
        toast.error("Upload failed. Please try again.");
        return;
      }

      if (mode === "create") {
        createForm.setValue("logoUrl", result.url, {
          shouldDirty: true,
          shouldValidate: true,
        });
      } else {
        updateForm.setValue("logoUrl", result.url, {
          shouldDirty: true,
          shouldValidate: true,
        });
      }
      toast.success("Logo uploaded");
    } catch {
      // error toast already handled in onError
    } finally {
      // reset input so same file can be re-selected if needed
      e.target.value = "";
    }
  };

  const noBusiness = !!token && !businessLoading && (business === null || business === undefined);

  const getPublicUrl = (slug: string) => {
    if (typeof window === "undefined") return `/b/${slug}`;
    return `${window.location.origin}/b/${slug}`;
  };

  if (authLoading) {
    return (
      <div className="flex items-center justify-center py-12 text-muted-foreground">
        Loading your dashboard...
      </div>
    );
  }

  if (!user || !token) return null;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-foreground">Dashboard</h1>
        <p className="text-sm text-muted-foreground">Welcome back, {user.name}.</p>
      </div>

      {businessLoading && (
        <p className="text-muted-foreground">Loading your business...</p>
      )}

      {noBusiness && (
        <Card className="border-border bg-card">
          <CardHeader>
            <CardTitle className="text-card-foreground">Create your business</CardTitle>
            <p className="text-sm text-muted-foreground">You can create one business per account.</p>
          </CardHeader>
            <CardContent>
              <Form {...createForm}>
                <form
                  onSubmit={createForm.handleSubmit((v) => {
                    createMutation.mutate({
                      name: v.name,
                      phone: v.phone.trim(),
                      description: v.description || undefined,
                      logoUrl: v.logoUrl || undefined,
                    });
                  })}
                  className="space-y-4"
                >
                  <FormField
                    control={createForm.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="flex items-center gap-1">
                          Business name
                          <span className="text-destructive" aria-hidden>•</span>
                        </FormLabel>
                        <FormControl>
                          <Input placeholder="My Business" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={createForm.control}
                    name="phone"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="flex items-center gap-1">
                          Business phone
                          <span className="text-destructive" aria-hidden>•</span>
                        </FormLabel>
                        <FormControl>
                          <Input placeholder="+1234567890" type="tel" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={createForm.control}
                    name="description"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Business description (optional)</FormLabel>
                        <FormControl>
                          <Textarea placeholder="What you do..." className="min-h-24 resize-y" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={createForm.control}
                    name="logoUrl"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Business logo (optional)</FormLabel>
                        <FormControl>
                          <div className="space-y-2">
                            <Input placeholder="https://..." {...field} />
                            <div className="flex flex-wrap items-center gap-3">
                              <input
                                ref={createLogoFileInputRef}
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={(e) => handleLogoFileSelect(e, "create")}
                              />
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => createLogoFileInputRef.current?.click()}
                                disabled={uploadLogoMutation.isPending}
                              >
                                {uploadLogoMutation.isPending ? "Uploading..." : "Upload logo"}
                              </Button>
                              <span className="text-xs text-muted-foreground">
                                JPG, PNG, SVG, max 5MB.
                              </span>
                            </div>
                            {createLogoUrlValue && (
                              <div className="mt-2 flex items-center gap-3">
                                <img
                                  src={createLogoUrlValue}
                                  alt="Business logo preview"
                                  className="h-12 w-12 rounded object-cover"
                                />
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  className="text-xs text-muted-foreground"
                                  onClick={() =>
                                    createForm.setValue("logoUrl", "", {
                                      shouldDirty: true,
                                      shouldValidate: true,
                                    })
                                  }
                                >
                                  Remove
                                </Button>
                              </div>
                            )}
                          </div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <Button type="submit" disabled={createMutation.isPending}>
                    {createMutation.isPending ? "Creating..." : "Create business"}
                  </Button>
                </form>
              </Form>
            </CardContent>
          </Card>
        )}

        {business && !editing && (
          <Card className="border-border bg-card">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-card-foreground">Business details</CardTitle>
              <Button variant="outline" size="sm" onClick={() => setEditing(true)}>
                Edit
              </Button>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div>
                <p className="text-xs font-medium text-muted-foreground">Business name</p>
                <p className="text-foreground">{business.name}</p>
              </div>

              {business.phone && (
                <div>
                  <p className="text-xs font-medium text-muted-foreground">Phone</p>
                  <p className="text-foreground">{business.phone}</p>
                </div>
              )}

              {business.description && (
                <div>
                  <p className="text-xs font-medium text-muted-foreground">Description</p>
                  <p className="text-muted-foreground">{business.description}</p>
                </div>
              )}

              {business.logoUrl && (
                <div>
                  <p className="text-xs font-medium text-muted-foreground">Logo</p>
                  <img
                    src={business.logoUrl}
                    alt="Business logo"
                    className="mt-1 h-16 w-16 rounded object-cover"
                  />
                </div>
              )}

              <div>
                <p className="text-xs font-medium text-muted-foreground">Business landing page link</p>
                <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                  <a
                    href={getPublicUrl(business.slug)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="truncate hover:underline"
                  >
                    {getPublicUrl(business.slug)}
                  </a>
                  <button
                    type="button"
                    aria-label="Copy public page link"
                    className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded border border-border bg-background text-muted-foreground hover:bg-muted"
                    onClick={() => {
                      const url = getPublicUrl(business.slug);
                      navigator.clipboard
                        .writeText(url)
                        .then(() => {
                          toast.success("Public page link copied");
                        })
                        .catch(() => {
                          toast.error("Could not copy link");
                        });
                    }}
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {business && editing && (
          <Card className="border-border bg-card">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-card-foreground">Edit business</CardTitle>
              <Button variant="ghost" size="sm" onClick={() => setEditing(false)} className="text-muted-foreground">
                Cancel
              </Button>
            </CardHeader>
            <CardContent>
              <Form {...updateForm}>
                <form
                  onSubmit={updateForm.handleSubmit((v) => {
                    const payload: UpdateBusinessPayload = {};
                    if (v.name !== undefined) payload.name = v.name;
                    if (v.phone !== undefined) payload.phone = v.phone;
                    if (v.description !== undefined) payload.description = v.description;
                    if (v.logoUrl !== undefined) payload.logoUrl = v.logoUrl;
                    updateMutation.mutate({ id: business.id, payload });
                  })}
                  className="space-y-4"
                >
                  <FormField
                    control={updateForm.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="flex items-center gap-1">
                          Business name
                          <span className="text-destructive" aria-hidden>•</span>
                        </FormLabel>
                        <FormControl>
                          <Input placeholder="My Business" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={updateForm.control}
                    name="phone"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="flex items-center gap-1">
                          Business phone
                          <span className="text-destructive" aria-hidden>•</span>
                        </FormLabel>
                        <FormControl>
                          <Input placeholder="+1234567890" type="tel" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={updateForm.control}
                    name="description"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Business description (optional)</FormLabel>
                        <FormControl>
                          <Textarea placeholder="What you do..." className="min-h-24 resize-y" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={updateForm.control}
                    name="logoUrl"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Business logo (optional)</FormLabel>
                        <FormControl>
                          <div className="space-y-2">
                            <Input placeholder="https://..." {...field} />
                            <div className="flex flex-wrap items-center gap-3">
                              <input
                                ref={updateLogoFileInputRef}
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={(e) => handleLogoFileSelect(e, "update")}
                              />
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => updateLogoFileInputRef.current?.click()}
                                disabled={uploadLogoMutation.isPending}
                              >
                                {uploadLogoMutation.isPending ? "Uploading..." : "Upload logo"}
                              </Button>
                              <span className="text-xs text-muted-foreground">
                                JPG, PNG, SVG, max 5MB.
                              </span>
                            </div>
                            {updateLogoUrlValue && (
                              <div className="mt-2 flex items-center gap-3">
                                <img
                                  src={updateLogoUrlValue}
                                  alt="Business logo preview"
                                  className="h-12 w-12 rounded object-cover"
                                />
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  className="text-xs text-muted-foreground"
                                  onClick={() =>
                                    updateForm.setValue("logoUrl", "", {
                                      shouldDirty: true,
                                      shouldValidate: true,
                                    })
                                  }
                                >
                                  Remove
                                </Button>
                              </div>
                            )}
                          </div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <Button type="submit" disabled={updateMutation.isPending}>
                    {updateMutation.isPending ? "Saving..." : "Save changes"}
                  </Button>
                </form>
              </Form>
            </CardContent>
          </Card>
        )}
    </div>
  );
}
