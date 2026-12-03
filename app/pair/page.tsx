"use client";
import { useEffect, useState } from "react";
import { Flame, LoaderCircle, ShieldCheck } from "lucide-react";
export default function PairPage() {
  const [token, setToken] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  async function pair(value: string) {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/pair", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: value.trim() }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      window.location.replace("/");
    } catch (error) {
      setError((error as Error).message);
      setBusy(false);
    }
  }
  useEffect(() => {
    const value = window.location.hash.slice(1);
    if (value) {
      history.replaceState({}, "", "/pair");
      void pair(value);
    }
  }, []);
  return (
    <main className="pair-page">
      <section>
        <div className="modal-logo">
          <Flame size={32} />
        </div>
        <div className="overline">YOUR GRIND MODE</div>
        <h1>
          One year.
          <br />
          <em>All your effort.</em>
        </h1>
        <p>
          Scan the QR code in <b>Help & phone</b> on your computer, or paste its
          pairing link below. Keep both devices on the same trusted Wi-Fi.
        </p>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            let value = token.trim();
            try {
              if (value.includes("#")) value = new URL(value).hash.slice(1);
            } catch {}
            void pair(value);
          }}
        >
          <label htmlFor="pair-key">Pairing link or code</label>
          <input
            id="pair-key"
            type="password"
            autoComplete="off"
            value={token}
            onChange={(event) => setToken(event.target.value)}
            required
          />
          <button className="primary wide" disabled={busy}>
            {busy ? (
              <>
                <LoaderCircle className="spin" size={16} />
                Pairing…
              </>
            ) : (
              <>
                <ShieldCheck size={16} />
                Open my Grind Mode
              </>
            )}
          </button>
        </form>
        {error && (
          <p role="alert" className="connection-error">
            {error}
          </p>
        )}
        <p className="modal-note">
          The computer must stay on. Pairing links change when Phone mode
          restarts.
        </p>
      </section>
    </main>
  );
}
