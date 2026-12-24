"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "./api";
import { Button, Notice } from "./ui";

/** Starts the payment (or reopens the open one) and goes to the payment page. */
export function PayButton({ dossierId, lang, label, t }: { dossierId: string; lang: string; label: string; t: { opening: string; error: string } }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  // Coming back with the browser's Back button restores the page as it was: enable the button again.
  useEffect(() => {
    const restored = (e: PageTransitionEvent) => {
      if (!e.persisted) return;
      setBusy(false);
      router.refresh();
    };
    window.addEventListener("pageshow", restored);
    return () => window.removeEventListener("pageshow", restored);
  }, [router]);

  async function pay() {
    setBusy(true);
    setError(false);
    try {
      const { checkoutUrl } = await api<{ checkoutUrl: string }>(`/api/me/payments?lang=${lang}`, { method: "POST", json: { dossierId } });
      window.location.assign(checkoutUrl);
    } catch {
      setError(true);
      setBusy(false);
      router.refresh(); // the state may have changed: paid, price changed, …
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <Button type="button" variant="orange" className="w-full" disabled={busy} aria-busy={busy} onClick={pay}>
        {busy ? t.opening : label}
      </Button>
      {error && <Notice>{t.error}</Notice>}
    </div>
  );
}

/** Closes the open payment only. */
export function CancelPaymentButton({ paymentId, returnTo, t }: { paymentId: string; returnTo: string; t: { cancel: string; cancelHint: string; error: string } }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  return (
    <div className="flex flex-col items-center gap-1 text-center">
      <Button
        type="button"
        variant="ghost"
        disabled={busy}
        aria-describedby="cancel-payment-hint"
        onClick={async () => {
          setBusy(true);
          setError(false);
          try {
            await api(`/api/me/payments/${paymentId}/cancel`, { method: "POST" });
            router.replace(returnTo);
          } catch {
            setError(true);
          }
          setBusy(false);
          router.refresh();
        }}
      >
        {t.cancel}
      </Button>
      <p id="cancel-payment-hint" className="text-[0.8rem] text-ink-muted">{t.cancelHint}</p>
      {error && <Notice>{t.error}</Notice>}
    </div>
  );
}

const POLL_MS = 2_500;
const GIVE_UP_MS = 30_000;

/** After the payment page: asks our API until the payment is settled. The return link proves nothing. */
export function ConfirmPayment({ paymentId, returnTo, t }: { paymentId: string; returnTo: string; t: { confirming: string; confirmSlow: string } }) {
  const router = useRouter();
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    const started = Date.now();
    async function check() {
      const payment = await api<{ status: string }>(`/api/me/payments/${paymentId}`).catch(() => null);
      if (stopped) return;
      if (payment && payment.status !== "pending") {
        router.replace(returnTo);
        router.refresh();
      } else if (Date.now() - started >= GIVE_UP_MS) {
        setSlow(true);
      } else {
        timer = setTimeout(check, POLL_MS);
      }
    }
    timer = setTimeout(check, 500);
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [paymentId, returnTo, router]);

  return <Notice tone="info">{slow ? t.confirmSlow : t.confirming}</Notice>;
}
