export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public data: Record<string, any> = {},
  ) {
    super(message);
  }
}

/** Thin fetch wrapper: same-origin /api proxy, JSON in/out, throws ApiError. */
export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const isForm = typeof FormData !== "undefined" && init.body instanceof FormData;
  const res = await fetch(`/api${path}`, {
    ...init,
    // For FormData the browser must set the multipart boundary itself.
    headers: isForm ? init.headers : { "Content-Type": "application/json", ...init.headers },
    credentials: "same-origin",
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, data.error ?? "Request failed", data);
  return data as T;
}

export type User = { id: string; email: string };
export type DocumentRow = {
  id: string;
  name: string;
  version: number;
  status: "processing" | "ready" | "failed";
  error: string | null;
  pageCount: number | null;
  sizeBytes: number;
  createdAt: string;
};

export type Citation = {
  n: number;
  documentId: string;
  documentName: string;
  version: number;
  pageStart: number;
  pageEnd: number;
  paged: boolean;
  section: string | null;
  quote: string;
  passage: string;
  /** The cited document has since been replaced by a newer version. */
  stale: boolean;
};

export type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  citations: Citation[] | null;
  refused?: boolean;
};

export type Conversation = { id: string; title: string; createdAt: string };
