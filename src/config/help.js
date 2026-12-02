// Static Help & Support Centre copy, categories, workflow steps and FAQ entries.
// Every text block supports all four portal languages: en, hi, hi-Latn, pa.

export function pickHelpText(textMap, lang) {
  if (!textMap) {
    return "";
  }
  return textMap[lang] || textMap.en || "";
}

export const helpCopy = {
  heroEyebrow: {
    en: "Help & Support Centre",
    hi: "सहायता एवं समर्थन केंद्र",
    "hi-Latn": "Madad aur Support Centre",
    pa: "ਮਦਦ ਅਤੇ ਸਹਾਇਤਾ ਕੇਂਦਰ",
  },
  heroTitle: {
    en: "How can we help you?",
    hi: "हम आपकी कैसे मदद कर सकते हैं?",
    "hi-Latn": "Hum aapki kaise madad kar sakte hain?",
    pa: "ਅਸੀਂ ਤੁਹਾਡੀ ਕਿਵੇਂ ਮਦਦ ਕਰ ਸਕਦੇ ਹਾਂ?",
  },
  heroDescription: {
    en: "Find answers about preparing complaints, using the assistant, managing evidence and reporting cybercrime.",
    hi: "शिकायत तैयार करने, सहायक का उपयोग करने, साक्ष्य संभालने और साइबर अपराध की रिपोर्टिंग से जुड़े उत्तर यहाँ पाएँ।",
    "hi-Latn": "Complaint taiyar karne, assistant use karne, saboot sambhalne aur cybercrime report karne se jude jawab yahan paayein.",
    pa: "ਸ਼ਿਕਾਇਤ ਤਿਆਰ ਕਰਨ, ਸਹਾਇਕ ਦੀ ਵਰਤੋਂ ਕਰਨ, ਸਬੂਤ ਸੰਭਾਲਣ ਅਤੇ ਸਾਈਬਰ ਅਪਰਾਧ ਦੀ ਰਿਪੋਰਟ ਕਰਨ ਬਾਰੇ ਜਵਾਬ ਇੱਥੇ ਲੱਭੋ।",
  },
  searchLabel: {
    en: "Search help topics and questions",
    hi: "सहायता विषय और प्रश्न खोजें",
    "hi-Latn": "Help topics aur sawal search karein",
    pa: "ਮਦਦ ਵਿਸ਼ੇ ਅਤੇ ਸਵਾਲ ਖੋਜੋ",
  },
  searchPlaceholder: {
    en: "Search topics, e.g. 1930, PDF, OTP, evidence...",
    hi: "विषय खोजें, जैसे 1930, PDF, OTP, सबूत...",
    "hi-Latn": "Topics search karein, jaise 1930, PDF, OTP, saboot...",
    pa: "ਵਿਸ਼ੇ ਖੋਜੋ, ਜਿਵੇਂ 1930, PDF, OTP, ਸਬੂਤ...",
  },
  searchClear: {
    en: "Clear search",
    hi: "खोज साफ़ करें",
    "hi-Latn": "Search clear karein",
    pa: "ਖੋਜ ਸਾਫ਼ ਕਰੋ",
  },
  searchHint: {
    en: "Popular searches: 1930 helpline, evidence files, PDF draft, OTP safety",
    hi: "प्रमुख खोज: 1930 हेल्पलाइन, साक्ष्य फ़ाइलें, PDF मसौदा, OTP सुरक्षा",
    "hi-Latn": "Aam sawal: 1930 helpline, saboot files, PDF draft, OTP suraksha",
    pa: "ਮੁੱਖ ਖੋਜਾਂ: 1930 ਹੈਲਪਲਾਈਨ, ਸਬੂਤ ਫ਼ਾਈਲਾਂ, PDF ਖਰੜਾ, OTP ਸੁਰੱਖਿਆ",
  },
  officialTitle: {
    en: "Official reporting in India",
    hi: "भारत में आधिकारिक रिपोर्टिंग",
    "hi-Latn": "India mein official reporting",
    pa: "ਭਾਰਤ ਵਿੱਚ ਅਧਿਕਾਰਤ ਰਿਪੋਰਟਿੰਗ",
  },
  officialBadge: {
    en: "Urgent assistance",
    hi: "तत्काल सहायता",
    "hi-Latn": "Turant madad",
    pa: "ਤੁਰੰਤ ਮਦਦ",
  },
  officialLead: {
    en: "For financial cyber fraud, contact your bank immediately and call the national helpline.",
    hi: "वित्तीय साइबर ठगी में तुरंत अपने बैंक से संपर्क करें और राष्ट्रीय हेल्पलाइन पर कॉल करें।",
    "hi-Latn": "Financial cyber fraud hua hai toh turant apne bank ko batayein aur national helpline par call karein.",
    pa: "ਵਿੱਤੀ ਸਾਈਬਰ ਠੱਗੀ ਵਿੱਚ ਤੁਰੰਤ ਆਪਣੇ ਬੈਂਕ ਨਾਲ ਸੰਪਰਕ ਕਰੋ ਅਤੇ ਰਾਸ਼ਟਰੀ ਹੈਲਪਲਾਈਨ ਨੂੰ ਕਾਲ ਕਰੋ।",
  },
  officialNote: {
    en: "You can report directly through official channels at any time without completing a CyberSahay complaint draft first.",
    hi: "आप CyberSahay में मसौदा पूरा किए बिना भी किसी भी समय सीधे आधिकारिक माध्यम से रिपोर्ट कर सकते हैं।",
    "hi-Latn": "Aap CyberSahay par draft poora kiye bina bhi kisi bhi samay seedhe official channels par report kar sakte hain.",
    pa: "ਤੁਸੀਂ CyberSahay ਵਿੱਚ ਖਰੜਾ ਪੂਰਾ ਕੀਤੇ ਬਿਨਾਂ ਵੀ ਕਿਸੇ ਵੀ ਵੇਲੇ ਸਿੱਧੇ ਅਧਿਕਾਰਤ ਮਾਧਿਅਮ ਰਾਹੀਂ ਰਿਪੋਰਟ ਕਰ ਸਕਦੇ ਹੋ।",
  },
  officialCall: {
    en: "Call",
    hi: "कॉल करें",
    "hi-Latn": "Call karein",
    pa: "ਕਾਲ ਕਰੋ",
  },
  officialPortal: {
    en: "Official reporting portal",
    hi: "आधिकारिक रिपोर्टिंग पोर्टल",
    "hi-Latn": "Official reporting portal",
    pa: "ਅਧਿਕਾਰਤ ਰਿਪੋਰਟਿੰਗ ਪੋਰਟਲ",
  },
  categoriesHeading: {
    en: "Browse by topic",
    hi: "विषय के अनुसार देखें",
    "hi-Latn": "Topic ke hisaab se dekhein",
    pa: "ਵਿਸ਼ੇ ਅਨੁਸਾਰ ਵੇਖੋ",
  },
  categoriesLabel: {
    en: "Help categories",
    hi: "सहायता श्रेणियाँ",
    "hi-Latn": "Help categories",
    pa: "ਮਦਦ ਸ਼੍ਰੇਣੀਆਂ",
  },
  allTopics: {
    en: "All topics",
    hi: "सभी विषय",
    "hi-Latn": "Sabhi topics",
    pa: "ਸਾਰੇ ਵਿਸ਼ੇ",
  },
  faqHeading: {
    en: "Frequently asked questions",
    hi: "अक्सर पूछे जाने वाले प्रश्न",
    "hi-Latn": "Aksar pooche jaane wale sawal",
    pa: "ਅਕਸਰ ਪੁੱਛੇ ਜਾਣ ਵਾਲੇ ਸਵਾਲ",
  },
  expandAll: {
    en: "Expand all",
    hi: "सभी खोलें",
    "hi-Latn": "Sabhi kholein",
    pa: "ਸਭ ਖੋਲ੍ਹੋ",
  },
  collapseAll: {
    en: "Collapse all",
    hi: "सभी समेटें",
    "hi-Latn": "Sabhi band karein",
    pa: "ਸਭ ਬੰਦ ਕਰੋ",
  },
  resultsCount: (count, query) => ({
    en: query
      ? `${count} ${count === 1 ? "answer" : "answers"} matching "${query}"`
      : `${count} ${count === 1 ? "question" : "questions"}`,
    hi: query
      ? `"${query}" से मिलते ${count} उत्तर`
      : `${count} प्रश्न`,
    "hi-Latn": query
      ? `"${query}" se milte ${count} jawab`
      : `${count} sawal`,
    pa: query
      ? `"${query}" ਨਾਲ ਮਿਲਦੇ ${count} ਜਵਾਬ`
      : `${count} ਸਵਾਲ`,
  }),
  emptyTitle: {
    en: "No matching help answers found",
    hi: "इस खोज से जुड़ा कोई उत्तर नहीं मिला",
    "hi-Latn": "Is search se juda koi jawab nahi mila",
    pa: "ਇਸ ਖੋਜ ਨਾਲ ਮਿਲਦਾ ਕੋਈ ਜਵਾਬ ਨਹੀਂ ਮਿਲਿਆ",
  },
  emptyBody: {
    en: "Try another keyword such as 1930, PDF, evidence, OTP or language, or reset the topic filter to browse all answers.",
    hi: "कोई अन्य शब्द आज़माएँ जैसे 1930, PDF, सबूत, OTP या भाषा, अथवा सभी उत्तर देखने के लिए फ़िल्टर रीसेट करें।",
    "hi-Latn": "Koi aur keyword try karein jaise 1930, PDF, saboot, OTP ya bhasha, ya sabhi jawab dekhne ke liye filter reset karein.",
    pa: "ਕੋਈ ਹੋਰ ਸ਼ਬਦ ਵਰਤੋ ਜਿਵੇਂ 1930, PDF, ਸਬੂਤ, OTP ਜਾਂ ਭਾਸ਼ਾ, ਜਾਂ ਸਾਰੇ ਜਵਾਬ ਵੇਖਣ ਲਈ ਫ਼ਿਲਟਰ ਰੀਸੈੱਟ ਕਰੋ।",
  },
  resetFilters: {
    en: "Reset filters",
    hi: "फ़िल्टर रीसेट करें",
    "hi-Latn": "Filter reset karein",
    pa: "ਫ਼ਿਲਟਰ ਰੀਸੈੱਟ ਕਰੋ",
  },
  workflowEyebrow: {
    en: "Step-by-step guide",
    hi: "चरण-दर-चरण प्रक्रिया",
    "hi-Latn": "Step-by-step tareeka",
    pa: "ਕਦਮ-ਦਰ-ਕਦਮ ਤਰੀਕਾ",
  },
  workflowTitle: {
    en: "How to prepare your complaint",
    hi: "अपनी शिकायत कैसे तैयार करें",
    "hi-Latn": "Apni complaint kaise taiyar karein",
    pa: "ਆਪਣੀ ਸ਼ਿਕਾਇਤ ਕਿਵੇਂ ਤਿਆਰ ਕਰੀਏ",
  },
  workflowSubtitle: {
    en: "Organize clear facts at your own pace before submitting through India's official reporting portals.",
    hi: "भारत के आधिकारिक पोर्टल पर जमा करने से पहले अपनी गति से स्पष्ट विवरण तैयार करें।",
    "hi-Latn": "India ke official reporting portal par submit karne se pehle apni speed se saaf details taiyar karein.",
    pa: "ਭਾਰਤ ਦੇ ਅਧਿਕਾਰਤ ਪੋਰਟਲਾਂ ’ਤੇ ਜਮ੍ਹਾਂ ਕਰਨ ਤੋਂ ਪਹਿਲਾਂ ਆਪਣੀ ਰਫ਼ਤਾਰ ਨਾਲ ਸਪੱਸ਼ਟ ਵੇਰਵੇ ਤਿਆਰ ਕਰੋ।",
  },
  workflowNote: {
    en: "Important: Saving or downloading a CyberSahay PDF creates an organized draft for your records—it does not file an official complaint or register an FIR.",
    hi: "महत्वपूर्ण: CyberSahay से PDF सहेजने या डाउनलोड करने से केवल आपका मसौदा तैयार होता है—इससे आधिकारिक शिकायत या FIR दर्ज नहीं होती।",
    "hi-Latn": "Zaroori baat: CyberSahay par PDF save ya download karne se sirf aapka draft banta hai—isse official complaint ya FIR register nahi hoti.",
    pa: "ਮਹੱਤਵਪੂਰਨ: CyberSahay ’ਤੇ PDF ਸੰਭਾਲਣ ਜਾਂ ਡਾਊਨਲੋਡ ਕਰਨ ਨਾਲ ਸਿਰਫ਼ ਤੁਹਾਡਾ ਖਰੜਾ ਤਿਆਰ ਹੁੰਦਾ ਹੈ—ਇਸ ਨਾਲ ਅਧਿਕਾਰਤ ਸ਼ਿਕਾਇਤ ਜਾਂ FIR ਦਰਜ ਨਹੀਂ ਹੁੰਦੀ।",
  },
  privacyEyebrow: {
    en: "Data & safety",
    hi: "गोपनीयता एवं सुरक्षा",
    "hi-Latn": "Privacy aur suraksha",
    pa: "ਪਰਦੇਦਾਰੀ ਅਤੇ ਸੁਰੱਖਿਆ",
  },
  privacyTitle: {
    en: "Privacy & safe information practices",
    hi: "गोपनीयता और सुरक्षित जानकारी के नियम",
    "hi-Latn": "Privacy aur surakshit jankari ke niyam",
    pa: "ਪਰਦੇਦਾਰੀ ਅਤੇ ਸੁਰੱਖਿਅਤ ਜਾਣਕਾਰੀ ਦੇ ਨਿਯਮ",
  },
  privacyIntro: {
    en: "Keep sensitive credentials out of every description while managing drafts and evidence on your terms.",
    hi: "अपने विवरण में गोपनीय क्रेडेंशियल शामिल न करें और अपने मसौदे व साक्ष्य अपनी सुविधा अनुसार प्रबंधित करें।",
    "hi-Latn": "Apne description mein sensitive credentials na likhein aur apne drafts va saboot apni marzi se manage karein.",
    pa: "ਆਪਣੇ ਵੇਰਵਿਆਂ ਵਿੱਚ ਗੁਪਤ ਕ੍ਰੈਡੈਂਸ਼ੀਅਲ ਨਾ ਲਿਖੋ ਅਤੇ ਆਪਣੇ ਖਰੜੇ ਤੇ ਸਬੂਤ ਆਪਣੀ ਸਹੂਲਤ ਅਨੁਸਾਰ ਸੰਭਾਲੋ।",
  },
  privacyNeverTitle: {
    en: "Never include in complaint text",
    hi: "शिकायत विवरण में कभी न लिखें",
    "hi-Latn": "Complaint text mein kabhi na likhein",
    pa: "ਸ਼ਿਕਾਇਤ ਵੇਰਵੇ ਵਿੱਚ ਕਦੇ ਨਾ ਲਿਖੋ",
  },
  privacySafeTitle: {
    en: "How CyberSahay handles your data",
    hi: "CyberSahay आपका डेटा कैसे संभालता है",
    "hi-Latn": "CyberSahay aapka data kaise handle karta hai",
    pa: "CyberSahay ਤੁਹਾਡਾ ਡਾਟਾ ਕਿਵੇਂ ਸੰਭਾਲਦਾ ਹੈ",
  },
  privacyLink: {
    en: "Read full Privacy and Data Handling policy",
    hi: "पूरी गोपनीयता और डेटा नीति पढ़ें",
    "hi-Latn": "Poori Privacy aur Data policy padhein",
    pa: "ਪੂਰੀ ਪਰਦੇਦਾਰੀ ਅਤੇ ਡਾਟਾ ਨੀਤੀ ਪੜ੍ਹੋ",
  },
  ctaTitle: {
    en: "Still need help?",
    hi: "क्या आपको अभी भी मदद चाहिए?",
    "hi-Latn": "Kya aapko abhi bhi madad chahiye?",
    pa: "ਕੀ ਤੁਹਾਨੂੰ ਅਜੇ ਵੀ ਮਦਦ ਚਾਹੀਦੀ ਹੈ?",
  },
  ctaBody: {
    en: "Start organizing your incident step by step in the Complaint Assistant, or explore prevention guides in Cyber Awareness.",
    hi: "शिकायत सहायक में अपनी घटना को चरण-दर-चरण व्यवस्थित करें, या साइबर जागरूकता में सुरक्षा मार्गदर्शिकाएँ पढ़ें।",
    "hi-Latn": "Complaint Assistant mein apni ghatna step-by-step likhein, ya Cyber Awareness mein suraksha guides padhein.",
    pa: "ਸ਼ਿਕਾਇਤ ਸਹਾਇਕ ਵਿੱਚ ਆਪਣੀ ਘਟਨਾ ਕਦਮ-ਦਰ-ਕਦਮ ਲਿਖੋ, ਜਾਂ ਸਾਈਬਰ ਜਾਗਰੂਕਤਾ ਵਿੱਚ ਸੁਰੱਖਿਆ ਗਾਈਡਾਂ ਪੜ੍ਹੋ।",
  },
  ctaPrimary: {
    en: "Open Complaint Assistant",
    hi: "शिकायत सहायक खोलें",
    "hi-Latn": "Complaint Assistant kholein",
    pa: "ਸ਼ਿਕਾਇਤ ਸਹਾਇਕ ਖੋਲ੍ਹੋ",
  },
  ctaSecondary: {
    en: "Browse Cyber Awareness",
    hi: "साइबर जागरूकता देखें",
    "hi-Latn": "Cyber Awareness dekhein",
    pa: "ਸਾਈਬਰ ਜਾਗਰੂਕਤਾ ਵੇਖੋ",
  },
};

