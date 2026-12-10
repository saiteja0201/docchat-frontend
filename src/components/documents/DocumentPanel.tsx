"use client";

import { useRef } from "react";
import { ACCEPT_FILE_TYPES } from "@/constants/config";
import { DocumentRow } from "@/constants/types";
import { ExistingDoc, Notice } from "@/hooks/useDocuments";
import StatusBadge from "@/ui/StatusBadge";

type Props = {
  docs: DocumentRow[];
  notice: Notice | null;
  uploading: boolean;
  onUpload: (files: File[], confirmReplace: (existing: ExistingDoc) => boolean) => void;
  onRemove: (id: string) => void;
};

export default function DocumentPanel({ docs, notice, uploading, onUpload, onRemove }: Props) {
  const fileInput = useRef<HTMLInputElement>(null);

  function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    onUpload(files, (ex) =>
      confirm(
        `"${ex.name}" already exists (v${ex.version}).\n\nReplace it with this file as v${ex.version + 1}? ` +
          `The old version will stop being used for answers and its data will be removed.`,
      ),
    );
  }

  function confirmRemove(d: DocumentRow) {
    if (confirm(`Permanently delete "${d.name}"? Its text, embeddings and file are removed and can't be recovered.`)) {
      onRemove(d.id);
    }
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <input ref={fileInput} type="file" accept={ACCEPT_FILE_TYPES} multiple hidden onChange={onPick} />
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
        <p className={`mb-4 text-sm ${notice.kind === "error" ? "text-red-600" : "text-neutral-600"}`}>{notice.text}</p>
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
                  {d.pageCount ? ` · ${d.pageCount} page${d.pageCount === 1 ? "" : "s"}` : ""} · <StatusBadge status={d.status} />
                </div>
                {d.status === "failed" && d.error && <div className="mt-1 text-xs text-red-600">{d.error}</div>}
              </div>
              <button onClick={() => confirmRemove(d)} className="shrink-0 text-sm text-red-600">
                Delete
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
