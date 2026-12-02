import "./globals.css";
import { Header, Footer, SiteAccountProvider } from "../components/layout/SiteShell";
import { LanguageProvider } from "../components/layout/LanguageProvider";

// Default metadata applies across the app. Pages can supply their own titles.
export const metadata = {
  title: {
    default: "CyberSahay | Cybercrime Complaint Assistance",
    template: "%s | CyberSahay",
  },
  description:
    "Describe a cybercrime incident in your language and use AI-assisted guidance to prepare, review and download a complaint draft.",
  applicationName: "CyberSahay",
  openGraph: {
    title: "CyberSahay | Cybercrime Complaint Assistance",
    description:
      "Multilingual assistance to prepare, review and download a cybercrime complaint draft.",
    type: "website",
    siteName: "CyberSahay",
  },
  twitter: {
    card: "summary",
    title: "CyberSahay | Cybercrime Complaint Assistance",
    description:
      "Multilingual assistance to prepare, review and download a cybercrime complaint draft.",
  },
};

// Route content shares the navigation and language provider.
export default function Layout({ children }) {
  return (
    <html lang="en">
      <body>
        <LanguageProvider>
          <SiteAccountProvider>
            <a className="skip" href="#content">
              Skip to content
            </a>
            <Header />
            <div id="content" tabIndex={-1}>{children}</div>
            <Footer />
          </SiteAccountProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
