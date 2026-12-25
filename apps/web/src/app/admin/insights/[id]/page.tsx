"use client";

import { useParams } from "next/navigation";
import { ArticleEditor } from "@/components/admin/ArticleEditor";

export default function EditInsightPage() {
  const params = useParams<{ id: string }>();
  return <ArticleEditor articleId={params.id} />;
}
