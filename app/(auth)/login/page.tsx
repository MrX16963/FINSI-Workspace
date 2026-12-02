import { AuthForm } from "@/components/auth-form";
import { signIn } from "@/app/actions";

const CALLBACK_ERRORS: Record<string, string> = {
  confirmation_failed: "We could not confirm your sign-in. The link may have expired. Please try again.",
};

type Props = {
  searchParams: Promise<{ error?: string | string[] }>;
};

export default async function LoginPage({ searchParams }: Props) {
  const { error } = await searchParams;
  const code = Array.isArray(error) ? error[0] : error;
  const initialError = code ? CALLBACK_ERRORS[code] : undefined;

  return <AuthForm action={signIn} mode="login" initialError={initialError} />;
}
