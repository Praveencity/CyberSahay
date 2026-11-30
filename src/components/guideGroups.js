import { WalletCards, MailWarning, Fingerprint, NotebookPen } from "lucide-react";

// Each category contains its icon, then its English, Hindi, and Punjabi labels.
export const groups = {
  money: [WalletCards, "Money & payments", "पैसे और भुगतान", "ਪੈਸੇ ਅਤੇ ਭੁਗਤਾਨ"],
  messages: [
    MailWarning,
    "Messages & calls",
    "संदेश और कॉल",
    "ਸੁਨੇਹੇ ਅਤੇ ਕਾਲਾਂ",
  ],
  accounts: [Fingerprint, "Account security", "खाता सुरक्षा", "ਖਾਤਾ ਸੁਰੱਖਿਆ"],
  reporting: [
    NotebookPen,
    "Evidence & reporting",
    "साक्ष्य और रिपोर्टिंग",
    "ਸਬੂਤ ਅਤੇ ਰਿਪੋਰਟਿੰਗ",
  ],
};
