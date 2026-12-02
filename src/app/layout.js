import "./globals.css";
import { Header, Footer } from "../components/layout/SiteShell";
import { LanguageProvider } from "../components/layout/LanguageProvider";

// Default metadata applies across the app. Pages can supply their own titles.
export const metadata = {
  title: {
    default: "CyberSahay | Cybercrime Complaint Assistance",
    template: "%s | CyberSahay",
  },
  description:
    "Independent multilingual workspace to organize cybercrime incident details, browse safety guides, and download a structured complaint PDF.",
  applicationName: "CyberSahay",
  openGraph: {
    title: "CyberSahay | Cybercrime Complaint Assistance",
    description:
      "Prepare and review a multilingual cybercrime complaint in English, Hindi, Hinglish, or Punjabi.",
    type: "website",
    siteName: "CyberSahay",
  },
  twitter: {
    card: "summary",
    title: "CyberSahay | Cybercrime Complaint Assistance",
    description:
      "Prepare and review a multilingual cybercrime complaint in English, Hindi, Hinglish, or Punjabi.",
  },
};

// Route content shares the navigation and language provider.
export default function Layout({ children }) {
  return (
    <html lang="en">
      <body>
        <LanguageProvider>
          <a className="skip" href="#content">
            Skip to content
          </a>
          <Header />
          <div id="content" tabIndex={-1}>{children}</div>
          <Footer />
        </LanguageProvider>
      </body>
    </html>
  );
}
