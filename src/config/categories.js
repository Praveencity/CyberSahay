// The interview inserts these category-specific fields between its incident and follow-up questions.
export const schemas = {
  payment: [
    "amount",
    "transactionDate",
    "reference",
    "recipient",
    "bank",
    "reported",
  ],
  phishing: ["method", "sender", "disclosed", "loss"],
  identity: ["misuse", "source", "impact"],
  social: ["account", "recovery", "activity"],
  shopping: ["orderDate", "amount", "seller", "paymentMethod", "reference"],
  job: ["recruiter", "promise", "fee"],
  harassment: ["channel", "frequency", "safety"],
  investment: ["scheme", "promise", "amount", "withdrawal"],
  blackmail: ["threat", "demand", "safety"],
  other: ["impact"],
};

export const patterns = {
  blackmail:
    /sextortion|blackmail|extort|\bfirauti\b|private (?:photo|video)|ब्लैकमेल|फिरौती|ਬਲੈਕਮੇਲ|ਫਿਰੌਤੀ/giu,
  investment:
    /invest(?:ment|ed|ing)?|crypto|\bnivesh\b|stock trading|निवेश|ट्रेडिंग|ਨਿਵੇਸ਼|ਨਿਵੇਸ਼|ਟ੍ਰੇਡਿੰਗ/giu,
  job: /recruit(?:er|ment)?|job|hiring|\b(?:naukri|bharti)\b|नौकरी|भर्ती|ਨੌਕਰੀ|ਭਰਤੀ/giu,
  shopping:
    /shopping|seller|order(?:ed)?|merchant|\bkharidari\b|खरीद|ऑर्डर|विक्रेता|ਖਰੀਦ|ਆਰਡਰ|ਵਿਕਰੇਤਾ/giu,
  social: /hack(?:ed|ing)?|locked out|account takeover|हैक|हैकिंग|ਹੈਕ/giu,
  phishing:
    /phish(?:ing)?|suspicious link|fake link|\bnakli link\b|clicked|फ़िशिंग|फिशिंग|संदिग्ध लिंक|ਫਿਸ਼ਿੰਗ|ਸ਼ੱਕੀ ਲਿੰਕ/giu,
  identity:
    /impersonat(?:e|ion|ing)|identity theft|stole my identity|in my name|\bmere naam se\b|पहचान की चोरी|मेरे नाम|ਪਛਾਣ ਦੀ ਚੋਰੀ|ਮੇਰੇ ਨਾਮ/giu,
  harassment:
    /bully(?:ing)?|harass(?:ment|ed)?|abuse|\bpareshan\b|stalk(?:ing)?|उत्पीड़न|परेशान|ਧੱਕੇਸ਼ਾਹੀ|ਤੰਗ|ਪਰੇਸ਼ਾਨ/giu,
  payment:
    /\bupi\b|payment|transfer(?:red)?|transaction|debited|\bpaise (?:kat gaye|bheje)\b|भुगतान|यूपीआई|लेनदेन|ਭੁਗਤਾਨ|ਯੂਪੀਆਈ|ਲੈਣ-ਦੇਣ/giu,
};

