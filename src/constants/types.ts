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
