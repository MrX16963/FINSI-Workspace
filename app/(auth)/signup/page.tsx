import { AuthForm } from "@/components/auth-form";
import { signUp } from "@/app/actions";

export default function SignupPage() {
  return (
    <main className="flex min-h-screen items-center justify-center px-6">
      <AuthForm action={signUp} mode="signup" />
    </main>
  );
}
