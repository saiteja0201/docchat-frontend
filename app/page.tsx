"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import ChatPanel from "@/components/ChatPanel";
import { api, ApiError, DocumentRow, User } from "@/lib/api";

const ACCEPT = ".pdf,.docx,.txt,.md,.markdown";

export default function Home() {
  const router = useRouter();
  const fileInput = useRef<HTMLInputElement>(null);
  const [user, setUser] = useState<User | null>(null);
  const [docs, setDocs] = useState<DocumentRow[]>([]);
  const [notice, setNotice] = useState<{ kind: "error" | "info"; text: string } | null>(null);
  const [uploading, setUploading] = useState(false);

  const loadDocs = useCallback(async () => {
    try {
      setDocs((await api<{ documents: DocumentRow[] }>("/documents")).documents);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) router.replace("/login");
    }
  }, [router]);

  useEffect(() => {
    (async () => {
      try {
        setUser((await api<{ user: User }>("/auth/me")).user);
        loadDocs();
      } catch {
        router.replace("/login");
      }
    })();
  }, [loadDocs, router]);

  // Poll while anything is still being indexed.
  const anyProcessing = docs.some((d) => d.status === "processing");
  useEffect(() => {
    if (!anyProcessing) return;
    const t = setInterval(loadDocs, 1500);
    return () => clearInterval(t);
  }, [anyProcessing, loadDocs]);

  async function send(file: File, replaceId?: string) {
    const form = new FormData();
    form.append("file", file);
    if (replaceId) form.append("replaceId", replaceId);
    await api("/documents", { method: "POST", body: form });
  }

  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    setNotice(null);
    setUploading(true);
    for (const file of files) {
      try {
        await send(file);
      } catch (err) {
        if (err instanceof ApiError && err.data.code === "name_conflict") {
          const ex = err.data.existing;
          const ok = confirm(
            `"${ex.name}" already exists (v${ex.version}).\n\nReplace it with this file as v${ex.version + 1}? ` +
              `The old version will stop being used for answers and its data will be removed.`,
          );
          if (ok) {
            try {
              await send(file, ex.id);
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
    loadDocs();
  }

  async function logout() {
    await api("/auth/logout", { method: "POST" });
    router.replace("/login");
  }

  async function remove(d: DocumentRow) {
    if (!confirm(`Permanently delete "${d.name}"? Its text, embeddings and file are removed and can't be recovered.`)) return;
    try {
      await api(`/documents/${d.id}`, { method: "DELETE" });
    } catch (err) {
      setNotice({ kind: "error", text: (err as Error).message });
    }
    loadDocs();
  }

  if (!user) return null;

  return (
    <main className="mx-auto max-w-6xl px-4 py-6">
      <header className="mb-6 flex items-center justify-between">
        <h1 className="text-xl font-semibold">Chat with your documents</h1>
        <div className="flex items-center gap-3 text-sm text-neutral-600">
          {user.email}
          <button onClick={logout} className="underline">
            Sign out
          </button>
        </div>
      </header>

      <div className="grid gap-6 md:grid-cols-[22rem_1fr]">
      <div>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <input ref={fileInput} type="file" accept={ACCEPT} multiple hidden onChange={onPick} />
        <button
          onClick={() => fileInput.current?.click()}
          disabled={uploading}
          className="rounded-md bg-neutral-900 px-3 py-2 text-sm text-white disabled:opacity-50"
        >
          {uploading ? "Uploading…" : "Upload documents"}
        </button>
        <span className="text-xs text-neutral-500">PDF, DOCX, TXT, MD · no scans</span>
      </div>

      {notice && (
        <p className={`mb-4 text-sm ${notice.kind === "error" ? "text-red-600" : "text-neutral-600"}`}>
          {notice.text}
        </p>
      )}

      {docs.length === 0 ? (
        <p className="text-neutral-600">No documents yet. Upload one to get started.</p>
      ) : (
        <ul className="divide-y rounded-md border bg-white">
          {docs.map((d) => (
            <li key={d.id} className="flex items-start justify-between gap-4 px-4 py-3">
              <div className="min-w-0">
                <div className="truncate font-medium">{d.name}</div>
                <div className="text-xs text-neutral-500">
                  v{d.version}
                  {d.pageCount ? ` · ${d.pageCount} page${d.pageCount === 1 ? "" : "s"}` : ""} ·{" "}
                  <StatusLabel d={d} />
                </div>
                {d.status === "failed" && d.error && (
                  <div className="mt-1 text-xs text-red-600">{d.error}</div>
                )}
              </div>
              <button onClick={() => remove(d)} className="shrink-0 text-sm text-red-600">
                Delete
              </button>
            </li>
          ))}
        </ul>
      )}
      </div>
      <ChatPanel hasReadyDocs={docs.some((d) => d.status === "ready")} docsVersion={docs.map((d) => d.id + d.status).join(",")} />
      </div>
    </main>
  );
}

function StatusLabel({ d }: { d: DocumentRow }) {
  if (d.status === "processing") return <span className="text-amber-600">indexing…</span>;
  if (d.status === "failed") return <span className="text-red-600">failed</span>;
  return <span className="text-green-700">ready</span>;
}
