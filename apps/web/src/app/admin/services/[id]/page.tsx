"use client";

import { useParams } from "next/navigation";
import { ServiceEditor } from "@/components/admin/ServiceEditor";

export default function EditServicePage() {
  const params = useParams<{ id: string }>();
  return <ServiceEditor serviceId={params.id} />;
}
