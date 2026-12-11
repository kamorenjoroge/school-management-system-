"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useStore } from "@/lib/store";

export default function Home() {
  const { user } = useStore();
  const router = useRouter();
  useEffect(() => {
    router.replace(user ? "/dashboard" : "/login");
  }, [user, router]);
  return null;
}
