"use client";

import { useState } from "react";
import { GoogleIcon } from "@/components/auth/icons";
import { signInWithGoogle } from "@/lib/auth/google";

type Props = {
  label: string;
  className?: string;
};

export function GoogleSignInButton({ label, className }: Props) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onClick() {
    setPending(true);
    setError(null);
    const message = await signInWithGoogle();
    if (message) {
      setError(message);
      setPending(false);
    }
  }

  return (
    <div className="w-full">
      <button type="button" disabled={pending} onClick={onClick} className={className}>
        {!pending && <GoogleIcon />}
        {pending ? "Redirecting..." : label}
      </button>
      {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
    </div>
  );
}
