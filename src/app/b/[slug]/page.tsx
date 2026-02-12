"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import { useQuery, useMutation } from "@tanstack/react-query";
import { toast } from "sonner";

import { api, getApiErrorMessage } from "@/lib/api/client";
import type { BusinessResponse, PublicBusiness } from "@/lib/business/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

interface LeadSubmitPayload {
  businessId: string;
  customerName: string;
  customerPhone: string;
  customerMessage: string;
}

interface LeadSubmitResponse {
  success: boolean;
  leadId: string;
  redirectUrl: string | null;
}

export default function PublicBusinessPage() {
  const params = useParams();
  const slug = typeof params.slug === "string" ? params.slug : "";
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");

  const { data, isLoading, isError } = useQuery({
    queryKey: ["business", "public", slug],
    queryFn: async () => {
      const { data: res } = await api.get<BusinessResponse>(`/api/business/slug/${slug}`);
      return res.business as PublicBusiness;
    },
    enabled: !!slug,
  });

  const leadMutation = useMutation({
    mutationFn: async (payload: LeadSubmitPayload) => {
      const { data: res } = await api.post<LeadSubmitResponse>("/api/leads", payload);
      return res;
    },
    onSuccess: (res) => {
      if (res.redirectUrl) {
        window.location.href = res.redirectUrl;
      } else {
        toast.success("Your message was saved. Business has not set a WhatsApp number.");
      }
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err));
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!data) return;
    const trimmedName = name.trim();
    const trimmedPhone = phone.trim();
    const trimmedMessage = message.trim();
    if (!trimmedName || !trimmedPhone || !trimmedMessage) {
      toast.error("Please fill name, phone and message.");
      return;
    }
    leadMutation.mutate({
      businessId: data.id,
      customerName: trimmedName,
      customerPhone: trimmedPhone,
      customerMessage: trimmedMessage,
    });
  };

  if (!slug) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center text-muted-foreground">
        Invalid page.
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center text-muted-foreground">
        Loading...
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center text-muted-foreground">
        Business not found.
      </div>
    );
  }

  const business = data;

  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <div className="rounded-xl border border-border bg-card p-6 text-card-foreground sm:p-8">
        {business.logoUrl && (
          <img
            src={business.logoUrl}
            alt=""
            className="mb-4 h-20 w-20 rounded-lg object-cover"
          />
        )}
        <h1 className="text-2xl font-semibold">{business.name}</h1>
        <p className="mt-1 text-sm text-muted-foreground">/{business.slug}</p>
        {business.phone && (
          <p className="mt-3 text-foreground">
            <span className="text-muted-foreground">Phone:</span> {business.phone}
          </p>
        )}
        {business.description && (
          <p className="mt-3 whitespace-pre-wrap text-foreground">{business.description}</p>
        )}

        <form onSubmit={handleSubmit} className="mt-8 space-y-4 border-t border-border pt-6">
          <h2 className="text-lg font-medium text-foreground">Contact Us via WhatsApp.</h2>
          <p className="text-sm text-muted-foreground">
            Your details are saved first, then you will be redirected to WhatsApp.
          </p>
          <div>
            <label htmlFor="lead-name" className="mb-1 block text-sm font-medium text-foreground">
              Your name
            </label>
            <Input
              id="lead-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Ali Khan"
              required
            />
          </div>
          <div>
            <label htmlFor="lead-phone" className="mb-1 block text-sm font-medium text-foreground">
              Your phone
            </label>
            <Input
              id="lead-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="e.g. +92 300 1234567"
              required
            />
          </div>
          <div>
            <label htmlFor="lead-message" className="mb-1 block text-sm font-medium text-foreground">
              Message
            </label>
            <Textarea
              id="lead-message"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Your message..."
              className="min-h-24 resize-y"
              required
            />
          </div>
          <Button type="submit" className="w-full" disabled={leadMutation.isPending}>
            {leadMutation.isPending ? "Saving..." : "Save & Open WhatsApp"}
          </Button>
        </form>
      </div>
    </div>
  );
}
