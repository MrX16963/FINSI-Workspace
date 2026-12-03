"use client";

import { useEffect, useState } from "react";

type UpdateStatus =
  | { state: "idle" }
  | { state: "checking" }
  | { state: "available"; version: string }
  | { state: "current"; version: string }
  | { state: "downloading"; percent: number }
  | { state: "downloaded"; version: string }
  | { state: "error"; message: string }
  | { state: "unavailable"; message: string };

declare global {
  interface Window {
    finsiDesktop?: {
      getStatus: () => Promise<{ isDesktop: boolean; version: string }>;
      checkForUpdates: () => Promise<UpdateStatus>;
      installUpdate: () => Promise<void>;
      onUpdateStatus: (callback: (status: UpdateStatus) => void) => () => void;
    };
  }
}

export function DesktopUpdatePanel() {
  const [isDesktop, setIsDesktop] = useState(false);
  const [version, setVersion] = useState("");
  const [status, setStatus] = useState<UpdateStatus>({ state: "idle" });

  useEffect(() => {
    if (!window.finsiDesktop) return;
    setIsDesktop(true);
    window.finsiDesktop.getStatus().then((info) => setVersion(info.version));
    return window.finsiDesktop.onUpdateStatus(setStatus);
  }, []);

  if (!isDesktop) return null;

  const check = async () => {
    setStatus({ state: "checking" });
    setStatus(await window.finsiDesktop!.checkForUpdates());
  };

  const text = {
    idle: "Ready to check",
    checking: "Checking for updates...",
    available: "Update available",
    current: "This FINSI version is up to date",
    downloading: "Downloading update...",
    downloaded: "Update downloaded and ready",
    error: "Update check failed",
    unavailable: "Updates unavailable",
  }[status.state];

  return (
    <section className="card">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="page-eyebrow">Desktop app</p>
          <h2 className="mt-1 text-lg font-bold text-slate-950">Updates</h2>
          <p className="mt-1 text-sm text-slate-600">
            {text}
            {status.state === "available" ? ` (${status.version})` : ""}
            {status.state === "current" ? ` (${status.version})` : ""}
            {status.state === "downloading" ? ` ${Math.round(status.percent)}%` : ""}
            {status.state === "downloaded" ? ` (${status.version})` : ""}
            {status.state === "error" ? `: ${status.message}` : ""}
            {status.state === "unavailable" ? `: ${status.message}` : ""}
          </p>
          {version ? <p className="mt-1 text-xs text-slate-500">Installed version {version}</p> : null}
        </div>
        <div className="flex gap-2">
          {status.state === "downloaded" ? (
            <button className="button" type="button" onClick={() => window.finsiDesktop?.installUpdate()}>
              Restart and update
            </button>
          ) : (
            <button className="button-secondary" type="button" onClick={check} disabled={status.state === "checking" || status.state === "downloading"}>
              Check for updates
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