export const helpCategories = [
  {
    id: "getting-started",
    icon: "Compass",
    label: {
      en: "Getting started",
      hi: "शुरुआत कैसे करें",
      "hi-Latn": "Shuruat kaise karein",
      pa: "ਸ਼ੁਰੂਆਤ ਕਿਵੇਂ ਕਰੀਏ",
    },
  },
  {
    id: "complaint-assistant",
    icon: "MessageSquareText",
    label: {
      en: "Complaint Assistant",
      hi: "शिकायत सहायक",
      "hi-Latn": "Complaint Assistant",
      pa: "ਸ਼ਿਕਾਇਤ ਸਹਾਇਕ",
    },
  },
  {
    id: "evidence-documents",
    icon: "FileCheck2",
    label: {
      en: "Evidence & files",
      hi: "साक्ष्य और फ़ाइलें",
      "hi-Latn": "Saboot aur files",
      pa: "ਸਬੂਤ ਅਤੇ ਫ਼ਾਈਲਾਂ",
    },
  },
  {
    id: "reviewing-downloading",
    icon: "FileDown",
    label: {
      en: "Review & PDF",
      hi: "समीक्षा और PDF",
      "hi-Latn": "Review aur PDF",
      pa: "ਸਮੀਖਿਆ ਅਤੇ PDF",
    },
  },
  {
    id: "official-reporting",
    icon: "ShieldAlert",
    label: {
      en: "Official reporting",
      hi: "आधिकारिक रिपोर्टिंग",
      "hi-Latn": "Official reporting",
      pa: "ਅਧਿਕਾਰਤ ਰਿਪੋਰਟਿੰਗ",
    },
  },
  {
    id: "privacy-security",
    icon: "Lock",
    label: {
      en: "Privacy & data",
      hi: "गोपनीयता और डेटा",
      "hi-Latn": "Privacy aur data",
      pa: "ਪਰਦੇਦਾਰੀ ਅਤੇ ਡਾਟਾ",
    },
  },
  {
    id: "cyber-awareness",
    icon: "BookOpen",
    label: {
      en: "Cyber Awareness",
      hi: "साइबर जागरूकता",
      "hi-Latn": "Cyber Awareness",
      pa: "ਸਾਈਬਰ ਜਾਗਰੂਕਤਾ",
    },
  },
  {
    id: "account-language",
    icon: "Globe",
    label: {
      en: "Account & languages",
      hi: "खाता और भाषाएँ",
      "hi-Latn": "Account aur bhashayein",
      pa: "ਖਾਤਾ ਅਤੇ ਭਾਸ਼ਾਵਾਂ",
    },
  },
  {
    id: "troubleshooting",
    icon: "Wrench",
    label: {
      en: "Troubleshooting",
      hi: "समस्या समाधान",
      "hi-Latn": "Samasya samadhan",
      pa: "ਮੁਸ਼ਕਲਾਂ ਦਾ ਹੱਲ",
    },
  },
];

