"use client";

import ChatPanel from "@/components/chat/ChatPanel";
import DocumentPanel from "@/components/documents/DocumentPanel";
import { AuthProvider } from "@/context/AuthContext";
import { useDocuments } from "@/hooks/useDocuments";
import Layout from "@/ui/Layout";

export default function HomeScreen() {
  return (
    <AuthProvider>
      <Layout>
        <Workspace />
      </Layout>
    </AuthProvider>
  );
}

function Workspace() {
  const { docs, notice, uploading, uploadFiles, remove } = useDocuments();
  return (
    <div className="grid gap-6 md:grid-cols-[22rem_1fr]">
      <DocumentPanel docs={docs} notice={notice} uploading={uploading} onUpload={uploadFiles} onRemove={remove} />
      <ChatPanel
        hasReadyDocs={docs.some((d) => d.status === "ready")}
        docsVersion={docs.map((d) => d.id + d.status).join(",")}
      />
    </div>
  );
}
