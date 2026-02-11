/** Business as returned to owner (full) or in list. */
export interface Business {
  id: string;
  ownerId: string;
  name: string;
  slug: string;
  phone: string | null;
  description: string | null;
  logoUrl: string | null;
  createdAt: string;
  updatedAt: string;
}

/** Public business (by slug) — no ownerId, no timestamps. */
export interface PublicBusiness {
  id: string;
  name: string;
  slug: string;
  phone: string | null;
  description: string | null;
  logoUrl: string | null;
}

/** Create business payload. */
export interface CreateBusinessPayload {
  name: string;
  phone?: string;
  description?: string;
  logoUrl?: string;
}

/** Update business payload (all optional). */
export interface UpdateBusinessPayload {
  name?: string;
  phone?: string;
  description?: string;
  logoUrl?: string;
}

/** API single-business response. */
export interface BusinessResponse {
  success: boolean;
  business: Business | PublicBusiness;
}

/** API list response (admin). */
export interface BusinessListResponse {
  success: boolean;
  businesses: (Business & { owner?: { id: string; name: string; email: string } })[];
}