export const helpWorkflowSteps = [
  {
    number: "01",
    title: {
      en: "Describe what happened",
      hi: "घटना का विवरण लिखें",
      "hi-Latn": "Ghatna ke baare mein batayein",
      pa: "ਘਟਨਾ ਬਾਰੇ ਦੱਸੋ",
    },
    description: {
      en: "Sign in and explain the incident naturally in plain words without worrying about legal phrasing.",
      hi: "साइन इन करें और बिना किसी कानूनी शब्दावली की चिंता किए सरल शब्दों में घटना बताएँ।",
      "hi-Latn": "Sign in karein aur bina kisi mushkil shabdavali ki chinta kiye asaan bhasha mein incident batayein.",
      pa: "ਸਾਈਨ ਇਨ ਕਰੋ ਅਤੇ ਬਿਨਾਂ ਕਿਸੇ ਔਖੇ ਕਾਨੂੰਨੀ ਸ਼ਬਦਾਂ ਦੀ ਚਿੰਤਾ ਕੀਤੇ ਸਧਾਰਨ ਸ਼ਬਦਾਂ ਵਿੱਚ ਘਟਨਾ ਦੱਸੋ।",
    },
  },
  {
    number: "02",
    title: {
      en: "Answer guided follow-ups",
      hi: "आगे के सवालों के उत्तर दें",
      "hi-Latn": "Follow-up sawalon ke jawab dein",
      pa: "ਅਗਲੇ ਸਵਾਲਾਂ ਦੇ ਜਵਾਬ ਦਿਓ",
    },
    description: {
      en: "Respond to one clear question at a time—adding dates, amounts, platforms, and evidence notes safely.",
      hi: "एक समय में एक स्पष्ट सवाल का उत्तर दें—तारीख, राशि, प्लेटफ़ॉर्म और साक्ष्य नोट सुरक्षित रूप से जोड़ें।",
      "hi-Latn": "Ek waqt mein ek saaf sawal ka jawab dein—tarikh, rakam, platform aur saboot notes surakshit tarike se jodein.",
      pa: "ਇੱਕ ਸਮੇਂ ਵਿੱਚ ਇੱਕ ਸਪੱਸ਼ਟ ਸਵਾਲ ਦਾ ਜਵਾਬ ਦਿਓ—ਤਾਰੀਖ, ਰਕਮ, ਪਲੇਟਫਾਰਮ ਅਤੇ ਸਬੂਤ ਨੋਟ ਸੁਰੱਖਿਅਤ ਢੰਗ ਨਾਲ ਜੋੜੋ।",
    },
  },
  {
    number: "03",
    title: {
      en: "Review & edit details",
      hi: "विवरण जाँचें और सुधारें",
      "hi-Latn": "Details check aur edit karein",
      pa: "ਵੇਰਵੇ ਜਾਂਚੋ ਤੇ ਸੁਧਾਰੋ",
    },
    description: {
      en: "Inspect the structured complaint preview, fix any dates or numbers, and attach allowed screenshots if helpful.",
      hi: "तैयार शिकायत का पूर्वावलोकन देखें, किसी भी तारीख या संख्या को सुधारें, और ज़रूरी स्क्रीनशॉट संलग्न करें।",
      "hi-Latn": "Structured complaint preview dekhein, koi bhi tarikh ya number theek karein, aur zaroori screenshots jodein.",
      pa: "ਤਿਆਰ ਸ਼ਿਕਾਇਤ ਦੀ ਝਲਕ ਵੇਖੋ, ਕੋਈ ਵੀ ਤਾਰੀਖ ਜਾਂ ਰਕਮ ਠੀਕ ਕਰੋ, ਅਤੇ ਲੋੜੀਂਦੇ ਸਕਰੀਨਸ਼ਾਟ ਨੱਥੀ ਕਰੋ।",
    },
  },
  {
    number: "04",
    title: {
      en: "Download & report officially",
      hi: "डाउनलोड कर आधिकारिक रिपोर्ट करें",
      "hi-Latn": "Download karke official report karein",
      pa: "ਡਾਊਨਲੋਡ ਕਰਕੇ ਅਧਿਕਾਰਤ ਰਿਪੋਰਟ ਕਰੋ",
    },
    description: {
      en: "Download your PDF draft and submit separately via 1930, cybercrime.gov.in, or your local police station.",
      hi: "अपना PDF मसौदा डाउनलोड करें और 1930, cybercrime.gov.in या स्थानीय पुलिस थाने में अलग से जमा करें।",
      "hi-Latn": "Apna PDF draft download karein aur 1930, cybercrime.gov.in ya local police station mein alag se submit karein.",
      pa: "ਆਪਣਾ PDF ਖਰੜਾ ਡਾਊਨਲੋਡ ਕਰੋ ਅਤੇ 1930, cybercrime.gov.in ਜਾਂ ਸਥਾਨਕ ਪੁਲਿਸ ਥਾਣੇ ਵਿੱਚ ਵੱਖਰੇ ਤੌਰ ’ਤੇ ਜਮ੍ਹਾਂ ਕਰੋ।",
    },
  },
];

export const helpPrivacyNotes = {
  neverShare: [
    {
      en: "Passwords, PINs, OTPs, CVV codes, or netbanking login credentials",
      hi: "पासवर्ड, पिन, ओटीपी, सीवीवी कोड या नेटबैंकिंग लॉगिन विवरण",
      "hi-Latn": "Passwords, ATM PIN, OTP, CVV ya netbanking login details",
      pa: "ਪਾਸਵਰਡ, ਪਿੰਨ, ਓਟੀਪੀ, ਸੀਵੀਵੀ ਕੋਡ ਜਾਂ ਨੈੱਟਬੈਂਕਿੰਗ ਲਾਗਇਨ ਵੇਰਵੇ",
    },
    {
      en: "Full 16-digit debit/credit card numbers or secret recovery phrases",
      hi: "पूरे 16-अंकीय कार्ड नंबर या गोपनीय रिकवरी शब्द",
      "hi-Latn": "Poore 16-digit debit/credit card numbers ya recovery phrases",
      pa: "ਪੂਰੇ 16-ਅੰਕਾਂ ਵਾਲੇ ਕਾਰਡ ਨੰਬਰ ਜਾਂ ਗੁਪਤ ਰਿਕਵਰੀ ਸ਼ਬਦ",
    },
    {
      en: "Full Aadhaar or PAN images inside public or AI message text when not required",
      hi: "अनावश्यक होने पर संदेश में आधार या पैन का पूरा विवरण",
      "hi-Latn": "Bina zaroorat ke chat message mein Aadhaar ya PAN ki poori details",
      pa: "ਲੋੜ ਤੋਂ ਬਿਨਾਂ ਸੁਨੇਹੇ ਵਿੱਚ ਆਧਾਰ ਜਾਂ ਪੈਨ ਦੇ ਪੂਰੇ ਵੇਰਵੇ",
    },
  ],
  dataPractices: [
    {
      en: "Your account keeps your name, email, saved drafts, and complaint evidence so you can resume anytime.",
      hi: "आपका खाता आपका नाम, ईमेल, सहेजे गए मसौदे और साक्ष्य रखता है ताकि आप कभी भी काम जारी रख सकें।",
      "hi-Latn": "Aapka account aapka naam, email, saved drafts aur saboot rakhta hai taaki aap baad mein resume kar sakein.",
      pa: "ਤੁਹਾਡਾ ਖਾਤਾ ਤੁਹਾਡਾ ਨਾਂ, ਈਮੇਲ, ਸੰਭਾਲੇ ਖਰੜੇ ਅਤੇ ਸਬੂਤ ਰੱਖਦਾ ਹੈ ਤਾਂ ਜੋ ਤੁਸੀਂ ਕਦੇ ਵੀ ਅੱਗੇ ਵਧ ਸਕੋ।",
    },
    {
      en: "Remove any file, complaint draft, or full account history anytime from Complaints or Profile.",
      hi: "शिकायत सूची या प्रोफ़ाइल से आप किसी भी समय कोई फ़ाइल, मसौदा या पूरा खाता इतिहास हटा सकते हैं।",
      "hi-Latn": "Complaints list ya Profile se aap kabhi bhi koi file, draft ya poora account history delete kar sakte hain.",
      pa: "ਸ਼ਿਕਾਇਤ ਸੂਚੀ ਜਾਂ ਪ੍ਰੋਫਾਈਲ ਤੋਂ ਤੁਸੀਂ ਕਿਸੇ ਵੀ ਵੇਲੇ ਕੋਈ ਫ਼ਾਈਲ, ਖਰੜਾ ਜਾਂ ਪੂਰਾ ਇਤਿਹਾਸ ਮਿਟਾ ਸਕਦੇ ਹੋ।",
    },
    {
      en: "When AI assistance is enabled, chat context and incident fields go to the AI provider—uploaded files stay in CyberSahay, and manual entry works without AI.",
      hi: "एआई सहायता चालू होने पर केवल संदेश और घटना विवरण एआई सेवा को भेजे जाते हैं—फ़ाइलें CyberSahay में रहती हैं, और आप बिना एआई के मैनुअल एंट्री भी कर सकते हैं।",
      "hi-Latn": "AI assistance chalu hone par chat context aur incident fields provider ko jaate hain—uploaded files CyberSahay mein rehti hain, aur manual entry bina AI ke bhi chalti hai.",
      pa: "ਏਆਈ ਸਹਾਇਤਾ ਚਾਲੂ ਹੋਣ ’ਤੇ ਸੁਨੇਹਾ ਅਤੇ ਘਟਨਾ ਵੇਰਵੇ ਸੇਵਾ ਨੂੰ ਜਾਂਦੇ ਹਨ—ਅੱਪਲੋਡ ਕੀਤੀਆਂ ਫ਼ਾਈਲਾਂ CyberSahay ਵਿੱਚ ਰਹਿੰਦੀਆਂ ਹਨ, ਅਤੇ ਤੁਸੀਂ ਬਿਨਾਂ ਏਆਈ ਦੇ ਖ਼ੁਦ ਵੀ ਦਰਜ ਕਰ ਸਕਦੇ ਹੋ।",
    },
  ],
};