// Centralized category configuration used by the AI interview, preview, and PDF generator.
// Each text entry supports English (en), Hindi (hi), Punjabi (pa), and Hinglish (hi-Latn).
export const categoryConfig = {
  payment: {
    hasFinancialAspect: true,
    importantFields: ["date", "platform", "amount", "transactionDate", "reference", "recipient", "bank"],
    subject: {
      en: "Complaint regarding fraudulent UPI / online payment transaction",
      hi: "धोखाधड़ी वाले यूपीआई / ऑनलाइन भुगतान लेनदेन के संबंध में शिकायत",
      pa: "ਧੋਖਾਧੜੀ ਵਾਲੇ ਯੂਪੀਆਈ / ਆਨਲਾਈਨ ਭੁਗਤਾਨ ਲੈਣ-ਦੇਣ ਸੰਬੰਧੀ ਸ਼ਿਕਾਇਤ",
      "hi-Latn": "Dhokhadhadi wale UPI / online payment transaction ke baare mein shikayat",
    },
    subjectWithAmount: {
      en: "Complaint regarding fraudulent UPI / online payment transaction of {amount}",
      hi: "{amount} की धोखाधड़ी वाले यूपीआई / ऑनलाइन भुगतान लेनदेन के संबंध में शिकायत",
      pa: "{amount} ਦੇ ਧੋਖਾਧੜੀ ਵਾਲੇ ਯੂਪੀਆਈ / ਆਨਲਾਈਨ ਭੁਗਤਾਨ ਲੈਣ-ਦੇਣ ਸੰਬੰਧੀ ਸ਼ਿਕਾਇਤ",
      "hi-Latn": "{amount} ke dhokhadhadi wale UPI / online payment transaction ke baare mein shikayat",
    },
    intro: {
      en: "I am writing to formally report an unauthorized and fraudulent online payment incident described below.",
      hi: "मैं नीचे वर्णित अनधिकृत और धोखाधड़ी वाले ऑनलाइन भुगतान की घटना की औपचारिक शिकायत दर्ज कराना चाहता/चाहती हूँ।",
      pa: "ਮੈਂ ਹੇਠਾਂ ਦੱਸੀ ਗਈ ਅਣਅਧਿਕਾਰਤ ਅਤੇ ਧੋਖਾਧੜੀ ਵਾਲੇ ਆਨਲਾਈਨ ਭੁਗਤਾਨ ਦੀ ਘਟਨਾ ਦੀ ਰਸਮੀ ਸ਼ਿਕਾਇਤ ਦਰਜ ਕਰਵਾਉਣਾ ਚਾਹੁੰਦਾ/ਚਾਹੁੰਦੀ ਹਾਂ।",
      "hi-Latn": "Main neeche batayi gayi dhokhadhadi wali online payment ghatna ki aupcharik shikayat darj karana chahta/chahti hoon.",
    },
    request: {
      en: "I request the concerned authorities to investigate the fraudulent transaction, take appropriate action against the responsible individuals, and assist in tracing or recovering the lost funds, if possible.",
      hi: "मैं संबंधित अधिकारियों से अनुरोध करता/करती हूँ कि इस धोखाधड़ी वाले लेनदेन की जाँच करें, जिम्मेदार व्यक्तियों के विरुद्ध उचित कार्रवाई करें और यदि संभव हो तो खोई हुई राशि का पता लगाने तथा वापस दिलाने में सहायता करें।",
      pa: "ਮੈਂ ਸਬੰਧਤ ਅਧਿਕਾਰੀਆਂ ਨੂੰ ਬੇਨਤੀ ਕਰਦਾ/ਕਰਦੀ ਹਾਂ ਕਿ ਇਸ ਧੋਖਾਧੜੀ ਵਾਲੇ ਲੈਣ-ਦੇਣ ਦੀ ਜਾਂਚ ਕੀਤੀ ਜਾਵੇ, ਜ਼ਿੰਮੇਵਾਰ ਵਿਅਕਤੀਆਂ ਵਿਰੁੱਧ ਢੁੱਕਵੀਂ ਕਾਰਵਾਈ ਕੀਤੀ ਜਾਵੇ ਅਤੇ ਜੇ ਸੰਭਵ ਹੋਵੇ ਤਾਂ ਗੁਆਚੀ ਰਕਮ ਲੱਭਣ ਅਤੇ ਵਾਪਸ ਦਿਵਾਉਣ ਵਿੱਚ ਮਦਦ ਕੀਤੀ ਜਾਵੇ।",
      "hi-Latn": "Mera sambandhit adhikariyon se nivedan hai ki is dhokhadhadi wale transaction ki jaanch karein, zimmedar logon ke khilaaf uchit karvaai karein aur agar sambhav ho toh khoyi hui rashi wapas dilane mein madad karein.",
    },
    evidenceTypes: {
      en: ["Transaction receipts and UTR/reference screenshots", "Bank account or UPI app statements", "Fraudulent messages, call logs, or QR codes"],
      hi: ["लेनदेन की रसीदें और यूटीआर/संदर्भ स्क्रीनशॉट", "बैंक खाता या यूपीआई ऐप स्टेटमेंट", "धोखाधड़ी से जुड़े संदेश, कॉल लॉग या क्यूआर कोड"],
      pa: ["ਲੈਣ-ਦੇਣ ਦੀਆਂ ਰਸੀਦਾਂ ਅਤੇ ਯੂਟੀਆਰ/ਹਵਾਲਾ ਸਕ੍ਰੀਨਸ਼ਾਟ", "ਬੈਂਕ ਖਾਤਾ ਜਾਂ ਯੂਪੀਆਈ ਐਪ ਸਟੇਟਮੈਂਟ", "ਧੋਖਾਧੜੀ ਵਾਲੇ ਸੁਨੇਹੇ, ਕਾਲ ਲੌਗ ਜਾਂ ਕਿਊਆਰ ਕੋਡ"],
      "hi-Latn": ["Transaction receipts aur UTR/reference screenshots", "Bank account ya UPI app statements", "Fraud messages, call logs ya QR codes"],
    },
    safetyGuidance: {
      en: "Call 1930 immediately and notify your bank to block or flag the transaction. Keep your UPI PIN and OTP private.",
      hi: "तुरंत 1930 पर कॉल करें और लेनदेन रोकने के लिए अपने बैंक को सूचित करें। अपना यूपीआई पिन और ओटीपी गोपनीय रखें।",
      pa: "ਤੁਰੰਤ 1930 ’ਤੇ ਕਾਲ ਕਰੋ ਅਤੇ ਲੈਣ-ਦੇਣ ਰੋਕਣ ਲਈ ਆਪਣੇ ਬੈਂਕ ਨੂੰ ਸੂਚਿਤ ਕਰੋ। ਆਪਣਾ ਯੂਪੀਆਈ ਪਿੰਨ ਅਤੇ ਓਟੀਪੀ ਗੁਪਤ ਰੱਖੋ।",
      "hi-Latn": "Turant 1930 par call karein aur transaction rokne ke liye apne bank ko batayein. Apna UPI PIN aur OTP secret rakhein.",
    },
  },

  phishing: {
    hasFinancialAspect: false,
    importantFields: ["date", "platform", "method", "sender", "disclosed"],
    subject: {
      en: "Complaint regarding phishing attempt and deceptive communication",
      hi: "फ़िशिंग प्रयास और भ्रामक संदेश/लिंक के संबंध में शिकायत",
      pa: "ਫਿਸ਼ਿੰਗ ਕੋਸ਼ਿਸ਼ ਅਤੇ ਗੁੰਮਰਾਹਕੁੰਨ ਸੰਪਰਕ ਸੰਬੰਧੀ ਸ਼ਿਕਾਇਤ",
      "hi-Latn": "Phishing koshish aur nakli message/link ke baare mein shikayat",
    },
    intro: {
      en: "I wish to report a phishing incident in which a deceptive message or link was used to obtain sensitive information or mislead me.",
      hi: "मैं एक फ़िशिंग घटना की रिपोर्ट करना चाहता/चाहती हूँ जिसमें संवेदनशील जानकारी हासिल करने या मुझे गुमराह करने के लिए भ्रामक संदेश या लिंक का उपयोग किया गया।",
      pa: "ਮੈਂ ਇੱਕ ਫਿਸ਼ਿੰਗ ਘਟਨਾ ਦੀ ਰਿਪੋਰਟ ਕਰਨਾ ਚਾਹੁੰਦਾ/ਚਾਹੁੰਦੀ ਹਾਂ ਜਿਸ ਵਿੱਚ ਸੰਵੇਦਨਸ਼ੀਲ ਜਾਣਕਾਰੀ ਹਾਸਲ ਕਰਨ ਜਾਂ ਮੈਨੂੰ ਗੁੰਮਰਾਹ ਕਰਨ ਲਈ ਜਾਅਲੀ ਸੁਨੇਹੇ ਜਾਂ ਲਿੰਕ ਦੀ ਵਰਤੋਂ ਕੀਤੀ ਗਈ।",
      "hi-Latn": "Main ek phishing ghatna ki report karna chahta/chahti hoon jisme nakli message ya link ke zariye jaankari lene ya dhokha dene ki koshish ki gayi.",
    },
    request: {
      en: "I request the concerned authorities to investigate the deceptive link, sender, or domain and take appropriate action to prevent further misuse or harm.",
      hi: "मैं संबंधित अधिकारियों से अनुरोध करता/करती हूँ कि इस संदिग्ध लिंक, प्रेषक या डोमेन की जाँच करें और आगे के दुरुपयोग को रोकने के लिए उचित कार्रवाई करें।",
      pa: "ਮੈਂ ਸਬੰਧਤ ਅਧਿਕਾਰੀਆਂ ਨੂੰ ਬੇਨਤੀ ਕਰਦਾ/ਕਰਦੀ ਹਾਂ ਕਿ ਇਸ ਸ਼ੱਕੀ ਲਿੰਕ, ਭੇਜਣ ਵਾਲੇ ਜਾਂ ਡੋਮੇਨ ਦੀ ਜਾਂਚ ਕੀਤੀ ਜਾਵੇ ਅਤੇ ਅੱਗੇ ਦੀ ਦੁਰਵਰਤੋਂ ਰੋਕਣ ਲਈ ਢੁੱਕਵੀਂ ਕਾਰਵਾਈ ਕੀਤੀ ਜਾਵੇ।",
      "hi-Latn": "Mera nivedan hai ki is nakli link, sender ya domain ki jaanch ki jaaye aur aage ke galat istemaal ko rokne ke liye uchit karvaai ki jaaye.",
    },
    evidenceTypes: {
      en: ["Screenshots of the suspicious SMS, email, or message", "Sender phone number, email address, or website URL (do not open the link)", "Records of any resulting financial loss or account alerts"],
      hi: ["संदिग्ध एसएमएस, ईमेल या संदेश के स्क्रीनशॉट", "प्रेषक का फ़ोन नंबर, ईमेल पता या वेबसाइट लिंक", "यदि कोई आर्थिक नुकसान या खाता चेतावनी हुई हो तो उसका रिकॉर्ड"],
      pa: ["ਸ਼ੱਕੀ ਐਸਐਮਐਸ, ਈਮੇਲ ਜਾਂ ਸੁਨੇਹੇ ਦੇ ਸਕ੍ਰੀਨਸ਼ਾਟ", "ਭੇਜਣ ਵਾਲੇ ਦਾ ਫ਼ੋਨ ਨੰਬਰ, ਈਮੇਲ ਪਤਾ ਜਾਂ ਵੈੱਬਸਾਈਟ ਲਿੰਕ", "ਜੇ ਕੋਈ ਵਿੱਤੀ ਨੁਕਸਾਨ ਜਾਂ ਖਾਤਾ ਚੇਤਾਵਨੀ ਹੋਈ ਹੋਵੇ ਤਾਂ ਉਸ ਦਾ ਰਿਕਾਰਡ"],
      "hi-Latn": ["Suspicious SMS, email ya message ke screenshots", "Sender ka phone number, email ya website URL", "Agar koi financial loss ya account alert hua ho toh uska record"],
    },
    safetyGuidance: {
      en: "Do not click the suspicious link again. If you shared any password or banking detail, change your password and contact your bank immediately.",
      hi: "संदिग्ध लिंक पर दोबारा क्लिक न करें। यदि आपने कोई पासवर्ड या बैंक विवरण साझा किया है, तो तुरंत पासवर्ड बदलें और बैंक से संपर्क करें।",
      pa: "ਸ਼ੱਕੀ ਲਿੰਕ ਉੱਤੇ ਮੁੜ ਕਲਿੱਕ ਨਾ ਕਰੋ। ਜੇ ਤੁਸੀਂ ਕੋਈ ਪਾਸਵਰਡ ਜਾਂ ਬੈਂਕ ਵੇਰਵਾ ਸਾਂਝਾ ਕੀਤਾ ਹੈ, ਤਾਂ ਤੁਰੰਤ ਪਾਸਵਰਡ ਬਦਲੋ ਅਤੇ ਬੈਂਕ ਨਾਲ ਸੰਪਰਕ ਕਰੋ।",
      "hi-Latn": "Suspicious link par dobara click na karein. Agar password ya bank detail share hui hai toh turant password badlein aur bank ko batayein.",
    },
  },

  identity: {
    hasFinancialAspect: false,
    importantFields: ["date", "platform", "misuse", "source"],
    subject: {
      en: "Complaint regarding impersonation and identity theft",
      hi: "पहचान की चोरी और नकली पहचान के दुरुपयोग के संबंध में शिकायत",
      pa: "ਪਛਾਣ ਦੀ ਚੋਰੀ ਅਤੇ ਜਾਅਲੀ ਪਛਾਣ ਦੀ ਦੁਰਵਰਤੋਂ ਸੰਬੰਧੀ ਸ਼ਿਕਾਇਤ",
      "hi-Latn": "Pehchaan ki chori aur impersonation ke baare mein shikayat",
    },
    intro: {
      en: "I wish to formally report the unauthorized use and impersonation of my identity as detailed below.",
      hi: "मैं नीचे दिए गए विवरण के अनुसार मेरी पहचान के अनधिकृत उपयोग और नकल की औपचारिक रिपोर्ट करना चाहता/चाहती हूँ।",
      pa: "ਮੈਂ ਹੇਠਾਂ ਦਿੱਤੇ ਵੇਰਵੇ ਅਨੁਸਾਰ ਮੇਰੀ ਪਛਾਣ ਦੀ ਅਣਅਧਿਕਾਰਤ ਵਰਤੋਂ ਅਤੇ ਨਕਲ ਦੀ ਰਸਮੀ ਰਿਪੋਰਟ ਕਰਨਾ ਚਾਹੁੰਦਾ/ਚਾਹੁੰਦੀ ਹਾਂ।",
      "hi-Latn": "Main neeche diye gaye vivaran ke mutabik apni pehchaan ke galat istemaal aur impersonation ki shikayat darj karana chahta/chahti hoon.",
    },
    request: {
      en: "I request the concerned authorities to investigate the impersonation, identify the responsible individuals, and take appropriate action to prevent further misuse of my identity.",
      hi: "मैं संबंधित अधिकारियों से अनुरोध करता/करती हूँ कि इस पहचान के दुरुपयोग की जाँच करें, जिम्मेदार व्यक्तियों की पहचान करें और मेरी पहचान के आगे के दुरुपयोग को रोकने के लिए उचित कार्रवाई करें।",
      pa: "ਮੈਂ ਸਬੰਧਤ ਅਧਿਕਾਰੀਆਂ ਨੂੰ ਬੇਨਤੀ ਕਰਦਾ/ਕਰਦੀ ਹਾਂ ਕਿ ਇਸ ਨਕਲ ਦੀ ਜਾਂਚ ਕੀਤੀ ਜਾਵੇ, ਜ਼ਿੰਮੇਵਾਰ ਵਿਅਕਤੀਆਂ ਦੀ ਪਛਾਣ ਕੀਤੀ ਜਾਵੇ ਅਤੇ ਮੇਰੀ ਪਛਾਣ ਦੀ ਅੱਗੇ ਦੀ ਦੁਰਵਰਤੋਂ ਰੋਕਣ ਲਈ ਢੁੱਕਵੀਂ ਕਾਰਵਾਈ ਕੀਤੀ ਜਾਵੇ।",
      "hi-Latn": "Mera nivedan hai ki is impersonation ki jaanch ki jaaye, zimmedar logon ki pehchaan ki jaaye aur meri pehchaan ka galat istemaal rokne ke liye uchit karvaai ki jaaye.",
    },
    evidenceTypes: {
      en: ["Fake profile URLs, account handles, or document copies", "Screenshots showing unauthorized use of your name or photos", "Messages received by you or your contacts from the fake identity"],
      hi: ["नकली प्रोफ़ाइल लिंक, खाता नाम या दस्तावेज़ प्रतियां", "आपके नाम या फ़ोटो के अनधिकृत उपयोग के स्क्रीनशॉट", "नकली पहचान से आपको या आपके संपर्कों को भेजे गए संदेश"],
      pa: ["ਜਾਅਲੀ ਪ੍ਰੋਫਾਈਲ ਲਿੰਕ, ਖਾਤਾ ਨਾਮ ਜਾਂ ਦਸਤਾਵੇਜ਼ ਕਾਪੀਆਂ", "ਤੁਹਾਡੇ ਨਾਮ ਜਾਂ ਤਸਵੀਰਾਂ ਦੀ ਅਣਅਧਿਕਾਰਤ ਵਰਤੋਂ ਦੇ ਸਕ੍ਰੀਨਸ਼ਾਟ", "ਜਾਅਲੀ ਪਛਾਣ ਤੋਂ ਤੁਹਾਨੂੰ ਜਾਂ ਤੁਹਾਡੇ ਸੰਪਰਕਾਂ ਨੂੰ ਭੇਜੇ ਸੁਨੇਹੇ"],
      "hi-Latn": ["Fake profile URLs ya account handles", "Aapke naam ya photo ke galat istemaal ke screenshots", "Fake identity se aapko ya aapke contacts ko bheje gaye messages"],
    },
    safetyGuidance: {
      en: "Alert your contacts not to trust requests from the fake profile or number, and report the impersonating account directly on the platform.",
      hi: "अपने संपर्कों को सचेत करें कि नकली प्रोफ़ाइल या नंबर के अनुरोधों पर भरोसा न करें, और प्लेटफ़ॉर्म पर भी उस खाते की रिपोर्ट करें।",
      pa: "ਆਪਣੇ ਸੰਪਰਕਾਂ ਨੂੰ ਸੁਚੇਤ ਕਰੋ ਕਿ ਜਾਅਲੀ ਪ੍ਰੋਫਾਈਲ ਜਾਂ ਨੰਬਰ ਦੀਆਂ ਮੰਗਾਂ ਉੱਤੇ ਭਰੋਸਾ ਨਾ ਕਰਨ, ਅਤੇ ਪਲੇਟਫਾਰਮ ’ਤੇ ਵੀ ਉਸ ਖਾਤੇ ਦੀ ਰਿਪੋਰਟ ਕਰੋ।",
      "hi-Latn": "Apne contacts ko bata dein ki fake profile ya number par bharosa na karein, aur platform par bhi fake account report karein.",
    },
  },

  social: {
    hasFinancialAspect: false,
    importantFields: ["date", "platform", "account", "activity", "recovery"],
    subject: {
      en: "Complaint regarding unauthorized access to my online account",
      hi: "मेरे ऑनलाइन खाते में अनधिकृत प्रवेश के संबंध में शिकायत",
      pa: "ਮੇਰੇ ਆਨਲਾਈਨ ਖਾਤੇ ਵਿੱਚ ਅਣਅਧਿਕਾਰਤ ਪਹੁੰਚ ਸੰਬੰਧੀ ਸ਼ਿਕਾਇਤ",
      "hi-Latn": "Mere online account mein bina anumati access (hacking) ke baare mein shikayat",
    },
    intro: {
      en: "I am writing to report unauthorized access and takeover of my online/social media account as described below.",
      hi: "मैं नीचे वर्णित अनुसार अपने ऑनलाइन/सोशल मीडिया खाते में अनधिकृत प्रवेश और नियंत्रण लिए जाने की शिकायत करना चाहता/चाहती हूँ।",
      pa: "ਮੈਂ ਹੇਠਾਂ ਦੱਸੇ ਅਨੁਸਾਰ ਆਪਣੇ ਆਨਲਾਈਨ/ਸੋਸ਼ਲ ਮੀਡੀਆ ਖਾਤੇ ਵਿੱਚ ਅਣਅਧਿਕਾਰਤ ਪਹੁੰਚ ਅਤੇ ਕਬਜ਼ੇ ਦੀ ਸ਼ਿਕਾਇਤ ਕਰਨਾ ਚਾਹੁੰਦਾ/ਚਾਹੁੰਦੀ ਹਾਂ।",
      "hi-Latn": "Main apne online / social media account mein bina anumati access hone ke baare mein shikayat darj karana chahta/chahti hoon.",
    },
    request: {
      en: "I request the concerned authorities to investigate the unauthorized access, identify the responsible individuals, and assist in preventing further misuse of my account.",
      hi: "मैं संबंधित अधिकारियों से अनुरोध करता/करती हूँ कि इस अनधिकृत प्रवेश की जाँच करें, जिम्मेदार व्यक्तियों की पहचान करें और मेरे खाते के आगे के दुरुपयोग को रोकने में सहायता करें।",
      pa: "ਮੈਂ ਸਬੰਧਤ ਅਧਿਕਾਰੀਆਂ ਨੂੰ ਬੇਨਤੀ ਕਰਦਾ/ਕਰਦੀ ਹਾਂ ਕਿ ਇਸ ਅਣਅਧਿਕਾਰਤ ਪਹੁੰਚ ਦੀ ਜਾਂਚ ਕੀਤੀ ਜਾਵੇ, ਜ਼ਿੰਮੇਵਾਰ ਵਿਅਕਤੀਆਂ ਦੀ ਪਛਾਣ ਕੀਤੀ ਜਾਵੇ ਅਤੇ ਮੇਰੇ ਖਾਤੇ ਦੀ ਅੱਗੇ ਦੀ ਦੁਰਵਰਤੋਂ ਰੋਕਣ ਵਿੱਚ ਮਦਦ ਕੀਤੀ ਜਾਵੇ।",
      "hi-Latn": "Mera nivedan hai ki is unauthorized access ki jaanch ki jaaye, zimmedar logon ki pehchaan ki jaaye aur mere account ka galat istemaal rokne mein madad ki jaaye.",
    },
    evidenceTypes: {
      en: ["Login alert emails or security notifications", "Screenshots of unauthorized posts, messages, or changed settings", "Account username/URL and recovery correspondence with the platform"],
      hi: ["लॉगिन अलर्ट ईमेल या सुरक्षा सूचनाएं", "अनधिकृत पोस्ट, संदेश या बदले गए सेटिंग्स के स्क्रीनशॉट", "खाते का यूज़रनेम/लिंक और प्लेटफ़ॉर्म के साथ रिकवरी संदेश"],
      pa: ["ਲੌਗਇਨ ਅਲਰਟ ਈਮੇਲ ਜਾਂ ਸੁਰੱਖਿਆ ਸੂਚਨਾਵਾਂ", "ਅਣਅਧਿਕਾਰਤ ਪੋਸਟਾਂ, ਸੁਨੇਹਿਆਂ ਜਾਂ ਬਦਲੀਆਂ ਸੈਟਿੰਗਾਂ ਦੇ ਸਕ੍ਰੀਨਸ਼ਾਟ", "ਖਾਤੇ ਦਾ ਯੂਜ਼ਰਨੇਮ/ਲਿੰਕ ਅਤੇ ਪਲੇਟਫਾਰਮ ਨਾਲ ਰਿਕਵਰੀ ਸੁਨੇਹੇ"],
      "hi-Latn": ["Login alert emails ya security notifications", "Unauthorized posts, messages ya badli hui settings ke screenshots", "Account username/URL aur platform recovery messages"],
    },
    safetyGuidance: {
      en: "Start recovery only through the platform's official app or website, enable two-step verification, and change reused passwords on other accounts.",
      hi: "खाता रिकवरी केवल आधिकारिक ऐप या वेबसाइट से करें, दो-चरणीय सत्यापन चालू करें और अन्य खातों पर समान पासवर्ड बदलें।",
      pa: "ਖਾਤਾ ਰਿਕਵਰੀ ਸਿਰਫ਼ ਅਧਿਕਾਰਤ ਐਪ ਜਾਂ ਵੈੱਬਸਾਈਟ ਰਾਹੀਂ ਕਰੋ, ਦੋ-ਪੜਾਵੀ ਤਸਦੀਕ ਚਾਲੂ ਕਰੋ ਅਤੇ ਹੋਰ ਖਾਤਿਆਂ ਦੇ ਸਮਾਨ ਪਾਸਵਰਡ ਬਦਲੋ।",
      "hi-Latn": "Account recovery sirf official app ya website se karein, two-step verification on karein aur doosre accounts ke password bhi badlein.",
    },
  },

  shopping: {
    hasFinancialAspect: true,
    importantFields: ["date", "platform", "orderDate", "amount", "seller", "paymentMethod", "reference"],
    subject: {
      en: "Complaint regarding fraudulent online shopping transaction",
      hi: "धोखाधड़ी वाले ऑनलाइन खरीदारी लेनदेन के संबंध में शिकायत",
      pa: "ਧੋਖਾਧੜੀ ਵਾਲੇ ਆਨਲਾਈਨ ਖਰੀਦਦਾਰੀ ਲੈਣ-ਦੇਣ ਸੰਬੰਧੀ ਸ਼ਿਕਾਇਤ",
      "hi-Latn": "Dhokhadhadi wale online shopping transaction ke baare mein shikayat",
    },
    subjectWithAmount: {
      en: "Complaint regarding fraudulent online shopping transaction of {amount}",
      hi: "{amount} के धोखाधड़ी वाले ऑनलाइन खरीदारी लेनदेन के संबंध में शिकायत",
      pa: "{amount} ਦੇ ਧੋਖਾਧੜੀ ਵਾਲੇ ਆਨਲਾਈਨ ਖਰੀਦਦਾਰੀ ਲੈਣ-ਦੇਣ ਸੰਬੰਧੀ ਸ਼ਿਕਾਇਤ",
      "hi-Latn": "{amount} ke dhokhadhadi wale online shopping transaction ke baare mein shikayat",
    },
    intro: {
      en: "I wish to report an online shopping fraud involving a deceptive seller or undelivered/counterfeit order as detailed below.",
      hi: "मैं नीचे वर्णित अनुसार भ्रामक विक्रेता या न मिले/नकली ऑर्डर से जुड़ी ऑनलाइन खरीदारी धोखाधड़ी की शिकायत करना चाहता/चाहती हूँ।",
      pa: "ਮੈਂ ਹੇਠਾਂ ਦੱਸੇ ਅਨੁਸਾਰ ਧੋਖੇਬਾਜ਼ ਵਿਕਰੇਤਾ ਜਾਂ ਨਾ ਮਿਲੇ/ਨਕਲੀ ਆਰਡਰ ਨਾਲ ਜੁੜੀ ਆਨਲਾਈਨ ਖਰੀਦਦਾਰੀ ਧੋਖਾਧੜੀ ਦੀ ਸ਼ਿਕਾਇਤ ਕਰਨਾ ਚਾਹੁੰਦਾ/ਚਾਹੁੰਦੀ ਹਾਂ।",
      "hi-Latn": "Main neeche bataye gaye nakli ya dhokhadhadi wale online shopping order ki shikayat darj karana chahta/chahti hoon.",
    },
    request: {
      en: "I request the concerned authorities to investigate the fraudulent seller or platform transaction, take appropriate action, and assist in recovering the paid amount, if possible.",
      hi: "मैं संबंधित अधिकारियों से अनुरोध करता/करती हूँ कि इस धोखाधड़ी वाले विक्रेता या लेनदेन की जाँच करें, उचित कार्रवाई करें और यदि संभव हो तो भुगतान की गई राशि वापस दिलाने में सहायता करें।",
      pa: "ਮੈਂ ਸਬੰਧਤ ਅਧਿਕਾਰੀਆਂ ਨੂੰ ਬੇਨਤੀ ਕਰਦਾ/ਕਰਦੀ ਹਾਂ ਕਿ ਇਸ ਧੋਖੇਬਾਜ਼ ਵਿਕਰੇਤਾ ਜਾਂ ਲੈਣ-ਦੇਣ ਦੀ ਜਾਂਚ ਕੀਤੀ ਜਾਵੇ, ਢੁੱਕਵੀਂ ਕਾਰਵਾਈ ਕੀਤੀ ਜਾਵੇ ਅਤੇ ਜੇ ਸੰਭਵ ਹੋਵੇ ਤਾਂ ਭੁਗਤਾਨ ਕੀਤੀ ਰਕਮ ਵਾਪਸ ਦਿਵਾਉਣ ਵਿੱਚ ਮਦਦ ਕੀਤੀ ਜਾਵੇ।",
      "hi-Latn": "Mera nivedan hai ki is dhokhebaaz seller ya transaction ki jaanch ki jaaye, uchit karvaai ki jaaye aur agar sambhav ho toh bhugtan ki gayi rashi wapas dilane mein madad ki jaaye.",
    },
    evidenceTypes: {
      en: ["Order confirmation, invoice, and product listing screenshots", "Payment receipt or bank/UPI transaction reference", "Chat or email communication with the seller or customer support"],
      hi: ["ऑर्डर की पुष्टि, रसीद और उत्पाद विज्ञापन के स्क्रीनशॉट", "भुगतान रसीद या बैंक/यूपीआई लेनदेन संदर्भ", "विक्रेता या ग्राहक सहायता से हुई बातचीत के स्क्रीनशॉट"],
      pa: ["ਆਰਡਰ ਦੀ ਪੁਸ਼ਟੀ, ਬਿੱਲ ਅਤੇ ਉਤਪਾਦ ਇਸ਼ਤਿਹਾਰ ਦੇ ਸਕ੍ਰੀਨਸ਼ਾਟ", "ਭੁਗਤਾਨ ਰਸੀਦ ਜਾਂ ਬੈਂਕ/ਯੂਪੀਆਈ ਲੈਣ-ਦੇਣ ਹਵਾਲਾ", "ਵਿਕਰੇਤਾ ਜਾਂ ਗਾਹਕ ਸਹਾਇਤਾ ਨਾਲ ਹੋਈ ਗੱਲਬਾਤ ਦੇ ਸਕ੍ਰੀਨਸ਼ਾਟ"],
      "hi-Latn": ["Order confirmation, invoice aur product listing screenshots", "Payment receipt ya bank/UPI transaction reference", "Seller ya customer support ke saath chat ya email records"],
    },
    safetyGuidance: {
      en: "Keep the order invoice, seller URL, and payment receipt safely, and raise a dispute with your payment provider or bank if applicable.",
      hi: "ऑर्डर रसीद, विक्रेता लिंक और भुगतान प्रमाण सुरक्षित रखें, तथा लागू होने पर अपने बैंक या भुगतान ऐप में विवाद दर्ज करें।",
      pa: "ਆਰਡਰ ਬਿੱਲ, ਵਿਕਰੇਤਾ ਲਿੰਕ ਅਤੇ ਭੁਗਤਾਨ ਰਸੀਦ ਸੰਭਾਲ ਕੇ ਰੱਖੋ, ਅਤੇ ਲੋੜ ਪੈਣ ’ਤੇ ਆਪਣੇ ਬੈਂਕ ਜਾਂ ਭੁਗਤਾਨ ਐਪ ਵਿੱਚ ਸ਼ਿਕਾਇਤ ਦਰਜ ਕਰੋ।",
      "hi-Latn": "Order invoice, seller link aur payment receipt surakshit rakhein, aur zaroorat ho toh bank ya payment app mein dispute raise karein.",
    },
  },

  job: {
    hasFinancialAspect: true,
    importantFields: ["date", "platform", "recruiter", "promise", "fee"],
    subject: {
      en: "Complaint regarding fraudulent job offer and recruitment scam",
      hi: "फ़र्जी नौकरी के प्रस्ताव और भर्ती धोखाधड़ी के संबंध में शिकायत",
      pa: "ਜਾਅਲੀ ਨੌਕਰੀ ਦੀ ਪੇਸ਼ਕਸ਼ ਅਤੇ ਭਰਤੀ ਧੋਖਾਧੜੀ ਸੰਬੰਧੀ ਸ਼ਿਕਾਇਤ",
      "hi-Latn": "Fake job offer aur recruitment fraud ke baare mein shikayat",
    },
    intro: {
      en: "I wish to report a fraudulent recruitment scheme in which false promises of employment were used to demand money or personal information.",
      hi: "मैं एक फ़र्जी नौकरी/भर्ती धोखाधड़ी की शिकायत करना चाहता/चाहती हूँ जिसमें रोजगार के झूठे वादे करके पैसे या व्यक्तिगत जानकारी मांगी गई।",
      pa: "ਮੈਂ ਇੱਕ ਜਾਅਲੀ ਨੌਕਰੀ/ਭਰਤੀ ਧੋਖਾਧੜੀ ਦੀ ਸ਼ਿਕਾਇਤ ਕਰਨਾ ਚਾਹੁੰਦਾ/ਚਾਹੁੰਦੀ ਹਾਂ ਜਿਸ ਵਿੱਚ ਰੁਜ਼ਗਾਰ ਦੇ ਝੂਠੇ ਵਾਅਦੇ ਕਰਕੇ ਪੈਸੇ ਜਾਂ ਨਿੱਜੀ ਜਾਣਕਾਰੀ ਮੰਗੀ ਗਈ।",
      "hi-Latn": "Main ek fake job / recruitment fraud ki shikayat karna chahta/chahti hoon jisme naukri ka jhootha vaada karke paise ya personal details maangi gayi.",
    },
    request: {
      en: "I request the concerned authorities to investigate the fraudulent job offer and recruiter details, take appropriate action, and assist in recovering any fees paid, if applicable.",
      hi: "मैं संबंधित अधिकारियों से अनुरोध करता/करती हूँ कि इस फ़र्जी नौकरी प्रस्ताव और भर्तीकर्ता की जाँच करें, उचित कार्रवाई करें और यदि कोई शुल्क दिया गया है तो उसे वापस दिलाने में सहायता करें।",
      pa: "ਮੈਂ ਸਬੰਧਤ ਅਧਿਕਾਰੀਆਂ ਨੂੰ ਬੇਨਤੀ ਕਰਦਾ/ਕਰਦੀ ਹਾਂ ਕਿ ਇਸ ਜਾਅਲੀ ਨੌਕਰੀ ਪੇਸ਼ਕਸ਼ ਅਤੇ ਭਰਤੀ ਕਰਨ ਵਾਲੇ ਦੀ ਜਾਂਚ ਕੀਤੀ ਜਾਵੇ, ਢੁੱਕਵੀਂ ਕਾਰਵਾਈ ਕੀਤੀ ਜਾਵੇ ਅਤੇ ਜੇ ਕੋਈ ਫ਼ੀਸ ਦਿੱਤੀ ਗਈ ਹੈ ਤਾਂ ਉਸ ਦੀ ਵਾਪਸੀ ਵਿੱਚ ਮਦਦ ਕੀਤੀ ਜਾਵੇ।",
      "hi-Latn": "Mera nivedan hai ki is fake job offer aur recruiter ki jaanch ki jaaye, uchit karvaai ki jaaye aur agar koi fees di gayi hai toh uski wapsi mein madad ki jaaye.",
    },
    evidenceTypes: {
      en: ["Fake offer letters, job advertisements, or recruiter emails", "Payment receipts for registration, training, or verification fees", "WhatsApp, Telegram, or call records with the recruiter"],
      hi: ["फ़र्जी ऑफर लेटर, नौकरी विज्ञापन या ईमेल", "पंजीकरण, प्रशिक्षण या सत्यापन शुल्क की भुगतान रसीदें", "भर्तीकर्ता के साथ व्हाट्सएप, टेलीग्राम या कॉल रिकॉर्ड"],
      pa: ["ਜਾਅਲੀ ਆਫਰ ਲੈਟਰ, ਨੌਕਰੀ ਇਸ਼ਤਿਹਾਰ ਜਾਂ ਈਮੇਲ", "ਰਜਿਸਟ੍ਰੇਸ਼ਨ, ਸਿਖਲਾਈ ਜਾਂ ਤਸਦੀਕ ਫ਼ੀਸ ਦੀਆਂ ਭੁਗਤਾਨ ਰਸੀਦਾਂ", "ਭਰਤੀ ਕਰਨ ਵਾਲੇ ਨਾਲ ਵਟਸਐਪ, ਟੈਲੀਗ੍ਰਾਮ ਜਾਂ ਕਾਲ ਰਿਕਾਰਡ"],
      "hi-Latn": ["Fake offer letters, job ads ya emails", "Registration ya training fees ki payment receipts", "Recruiter ke saath WhatsApp, Telegram ya call records"],
    },
    safetyGuidance: {
      en: "Stop paying further fees immediately. Genuine employers do not demand registration, laptop, or security deposits before hiring.",
      hi: "आगे कोई भी शुल्क देना तुरंत बंद करें। असली नियोक्ता नौकरी से पहले पंजीकरण या सुरक्षा राशि नहीं मांगते।",
      pa: "ਅੱਗੇ ਕੋਈ ਵੀ ਫ਼ੀਸ ਦੇਣੀ ਤੁਰੰਤ ਬੰਦ ਕਰੋ। ਅਸਲ ਕੰਪਨੀਆਂ ਨੌਕਰੀ ਤੋਂ ਪਹਿਲਾਂ ਰਜਿਸਟ੍ਰੇਸ਼ਨ ਜਾਂ ਸੁਰੱਖਿਆ ਰਕਮ ਨਹੀਂ ਮੰਗਦੀਆਂ।",
      "hi-Latn": "Aage koi aur fees dena turant band karein. Asli companies naukri se pehle registration ya security deposit nahi maangti.",
    },
  },

  harassment: {
    hasFinancialAspect: false,
    importantFields: ["date", "platform", "channel", "frequency", "safety"],
    subject: {
      en: "Complaint regarding online harassment and cyberbullying",
      hi: "ऑनलाइन उत्पीड़न और साइबर धमकी के संबंध में शिकायत",
      pa: "ਆਨਲਾਈਨ ਪਰੇਸ਼ਾਨੀ ਅਤੇ ਸਾਈਬਰ ਧੱਕੇਸ਼ਾਹੀ ਸੰਬੰਧੀ ਸ਼ਿਕਾਇਤ",
      "hi-Latn": "Online harassment aur cyberbullying ke baare mein shikayat",
    },
    intro: {
      en: "I wish to formally report persistent online harassment, abuse, or threatening communications directed at me as described below.",
      hi: "मैं नीचे वर्णित अनुसार मेरे विरुद्ध किए जा रहे लगातार ऑनलाइन उत्पीड़न, दुर्व्यवहार या धमकी भरे संदेशों की औपचारिक शिकायत करना चाहता/चाहती हूँ।",
      pa: "ਮੈਂ ਹੇਠਾਂ ਦੱਸੇ ਅਨੁਸਾਰ ਮੇਰੇ ਵਿਰੁੱਧ ਕੀਤੇ ਜਾ ਰਹੇ ਲਗਾਤਾਰ ਆਨਲਾਈਨ ਪਰੇਸ਼ਾਨੀ, ਦੁਰਵਿਵਹਾਰ ਜਾਂ ਧਮਕੀ ਭਰੇ ਸੁਨੇਹਿਆਂ ਦੀ ਰਸਮੀ ਸ਼ਿਕਾਇਤ ਕਰਨਾ ਚਾਹੁੰਦਾ/ਚਾਹੁੰਦੀ ਹਾਂ।",
      "hi-Latn": "Main apne khilaaf ho rahe online harassment aur dhamki bhare messages ki aupcharik shikayat darj karana chahta/chahti hoon.",
    },
    request: {
      en: "I request the concerned authorities to investigate the reported harassment, take appropriate action against the responsible individuals, and assist in preventing further threatening or abusive communications.",
      hi: "मैं संबंधित अधिकारियों से अनुरोध करता/करती हूँ कि इस उत्पीड़न की जाँच करें, जिम्मेदार व्यक्तियों के विरुद्ध उचित कार्रवाई करें और आगे की धमकी या दुर्व्यवहार को रोकने में सहायता करें।",
      pa: "ਮੈਂ ਸਬੰਧਤ ਅਧਿਕਾਰੀਆਂ ਨੂੰ ਬੇਨਤੀ ਕਰਦਾ/ਕਰਦੀ ਹਾਂ ਕਿ ਇਸ ਪਰੇਸ਼ਾਨੀ ਦੀ ਜਾਂਚ ਕੀਤੀ ਜਾਵੇ, ਜ਼ਿੰਮੇਵਾਰ ਵਿਅਕਤੀਆਂ ਵਿਰੁੱਧ ਢੁੱਕਵੀਂ ਕਾਰਵਾਈ ਕੀਤੀ ਜਾਵੇ ਅਤੇ ਅੱਗੇ ਦੀਆਂ ਧਮਕੀਆਂ ਜਾਂ ਦੁਰਵਿਵਹਾਰ ਨੂੰ ਰੋਕਣ ਵਿੱਚ ਮਦਦ ਕੀਤੀ ਜਾਵੇ।",
      "hi-Latn": "Mera nivedan hai ki is harassment ki jaanch ki jaaye, zimmedar logon par uchit karvaai ki jaaye aur aage ki dhamkiyan rokne mein madad ki jaaye.",
    },
    evidenceTypes: {
      en: ["Screenshots of abusive or threatening messages, comments, or posts", "Offender profile URLs, usernames, or phone numbers", "Call logs or timestamps showing the frequency of contact"],
      hi: ["अपमानजनक या धमकी भरे संदेशों, टिप्पणियों या पोस्ट के स्क्रीनशॉट", "आरोपी की प्रोफ़ाइल लिंक, यूज़रनेम या फ़ोन नंबर", "संपर्क की आवृत्ति दर्शाने वाले कॉल लॉग या समय विवरण"],
      pa: ["ਗਾਲੀ-ਗਲੋਚ ਜਾਂ ਧਮਕੀ ਭਰੇ ਸੁਨੇਹਿਆਂ, ਟਿੱਪਣੀਆਂ ਜਾਂ ਪੋਸਟਾਂ ਦੇ ਸਕ੍ਰੀਨਸ਼ਾਟ", "ਦੋਸ਼ੀ ਦੇ ਪ੍ਰੋਫਾਈਲ ਲਿੰਕ, ਯੂਜ਼ਰਨੇਮ ਜਾਂ ਫ਼ੋਨ ਨੰਬਰ", "ਸੰਪਰਕ ਦੀ ਗਿਣਤੀ ਦਿਖਾਉਂਦੇ ਕਾਲ ਲੌਗ ਜਾਂ ਸਮੇਂ ਦੇ ਵੇਰਵੇ"],
      "hi-Latn": ["Abusive ya threatening messages, comments ya posts ke screenshots", "Offender ki profile URLs, usernames ya phone numbers", "Call logs ya timestamps"],
    },
    safetyGuidance: {
      en: "Preserve screenshots before blocking the account. If you feel in immediate physical danger, contact local emergency services right away.",
      hi: "खाता ब्लॉक करने से पहले स्क्रीनशॉट सहेज लें। यदि आपको तत्काल शारीरिक खतरा महसूस हो तो स्थानीय आपात सेवा से संपर्क करें।",
      pa: "ਖਾਤਾ ਬਲਾਕ ਕਰਨ ਤੋਂ ਪਹਿਲਾਂ ਸਕ੍ਰੀਨਸ਼ਾਟ ਸੰਭਾਲ ਲਓ। ਜੇ ਤੁਹਾਨੂੰ ਤੁਰੰਤ ਸਰੀਰਕ ਖ਼ਤਰਾ ਮਹਿਸੂਸ ਹੋਵੇ ਤਾਂ ਸਥਾਨਕ ਐਮਰਜੈਂਸੀ ਸੇਵਾ ਨਾਲ ਸੰਪਰਕ ਕਰੋ।",
      "hi-Latn": "Account block karne se pehle screenshots save kar lein. Agar turant physical khatra ho toh local emergency helpline par call karein.",
    },
  },

  investment: {
    hasFinancialAspect: true,
    importantFields: ["date", "platform", "scheme", "promise", "amount", "withdrawal"],
    subject: {
      en: "Complaint regarding fraudulent online investment scheme",
      hi: "धोखाधड़ी वाली ऑनलाइन निवेश योजना के संबंध में शिकायत",
      pa: "ਧੋਖਾਧੜੀ ਵਾਲੀ ਆਨਲਾਈਨ ਨਿਵੇਸ਼ ਯੋਜਨਾ ਸੰਬੰਧੀ ਸ਼ਿਕਾਇਤ",
      "hi-Latn": "Dhokhadhadi wali online investment scheme ke baare mein shikayat",
    },
    subjectWithAmount: {
      en: "Complaint regarding fraudulent online investment scheme involving {amount}",
      hi: "{amount} से जुड़ी धोखाधड़ी वाली ऑनलाइन निवेश योजना के संबंध में शिकायत",
      pa: "{amount} ਨਾਲ ਜੁੜੀ ਧੋਖਾਧੜੀ ਵਾਲੀ ਆਨਲਾਈਨ ਨਿਵੇਸ਼ ਯੋਜਨਾ ਸੰਬੰਧੀ ਸ਼ਿਕਾਇਤ",
      "hi-Latn": "{amount} se judi dhokhadhadi wali online investment scheme ke baare mein shikayat",
    },
    intro: {
      en: "I wish to report an online investment fraud in which false promises of returns led to financial loss as described below.",
      hi: "मैं नीचे वर्णित अनुसार एक ऑनलाइन निवेश धोखाधड़ी की शिकायत करना चाहता/चाहती हूँ जिसमें मुनाफ़े के झूठे वादों के जरिए आर्थिक नुकसान हुआ।",
      pa: "ਮੈਂ ਹੇਠਾਂ ਦੱਸੇ ਅਨੁਸਾਰ ਇੱਕ ਆਨਲਾਈਨ ਨਿਵੇਸ਼ ਧੋਖਾਧੜੀ ਦੀ ਸ਼ਿਕਾਇਤ ਕਰਨਾ ਚਾਹੁੰਦਾ/ਚਾਹੁੰਦੀ ਹਾਂ ਜਿਸ ਵਿੱਚ ਮੁਨਾਫ਼ੇ ਦੇ ਝੂਠੇ ਵਾਅਦਿਆਂ ਰਾਹੀਂ ਵਿੱਤੀ ਨੁਕਸਾਨ ਹੋਇਆ।",
      "hi-Latn": "Main ek online investment fraud ki shikayat darj karana chahta/chahti hoon jisme munafe ke jhoothay vaadon se paison ka nuksaan hua.",
    },
    request: {
      en: "I request the concerned authorities to investigate the fraudulent investment scheme and involved accounts, take appropriate action, and assist in tracing or recovering the lost funds, if possible.",
      hi: "मैं संबंधित अधिकारियों से अनुरोध करता/करती हूँ कि इस धोखाधड़ी वाली निवेश योजना और संबंधित खातों की जाँच करें, उचित कार्रवाई करें और यदि संभव हो तो खोई हुई राशि वापस दिलाने में सहायता करें।",
      pa: "ਮੈਂ ਸਬੰਧਤ ਅਧਿਕਾਰੀਆਂ ਨੂੰ ਬੇਨਤੀ ਕਰਦਾ/ਕਰਦੀ ਹਾਂ ਕਿ ਇਸ ਧੋਖਾਧੜੀ ਵਾਲੀ ਨਿਵੇਸ਼ ਯੋਜਨਾ ਅਤੇ ਸਬੰਧਤ ਖਾਤਿਆਂ ਦੀ ਜਾਂਚ ਕੀਤੀ ਜਾਵੇ, ਢੁੱਕਵੀਂ ਕਾਰਵਾਈ ਕੀਤੀ ਜਾਵੇ ਅਤੇ ਜੇ ਸੰਭਵ ਹੋਵੇ ਤਾਂ ਗੁਆਚੀ ਰਕਮ ਲੱਭਣ ਅਤੇ ਵਾਪਸ ਦਿਵਾਉਣ ਵਿੱਚ ਮਦਦ ਕੀਤੀ ਜਾਵੇ।",
      "hi-Latn": "Mera nivedan hai ki is fake investment scheme aur accounts ki jaanch ki jaaye, uchit karvaai ki jaaye aur agar sambhav ho toh khoyi hui rashi wapas dilane mein madad ki jaaye.",
    },
    evidenceTypes: {
      en: ["Payment receipts, bank transfers, or wallet transaction hashes", "Screenshots of the trading app, website, or promised returns", "Group chats, advisor contacts, and withdrawal rejection messages"],
      hi: ["भुगतान रसीदें, बैंक ट्रांसफ़र या वॉलेट लेनदेन विवरण", "ट्रेडिंग ऐप, वेबसाइट या किए गए वादों के स्क्रीनशॉट", "ग्रुप चैट, सलाहकार संपर्क और निकासी अस्वीकृति संदेश"],
      pa: ["ਭੁਗਤਾਨ ਰਸੀਦਾਂ, ਬੈਂਕ ਟ੍ਰਾਂਸਫਰ ਜਾਂ ਵਾਲਿਟ ਲੈਣ-ਦੇਣ ਵੇਰਵੇ", "ਟ੍ਰੇਡਿੰਗ ਐਪ, ਵੈੱਬਸਾਈਟ ਜਾਂ ਕੀਤੇ ਵਾਅਦਿਆਂ ਦੇ ਸਕ੍ਰੀਨਸ਼ਾਟ", "ਗਰੁੱਪ ਚੈਟ, ਸਲਾਹਕਾਰ ਸੰਪਰਕ ਅਤੇ ਨਿਕਾਸੀ ਰੱਦ ਕਰਨ ਦੇ ਸੁਨੇਹੇ"],
      "hi-Latn": ["Payment receipts, bank transfers ya transaction hashes", "Trading app, website ya promised returns ke screenshots", "Group chats, advisor contacts aur withdrawal rejection messages"],
    },
    safetyGuidance: {
      en: "Do not pay any 'tax', 'release fee', or additional deposit to withdraw funds. Call 1930 and alert your bank immediately.",
      hi: "पैसे निकालने के नाम पर कोई 'टैक्स', 'रिलीज़ फ़ीस' या अतिरिक्त राशि न दें। तुरंत 1930 पर कॉल करें और बैंक को सूचित करें।",
      pa: "ਪੈਸੇ ਕਢਵਾਉਣ ਦੇ ਨਾਮ ’ਤੇ ਕੋਈ 'ਟੈਕਸ', 'ਰਿਲੀਜ਼ ਫ਼ੀਸ' ਜਾਂ ਵਾਧੂ ਰਕਮ ਨਾ ਦਿਓ। ਤੁਰੰਤ 1930 ’ਤੇ ਕਾਲ ਕਰੋ ਅਤੇ ਬੈਂਕ ਨੂੰ ਸੂਚਿਤ ਕਰੋ।",
      "hi-Latn": "Paise nikaalne ke liye koi extra 'tax' ya 'fee' bilkul na dein. Turant 1930 par call karein aur bank ko batayein.",
    },
  },

  blackmail: {
    hasFinancialAspect: false,
    importantFields: ["date", "platform", "threat", "demand", "safety"],
    subject: {
      en: "Complaint regarding online blackmail and extortion threats",
      hi: "ऑनलाइन ब्लैकमेल और जबरन वसूली की धमकियों के संबंध में शिकायत",
      pa: "ਆਨਲਾਈਨ ਬਲੈਕਮੇਲ ਅਤੇ ਜ਼ਬਰਦਸਤੀ ਵਸੂਲੀ ਦੀਆਂ ਧਮਕੀਆਂ ਸੰਬੰਧੀ ਸ਼ਿਕਾਇਤ",
      "hi-Latn": "Online blackmail aur extortion ki dhamkiyon ke baare mein shikayat",
    },
    intro: {
      en: "I wish to confidentially report an incident of online blackmail and intimidation involving threats and demands made against me.",
      hi: "मैं मेरे विरुद्ध की जा रही ऑनलाइन ब्लैकमेल, धमकी और अनुचित मांग की घटना की गोपनीय शिकायत दर्ज कराना चाहता/चाहती हूँ।",
      pa: "ਮੈਂ ਮੇਰੇ ਵਿਰੁੱਧ ਕੀਤੀ ਜਾ ਰਹੀ ਆਨਲਾਈਨ ਬਲੈਕਮੇਲ, ਧਮਕੀ ਅਤੇ ਨਾਜਾਇਜ਼ ਮੰਗ ਦੀ ਘਟਨਾ ਦੀ ਗੁਪਤ ਸ਼ਿਕਾਇਤ ਦਰਜ ਕਰਵਾਉਣਾ ਚਾਹੁੰਦਾ/ਚਾਹੁੰਦੀ ਹਾਂ।",
      "hi-Latn": "Main apne khilaaf ho rahi online blackmail, dhamki aur extortion ki ghatna ki shikayat darj karana chahta/chahti hoon.",
    },
    request: {
      en: "I request the concerned authorities to investigate the threats and extortion attempts, take appropriate legal action, and assist in preventing further harassment or harm.",
      hi: "मैं संबंधित अधिकारियों से अनुरोध करता/करती हूँ कि इन धमकियों और वसूली के प्रयासों की जाँच करें, उचित कार्रवाई करें और आगे के उत्पीड़न या नुकसान को रोकने में सहायता करें।",
      pa: "ਮੈਂ ਸਬੰਧਤ ਅਧਿਕਾਰੀਆਂ ਨੂੰ ਬੇਨਤੀ ਕਰਦਾ/ਕਰਦੀ ਹਾਂ ਕਿ ਇਨ੍ਹਾਂ ਧਮਕੀਆਂ ਅਤੇ ਵਸੂਲੀ ਦੀਆਂ ਕੋਸ਼ਿਸ਼ਾਂ ਦੀ ਜਾਂਚ ਕੀਤੀ ਜਾਵੇ, ਢੁੱਕਵੀਂ ਕਾਰਵਾਈ ਕੀਤੀ ਜਾਵੇ ਅਤੇ ਅੱਗੇ ਦੀ ਪਰੇਸ਼ਾਨੀ ਜਾਂ ਨੁਕਸਾਨ ਨੂੰ ਰੋਕਣ ਵਿੱਚ ਮਦਦ ਕੀਤੀ ਜਾਵੇ।",
      "hi-Latn": "Mera nivedan hai ki in dhamkiyon aur blackmail ki koshishon ki jaanch ki jaaye, uchit karvaai ki jaaye aur aage ki pareshaani rokne mein madad ki jaaye.",
    },
    evidenceTypes: {
      en: ["Screenshots of the threats and demands (do not attach intimate images here)", "Offender profile URLs, usernames, phone numbers, or UPI IDs used for extortion", "Payment receipts only if any money was transferred"],
      hi: ["धमकियों और मांगों के स्क्रीनशॉट (निजी/अंतरंग चित्र यहाँ अपलोड न करें)", "आरोपी की प्रोफ़ाइल लिंक, यूज़रनेम, फ़ोन नंबर या यूपीआई आईडी", "यदि कोई भुगतान हुआ हो तो उसकी रसीद"],
      pa: ["ਧਮਕੀਆਂ ਅਤੇ ਮੰਗਾਂ ਦੇ ਸਕ੍ਰੀਨਸ਼ਾਟ (ਨਿੱਜੀ ਤਸਵੀਰਾਂ ਇੱਥੇ ਅੱਪਲੋਡ ਨਾ ਕਰੋ)", "ਦੋਸ਼ੀ ਦੇ ਪ੍ਰੋਫਾਈਲ ਲਿੰਕ, ਯੂਜ਼ਰਨੇਮ, ਫ਼ੋਨ ਨੰਬਰ ਜਾਂ ਯੂਪੀਆਈ ਆਈਡੀ", "ਜੇ ਕੋਈ ਭੁਗਤਾਨ ਹੋਇਆ ਹੋਵੇ ਤਾਂ ਉਸ ਦੀ ਰਸੀਦ"],
      "hi-Latn": ["Dhamkiyon aur demands ke screenshots (private ya intimate images yahan upload na karein)", "Offender ke profile links, usernames, phone numbers ya UPI IDs", "Agar koi payment hui ho toh uski receipt"],
    },
    safetyGuidance: {
      en: "Do not give in to demands or pay money—demands rarely stop after paying. Save non-explicit evidence of the threat messages and stop replying.",
      hi: "धमकियों के आगे न झुकें और पैसे न दें। धमकी भरे संदेशों के सामान्य साक्ष्य सहेजें और जवाब देना बंद करें।",
      pa: "ਧਮਕੀਆਂ ਅੱਗੇ ਨਾ ਝੁਕੋ ਅਤੇ ਪੈਸੇ ਨਾ ਦਿਓ। ਧਮਕੀ ਭਰੇ ਸੁਨੇਹਿਆਂ ਦੇ ਸਬੂਤ ਸੰਭਾਲੋ ਅਤੇ ਜਵਾਬ ਦੇਣਾ ਬੰਦ ਕਰੋ।",
      "hi-Latn": "Dhamki mein aakar paise bilkul na dein. Threat messages ke non-explicit screenshots save karein aur reply karna band karein.",
    },
  },

  other: {
    hasFinancialAspect: false,
    importantFields: ["date", "platform", "impact"],
    subject: {
      en: "Complaint regarding cybercrime incident",
      hi: "साइबर अपराध की घटना के संबंध में शिकायत",
      pa: "ਸਾਈਬਰ ਅਪਰਾਧ ਦੀ ਘਟਨਾ ਸੰਬੰਧੀ ਸ਼ਿਕਾਇਤ",
      "hi-Latn": "Cybercrime ghatna ke baare mein shikayat",
    },
    intro: {
      en: "I wish to report the cybercrime incident described below for review and appropriate action.",
      hi: "मैं समीक्षा और उचित कार्रवाई के लिए नीचे वर्णित साइबर अपराध की घटना की शिकायत दर्ज कराना चाहता/चाहती हूँ।",
      pa: "ਮੈਂ ਸਮੀਖਿਆ ਅਤੇ ਉਚਿਤ ਕਾਰਵਾਈ ਲਈ ਹੇਠਾਂ ਦੱਸੀ ਗਈ ਸਾਈਬਰ ਅਪਰਾਧ ਦੀ ਘਟਨਾ ਦੀ ਸ਼ਿਕਾਇਤ ਦਰਜ ਕਰਵਾਉਣਾ ਚਾਹੁੰਦਾ/ਚਾਹੁੰਦੀ ਹਾਂ।",
      "hi-Latn": "Main jaanch aur uchit karvaai ke liye neeche batayi gayi cybercrime ghatna ki shikayat darj karana chahta/chahti hoon.",
    },
    request: {
      en: "I request the concerned authorities to review the information provided, investigate the incident, and take appropriate action.",
      hi: "मैं संबंधित अधिकारियों से अनुरोध करता/करती हूँ कि दी गई जानकारी की समीक्षा करें, घटना की जाँच करें और उचित कार्रवाई करें।",
      pa: "ਮੈਂ ਸਬੰਧਤ ਅਧਿਕਾਰੀਆਂ ਨੂੰ ਬੇਨਤੀ ਕਰਦਾ/ਕਰਦੀ ਹਾਂ ਕਿ ਦਿੱਤੀ ਜਾਣਕਾਰੀ ਦੀ ਸਮੀਖਿਆ ਕੀਤੀ ਜਾਵੇ, ਘਟਨਾ ਦੀ ਜਾਂਚ ਕੀਤੀ ਜਾਵੇ ਅਤੇ ਢੁੱਕਵੀਂ ਕਾਰਵਾਈ ਕੀਤੀ ਜਾਵੇ।",
      "hi-Latn": "Mera nivedan hai ki di hui jaankari ki jaanch ki jaaye aur is ghatna par uchit karvaai ki jaaye.",
    },
    evidenceTypes: {
      en: ["Relevant screenshots, emails, or messages", "Account details, URLs, or phone numbers involved", "Supporting documents or receipts, if applicable"],
      hi: ["संबंधित स्क्रीनशॉट, ईमेल या संदेश", "संबंधित खाते का विवरण, लिंक या फ़ोन नंबर", "यदि लागू हो तो सहायक दस्तावेज़ या रसीदें"],
      pa: ["ਸਬੰਧਤ ਸਕ੍ਰੀਨਸ਼ਾਟ, ਈਮੇਲ ਜਾਂ ਸੁਨੇਹੇ", "ਸਬੰਧਤ ਖਾਤੇ ਦੇ ਵੇਰਵੇ, ਲਿੰਕ ਜਾਂ ਫ਼ੋਨ ਨੰਬਰ", "ਜੇ ਲਾਗੂ ਹੋਵੇ ਤਾਂ ਸਹਾਇਕ ਦਸਤਾਵੇਜ਼ ਜਾਂ ਰਸੀਦਾਂ"],
      "hi-Latn": ["Zaroori screenshots, emails ya messages", "Account details, URLs ya phone numbers", "Agar laagu ho toh receipts ya documents"],
    },
    safetyGuidance: {
      en: "Keep original screenshots, messages, and reference numbers safely and report through cybercrime.gov.in or your local police station.",
      hi: "मूल स्क्रीनशॉट, संदेश और संदर्भ संख्या सुरक्षित रखें तथा cybercrime.gov.in या स्थानीय पुलिस स्टेशन में रिपोर्ट करें।",
      pa: "ਅਸਲ ਸਕ੍ਰੀਨਸ਼ਾਟ, ਸੁਨੇਹੇ ਅਤੇ ਹਵਾਲਾ ਨੰਬਰ ਸੰਭਾਲ ਕੇ ਰੱਖੋ ਅਤੇ cybercrime.gov.in ਜਾਂ ਸਥਾਨਕ ਪੁਲਿਸ ਸਟੇਸ਼ਨ ਵਿੱਚ ਰਿਪੋਰਟ ਕਰੋ।",
      "hi-Latn": "Original screenshots, messages aur reference numbers safe rakhein aur cybercrime.gov.in ya local police station par report karein.",
    },
  },
};

export function getCategoryConfig(category) {
  if (Object.hasOwn(categoryConfig, category)) {
    return categoryConfig[category];
  }
  return categoryConfig.other;
}
