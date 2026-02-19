import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import BookmarkDashboard from "@/components/BookmarkDashboard";

export default async function DashboardPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  // Fetch initial bookmarks server-side for instant paint
  const { data: bookmarks } = await supabase
    .from("bookmarks")
    .select("*")
    .order("created_at", { ascending: false });

  return (
    <BookmarkDashboard
      user={{ id: user.id, email: user.email ?? "", name: user.user_metadata?.full_name ?? "" }}
      initialBookmarks={bookmarks ?? []}
    />
  );
}
