"use client";

import { useParams } from "next/navigation";
import { TestimonialEditor } from "@/components/admin/TestimonialEditor";

export default function EditTestimonialPage() {
  const params = useParams<{ id: string }>();
  return <TestimonialEditor testimonialId={params.id} />;
}
