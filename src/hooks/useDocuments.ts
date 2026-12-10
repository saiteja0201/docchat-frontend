"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { DOCUMENT_POLL_MS } from "@/constants/config";
import { DocumentRow } from "@/constants/types";
import { api, ApiError } from "@/helpers/apiInstance";

export type Notice = { kind: "error" | "info"; text: string };
export type ExistingDoc = { id: string; name: string; version: number };

/** Document list, uploads (with explicit replace-as-new-version) and deletes. */
export function useDocuments() {
  const router = useRouter();
  const [docs, setDocs] = useState<DocumentRow[]>([]);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [uploading, setUploading] = useState(false);

  const reload = useCallback(async () => {
    try {
      setDocs((await api<{ documents: DocumentRow[] }>("/documents")).documents);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) router.replace("/login");
    }
  }, [router]);

  useEffect(() => {
    reload();
  }, [reload]);

  // Poll while anything is still being indexed.
  const anyProcessing = docs.some((d) => d.status === "processing");
  useEffect(() => {
    if (!anyProcessing) return;
    const t = setInterval(reload, DOCUMENT_POLL_MS);
    return () => clearInterval(t);
  }, [anyProcessing, reload]);

  async function send(file: File, replaceId?: string) {
    const form = new FormData();
    form.append("file", file);
    if (replaceId) form.append("replaceId", replaceId);
    await api("/documents", { method: "POST", body: form });
  }

  /** `confirmReplace` is asked when a file has the same name as an existing document. */
  async function uploadFiles(files: File[], confirmReplace: (existing: ExistingDoc) => boolean) {
    setNotice(null);
    setUploading(true);
    for (const file of files) {
      try {
        await send(file);
      } catch (err) {
        if (err instanceof ApiError && err.data.code === "name_conflict") {
          const existing = err.data.existing as ExistingDoc;
          if (confirmReplace(existing)) {
            try {
              await send(file, existing.id);
            } catch (e2) {
              setNotice({ kind: "error", text: `${file.name}: ${(e2 as Error).message}` });
            }
          }
        } else {
          setNotice({ kind: "error", text: `${file.name}: ${(err as Error).message}` });
        }
      }
    }
    setUploading(false);
    reload();
  }

  async function remove(id: string) {
    try {
      await api(`/documents/${id}`, { method: "DELETE" });
    } catch (err) {
      setNotice({ kind: "error", text: (err as Error).message });
    }
    reload();
  }

  return { docs, notice, uploading, uploadFiles, remove };
}
