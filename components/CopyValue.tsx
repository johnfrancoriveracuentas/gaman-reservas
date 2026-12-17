"use client";

import { useEffect, useRef, useState } from "react";

export function CopyValue({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard can be blocked; the number stays visible for manual copy.
    }
  }

  return (
    <span className="copy">
      <strong>{value}</strong>
      <button type="button" className="btn btn--small copy__btn" onClick={copy} aria-live="polite">
        {copied ? "Copiado" : "Copiar"}
      </button>
    </span>
  );
}
