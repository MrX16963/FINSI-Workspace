import { AuthForm } from "@/components/auth-form";
import { signUp } from "@/app/actions";

export default function SignupPage() {
  return <AuthForm action={signUp} mode="signup" />;
}
