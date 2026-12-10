import { DocumentRow } from "@/constants/types";

export default function StatusBadge({ status }: { status: DocumentRow["status"] }) {
  if (status === "processing") return <span className="text-amber-600">indexing…</span>;
  if (status === "failed") return <span className="text-red-600">failed</span>;
  return <span className="text-green-700">ready</span>;
}
