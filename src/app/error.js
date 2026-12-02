"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useLanguage } from "@/components/layout/LanguageProvider";

// Next.js supplies reset so the visitor can retry rendering this route.
export default function Error({ error, reset }) {
  const { t } = useLanguage();

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="reading">
      <h1>{t("Something went wrong", "कुछ गड़बड़ हो गई", "ਕੁਝ ਗਲਤ ਹੋ ਗਿਆ")}</h1>
      <p>
        {t(
          "An unexpected error occurred while loading this page. Your saved drafts remain safe.",
          "इस पेज को लोड करते समय एक त्रुटि हुई। आपके सहेजे गए मसौदे सुरक्षित हैं।",
          "ਇਸ ਪੰਨੇ ਨੂੰ ਲੋਡ ਕਰਨ ਵੇਲੇ ਇੱਕ ਗਲਤੀ ਆਈ। ਤੁਹਾਡੇ ਸੰਭਾਲੇ ਗਏ ਖਰੜੇ ਸੁਰੱਖਿਅਤ ਹਨ।",
        )}
      </p>
      <div className="actions">
        <button className="btn" type="button" onClick={() => reset()}>
          {t("Try again", "फिर से प्रयास करें", "ਦੁਬਾਰਾ ਕੋਸ਼ਿਸ਼ ਕਰੋ")}
        </button>
        <Link className="btn secondary" href="/">
          {t("Return home", "मुखपृष्ठ पर जाएँ", "ਮੁੱਖ ਪੰਨੇ ’ਤੇ ਜਾਓ")}
        </Link>
      </div>
    </main>
  );
}
