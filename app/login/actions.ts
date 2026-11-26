"use server";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function signOut(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  updateTag("user-profile");
  updateTag("dashboard");
  revalidatePath("/", "layout");
  redirect("/login");
}
