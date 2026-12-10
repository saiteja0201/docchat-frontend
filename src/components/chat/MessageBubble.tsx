"use client";

import { useState } from "react";
import { ChatMessage, Citation } from "@/constants/types";

export default function MessageBubble({ m }: { m: ChatMessage }) {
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
