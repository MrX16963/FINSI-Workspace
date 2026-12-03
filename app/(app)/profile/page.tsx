import { ProfileForm } from "@/components/profile-form";
import { DesktopUpdatePanel } from "@/components/desktop-update-panel";
import { createClient } from "@/lib/supabase/server";

export default async function ProfilePage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: profile, error } = await supabase.from("profiles").select("experience_level").eq("id", user.id).single();
  if (error) throw new Error(error.message);

  return (
    <div className="space-y-6">
      <ProfileForm experienceLevel={profile.experience_level} />
      <DesktopUpdatePanel />
    </div>
  );
}
