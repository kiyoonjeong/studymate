"use client";

import { useEffect } from "react";
import { useParams, useRouter } from "next/navigation";

export default function ScheduleRedirect() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  useEffect(() => {
    router.replace(`/study-plans/${id}`);
  }, [id, router]);

  return null;
}
