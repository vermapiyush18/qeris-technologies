"use client";

import { useParams } from "next/navigation";
import { TeamEditor } from "@/components/admin/TeamEditor";

export default function EditTeamMemberPage() {
  const params = useParams<{ id: string }>();
  return <TeamEditor teamId={params.id} />;
}
