"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { api, ChatMessage, Citation, Conversation } from "@/lib/api";

type Props = { hasReadyDocs: boolean; docsVersion: string };

export default function ChatPanel({ hasReadyDocs, docsVersion }: Props) {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottom = useRef<HTMLDivElement>(null);

  const loadConversations = useCallback(async () => {
    setConversations((await api<{ conversations: Conversation[] }>("/conversations")).conversations);
  }, []);

  const openConversation = useCallback(async (id: string | null) => {
    setConversationId(id);
    setError(null);
    if (!id) return setMessages([]);
    try {
      setMessages((await api<{ messages: ChatMessage[] }>(`/conversations/${id}/messages`)).messages);
    } catch {
      setMessages([]);
    }
  }, []);

  useEffect(() => {
    loadConversations().catch(() => {});
  }, [loadConversations]);

  // Documents changed (deleted/replaced): answers in the open conversation may have been removed
  // or become stale, so reload it from the server rather than trusting local state.
  useEffect(() => {
    if (conversationId && !busy) openConversation(conversationId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [docsVersion]);

  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, busy]);

  async function ask(e: React.FormEvent) {
    e.preventDefault();
    const question = input.trim();
    if (!question || busy) return;
    setInput("");
    setError(null);
    setBusy(true);
    setMessages((m) => [...m, { id: `tmp-${Date.now()}`, role: "user", content: question, citations: null }]);
    try {
      const res = await api<{ conversationId: string; message: ChatMessage }>("/chat", {
        method: "POST",
        body: JSON.stringify({ question, conversationId: conversationId ?? undefined }),
      });
      setMessages((m) => [...m, res.message]);
      if (!conversationId) {
        setConversationId(res.conversationId);
        loadConversations();
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function removeConversation() {
    if (!conversationId || !confirm("Delete this conversation?")) return;
    await api(`/conversations/${conversationId}`, { method: "DELETE" });
    await openConversation(null);
    loadConversations();
  }

  return (
    <section className="flex h-[calc(100vh-7rem)] flex-col rounded-md border bg-white">
      <div className="flex items-center gap-2 border-b px-3 py-2 text-sm">
        <select
          value={conversationId ?? ""}
          onChange={(e) => openConversation(e.target.value || null)}
          className="min-w-0 flex-1 truncate rounded border border-neutral-300 bg-white px-2 py-1"
        >
          <option value="">New conversation</option>
          {conversations.map((c) => (
            <option key={c.id} value={c.id}>
              {c.title}
            </option>
          ))}
        </select>
        {conversationId && (
          <button onClick={removeConversation} className="text-red-600">
            Delete
          </button>
        )}
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
        {messages.length === 0 && (
          <p className="text-sm text-neutral-500">
            {hasReadyDocs
              ? "Ask a question about your documents. Every answer shows the exact passages it came from, and if your documents don't contain the answer, you'll be told so."
              : "Upload a document first, then ask questions about it here."}
          </p>
        )}
        {messages.map((m) => (
          <Message key={m.id} m={m} />
        ))}
        {busy && <p className="text-sm text-neutral-500">Searching your documents and checking sources…</p>}
        <div ref={bottom} />
      </div>

      {error && <p className="px-4 pb-1 text-sm text-red-600">{error}</p>}
      <form onSubmit={ask} className="flex gap-2 border-t p-3">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          maxLength={2000}
          placeholder="Ask about your documents…"
          className="min-w-0 flex-1 rounded-md border border-neutral-300 px-3 py-2"
        />
        <button
          disabled={busy || !input.trim()}
          className="rounded-md bg-neutral-900 px-4 py-2 text-white disabled:opacity-50"
        >
          Ask
        </button>
      </form>
    </section>
  );
}

function Message({ m }: { m: ChatMessage }) {
  const [open, setOpen] = useState<number | null>(null);

  if (m.role === "user") {
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%] whitespace-pre-wrap rounded-lg bg-neutral-900 px-3 py-2 text-white">{m.content}</div>
      </div>
    );
  }

  const citations = m.citations ?? [];
  // Plain text only: no markdown/HTML/images/links are ever rendered from model output.
  const parts = m.content.split(/(\[\d+\])/g);

  return (
    <div className="max-w-[92%]">
      <div
        className={`whitespace-pre-wrap rounded-lg px-3 py-2 ${
          m.citations === null ? "border border-amber-300 bg-amber-50 text-amber-900" : "bg-neutral-100"
        }`}
      >
        {parts.map((p, i) => {
          const mk = /^\[(\d+)\]$/.exec(p);
          const n = mk ? Number(mk[1]) : null;
          if (n && citations.some((c) => c.n === n)) {
            return (
              <button
                key={i}
                onClick={() => setOpen(open === n ? null : n)}
                className="mx-0.5 rounded bg-blue-100 px-1 text-xs font-medium text-blue-800 hover:bg-blue-200"
              >
                {n}
              </button>
            );
          }
          return <span key={i}>{p}</span>;
        })}
      </div>

      {citations.length > 0 && (
        <ul className="mt-2 space-y-1">
          {citations.map((c) => (
            <li key={c.n} className="text-xs">
              <button onClick={() => setOpen(open === c.n ? null : c.n)} className="text-left text-neutral-700">
                <span className="mr-1 rounded bg-blue-100 px-1 font-medium text-blue-800">{c.n}</span>
                <b>{c.documentName}</b> v{c.version}
                {c.paged && ` · page ${c.pageStart === c.pageEnd ? c.pageStart : `${c.pageStart}–${c.pageEnd}`}`}
                {c.section && ` · ${c.section}`}
                {c.stale && (
                  <span className="ml-2 rounded bg-amber-100 px-1 text-amber-800">
                    older version: this document has since been replaced
                  </span>
                )}
              </button>
              {open === c.n && <Passage c={c} />}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Shows the cited chunk with the verified quote highlighted where it can be located. */
function Passage({ c }: { c: Citation }) {
  const i = c.passage.toLowerCase().indexOf(c.quote.toLowerCase());
  return (
    <blockquote className="mt-1 max-h-60 overflow-y-auto whitespace-pre-wrap rounded border-l-4 border-blue-300 bg-white p-2 text-neutral-800">
      {i >= 0 ? (
        <>
          {c.passage.slice(0, i)}
          <mark className="bg-yellow-200">{c.passage.slice(i, i + c.quote.length)}</mark>
          {c.passage.slice(i + c.quote.length)}
        </>
      ) : (
        <>
          <mark className="bg-yellow-200">{c.quote}</mark>
          {"\n\n"}
          {c.passage}
        </>
      )}
    </blockquote>
  );
}
