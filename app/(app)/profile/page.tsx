import { ProfileForm } from "@/components/profile-form";
import { createClient } from "@/lib/supabase/server";

export default async function ProfilePage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: profile, error } = await supabase.from("profiles").select("experience_level").eq("id", user.id).maybeSingle();
  if (error) throw new Error(error.message);

  return <ProfileForm experienceLevel={profile?.experience_level} />;
}
