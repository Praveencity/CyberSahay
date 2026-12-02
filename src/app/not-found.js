"use client";

import Link from "next/link";
import { useLanguage } from "@/components/layout/LanguageProvider";

// Next.js also shows this page when a guide route calls notFound() for an unknown topic.
export default function NotFound() {
  const { t } = useLanguage();
  return (
    <main className="reading">
      <h1>{t("Page not found", "पेज नहीं मिला", "ਪੰਨਾ ਨਹੀਂ ਮਿਲਿਆ")}</h1>
      <p>
        {t(
          "The page you are looking for could not be found. It may have moved or the link may be incorrect.",
          "आप जो पेज खोज रहे हैं वह नहीं मिला। संभव है कि वह हट गया हो या लिंक गलत हो।",
          "ਤੁਸੀਂ ਜੋ ਪੰਨਾ ਲੱਭ ਰਹੇ ਹੋ ਉਹ ਨਹੀਂ ਮਿਲਿਆ। ਹੋ ਸਕਦਾ ਹੈ ਕਿ ਇਹ ਹਟ ਗਿਆ ਹੋਵੇ ਜਾਂ ਲਿੰਕ ਗਲਤ ਹੋਵੇ।",
        )}
      </p>
      <div className="actions">
        <Link className="btn" href="/">
          {t("Return home", "मुखपृष्ठ पर जाएँ", "ਮੁੱਖ ਪੰਨੇ ’ਤੇ ਜਾਓ")}
        </Link>
        <Link className="btn secondary" href="/awareness">
          {t("Cyber Awareness", "साइबर जागरूकता", "ਸਾਈਬਰ ਜਾਗਰੂਕਤਾ")}
        </Link>
      </div>
    </main>
  );
}