export const helpFaqEntries = [
  // Getting Started
  {
    id: "what-is-cybersahay",
    categoryId: "getting-started",
    keywords: ["cybersahay", "what is", "fir", "police", "government", "independent", "drafting"],
    question: {
      en: "What is CyberSahay and does it file an official complaint?",
      hi: "CyberSahay क्या है और क्या यह आधिकारिक शिकायत दर्ज करता है?",
      "hi-Latn": "CyberSahay kya hai aur kya yeh official complaint file karta hai?",
      pa: "CyberSahay ਕੀ ਹੈ ਅਤੇ ਕੀ ਇਹ ਅਧਿਕਾਰਤ ਸ਼ਿਕਾਇਤ ਦਰਜ ਕਰਦਾ ਹੈ?",
    },
    answer: {
      en: "CyberSahay is an independent complaint-drafting and cyber awareness portal. It helps you organize messy incident details into a structured PDF complaint draft. Saving or downloading a draft here does not submit a police report or register an FIR—you submit your report separately through 1930, cybercrime.gov.in, or your local police station.",
      hi: "CyberSahay एक स्वतंत्र शिकायत-मसौदा और साइबर जागरूकता पोर्टल है। यह आपकी घटना की जानकारी को सुव्यवस्थित PDF मसौदे में बदलने में मदद करता है। यहाँ मसौदा सहेजने या डाउनलोड करने से पुलिस रिपोर्ट या FIR दर्ज नहीं होती—आपको अलग से 1930, cybercrime.gov.in या स्थानीय थाने में जमा करना होता है।",
      "hi-Latn": "CyberSahay ek independent complaint-drafting aur cyber awareness portal hai. Yeh aapki ghatna ki jankari ko structured PDF draft mein badalne mein madad karta hai. Yahan draft save ya download karne se police report ya FIR register nahi hoti—aapko 1930, cybercrime.gov.in ya local police station mein alag se submit karna hota hai.",
      pa: "CyberSahay ਇੱਕ ਸੁਤੰਤਰ ਸ਼ਿਕਾਇਤ-ਖਰੜਾ ਅਤੇ ਸਾਈਬਰ ਜਾਗਰੂਕਤਾ ਪੋਰਟਲ ਹੈ। ਇਹ ਤੁਹਾਡੀ ਘਟਨਾ ਦੇ ਵੇਰਵਿਆਂ ਨੂੰ ਸਹੀ PDF ਖਰੜੇ ਵਿੱਚ ਤਿਆਰ ਕਰਨ ਵਿੱਚ ਮਦਦ ਕਰਦਾ ਹੈ। ਇੱਥੇ ਖਰੜਾ ਸੰਭਾਲਣ ਜਾਂ ਡਾਊਨਲੋਡ ਕਰਨ ਨਾਲ ਪੁਲਿਸ ਰਿਪੋਰਟ ਜਾਂ FIR ਦਰਜ ਨਹੀਂ ਹੁੰਦੀ—ਤੁਸੀਂ 1930, cybercrime.gov.in ਜਾਂ ਸਥਾਨਕ ਥਾਣੇ ਵਿੱਚ ਵੱਖਰੇ ਤੌਰ ’ਤੇ ਜਮ੍ਹਾਂ ਕਰਦੇ ਹੋ।",
    },
    link: {
      href: "/about",
      label: {
        en: "About CyberSahay",
        hi: "CyberSahay के बारे में",
        "hi-Latn": "CyberSahay ke baare mein",
        pa: "CyberSahay ਬਾਰੇ",
      },
    },
  },
  {
    id: "how-to-start-draft",
    categoryId: "getting-started",
    keywords: ["start", "begin", "sign in", "login", "register", "new complaint"],
    question: {
      en: "How do I start preparing a complaint?",
      hi: "मैं शिकायत तैयार करना कैसे शुरू करूँ?",
      "hi-Latn": "Main complaint taiyar karna kaise shuru karun?",
      pa: "ਮੈਂ ਸ਼ਿਕਾਇਤ ਤਿਆਰ ਕਰਨੀ ਕਿਵੇਂ ਸ਼ੁਰੂ ਕਰਾਂ?",
    },
    answer: {
      en: "Sign in or create a free account, then open the Complaint Assistant. You can choose a quick starter prompt or describe what happened in your own words. Your progress saves automatically to your Complaints list so you can pause and resume later.",
      hi: "साइन इन करें या नया खाता बनाएँ, फिर शिकायत सहायक खोलें। आप एक शुरुआती विकल्प चुन सकते हैं या अपने शब्दों में घटना लिख सकते हैं। आपकी प्रगति स्वतः सहेजी जाती है ताकि आप बाद में जारी रख सकें।",
      "hi-Latn": "Sign in karein ya naya account banayein, phir Complaint Assistant kholein. Aap starter prompt chun sakte hain ya apne shabdon mein ghatna likh sakte hain. Aapki progress automatically save hoti hai.",
      pa: "ਸਾਈਨ ਇਨ ਕਰੋ ਜਾਂ ਨਵਾਂ ਖਾਤਾ ਬਣਾਓ, ਫਿਰ ਸ਼ਿਕਾਇਤ ਸਹਾਇਕ ਖੋਲ੍ਹੋ। ਤੁਸੀਂ ਸ਼ੁਰੂਆਤੀ ਵਿਕਲਪ ਚੁਣ ਸਕਦੇ ਹੋ ਜਾਂ ਆਪਣੇ ਸ਼ਬਦਾਂ ਵਿੱਚ ਘਟਨਾ ਲਿਖ ਸਕਦੇ ਹੋ। ਤੁਹਾਡਾ ਕੰਮ ਆਪਣੇ ਆਪ ਸੰਭਾਲਿਆ ਜਾਂਦਾ ਹੈ।",
    },
    link: {
      href: "/assistant",
      label: {
        en: "Open Complaint Assistant",
        hi: "शिकायत सहायक खोलें",
        "hi-Latn": "Complaint Assistant kholein",
        pa: "ਸ਼ਿਕਾਇਤ ਸਹਾਇਕ ਖੋਲ੍ਹੋ",
      },
    },
  },
  {
    id: "do-i-need-cybersahay-first",
    categoryId: "getting-started",
    keywords: ["urgent", "without account", "emergency", "direct", "skip"],
    question: {
      en: "Do I have to finish a CyberSahay draft before reporting an incident?",
      hi: "क्या मुझे रिपोर्ट करने से पहले CyberSahay पर मसौदा पूरा करना ज़रूरी है?",
      "hi-Latn": "Kya report karne se pehle CyberSahay par draft poora karna zaroori hai?",
      pa: "ਕੀ ਮੈਨੂੰ ਰਿਪੋਰਟ ਕਰਨ ਤੋਂ ਪਹਿਲਾਂ CyberSahay ’ਤੇ ਖਰੜਾ ਪੂਰਾ ਕਰਨਾ ਜ਼ਰੂਰੀ ਹੈ?",
    },
    answer: {
      en: "No. If you experienced recent financial fraud or urgent harm, contact your bank and report directly on 1930 or cybercrime.gov.in immediately. CyberSahay is completely optional and exists to help you organize details clearly when you need drafting support.",
      hi: "नहीं। यदि हाल ही में वित्तीय ठगी हुई है या मामला अत्यावश्यक है, तो तुरंत अपने बैंक से संपर्क करें और सीधे 1930 या cybercrime.gov.in पर रिपोर्ट करें। CyberSahay पूरी तरह वैकल्पिक है।",
      "hi-Latn": "Nahi. Agar abhi financial fraud hua hai ya turant madad chahiye, toh pehle apne bank se baat karein aur seedhe 1930 ya cybercrime.gov.in par report karein. CyberSahay bilkul optional hai.",
      pa: "ਨਹੀਂ। ਜੇ ਹੁਣੇ ਵਿੱਤੀ ਠੱਗੀ ਹੋਈ ਹੈ ਜਾਂ ਤੁਰੰਤ ਮਦਦ ਲੋੜੀਂਦੀ ਹੈ, ਤਾਂ ਤੁਰੰਤ ਆਪਣੇ ਬੈਂਕ ਨਾਲ ਸੰਪਰਕ ਕਰੋ ਅਤੇ ਸਿੱਧੇ 1930 ਜਾਂ cybercrime.gov.in ’ਤੇ ਰਿਪੋਰਟ ਕਰੋ। CyberSahay ਪੂਰੀ ਤਰ੍ਹਾਂ ਵਿਕਲਪਿਕ ਹੈ।",
    },
    link: {
      href: "#official-reporting",
      label: {
        en: "View official reporting details",
        hi: "आधिकारिक रिपोर्टिंग विवरण देखें",
        "hi-Latn": "Official reporting details dekhein",
        pa: "ਅਧਿਕਾਰਤ ਰਿਪੋਰਟਿੰਗ ਵੇਰਵੇ ਵੇਖੋ",
      },
    },
  },

  // Complaint Assistant
  {
    id: "how-assistant-questions-work",
    categoryId: "complaint-assistant",
    keywords: ["assistant", "follow up", "questions", "conversation", "chat", "incident summary"],
    question: {
      en: "How does the Complaint Assistant guide me?",
      hi: "शिकायत सहायक मेरी मदद कैसे करता है?",
      "hi-Latn": "Complaint Assistant mujhe kaise guide karta hai?",
      pa: "ਸ਼ਿਕਾਇਤ ਸਹਾਇਕ ਮੇਰੀ ਮਦਦ ਕਿਵੇਂ ਕਰਦਾ ਹੈ?",
    },
    answer: {
      en: "As you describe what happened, the assistant identifies key details such as incident category, date, financial amount, platform, and disputed references. It asks one focused follow-up question at a time for any missing information and updates your live incident summary.",
      hi: "जब आप घटना लिखते हैं, तो सहायक श्रेणी, तारीख, राशि, प्लेटफ़ॉर्म और लेनदेन विवरण जैसी मुख्य जानकारी पहचानता है। किसी अधूरी जानकारी के लिए वह एक समय में एक स्पष्ट प्रश्न पूछता है और सारांश अपडेट करता है।",
      "hi-Latn": "Jab aap batate hain ki kya hua, assistant category, tarikh, rakam, platform aur references nikalta hai. Baaki details ke liye ek-ek karke asaan sawal poochta hai aur live summary update karta hai.",
      pa: "ਜਦੋਂ ਤੁਸੀਂ ਦੱਸਦੇ ਹੋ ਕਿ ਕੀ ਹੋਇਆ, ਸਹਾਇਕ ਸ਼੍ਰੇਣੀ, ਤਾਰੀਖ, ਰਕਮ, ਪਲੇਟਫਾਰਮ ਅਤੇ ਹਵਾਲੇ ਪਛਾਣਦਾ ਹੈ। ਅਧੂਰੀ ਜਾਣਕਾਰੀ ਲਈ ਇਹ ਇੱਕ-ਇੱਕ ਸਪੱਸ਼ਟ ਸਵਾਲ ਪੁੱਛਦਾ ਹੈ।",
    },
  },
  {
    id: "manual-mode-without-ai",
    categoryId: "complaint-assistant",
    keywords: ["manual", "ai", "offline", "provider", "form", "type directly"],
    question: {
      en: "Can I enter incident details manually without AI?",
      hi: "क्या मैं बिना एआई के भी घटना के विवरण खुद दर्ज कर सकता हूँ?",
      "hi-Latn": "Kya main bina AI ke bhi incident details khud bhar sakta hoon?",
      pa: "ਕੀ ਮੈਂ ਬਿਨਾਂ ਏਆਈ ਦੇ ਵੀ ਘਟਨਾ ਦੇ ਵੇਰਵੇ ਖ਼ੁਦ ਦਰਜ ਕਰ ਸਕਦਾ ਹਾਂ?",
    },
    answer: {
      en: "Yes. Inside the Complaint Assistant and complaint review screens, you can always fill in or edit structured fields directly without relying on AI replies—even if AI assistance is turned off or temporarily unavailable.",
      hi: "हाँ। शिकायत सहायक और समीक्षा स्क्रीन में आप बिना एआई पर निर्भर हुए हमेशा सीधे सभी विवरण भर या बदल सकते हैं—चाहे एआई सहायता बंद हो या अस्थायी रूप से अनुपलब्ध हो।",
      "hi-Latn": "Haan. Complaint Assistant aur review screens mein aap bina AI replies par depend kiye seedhe saari details khud bhar ya edit kar sakte hain.",
      pa: "ਹਾਂ। ਸ਼ਿਕਾਇਤ ਸਹਾਇਕ ਅਤੇ ਸਮੀਖਿਆ ਸਕਰੀਨਾਂ ਵਿੱਚ ਤੁਸੀਂ ਬਿਨਾਂ ਏਆਈ ’ਤੇ ਨਿਰਭਰ ਕੀਤੇ ਹਮੇਸ਼ਾ ਸਿੱਧੇ ਵੇਰਵੇ ਭਰ ਜਾਂ ਬਦਲ ਸਕਦੇ ਹੋ।",
    },
  },
  {
    id: "which-language-can-i-type",
    categoryId: "complaint-assistant",
    keywords: ["language", "hindi", "punjabi", "hinglish", "english", "type"],
    question: {
      en: "Which languages can I use to describe my incident?",
      hi: "मैं अपनी घटना लिखने के लिए किन भाषाओं का उपयोग कर सकता हूँ?",
      "hi-Latn": "Main apni ghatna likhne ke liye kaunsi bhasha use kar sakta hoon?",
      pa: "ਮੈਂ ਆਪਣੀ ਘਟਨਾ ਲਿਖਣ ਲਈ ਕਿਹੜੀਆਂ ਭਾਸ਼ਾਵਾਂ ਵਰਤ ਸਕਦਾ ਹਾਂ?",
    },
    answer: {
      en: "CyberSahay supports English, Hindi (हिन्दी), Hinglish, and Punjabi (ਪੰਜਾਬੀ). Switch the site language anytime using the language selector in the top bar—your assistant guidance and complaint interface adapt to your chosen language.",
      hi: "CyberSahay अंग्रेज़ी, हिन्दी, हिंग्लिश और पंजाबी का समर्थन करता है। आप शीर्ष बार में भाषा चुनकर कभी भी भाषा बदल सकते हैं—सहायक और इंटरफ़ेस आपकी चुनी भाषा के अनुसार बदल जाते हैं।",
      "hi-Latn": "CyberSahay English, Hindi, Hinglish aur Punjabi support karta hai. Top bar ke language menu se aap kabhi bhi bhasha badal sakte hain.",
      pa: "CyberSahay ਅੰਗਰੇਜ਼ੀ, ਹਿੰਦੀ, ਹਿੰਗਲਿਸ਼ ਅਤੇ ਪੰਜਾਬੀ ਦੀ ਸਹਾਇਤਾ ਕਰਦਾ ਹੈ। ਤੁਸੀਂ ਉੱਪਰਲੇ ਬਾਰ ਤੋਂ ਕਿਸੇ ਵੀ ਸਮੇਂ ਭਾਸ਼ਾ ਬਦਲ ਸਕਦੇ ਹੋ।",
    },
  },

  // Evidence & Files
  {
    id: "what-evidence-to-keep",
    categoryId: "evidence-documents",
    keywords: ["evidence", "screenshot", "utr", "transaction", "messages", "proof", "call log"],
    question: {
      en: "What evidence should I collect and keep safe?",
      hi: "मुझे कौन से सबूत इकट्ठे और सुरक्षित रखने चाहिए?",
      "hi-Latn": "Mujhe kaunse saboot ikatthe aur surakshit rakhne chahiye?",
      pa: "ਮੈਨੂੰ ਕਿਹੜੇ ਸਬੂਤ ਇਕੱਠੇ ਅਤੇ ਸੁਰੱਖਿਅਤ ਰੱਖਣੇ ਚਾਹੀਦੇ ਹਨ?",
    },
    answer: {
      en: "Save bank or UPI transaction references (UTR), exact dates and times, suspicious phone numbers, sender IDs, URLs, emails, chat screenshots, and call logs in their original form. Describe what each item shows without including passwords, PINs, or OTPs.",
      hi: "बैंक या UPI लेनदेन संदर्भ (UTR), सटीक तारीख और समय, संदिग्ध फ़ोन नंबर, लिंक, ईमेल, चैट स्क्रीनशॉट और कॉल लॉग मूल रूप में सहेजें। प्रत्येक सबूत का विवरण पासवर्ड, पिन या ओटीपी साझा किए बिना लिखें।",
      "hi-Latn": "Bank ya UPI transaction references (UTR), sahi tarikh aur waqt, suspicious phone numbers, links, emails, chat screenshots aur call logs safe rakhein. Password, PIN ya OTP kabhi share na karein.",
      pa: "ਬੈਂਕ ਜਾਂ UPI ਲੈਣ-ਦੇਣ ਹਵਾਲੇ (UTR), ਸਹੀ ਤਾਰੀਖ ਅਤੇ ਸਮਾਂ, ਸ਼ੱਕੀ ਫ਼ੋਨ ਨੰਬਰ, ਲਿੰਕ, ਈਮੇਲ, ਚੈਟ ਸਕਰੀਨਸ਼ਾਟ ਅਤੇ ਕਾਲ ਲੌਗ ਸੁਰੱਖਿਅਤ ਰੱਖੋ। ਪਾਸਵਰਡ, ਪਿੰਨ ਜਾਂ ਓਟੀਪੀ ਸਾਂਝੇ ਨਾ ਕਰੋ।",
    },
    link: {
      href: "/complaints/evidence",
      label: {
        en: "Go to Evidence Hub",
        hi: "साक्ष्य केंद्र पर जाएँ",
        "hi-Latn": "Evidence Hub par jaayein",
        pa: "ਸਬੂਤ ਕੇਂਦਰ ’ਤੇ ਜਾਓ",
      },
    },
  },
  {
    id: "supported-file-formats-limits",
    categoryId: "evidence-documents",
    keywords: ["upload", "file", "limit", "mb", "10 mb", "5 files", "jpg", "png", "mp4", "paste"],
    question: {
      en: "What file formats and upload limits apply to evidence attachments?",
      hi: "साक्ष्य फ़ाइलें अपलोड करने की सीमा और समर्थित फ़ॉर्मेट क्या हैं?",
      "hi-Latn": "Saboot files upload karne ke formats aur limits kya hain?",
      pa: "ਸਬੂਤ ਫ਼ਾਈਲਾਂ ਅੱਪਲੋਡ ਕਰਨ ਦੀ ਸੀਮਾ ਅਤੇ ਫ਼ਾਰਮੈਟ ਕੀ ਹਨ?",
    },
    answer: {
      en: "You can attach up to 5 evidence files per complaint, each up to 10 MB. Accepted formats are JPG, JPEG, PNG, WebP, MP4, MOV, and WebM. You can also paste an image screenshot directly from your clipboard or record text-only evidence notes without uploading files.",
      hi: "आप प्रति शिकायत अधिकतम 5 साक्ष्य फ़ाइलें जोड़ सकते हैं, जिनमें प्रत्येक का आकार 10 MB तक हो सकता है। समर्थित फ़ॉर्मेट JPG, JPEG, PNG, WebP, MP4, MOV और WebM हैं। आप क्लिपबोर्ड से सीधे स्क्रीनशॉट पेस्ट कर सकते हैं या केवल टेक्स्ट नोट्स भी लिख सकते हैं।",
      "hi-Latn": "Aap har complaint mein maximum 5 files (har file 10 MB tak) attach kar sakte hain. Supported formats JPG, JPEG, PNG, WebP, MP4, MOV aur WebM hain. Aap clipboard se screenshot paste ya text notes bhi likh sakte hain.",
      pa: "ਤੁਸੀਂ ਪ੍ਰਤੀ ਸ਼ਿਕਾਇਤ ਵੱਧ ਤੋਂ ਵੱਧ 5 ਫ਼ਾਈਲਾਂ (ਹਰੇਕ 10 MB ਤੱਕ) ਜੋੜ ਸਕਦੇ ਹੋ। JPG, JPEG, PNG, WebP, MP4, MOV ਅਤੇ WebM ਫ਼ਾਰਮੈਟ ਸਵੀਕਾਰ ਹਨ। ਤੁਸੀਂ ਕਲਿੱਪਬੋਰਡ ਤੋਂ ਸਕਰੀਨਸ਼ਾਟ ਪੇਸਟ ਕਰ ਸਕਦੇ ਹੋ ਜਾਂ ਸਿਰਫ਼ ਟੈਕਸਟ ਨੋਟ ਲਿਖ ਸਕਦੇ ਹੋ।",
    },
  },
  {
    id: "are-files-sent-to-ai",
    categoryId: "evidence-documents",
    keywords: ["attachment", "filename", "image", "video", "ai provider", "screenshot privacy"],
    question: {
      en: "Are uploaded screenshots and file names shared with the AI provider?",
      hi: "क्या अपलोड किए गए स्क्रीनशॉट और फ़ाइलों के नाम एआई सेवा को भेजे जाते हैं?",
      "hi-Latn": "Kya upload kiye gaye screenshots aur file names AI provider ko bheje jaate hain?",
      pa: "ਕੀ ਅੱਪਲੋਡ ਕੀਤੇ ਸਕਰੀਨਸ਼ਾਟ ਅਤੇ ਫ਼ਾਈਲਾਂ ਦੇ ਨਾਂ ਏਆਈ ਸੇਵਾ ਨੂੰ ਭੇਜੇ ਜਾਂਦੇ ਹਨ?",
    },
    answer: {
      en: "No. Attachment contents and original file names stay inside CyberSahay. When AI assistance is enabled, only whether evidence exists (evidence status) along with your message, recent chat context, and relevant incident fields is shared.",
      hi: "नहीं। फ़ाइलों की सामग्री और उनके मूल नाम CyberSahay के भीतर ही रहते हैं। एआई सहायता चालू होने पर केवल सबूतों की स्थिति, आपका संदेश, हाल की बातचीत और घटना के संबंधित फ़ील्ड भेजे जाते हैं।",
      "hi-Latn": "Nahi. Files ka content aur unke file names CyberSahay mein hi rehte hain. AI assistance on hone par sirf evidence status, aapka message, recent chat context aur incident fields jaate hain.",
      pa: "ਨਹੀਂ। ਫ਼ਾਈਲਾਂ ਦੀ ਸਮੱਗਰੀ ਅਤੇ ਨਾਂ CyberSahay ਵਿੱਚ ਹੀ ਰਹਿੰਦੇ ਹਨ। ਏਆਈ ਸਹਾਇਤਾ ਚਾਲੂ ਹੋਣ ’ਤੇ ਸਿਰਫ਼ ਸਬੂਤਾਂ ਦੀ ਹਾਲਤ, ਤੁਹਾਡਾ ਸੁਨੇਹਾ, ਹਾਲੀਆ ਗੱਲਬਾਤ ਅਤੇ ਘਟਨਾ ਵੇਰਵੇ ਜਾਂਦੇ ਹਨ।",
    },
  },

  // Reviewing & PDF Download
  {
    id: "review-and-edit-before-download",
    categoryId: "reviewing-downloading",
    keywords: ["edit", "correct", "review", "preview", "mistake", "change", "draft"],
    question: {
      en: "Can I review and edit my complaint before downloading?",
      hi: "क्या मैं डाउनलोड करने से पहले शिकायत जाँच और सुधार सकता हूँ?",
      "hi-Latn": "Kya main download karne se pehle apni complaint check aur edit kar sakta hoon?",
      pa: "ਕੀ ਮੈਂ ਡਾਊਨਲੋਡ ਕਰਨ ਤੋਂ ਪਹਿਲਾਂ ਸ਼ਿਕਾਇਤ ਜਾਂਚ ਅਤੇ ਬਦਲ ਸਕਦਾ ਹਾਂ?",
    },
    answer: {
      en: "Yes. Always check every date, amount, account reference, and description on the complaint preview screen before downloading. You can edit any field directly in the review screen or update details inside the assistant.",
      hi: "हाँ। डाउनलोड करने से पहले पूर्वावलोकन स्क्रीन पर हर तारीख, राशि, संदर्भ और विवरण को ध्यान से जाँचें। आप समीक्षा स्क्रीन में किसी भी फ़ील्ड को सीधे बदल सकते हैं या सहायक में विवरण अपडेट कर सकते हैं।",
      "hi-Latn": "Haan. Download karne se pehle preview screen par har tarikh, rakam, reference aur description zaroor check karein. Aap review screen mein details seedhe edit kar sakte hain.",
      pa: "ਹਾਂ। ਡਾਊਨਲੋਡ ਕਰਨ ਤੋਂ ਪਹਿਲਾਂ ਝਲਕ ਸਕਰੀਨ ’ਤੇ ਹਰ ਤਾਰੀਖ, ਰਕਮ, ਹਵਾਲਾ ਅਤੇ ਵੇਰਵਾ ਜ਼ਰੂਰ ਜਾਂਚੋ। ਤੁਸੀਂ ਸਮੀਖਿਆ ਸਕਰੀਨ ਵਿੱਚ ਕੋਈ ਵੀ ਵੇਰਵਾ ਸਿੱਧਾ ਬਦਲ ਸਕਦੇ ਹੋ।",
    },
    link: {
      href: "/complaints",
      label: {
        en: "Open my Complaints",
        hi: "मेरी शिकायतें खोलें",
        "hi-Latn": "Meri Complaints kholein",
        pa: "ਮੇਰੀਆਂ ਸ਼ਿਕਾਇਤਾਂ ਖੋਲ੍ਹੋ",
      },
    },
  },
  {
    id: "how-to-download-pdf",
    categoryId: "reviewing-downloading",
    keywords: ["pdf", "download", "print", "save document", "export"],
    question: {
      en: "How do I download my complaint as a PDF?",
      hi: "मैं अपनी शिकायत को PDF के रूप में कैसे डाउनलोड करूँ?",
      "hi-Latn": "Main apni complaint PDF mein kaise download karun?",
      pa: "ਮੈਂ ਆਪਣੀ ਸ਼ਿਕਾਇਤ PDF ਵਜੋਂ ਕਿਵੇਂ ਡਾਊਨਲੋਡ ਕਰਾਂ?",
    },
    answer: {
      en: "Once your incident details look complete, generate or open the draft preview for that complaint and select the Download PDF option. Keep the downloaded PDF alongside your screenshots and bank references when submitting your report.",
      hi: "जब विवरण पूरे लगें, तो उस शिकायत का मसौदा पूर्वावलोकन खोलें और PDF डाउनलोड विकल्प चुनें। रिपोर्ट जमा करते समय अपने स्क्रीनशॉट और बैंक संदर्भों के साथ इस PDF को संलग्न रखें।",
      "hi-Latn": "Jab saari details complete lagein, complaint ka draft preview kholein aur Download PDF par click karein. Report submit karte waqt yeh PDF aur screenshots saath rakhein.",
      pa: "ਜਦੋਂ ਵੇਰਵੇ ਪੂਰੇ ਲੱਗਣ, ਸ਼ਿਕਾਇਤ ਦੀ ਖਰੜਾ ਝਲਕ ਖੋਲ੍ਹੋ ਅਤੇ PDF ਡਾਊਨਲੋਡ ਚੁਣੋ। ਰਿਪੋਰਟ ਜਮ੍ਹਾਂ ਕਰਨ ਵੇਲੇ ਇਹ PDF ਅਤੇ ਸਕਰੀਨਸ਼ਾਟ ਨਾਲ ਰੱਖੋ।",
    },
  },
  {
    id: "is-draft-classification-final",
    categoryId: "reviewing-downloading",
    keywords: ["category", "classification", "accurate", "legal", "terms"],
    question: {
      en: "Is the suggested complaint category final legal advice?",
      hi: "क्या सुझाई गई शिकायत श्रेणी अंतिम कानूनी सलाह है?",
      "hi-Latn": "Kya suggest ki gayi complaint category final legal advice hai?",
      pa: "ਕੀ ਸੁਝਾਈ ਗਈ ਸ਼ਿਕਾਇਤ ਸ਼੍ਰੇਣੀ ਅੰਤਿਮ ਕਾਨੂੰਨੀ ਸਲਾਹ ਹੈ?",
    },
    answer: {
      en: "No. Automated category classification and draft formatting are helpers to organize your narrative clearly. They are not legal advice, and officials on the national portal or police station determine the final legal classification.",
      hi: "नहीं। सुझाई गई श्रेणी और मसौदा केवल विवरण व्यवस्थित करने की सहायता है। यह कानूनी सलाह नहीं है—अंतिम वर्गीकरण आधिकारिक पोर्टल या पुलिस प्राधिकारी तय करते हैं।",
      "hi-Latn": "Nahi. Suggested category aur draft format sirf details arrange karne ki madad hai. Yeh legal advice nahi hai—final decision police ya official portal par hota hai.",
      pa: "ਨਹੀਂ। ਸੁਝਾਈ ਗਈ ਸ਼੍ਰੇਣੀ ਅਤੇ ਖਰੜਾ ਸਿਰਫ਼ ਵੇਰਵੇ ਸੰਗਠਿਤ ਕਰਨ ਲਈ ਮਦਦ ਹੈ। ਇਹ ਕਾਨੂੰਨੀ ਸਲਾਹ ਨਹੀਂ ਹੈ—ਅੰਤਿਮ ਫ਼ੈਸਲਾ ਅਧਿਕਾਰਤ ਪੋਰਟਲ ਜਾਂ ਪੁਲਿਸ ਕਰਦੀ ਹੈ।",
    },
    link: {
      href: "/terms",
      label: {
        en: "Terms of use",
        hi: "उपयोग की शर्तें",
        "hi-Latn": "Terms of use",
        pa: "ਵਰਤੋਂ ਦੀਆਂ ਸ਼ਰਤਾਂ",
      },
    },
  },

  // Official Reporting
  {
    id: "financial-fraud-first-steps",
    categoryId: "official-reporting",
    keywords: ["1930", "bank", "upi", "money lost", "freeze", "helpline", "financial fraud"],
    question: {
      en: "I just lost money in an online scam—what should I do right now?",
      hi: "ऑनलाइन ठगी में अभी मेरे पैसे कट गए हैं—मुझे तुरंत क्या करना चाहिए?",
      "hi-Latn": "Online scam mein abhi paise kat gaye hain—mujhe turant kya karna chahiye?",
      pa: "ਆਨਲਾਈਨ ਠੱਗੀ ਵਿੱਚ ਹੁਣੇ ਮੇਰੇ ਪੈਸੇ ਕੱਟੇ ਗਏ ਹਨ—ਮੈਨੂੰ ਤੁਰੰਤ ਕੀ ਕਰਨਾ ਚਾਹੀਦਾ ਹੈ?",
    },
    answer: {
      en: "Act immediately: contact your bank's fraud helpline or branch to flag the transaction and ask to block further transfers, call the national cyber fraud helpline 1930, and file a report at cybercrime.gov.in as soon as possible with your UTR/transaction reference.",
      hi: "तुरंत कार्रवाई करें: लेनदेन रोकने के लिए अपने बैंक की फ्रॉड हेल्पलाइन पर संपर्क करें, राष्ट्रीय साइबर ठगी हेल्पलाइन 1930 पर कॉल करें, और अपने UTR/लेनदेन संदर्भ के साथ जल्द से जल्द cybercrime.gov.in पर रिपोर्ट दर्ज करें।",
      "hi-Latn": "Turant step lein: sabse pehle apne bank ko call karke transaction flag aur block karwayein, national helpline 1930 par call karein, aur UTR reference ke saath cybercrime.gov.in par report karein.",
      pa: "ਤੁਰੰਤ ਕਾਰਵਾਈ ਕਰੋ: ਲੈਣ-ਦੇਣ ਰੋਕਣ ਲਈ ਆਪਣੇ ਬੈਂਕ ਦੀ ਫਰਾਡ ਹੈਲਪਲਾਈਨ ਨੂੰ ਕਾਲ ਕਰੋ, ਰਾਸ਼ਟਰੀ ਸਾਈਬਰ ਹੈਲਪਲਾਈਨ 1930 ’ਤੇ ਕਾਲ ਕਰੋ, ਅਤੇ UTR ਹਵਾਲੇ ਨਾਲ cybercrime.gov.in ’ਤੇ ਰਿਪੋਰਟ ਕਰੋ।",
    },
  },
  {
    id: "how-to-submit-officially",
    categoryId: "official-reporting",
    keywords: ["cybercrime.gov.in", "police station", "submit", "portal", "acknowledgement"],
    question: {
      en: "Where do I submit my finished complaint draft?",
      hi: "तैयार शिकायत मसौदे को मैं कहाँ जमा करूँ?",
      "hi-Latn": "Taiyar complaint draft ko main kahan submit karun?",
      pa: "ਤਿਆਰ ਸ਼ਿਕਾਇਤ ਖਰੜੇ ਨੂੰ ਮੈਂ ਕਿੱਥੇ ਜਮ੍ਹਾਂ ਕਰਾਂ?",
    },
    answer: {
      en: "Use India's official portal at cybercrime.gov.in, dial 1930 for financial cyber fraud, or visit your nearest police station / cyber crime cell. You can copy key facts from your CyberSahay draft into the portal form or carry your printed PDF.",
      hi: "भारत के आधिकारिक पोर्टल cybercrime.gov.in का उपयोग करें, वित्तीय ठगी के लिए 1930 पर कॉल करें, या अपने नज़दीकी पुलिस थाने / साइबर सेल जाएँ। आप अपने मसौदे से मुख्य विवरण पोर्टल में भर सकते हैं या प्रिंट की गई PDF साथ ले जा सकते हैं।",
      "hi-Latn": "India ke official portal cybercrime.gov.in par jaayein, financial fraud ke liye 1930 par call karein, ya nearest police station / cyber cell mein jaayein. Aap draft ke details copy kar sakte hain ya PDF print saath le ja sakte hain.",
      pa: "ਭਾਰਤ ਦੇ ਅਧਿਕਾਰਤ ਪੋਰਟਲ cybercrime.gov.in ਦੀ ਵਰਤੋਂ ਕਰੋ, ਵਿੱਤੀ ਠੱਗੀ ਲਈ 1930 ’ਤੇ ਕਾਲ ਕਰੋ, ਜਾਂ ਨੇੜਲੇ ਪੁਲਿਸ ਥਾਣੇ / ਸਾਈਬਰ ਸੈੱਲ ਜਾਓ। ਤੁਸੀਂ ਖਰੜੇ ਤੋਂ ਵੇਰਵੇ ਭਰ ਸਕਦੇ ਹੋ ਜਾਂ PDF ਨਾਲ ਲੈ ਜਾ ਸਕਦੇ ਹੋ।",
    },
  },
  {
    id: "track-official-acknowledgement",
    categoryId: "official-reporting",
    keywords: ["track", "status", "acknowledgement", "14 digit", "number", "follow up"],
    question: {
      en: "Can CyberSahay track my official police or portal complaint status?",
      hi: "क्या CyberSahay मेरी आधिकारिक पुलिस या पोर्टल शिकायत की स्थिति ट्रैक कर सकता है?",
      "hi-Latn": "Kya CyberSahay meri official complaint ka status track kar sakta hai?",
      pa: "ਕੀ CyberSahay ਮੇਰੀ ਅਧਿਕਾਰਤ ਸ਼ਿਕਾਇਤ ਦੀ ਸਥਿਤੀ ਟਰੈਕ ਕਰ ਸਕਦਾ ਹੈ?",
    },
    answer: {
      en: "CyberSahay cannot access live police or government case records. However, once you receive a 14-digit official acknowledgement number from cybercrime.gov.in, you can save it inside your complaint summary for your own reference and check status directly on the official portal.",
      hi: "CyberSahay पुलिस या सरकारी केस रिकॉर्ड नहीं देख सकता। हालांकि, cybercrime.gov.in से 14-अंकीय आधिकारिक पावती संख्या मिलने पर आप उसे अपने संदर्भ के लिए सहेज सकते हैं और सीधे आधिकारिक पोर्टल पर स्थिति जाँच सकते हैं।",
      "hi-Latn": "CyberSahay live police ya sarkari case status nahi dekh sakta. Lekin cybercrime.gov.in se mila 14-digit acknowledgement number aap apne reference ke liye save rakh sakte hain aur official portal par status check kar sakte hain.",
      pa: "CyberSahay ਪੁਲਿਸ ਜਾਂ ਸਰਕਾਰੀ ਕੇਸ ਰਿਕਾਰਡ ਨਹੀਂ ਵੇਖ ਸਕਦਾ। ਪਰ cybercrime.gov.in ਤੋਂ ਮਿਲਿਆ 14-ਅੰਕਾਂ ਵਾਲਾ ਨੰਬਰ ਤੁਸੀਂ ਆਪਣੇ ਹਵਾਲੇ ਲਈ ਸੰਭਾਲ ਕੇ ਅਧਿਕਾਰਤ ਪੋਰਟਲ ’ਤੇ ਸਥਿਤੀ ਵੇਖ ਸਕਦੇ ਹੋ।",
    },
  },

  // Privacy & Data Handling
  {
    id: "what-data-is-saved",
    categoryId: "privacy-security",
    keywords: ["privacy", "stored", "database", "account", "cookie", "session"],
    question: {
      en: "What personal information does CyberSahay store?",
      hi: "CyberSahay कौन सी व्यक्तिगत जानकारी सहेजता है?",
      "hi-Latn": "CyberSahay kaunsi personal jankari store karta hai?",
      pa: "CyberSahay ਕਿਹੜੀ ਨਿੱਜੀ ਜਾਣਕਾਰੀ ਸੰਭਾਲਦਾ ਹੈ?",
    },
    answer: {
      en: "Your account stores your name and email address along with saved complaint drafts, conversation history, and evidence files you choose to attach. A session cookie keeps you signed in while using the workspace.",
      hi: "आपके खाते में आपका नाम और ईमेल पता, सहेजे गए मसौदे, बातचीत का इतिहास और आपके द्वारा जोड़ी गई साक्ष्य फ़ाइलें सहेजी जाती हैं। काम करते समय आपको लॉग इन रखने के लिए सत्र कुकी उपयोग होती है।",
      "hi-Latn": "Aapke account mein aapka naam aur email, saved drafts, chat history aur attach ki gayi saboot files save hoti hain. Signed in rakhne ke liye session cookie use hoti hai.",
      pa: "ਤੁਹਾਡੇ ਖਾਤੇ ਵਿੱਚ ਤੁਹਾਡਾ ਨਾਂ ਅਤੇ ਈਮੇਲ, ਸੰਭਾਲੇ ਖਰੜੇ, ਗੱਲਬਾਤ ਦਾ ਇਤਿਹਾਸ ਅਤੇ ਨੱਥੀ ਸਬੂਤ ਫ਼ਾਈਲਾਂ ਸੰਭਾਲੀਆਂ ਜਾਂਦੀਆਂ ਹਨ। ਸੈਸ਼ਨ ਕੂਕੀ ਤੁਹਾਨੂੰ ਲਾਗ ਇਨ ਰੱਖਦੀ ਹੈ।",
    },
    link: {
      href: "/privacy",
      label: {
        en: "Privacy & data policy",
        hi: "गोपनीयता और डेटा नीति",
        "hi-Latn": "Privacy aur data policy",
        pa: "ਪਰਦੇਦਾਰੀ ਅਤੇ ਡਾਟਾ ਨੀਤੀ",
      },
    },
  },
  {
    id: "how-to-delete-drafts-history",
    categoryId: "privacy-security",
    keywords: ["delete", "remove", "erase", "history", "profile", "account"],
    question: {
      en: "How do I delete a draft, evidence file, or my conversation history?",
      hi: "मैं अपना मसौदा, साक्ष्य फ़ाइल या बातचीत का इतिहास कैसे हटाऊँ?",
      "hi-Latn": "Main apna draft, saboot file ya chat history kaise delete karun?",
      pa: "ਮੈਂ ਆਪਣਾ ਖਰੜਾ, ਸਬੂਤ ਫ਼ਾਈਲ ਜਾਂ ਗੱਲਬਾਤ ਦਾ ਇਤਿਹਾਸ ਕਿਵੇਂ ਮਿਟਾਵਾਂ?",
    },
    answer: {
      en: "Open your Complaints list to delete an individual draft or remove attached evidence files, or visit your Profile page to remove your history. Removing a file, complaint, or account deletes its associated records from the active database.",
      hi: "किसी एक मसौदे या साक्ष्य फ़ाइल को हटाने के लिए अपनी शिकायत सूची खोलें, या पूरा इतिहास हटाने के लिए अपने प्रोफ़ाइल पृष्ठ पर जाएँ। फ़ाइल, शिकायत या खाता हटाने से संबंधित रिकॉर्ड सक्रिय डेटाबेस से हट जाते हैं।",
      "hi-Latn": "Kisi draft ya file ko hatane ke liye Complaints list kholein, ya apni history hatane ke liye Profile page par jaayein. File, complaint ya account delete karne par active database se data hat jaata hai.",
      pa: "ਕਿਸੇ ਖਰੜੇ ਜਾਂ ਫ਼ਾਈਲ ਨੂੰ ਮਿਟਾਉਣ ਲਈ ਸ਼ਿਕਾਇਤ ਸੂਚੀ ਖੋਲ੍ਹੋ, ਜਾਂ ਪੂਰਾ ਇਤਿਹਾਸ ਮਿਟਾਉਣ ਲਈ ਪ੍ਰੋਫਾਈਲ ਸਫ਼ੇ ’ਤੇ ਜਾਓ। ਫ਼ਾਈਲ, ਸ਼ਿਕਾਇਤ ਜਾਂ ਖਾਤਾ ਮਿਟਾਉਣ ’ਤੇ ਸਰਗਰਮ ਡਾਟਾਬੇਸ ਵਿੱਚੋਂ ਰਿਕਾਰਡ ਮਿਟ ਜਾਂਦਾ ਹੈ।",
    },
    link: {
      href: "/profile",
      label: {
        en: "Manage Profile",
        hi: "प्रोफ़ाइल प्रबंधित करें",
        "hi-Latn": "Profile manage karein",
        pa: "ਪ੍ਰੋਫਾਈਲ ਪ੍ਰਬੰਧਿਤ ਕਰੋ",
      },
    },
  },
  {
    id: "community-feed-privacy",
    categoryId: "privacy-security",
    keywords: ["community feed", "share", "public", "anonymous", "post", "hide"],
    question: {
      en: "Is my complaint automatically shared on the Community Feed?",
      hi: "क्या मेरी शिकायत अपने आप सामुदायिक फ़ीड पर साझा हो जाती है?",
      "hi-Latn": "Kya meri complaint apne aap Community Feed par share ho jaati hai?",
      pa: "ਕੀ ਮੇਰੀ ਸ਼ਿਕਾਇਤ ਆਪਣੇ ਆਪ ਭਾਈਚਾਰਕ ਫੀਡ ’ਤੇ ਸਾਂਝੀ ਹੋ ਜਾਂਦੀ ਹੈ?",
    },
    answer: {
      en: "Never automatically. Sharing to the public community feed is strictly optional. If you choose to share, visitors see only the complaint type, the short summary you select, and the sharing date—never your uploaded files. You can also remove a shared post from the complaint review screen.",
      hi: "कभी अपने आप नहीं। सामुदायिक फ़ीड पर साझा करना पूरी तरह वैकल्पिक है। यदि आप साझा करना चुनते हैं, तो लोग केवल शिकायत का प्रकार, आपका चुना हुआ संक्षिप्त सारांश और तारीख देखते हैं—आपकी फ़ाइलें कभी नहीं। आप समीक्षा स्क्रीन से पोस्ट हटा भी सकते हैं।",
      "hi-Latn": "Bilkul nahi. Community Feed par share karna poori tarah optional hai. Agar aap share karein, toh sirf complaint type, aapka chuna hua summary aur tarikh dikhti hai—files nahi. Aap review screen se post hata bhi sakte hain.",
      pa: "ਕਦੇ ਆਪਣੇ ਆਪ ਨਹੀਂ। ਭਾਈਚਾਰਕ ਫੀਡ ’ਤੇ ਸਾਂਝਾ ਕਰਨਾ ਪੂਰੀ ਤਰ੍ਹਾਂ ਤੁਹਾਡੀ ਚੋਣ ਹੈ। ਸਿਰਫ਼ ਸ਼ਿਕਾਇਤ ਦੀ ਕਿਸਮ, ਚੁਣਿਆ ਸਾਰ ਅਤੇ ਤਾਰੀਖ ਦਿਖਦੀ ਹੈ—ਤੁਹਾਡੀਆਂ ਫ਼ਾਈਲਾਂ ਨਹੀਂ। ਤੁਸੀਂ ਸਮੀਖਿਆ ਸਕਰੀਨ ਤੋਂ ਪੋਸਟ ਹਟਾ ਵੀ ਸਕਦੇ ਹੋ।",
    },
  },

  // Cyber Awareness
  {
    id: "explore-awareness-guides",
    categoryId: "cyber-awareness",
    keywords: ["awareness", "scam", "guides", "digital arrest", "phishing", "voice cloning", "safety"],
    question: {
      en: "How do Cyber Awareness guides help alongside complaint drafting?",
      hi: "साइबर जागरूकता मार्गदर्शिकाएँ शिकायत तैयार करने के साथ कैसे मदद करती हैं?",
      "hi-Latn": "Cyber Awareness guides complaint drafting ke saath kaise madad karti hain?",
      pa: "ਸਾਈਬਰ ਜਾਗਰੂਕਤਾ ਗਾਈਡਾਂ ਸ਼ਿਕਾਇਤ ਤਿਆਰ ਕਰਨ ਦੇ ਨਾਲ ਕਿਵੇਂ ਮਦਦ ਕਰਦੀਆਂ ਹਨ?",
    },
    answer: {
      en: "Our Cyber Awareness library explains common frauds like Digital Arrest, UPI/QR refund scams, impersonation, and account hijacking, including warning signs, step-by-step response checklists, and direct links to start a matching complaint draft.",
      hi: "हमारी साइबर जागरूकता लाइब्रेरी डिजिटल अरेस्ट, UPI/QR रिफंड ठगी, फ़र्ज़ी पहचान और खाता हैकिंग जैसे आम अपराधों के चेतावनी संकेत, सुरक्षा चेकलिस्ट और संबंधित शिकायत शुरू करने के सीधे लिंक देती है।",
      "hi-Latn": "Cyber Awareness library mein Digital Arrest, UPI/QR refund scams, impersonation aur account recovery jaise topics ki warning signs, checklists aur matching complaint shuru karne ke links milte hain.",
      pa: "ਸਾਡੀ ਸਾਈਬਰ ਜਾਗਰੂਕਤਾ ਲਾਇਬ੍ਰੇਰੀ ਵਿੱਚ ਡਿਜੀਟਲ ਅਰੈਸਟ, UPI/QR ਠੱਗੀ, ਨਕਲ ਅਤੇ ਖਾਤਾ ਰਿਕਵਰੀ ਬਾਰੇ ਚੇਤਾਵਨੀ ਸੰਕੇਤ, ਚੈੱਕਲਿਸਟਾਂ ਅਤੇ ਢੁੱਕਵੀਂ ਸ਼ਿਕਾਇਤ ਸ਼ੁਰੂ ਕਰਨ ਦੇ ਲਿੰਕ ਮਿਲਦੇ ਹਨ।",
    },
    link: {
      href: "/awareness",
      label: {
        en: "Browse Cyber Awareness",
        hi: "साइबर जागरूकता देखें",
        "hi-Latn": "Cyber Awareness dekhein",
        pa: "ਸਾਈਬਰ ਜਾਗਰੂਕਤਾ ਵੇਖੋ",
      },
    },
  },
  {
    id: "save-guides-without-login",
    categoryId: "cyber-awareness",
    keywords: ["bookmark", "checklist", "awareness languages", "bengali", "tamil", "no login"],
    question: {
      en: "Can I read safety guides in more languages without creating an account?",
      hi: "क्या मैं खाता बनाए बिना अधिक भाषाओं में सुरक्षा मार्गदर्शिकाएँ पढ़ सकता हूँ?",
      "hi-Latn": "Kya main account banaye bina aur bhashaon mein safety guides padh sakta hoon?",
      pa: "ਕੀ ਮੈਂ ਖਾਤਾ ਬਣਾਏ ਬਿਨਾਂ ਹੋਰ ਭਾਸ਼ਾਵਾਂ ਵਿੱਚ ਸੁਰੱਖਿਆ ਗਾਈਡਾਂ ਪੜ੍ਹ ਸਕਦਾ ਹਾਂ?",
    },
    answer: {
      en: "Yes. All Cyber Awareness safety guides, checklists, and the public Community Feed can be opened without signing in. Awareness guides also include a dedicated guide language selector supporting English, Hindi, Hinglish, Punjabi, Bengali, and Tamil.",
      hi: "हाँ। सभी साइबर जागरूकता मार्गदर्शिकाएँ, चेकलिस्ट और सार्वजनिक सामुदायिक फ़ीड बिना साइन इन किए पढ़े जा सकते हैं। जागरूकता अनुभाग में अंग्रेज़ी, हिन्दी, हिंग्लिश, पंजाबी, बंगाली और तमिल चुनने का विकल्प भी है।",
      "hi-Latn": "Haan. Sabhi Cyber Awareness safety guides, checklists aur public Community Feed bina sign in kiye padhe ja sakte hain. Awareness section mein English, Hindi, Hinglish, Punjabi, Bengali aur Tamil chunein ka option bhi hai.",
      pa: "ਹਾਂ। ਸਾਰੀਆਂ ਸਾਈਬਰ ਜਾਗਰੂਕਤਾ ਗਾਈਡਾਂ, ਚੈੱਕਲਿਸਟਾਂ ਅਤੇ ਜਨਤਕ ਭਾਈਚਾਰਕ ਫੀਡ ਬਿਨਾਂ ਸਾਈਨ ਇਨ ਕੀਤੇ ਪੜ੍ਹੇ ਜਾ ਸਕਦੇ ਹਨ। ਜਾਗਰੂਕਤਾ ਗਾਈਡਾਂ ਵਿੱਚ ਅੰਗਰੇਜ਼ੀ, ਹਿੰਦੀ, ਹਿੰਗਲਿਸ਼, ਪੰਜਾਬੀ, ਬੰਗਾਲੀ ਅਤੇ ਤਮਿਲ ਦਾ ਵਿਕਲਪ ਵੀ ਹੈ।",
    },
  },

  // Account & Languages
  {
    id: "when-is-sign-in-needed",
    categoryId: "account-language",
    keywords: ["sign in", "login", "guest", "account needed", "register"],
    question: {
      en: "Which pages require signing in, and which are open to everyone?",
      hi: "किन पृष्ठों के लिए साइन इन आवश्यक है और कौन से सभी के लिए खुले हैं?",
      "hi-Latn": "Kin pages ke liye sign in zaroori hai aur kaunse sabke liye khule hain?",
      pa: "ਕਿਹੜੇ ਸਫ਼ਿਆਂ ਲਈ ਸਾਈਨ ਇਨ ਜ਼ਰੂਰੀ ਹੈ ਅਤੇ ਕਿਹੜੇ ਸਭ ਲਈ ਖੁੱਲ੍ਹੇ ਹਨ?",
    },
    answer: {
      en: "You can visit the homepage, Cyber Awareness guides, Community Feed, Help & Support Centre, Privacy, and Terms without an account. Signing in is required for the Complaint Assistant, saved Complaints, and Evidence Hub so your personal drafts stay accessible only to you.",
      hi: "आप बिना खाते के मुख्य पृष्ठ, साइबर जागरूकता मार्गदर्शिकाएँ, सामुदायिक फ़ीड, सहायता केंद्र, गोपनीयता और शर्तें देख सकते हैं। शिकायत सहायक, सहेजी गई शिकायतें और साक्ष्य केंद्र के लिए साइन इन ज़रूरी है ताकि आपके निजी मसौदे केवल आपको दिखें।",
      "hi-Latn": "Aap bina account ke homepage, Cyber Awareness guides, Community Feed, Help Centre, Privacy aur Terms dekh sakte hain. Complaint Assistant, saved Complaints aur Evidence Hub ke liye sign in zaroori hai taaki aapke private drafts sirf aapko dikhein.",
      pa: "ਤੁਸੀਂ ਬਿਨਾਂ ਖਾਤੇ ਦੇ ਮੁੱਖ ਸਫ਼ਾ, ਸਾਈਬਰ ਜਾਗਰੂਕਤਾ ਗਾਈਡਾਂ, ਭਾਈਚਾਰਕ ਫੀਡ, ਮਦਦ ਕੇਂਦਰ, ਪਰਦੇਦਾਰੀ ਅਤੇ ਸ਼ਰਤਾਂ ਵੇਖ ਸਕਦੇ ਹੋ। ਸ਼ਿਕਾਇਤ ਸਹਾਇਕ, ਸੰਭਾਲੀਆਂ ਸ਼ਿਕਾਇਤਾਂ ਅਤੇ ਸਬੂਤ ਕੇਂਦਰ ਲਈ ਸਾਈਨ ਇਨ ਜ਼ਰੂਰੀ ਹੈ।",
    },
  },
  {
    id: "change-portal-language",
    categoryId: "account-language",
    keywords: ["switch language", "hindi", "punjabi", "hinglish", "translate", "selector"],
    question: {
      en: "How do I switch between English, Hindi, Hinglish, and Punjabi?",
      hi: "मैं अंग्रेज़ी, हिन्दी, हिंग्लिश और पंजाबी के बीच भाषा कैसे बदलूँ?",
      "hi-Latn": "English, Hindi, Hinglish aur Punjabi ke beech language kaise badlun?",
      pa: "ਮੈਂ ਅੰਗਰੇਜ਼ੀ, ਹਿੰਦੀ, ਹਿੰਗਲਿਸ਼ ਅਤੇ ਪੰਜਾਬੀ ਵਿੱਚੋਂ ਭਾਸ਼ਾ ਕਿਵੇਂ ਬਦਲਾਂ?",
    },
    answer: {
      en: "Use the language dropdown in the header at the top of any page. Your selected language updates labels, help articles, awareness navigation, and assistant guidance immediately.",
      hi: "किसी भी पृष्ठ के शीर्ष पर हेडर में भाषा ड्रॉपडाउन का उपयोग करें। आपकी चुनी गई भाषा तुरंत सभी लेबल, सहायता प्रश्न और सहायक मार्गदर्शन को बदल देती है।",
      "hi-Latn": "Kisi bhi page ke top header mein language dropdown use karein. Aapki chuni hui bhasha turant labels, help articles aur assistant guidance update kar deti hai.",
      pa: "ਕਿਸੇ ਵੀ ਸਫ਼ੇ ਦੇ ਉੱਪਰਲੇ ਹੈਡਰ ਵਿੱਚ ਭਾਸ਼ਾ ਡ੍ਰੌਪਡਾਊਨ ਵਰਤੋ। ਤੁਹਾਡੀ ਚੁਣੀ ਭਾਸ਼ਾ ਤੁਰੰਤ ਸਾਰੇ ਲੇਬਲ ਅਤੇ ਸਹਾਇਕ ਮਦਦ ਬਦਲ ਦਿੰਦੀ ਹੈ।",
    },
  },

  // Troubleshooting
  {
    id: "upload-error-or-missing-draft",
    categoryId: "troubleshooting",
    keywords: ["error", "not uploading", "large", "cannot find", "missing", "failed", "bug"],
    question: {
      en: "Why did my evidence file fail to upload or where did my saved draft go?",
      hi: "मेरी साक्ष्य फ़ाइल अपलोड क्यों नहीं हुई या मेरा सहेजा मसौदा कहाँ मिलेगा?",
      "hi-Latn": "Meri evidence file upload kyun nahi hui ya mera saved draft kahan milega?",
      pa: "ਮੇਰੀ ਸਬੂਤ ਫ਼ਾਈਲ ਅੱਪਲੋਡ ਕਿਉਂ ਨਹੀਂ ਹੋਈ ਜਾਂ ਮੇਰਾ ਸੰਭਾਲਿਆ ਖਰੜਾ ਕਿੱਥੇ ਮਿਲੇਗਾ?",
    },
    answer: {
      en: "Check that your file is 10 MB or smaller, uses an accepted image/video format (JPG, PNG, WebP, MP4, MOV, WebM), and you have fewer than 5 files on that complaint. Saved drafts appear under Complaints whenever you are signed into the same account.",
      hi: "जाँचें कि फ़ाइल का आकार 10 MB या कम है, समर्थित फ़ॉर्मेट (JPG, PNG, WebP, MP4, MOV, WebM) है, और उस शिकायत में 5 से कम फ़ाइलें हैं। उसी खाते से साइन इन करने पर सभी सहेजे गए मसौदे 'शिकायतें' में दिखते हैं।",
      "hi-Latn": "Check karein ki file 10 MB se badi na ho, supported format (JPG, PNG, WebP, MP4, MOV, WebM) ho, aur 5 files se zyada na hon. Usi account se sign in karne par saare saved drafts Complaints mein dikhte hain.",
      pa: "ਜਾਂਚੋ ਕਿ ਫ਼ਾਈਲ 10 MB ਜਾਂ ਇਸ ਤੋਂ ਘੱਟ ਹੋਵੇ, ਸਵੀਕਾਰ ਫ਼ਾਰਮੈਟ (JPG, PNG, WebP, MP4, MOV, WebM) ਹੋਵੇ ਅਤੇ 5 ਤੋਂ ਵੱਧ ਫ਼ਾਈਲਾਂ ਨਾ ਹੋਣ। ਉਸੇ ਖਾਤੇ ਨਾਲ ਸਾਈਨ ਇਨ ਕਰਨ ’ਤੇ ਸਾਰੇ ਖਰੜੇ ਸ਼ਿਕਾਇਤਾਂ ਵਿੱਚ ਦਿਖਦੇ ਹਨ।",
    },
  },
  {
    id: "assistant-slow-or-unavailable",
    categoryId: "troubleshooting",
    keywords: ["ai not working", "slow", "unavailable", "stuck", "offline", "response"],
    question: {
      en: "What should I do if AI responses are unavailable or delayed?",
      hi: "यदि एआई उत्तर अनुपलब्ध या धीमे हों तो मुझे क्या करना चाहिए?",
      "hi-Latn": "Agar AI jawab unavailable ya slow ho toh main kya karun?",
      pa: "ਜੇ ਏਆਈ ਜਵਾਬ ਉਪਲਬਧ ਨਾ ਹੋਣ ਜਾਂ ਦੇਰ ਹੋਵੇ ਤਾਂ ਮੈਨੂੰ ਕੀ ਕਰਨਾ ਚਾਹੀਦਾ ਹੈ?",
    },
    answer: {
      en: "You can continue preparing your complaint at any time without waiting for AI: switch to manual entry inside your complaint to fill in dates, amounts, summary details, and evidence notes directly, then generate and download your PDF.",
      hi: "एआई की प्रतीक्षा किए बिना आप कभी भी अपनी शिकायत तैयार करना जारी रख सकते हैं: मैनुअल एंट्री से सीधे तारीख, राशि, सारांश और साक्ष्य नोट भरें, फिर अपना PDF बनाएँ और डाउनलोड करें।",
      "hi-Latn": "AI ka intezaar kiye bina aap kabhi bhi complaint taiyar kar sakte hain: complaint mein manual entry kholkar dates, rakam, summary aur saboot notes seedhe bhar dein aur PDF download karein.",
      pa: "ਏਆਈ ਦੀ ਉਡੀਕ ਕੀਤੇ ਬਿਨਾਂ ਤੁਸੀਂ ਕਿਸੇ ਵੀ ਸਮੇਂ ਸ਼ਿਕਾਇਤ ਤਿਆਰ ਕਰ ਸਕਦੇ ਹੋ: ਮੈਨੂਅਲ ਐਂਟਰੀ ਰਾਹੀਂ ਸਿੱਧੇ ਤਾਰੀਖਾਂ, ਰਕਮ, ਸਾਰ ਅਤੇ ਸਬੂਤ ਨੋਟ ਭਰੋ ਅਤੇ PDF ਡਾਊਨਲੋਡ ਕਰੋ।",
    },
  },
];

export function matchesHelpEntry(entry, rawQuery, lang) {
  const query = rawQuery.trim().toLowerCase();
  if (!query) {
    return true;
  }

  const category = helpCategories.find((item) => item.id === entry.categoryId);
  const terms = query.split(/\s+/).filter(Boolean);
  const haystack = [
    pickHelpText(entry.question, lang),
    pickHelpText(entry.answer, lang),
    entry.question.en,
    entry.answer.en,
    category ? pickHelpText(category.label, lang) : "",
    category ? category.label.en : "",
    ...(entry.keywords || []),
  ]
    .join(" ")
    .toLowerCase();

  return terms.every((term) => haystack.includes(term));
}
