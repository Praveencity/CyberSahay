"use client";

import { useText } from "@/hooks/useText";

export default function AdminError({ retry }) {
  const { t, w } = useText();

  return (
    <main className="editorial">
      <h1>{w("adminDashboard")}</h1>
      <p role="alert">
        {t(
          "The admin dashboard could not load.",
          "प्रशासक डैशबोर्ड लोड नहीं हो सका।",
          "ਪ੍ਰਬੰਧਕ ਡੈਸ਼ਬੋਰਡ ਲੋਡ ਨਹੀਂ ਹੋ ਸਕਿਆ।",
          "Admin dashboard load nahi ho saka."
        )}
      </p>
      <button className="portal-primary" type="button" onClick={() => retry()}>
        {w("retry")}
      </button>
    </main>
  );
}
