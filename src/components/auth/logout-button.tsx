"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { accountButton } from "./account-shell";

export function LogoutButton() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function logout() {
    setPending(true);
    setError("");

    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (!response.ok && response.status !== 401) throw new Error("Logout failed.");
      router.replace("/");
      router.refresh();
    } catch {
      setError("We couldn’t log you out. Please try again.");
      setPending(false);
    }
  }

  return (
    <>
      <button type="button" onClick={logout} disabled={pending} className={`w-full cursor-pointer ${accountButton}`}>
        <LogOut size={17} aria-hidden="true" />
        {pending ? "Logging out…" : "Log out"}
      </button>
      {error && <p role="alert" className="mt-2 text-sm text-primary">{error}</p>}
    </>
  );
}
