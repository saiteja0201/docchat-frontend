"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChatMessage, Conversation } from "@/constants/types";
import { api } from "@/helpers/apiInstance";
import MessageBubble from "./MessageBubble";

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
          <MessageBubble key={m.id} m={m} />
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
