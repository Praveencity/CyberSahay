import { guides } from "./index.js";
import bn from "./bn.js";
import ta from "./ta.js";

import { portalLanguages } from "../languages.js";
import { hinglishUi } from "../../locales/hinglish-ui.js";
import hinglish from "./hi-Latn.js";

export const awarenessLanguages = {
  ...portalLanguages,
  bn: "বাংলা",
  ta: "தமிழ்",
};

const guideTranslations = { bn, ta, "hi-Latn": hinglish };
const translatedLabels = {
  "Cyber awareness": ["সাইবার সচেতনতা", "இணையப் பாதுகாப்பு விழிப்புணர்வு"],
  "Guide language": ["গাইডের ভাষা", "வழிகாட்டியின் மொழி"],
  "Look up a message, payment request or account problem. Each guide explains what to check and what to keep.": [
    "সন্দেহজনক বার্তা, পেমেন্টের অনুরোধ বা অ্যাকাউন্টের সমস্যা খুঁজুন। কী যাচাই করতে হবে এবং কী প্রমাণ রাখতে হবে তা প্রতিটি গাইডে বলা আছে।",
    "செய்தி, பணம் செலுத்தும் கோரிக்கை அல்லது கணக்குச் சிக்கலைத் தேடுங்கள். எதைச் சரிபார்க்க வேண்டும், எதைச் சேமிக்க வேண்டும் என்பதை ஒவ்வொரு வழிகாட்டியும் விளக்குகிறது.",
  ],
  "Find a safety topic": ["নিরাপত্তার বিষয় খুঁজুন", "பாதுகாப்புத் தலைப்பைத் தேடுங்கள்"],
  "Clear search": ["খোঁজ মুছুন", "தேடலை அழிக்கவும்"],
  "Guide collection": ["গাইডের সংগ্রহ", "வழிகாட்டித் தொகுப்பு"],
  "All guides": ["সব গাইড", "அனைத்து வழிகாட்டிகள்"],
  "Saved guides": ["সেভ করা গাইড", "சேமித்த வழிகாட்டிகள்"],
  "Save guide": ["গাইড সেভ করুন", "வழிகாட்டியைச் சேமிக்கவும்"],
  "Open a guide and select Save guide to find it here.": [
    "কোনো গাইড খুলে সেভ করুন। পরে এখানে সেটি পাবেন।",
    "ஒரு வழிகாட்டியைத் திறந்து சேமிக்கவும். பின்னர் அதை இங்கே காணலாம்.",
  ],
  "All topics": ["সব বিষয়", "அனைத்துத் தலைப்புகள்"],
  "Money & payments": ["টাকা ও পেমেন্ট", "பணம் மற்றும் பரிவர்த்தனை"],
  "Messages & calls": ["বার্তা ও কল", "செய்திகளும் அழைப்புகளும்"],
  "Account security": ["অ্যাকাউন্ট সুরক্ষা", "கணக்குப் பாதுகாப்பு"],
  "Evidence & reporting": ["প্রমাণ ও অভিযোগ", "ஆதாரமும் புகாரும்"],
  "Guides": ["গাইড", "வழிகாட்டிகள்"],
  "Featured guide": ["নির্বাচিত গাইড", "சிறப்பு வழிகாட்டி"],
  "min read": ["মিনিট পাঠ", "நிமிட வாசிப்பு"],
  "Grid view": ["গ্রিড ভিউ", "கட்டக் காட்சி"],
  "List view": ["তালিকা ভিউ", "பட்டியல் காட்சி"],
  "No matching topics.": ["মেলে এমন বিষয় পাওয়া যায়নি।", "பொருந்தும் தலைப்புகள் இல்லை."],
  "Read guide": ["গাইড পড়ুন", "வழிகாட்டியைப் படியுங்கள்"],
  "Show all guides": ["সব গাইড দেখুন", "அனைத்து வழிகாட்டிகளையும் காணுங்கள்"],
  "All safety topics": ["নিরাপত্তার সব বিষয়", "அனைத்துப் பாதுகாப்புத் தலைப்புகளும்"],
  "Warning signs": ["সতর্কতার লক্ষণ", "எச்சரிக்கை அறிகுறிகள்"],
  "A safer response": ["নিরাপদ পদক্ষেপ", "பாதுகாப்பான நடவடிக்கை"],
  "Action checklist": ["করণীয় তালিকা", "செயல் பட்டியல்"],
  "{done} of {total} complete": ["{total}টির মধ্যে {done}টি সম্পন্ন", "{total} இல் {done} முடிந்தன"],
  "Clear checks": ["সব টিক সরান", "அனைத்து தேர்வுகளையும் நீக்கு"],
  "Your action checklist": ["আপনার করণীয় তালিকা", "உங்கள் செயல் பட்டியல்"],
  "What you can do": ["আপনি যা করতে পারেন", "நீங்கள் செய்யக்கூடியவை"],
  "Next steps": ["পরের পদক্ষেপ", "அடுத்த படிகள்"],
  "Editor’s note": ["সম্পাদকের নোট", "ஆசிரியரின் குறிப்பு"],
  "In this guide": ["এই গাইডে", "இந்த வழிகாட்டியில்"],
  "Related guides": ["সম্পর্কিত গাইড", "தொடர்புடைய வழிகாட்டிகள்"],
  "Trusted references": ["বিশ্বস্ত সূত্র", "நம்பகமான ஆதாரங்கள்"],
  "Further reading": ["আরও পড়ুন", "மேலும் படிக்க"],
  "Payment safety": ["নিরাপদ পেমেন্ট", "பரிவர்த்தனைப் பாதுகாப்பு"],
  "Account recovery": ["অ্যাকাউন্ট পুনরুদ্ধার", "கணக்கு மீட்பு"],
  "FTC · Recognizing phishing": ["FTC · ফিশিং চেনার উপায়", "FTC · ஃபிஷிங்கை அடையாளம் காணுதல்"],
  "FTC · Job scams": ["FTC · চাকরির প্রতারণা", "FTC · வேலைவாய்ப்பு மோசடி"],
  "Kerala Police · Steps after cyber fraud": ["কেরল পুলিশ · সাইবার প্রতারণার পর করণীয়", "கேரள காவல்துறை · இணைய மோசடிக்குப் பின் செய்ய வேண்டியவை"],
  "Official reporting in India": ["ভারতে সরকারি অভিযোগের মাধ্যম", "இந்தியாவில் அதிகாரப்பூர்வப் புகார் வழிகள்"],
  "For financial cyber fraud, contact your bank immediately and call the national helpline.": [
    "আর্থিক সাইবার প্রতারণা হলে অবিলম্বে আপনার ব্যাংকের সঙ্গে যোগাযোগ করুন এবং জাতীয় সহায়তা নম্বরে ফোন করুন।",
    "இணைய நிதி மோசடி நடந்தால் உடனே உங்கள் வங்கியைத் தொடர்பு கொண்டு தேசிய உதவி எண்ணை அழையுங்கள்.",
  ],
  "Turn your notes into a clear complaint": ["তথ্য গুছিয়ে অভিযোগ লিখুন", "குறிப்புகளைக் கொண்டு தெளிவான புகாரைத் தயாரியுங்கள்"],
  "Our guided workspace helps you organize the facts, review your draft and download a PDF. You submit it through official channels.": [
    "সহায়কের সাহায্যে তথ্য গুছিয়ে খসড়া দেখুন এবং PDF ডাউনলোড করুন। অভিযোগ সরকারি মাধ্যমে আপনাকেই জমা দিতে হবে।",
    "வழிகாட்டும் உதவியாளர் மூலம் உண்மைகளை ஒழுங்குபடுத்தி, வரைவைச் சரிபார்த்து PDF பதிவிறக்குங்கள். புகாரை அதிகாரப்பூர்வ வழியில் நீங்களே சமர்ப்பிக்க வேண்டும்.",
  ],
  "Prepare a complaint": ["অভিযোগের খসড়া তৈরি করুন", "புகாரைத் தயாரியுங்கள்"],
  "Use this as a personal reminder. These checks stay on this page and are not a report.": [
    "মনে রাখার জন্য এই তালিকাটি ব্যবহার করুন। চিহ্নগুলো শুধু এই পেজে থাকে। অভিযোগ করতে সরকারি মাধ্যম ব্যবহার করুন।",
    "நினைவூட்டலாக இந்தப் பட்டியலைப் பயன்படுத்துங்கள். தேர்வுகள் இந்தப் பக்கத்தில் மட்டுமே இருக்கும். புகாரளிக்க அதிகாரப்பூர்வ வழியைப் பயன்படுத்துங்கள்.",
  ],
  "Check before approving a payment": ["পেমেন্ট অনুমোদনের আগে যাচাই করুন", "பரிவர்த்தனையை உறுதிசெய்யும் முன் சரிபாருங்கள்"],
  "A familiar logo or a screenshot of a successful payment does not confirm that money reached your account. Open your own bank or payment app to check the transaction.": [
    "পরিচিত লোগো বা সফল পেমেন্টের স্ক্রিনশট দেখে টাকা পাওয়া নিশ্চিত হয় না। নিজের ব্যাংক বা পেমেন্ট অ্যাপে লেনদেনটি দেখুন।",
    "பழக்கமான சின்னமோ பணம் அனுப்பியதாகக் காட்டும் திரைப்பிடிப்போ பணம் வந்ததை உறுதிசெய்யாது. உங்கள் வங்கி அல்லது பணப் பரிவர்த்தனைச் செயலியில் பாருங்கள்.",
  ],
  "Read the amount, recipient and payment direction on your own app.": [
    "নিজের অ্যাপে পরিমাণ, প্রাপক এবং টাকা আসছে না যাচ্ছে তা পড়ুন।",
    "உங்கள் செயலியில் தொகை, பெறுபவர், பணம் வருகிறதா செல்கிறதா என்பதைப் பாருங்கள்.",
  ],
  "Do not enter a UPI PIN to receive money or a refund.": ["টাকা বা ফেরত পেতে UPI পিন দেবেন না।", "பணம் அல்லது பணத்தைத் திரும்பப் பெற UPI PIN உள்ளிடாதீர்கள்."],
  "If money was lost, contact your bank and report promptly using the official channels below.": [
    "টাকা হারালে ব্যাংকে জানান এবং নিচের সরকারি মাধ্যমে দ্রুত অভিযোগ করুন।",
    "பணம் இழந்திருந்தால் வங்கிக்குத் தெரிவித்து கீழுள்ள அதிகாரப்பூர்வ வழிகளில் உடனே புகாரளியுங்கள்.",
  ],
  "A familiar name is not proof": ["পরিচিত নাম পরিচয়ের প্রমাণ নয়", "தெரிந்த பெயர் மட்டும் அடையாளத்திற்குச் சான்றல்ல"],
  "An unexpected message can copy a real company’s branding or a friend’s profile picture. Verify the request through a contact you already trust, rather than the number or link in that message.": [
    "অপ্রত্যাশিত বার্তায় আসল সংস্থার লোগো বা বন্ধুর ছবি নকল করা হতে পারে। বার্তার নম্বর বা লিঙ্কের বদলে আগে থেকেই বিশ্বস্ত যোগাযোগের মাধ্যমে যাচাই করুন।",
    "எதிர்பாராத செய்தி உண்மையான நிறுவனத்தின் சின்னத்தையோ நண்பரின் படத்தையோ நகலெடுக்கலாம். செய்தியின் எண் அல்லது இணைப்பைப் பயன்படுத்தாமல் ஏற்கெனவே நம்பும் தொடர்பு வழியில் சரிபாருங்கள்.",
  ],
  "Open the service directly using its official app or a trusted bookmark.": [
    "অফিসিয়াল অ্যাপ বা বিশ্বস্ত বুকমার্ক থেকে পরিষেবাটি সরাসরি খুলুন।",
    "அதிகாரப்பூர்வச் செயலி அல்லது நம்பகமான புக்மார்க்கில் சேவையை நேரடியாகத் திறக்கவும்.",
  ],
  "Keep the original message, sender address and time received.": [
    "মূল বার্তা, প্রেরকের ঠিকানা ও পাওয়ার সময় রাখুন।",
    "அசல் செய்தி, அனுப்புநரின் முகவரி, வந்த நேரம் ஆகியவற்றைச் சேமியுங்கள்.",
  ],
  "Never send passwords or verification codes in a reply.": ["উত্তরে কখনো পাসওয়ার্ড বা যাচাইকরণ কোড পাঠাবেন না।", "பதிலில் கடவுச்சொல் அல்லது சரிபார்ப்புக் குறியீட்டை அனுப்பாதீர்கள்."],
  "Take back control of access": ["অ্যাকাউন্টের নিয়ন্ত্রণ ফিরে পান", "கணக்கின் அணுகலை மீட்டெடுங்கள்"],
  "Account recovery should start inside the service’s official app or website. Someone offering to restore access through a private message may be asking for the very codes that protect your account.": [
    "অফিসিয়াল অ্যাপ বা ওয়েবসাইট থেকে অ্যাকাউন্ট পুনরুদ্ধার শুরু করুন। ব্যক্তিগত বার্তায় সাহায্যের নামে কেউ আপনার অ্যাকাউন্ট সুরক্ষার কোড চাইতে পারে।",
    "அதிகாரப்பூர்வச் செயலி அல்லது வலைத்தளத்தில் மீட்பைத் தொடங்குங்கள். தனிச் செய்தியில் அணுகலை மீட்டுத் தருவதாகக் கூறுபவர் கணக்கைப் பாதுகாக்கும் குறியீட்டைக் கேட்கலாம்.",
  ],
  "Use the provider’s recovery process from a trusted device.": ["বিশ্বস্ত ডিভাইস থেকে অফিসিয়াল পুনরুদ্ধার পদ্ধতি ব্যবহার করুন।", "நம்பகமான சாதனத்திலிருந்து சேவையின் மீட்பு முறையைப் பயன்படுத்துங்கள்."],
  "Review signed-in devices and remove sessions you do not recognize.": ["সংযুক্ত ডিভাইসগুলো দেখে অচেনা সেশন বন্ধ করুন।", "இணைக்கப்பட்ட சாதனங்களைப் பார்த்து, அறிமுகமற்ற அமர்வுகளிலிருந்து வெளியேறுங்கள்."],
  "After recovery, use a unique password and enable two-step verification.": ["ফিরে পেলে আলাদা পাসওয়ার্ড দিন এবং দুই ধাপের যাচাই চালু করুন।", "மீட்டதும் தனித்துவமான கடவுச்சொல்லைப் பயன்படுத்தி இருபடி சரிபார்ப்பை இயக்குங்கள்."],
  "Make your account easy to follow": ["ঘটনার বিবরণ সহজ করে লিখুন", "நிகழ்வு விவரங்களைத் தெளிவாக எழுதுங்கள்"],
  "A clear timeline connects what happened with the records you still have. Separate confirmed facts from estimates, and keep a note of anything you cannot remember instead of filling in the gaps.": [
    "সময় অনুযায়ী লিখলে ঘটনার সঙ্গে প্রমাণ মিলিয়ে দেখা যায়। নিশ্চিত তথ্য ও অনুমান আলাদা রাখুন। যা মনে নেই তা অজানা হিসেবে লিখুন।",
    "காலவரிசை நிகழ்வுகளை உங்களிடம் உள்ள ஆதாரங்களுடன் இணைக்கிறது. உறுதியான தகவல்களையும் ஊகங்களையும் பிரித்து, நினைவில் இல்லாததைத் தெரியவில்லை எனக் குறிப்பிடுங்கள்.",
  ],
  "Write the events in order, including approximate dates when necessary.": ["ঘটনাগুলো ক্রমানুসারে লিখুন। প্রয়োজন হলে আনুমানিক তারিখ দিন।", "நிகழ்வுகளை வரிசையாக எழுதுங்கள். தேவைப்பட்டால் தோராயமான தேதிகளைக் குறிப்பிடுங்கள்."],
  "Keep original messages and files privately; use redacted copies when sharing.": [
    "মূল বার্তা ও ফাইল ব্যক্তিগতভাবে রাখুন। কাউকে দেওয়ার কপিতে সংবেদনশীল তথ্য ঢেকে দিন।",
    "அசல் செய்திகளையும் கோப்புகளையும் தனிப்பட்ட முறையில் வைத்திருங்கள். பகிரும் நகலில் ரகசிய விவரங்களை மறையுங்கள்.",
  ],
  "Keep any report acknowledgement with your incident records.": ["অভিযোগের স্বীকৃতিপত্র ঘটনার নথির সঙ্গে রাখুন।", "புகார் ஏற்கப்பட்டதற்கான சான்றை நிகழ்வுப் பதிவுகளுடன் வைத்திருங்கள்."],
};

export function awarenessText(lang, en, hi, pa, bengali, tamil) {
  const extra = translatedLabels[en];
  const translations = {
    hi,
    pa,
    "hi-Latn": hinglishUi[en],
    bn: bengali || extra?.[0],
    ta: tamil || extra?.[1],
  };
  return translations[lang] || en;
}

export function guideCopy(slug, lang) {
  if (guideTranslations[lang]) {
    return guideTranslations[lang][slug];
  }
  // The main catalog repeats English, Hindi and Punjabi for every guide field.
  const offset = { hi: 1, pa: 2 }[lang] || 0;
  return guides[slug].filter((_, index) => index % 3 === offset);
}

export function awarenessPath({ slug, group, lang, saved } = {}) {
  const query = new URLSearchParams();
  if (group && group !== "all") {
    query.set("group", group);
  }
  if (lang) {
    query.set("lang", lang);
  }
  if (saved) {
    query.set("view", "saved");
  }
  const path = slug ? `/awareness/${slug}` : "/awareness";
  return query.size ? `${path}?${query}` : path;
}

// Long multilingual copy tuples for the Awareness library, guides, and info pages.
// Passing these tuples with spread syntax into `t(...tuple)` preserves Hinglish/Bengali/Tamil lookup keys.
export const awarenessUiCopy = {
  heroTitle: [
    "Recognize scams. Know what to do.",
    "ठगी पहचानें। जानें क्या करें।",
    "ਠੱਗੀ ਪਛਾਣੋ। ਜਾਣੋ ਕੀ ਕਰਨਾ ਹੈ।",
    "প্রতারণা চিনুন। কী করবেন জানুন।",
    "மோசடிகளை அறியுங்கள். என்ன செய்ய வேண்டும் என்று தெரிந்துகொள்ளுங்கள்.",
  ],
  heroSubtitle: [
    "Spot the warning signs, protect your accounts and keep the evidence you may need.",
    "खतरे के संकेत पहचानें, अपने खाते सुरक्षित रखें और ज़रूरी सबूत संभालें।",
    "ਖ਼ਤਰੇ ਦੇ ਸੰਕੇਤ ਪਛਾਣੋ, ਆਪਣੇ ਖਾਤੇ ਸੁਰੱਖਿਅਤ ਰੱਖੋ ਅਤੇ ਲੋੜੀਂਦੇ ਸਬੂਤ ਸੰਭਾਲੋ।",
    "সতর্কতার লক্ষণ চিনুন, অ্যাকাউন্ট সুরক্ষিত রাখুন এবং প্রয়োজনীয় প্রমাণ সংরক্ষণ করুন।",
    "எச்சரிக்கை அறிகுறிகளைக் கண்டறியுங்கள், உங்கள் கணக்குகளைப் பாதுகாத்து தேவையான ஆதாரங்களைச் சேமியுங்கள்.",
  ],
  searchPlaceholder: [
    "Try UPI or phishing",
    "यूपीआई या फ़िशिंग खोजें",
    "ਯੂਪੀਆਈ ਜਾਂ ਫਿਸ਼ਿੰਗ ਲੱਭੋ",
    "ইউপিআই বা ফিশিং খুঁজুন",
    "UPI அல்லது ஃபிஷிங் எனத் தேடுங்கள்",
  ],
  scamStepsTitle: [
    "If you think it’s a scam",
    "अगर आपको ठगी का शक है",
    "ਜੇ ਤੁਹਾਨੂੰ ਠੱਗੀ ਦਾ ਸ਼ੱਕ ਹੈ",
    "প্রতারণা মনে হলে",
    "மோசடியாகத் தோன்றினால்",
  ],
  safetyGuidesTab: [
    "Safety guides",
    "सुरक्षा मार्गदर्शिकाएँ",
    "ਸੁਰੱਖਿਆ ਗਾਈਡਾਂ",
    "সুরক্ষা গাইড",
    "பாதுகாப்பு வழிகாட்டிகள்",
  ],
  communityFeedTab: [
    "Community feed",
    "सामुदायिक फ़ीड",
    "ਭਾਈਚਾਰਕ ਫੀਡ",
    "কমিউনিটি ফিড",
    "சமூகப் பதிவுகள்",
  ],
  noSavedTitle: [
    "No saved guides yet",
    "अभी कोई मार्गदर्शिका सहेजी नहीं गई",
    "ਹਾਲੇ ਕੋਈ ਗਾਈਡ ਸੰਭਾਲੀ ਨਹੀਂ",
    "এখনও কোনো গাইড সেভ করা হয়নি",
    "இதுவரை எந்த வழிகாட்டியும் சேமிக்கப்படவில்லை",
  ],
  noSavedBody: [
    "Use a guide’s bookmark button to save it for later.",
    "बाद में पढ़ने के लिए मार्गदर्शिका का बुकमार्क बटन दबाएँ।",
    "ਬਾਅਦ ਵਿੱਚ ਪੜ੍ਹਨ ਲਈ ਗਾਈਡ ਦਾ ਬੁੱਕਮਾਰਕ ਬਟਨ ਦਬਾਓ।",
    "পরে পড়তে গাইডের বুকমার্ক বোতাম ব্যবহার করুন।",
    "பிறகு படிக்க வழிகாட்டியின் புக்மார்க் பொத்தானைப் பயன்படுத்துங்கள்.",
  ],
  noMatchBody: [
    "Try another search term or show all topics.",
    "दूसरा शब्द खोजें या सभी विषय देखें।",
    "ਕੋਈ ਹੋਰ ਸ਼ਬਦ ਲੱਭੋ ਜਾਂ ਸਾਰੇ ਵਿਸ਼ੇ ਵੇਖੋ।",
    "অন্য শব্দে খুঁজুন বা সব বিষয় দেখুন।",
    "வேறு சொல்லைத் தேடுங்கள் அல்லது எல்லாத் தலைப்புகளையும் பாருங்கள்.",
  ],
  assistanceArticleHeading: [
    "Experienced a similar incident?",
    "क्या आपके साथ ऐसी घटना हुई है?",
    "ਕੀ ਤੁਹਾਡੇ ਨਾਲ ਅਜਿਹੀ ਘਟਨਾ ਵਾਪਰੀ ਹੈ?",
    "এমন ঘটনার শিকার হয়েছেন?",
    "இதேபோன்ற சம்பவம் நடந்ததா?",
  ],
  assistanceLibraryHeading: [
    "Need help preparing a cybercrime complaint?",
    "साइबर अपराध की शिकायत तैयार करने में मदद चाहिए?",
    "ਸਾਈਬਰ ਅਪਰਾਧ ਦੀ ਸ਼ਿਕਾਇਤ ਤਿਆਰ ਕਰਨ ਲਈ ਮਦਦ ਚਾਹੀਦੀ ਹੈ?",
    "সাইবার অপরাধের অভিযোগ তৈরি করতে সাহায্য চান?",
    "இணையக் குற்றப் புகார் தயாரிக்க உதவி வேண்டுமா?",
  ],
  assistanceBody: [
    "Describe what happened in your preferred language. CyberSahay helps you organize the details into a complaint draft you can review and file yourself.",
    "अपनी पसंद की भाषा में घटना बताएँ। CyberSahay विवरण को मसौदे में व्यवस्थित करने में मदद करता है। शिकायत की समीक्षा करके आप उसे खुद दर्ज कर सकते हैं।",
    "ਆਪਣੀ ਪਸੰਦ ਦੀ ਭਾਸ਼ਾ ਵਿੱਚ ਘਟਨਾ ਦੱਸੋ। CyberSahay ਵੇਰਵਿਆਂ ਤੋਂ ਖਰੜਾ ਬਣਾਉਣ ਵਿੱਚ ਮਦਦ ਕਰਦਾ ਹੈ। ਖਰੜਾ ਚੈੱਕ ਕਰਕੇ ਤੁਸੀਂ ਖ਼ੁਦ ਸ਼ਿਕਾਇਤ ਦਰਜ ਕਰ ਸਕਦੇ ਹੋ।",
    "পছন্দের ভাষায় ঘটনাটি বলুন। CyberSahay তথ্য সাজিয়ে খসড়া করতে সাহায্য করে। খসড়াটি দেখে আপনি নিজেই অভিযোগ জমা দিতে পারবেন।",
    "உங்களுக்கு விருப்பமான மொழியில் என்ன நடந்தது என்று கூறுங்கள். CyberSahay விவரங்களைப் புகார் வரைபாகத் தொகுக்க உதவும். அதைச் சரிபார்த்து நீங்களே சமர்ப்பிக்கலாம்.",
  ],
  assistanceArticleButton: [
    "Get complaint assistance",
    "शिकायत तैयार करने में मदद पाएँ",
    "ਸ਼ਿਕਾਇਤ ਤਿਆਰ ਕਰਨ ਲਈ ਮਦਦ ਲਵੋ",
    "অভিযোগ তৈরিতে সহায়তা নিন",
    "புகார் தயாரிக்க உதவி பெறுங்கள்",
  ],
  assistanceLibraryButton: [
    "Start a complaint",
    "शिकायत शुरू करें",
    "ਸ਼ਿਕਾਇਤ ਸ਼ੁਰੂ ਕਰੋ",
    "অভিযোগ তৈরি শুরু করুন",
    "புகார் தயாரிக்கத் தொடங்குங்கள்",
  ],
  officialReportingHeading: [
    "Official reporting",
    "आधिकारिक रिपोर्टिंग",
    "ਅਧਿਕਾਰਤ ਰਿਪੋਰਟਿੰਗ",
    "সরকারি অভিযোগ",
    "அதிகாரப்பூர்வப் புகார்",
  ],
  officialDirectNote: [
    "You can report directly through official channels at any time.",
    "आप किसी भी समय सीधे आधिकारिक माध्यम से रिपोर्ट कर सकते हैं।",
    "ਤੁਸੀਂ ਕਿਸੇ ਵੀ ਵੇਲੇ ਸਿੱਧੇ ਅਧਿਕਾਰਤ ਮਾਧਿਅਮ ਰਾਹੀਂ ਰਿਪੋਰਟ ਕਰ ਸਕਦੇ ਹੋ।",
    "আপনি যেকোনো সময় সরাসরি সরকারি মাধ্যমে অভিযোগ করতে পারেন।",
    "எந்த நேரத்திலும் அதிகாரப்பூர்வ வழியில் நேரடியாகப் புகாரளிக்கலாம்.",
  ],
};

export const informationPagesCopy = {
  about: {
    title: ["About CyberSahay", "CyberSahay के बारे में", "CyberSahay ਬਾਰੇ"],
    body: [
      "CyberSahay helps you organize incident details into a complaint you can review and share with the appropriate authority. It is an independent project with no government or police affiliation.",
      "CyberSahay घटना का विवरण शिकायत में व्यवस्थित करता है। आप उसे जाँचकर उचित प्राधिकारी को दे सकते हैं। यह सरकार और पुलिस से स्वतंत्र परियोजना है।",
      "CyberSahay ਘਟਨਾ ਦੇ ਵੇਰਵੇ ਸ਼ਿਕਾਇਤ ਵਿੱਚ ਸੰਗਠਿਤ ਕਰਦਾ ਹੈ। ਤੁਸੀਂ ਇਸ ਨੂੰ ਚੈੱਕ ਕਰਕੇ ਸੰਬੰਧਿਤ ਅਧਿਕਾਰੀ ਨੂੰ ਦੇ ਸਕਦੇ ਹੋ। ਇਹ ਸਰਕਾਰ ਤੇ ਪੁਲਿਸ ਤੋਂ ਸੁਤੰਤਰ ਪ੍ਰੋਜੈਕਟ ਹੈ।",
    ],
  },
  terms: {
    title: ["Terms of use", "उपयोग की शर्तें", "ਵਰਤੋਂ ਦੀਆਂ ਸ਼ਰਤਾਂ"],
    body: [
      "Review the facts before sharing a draft. Classification is a drafting aid. Saving a document here does not submit an official complaint or register an FIR.",
      "मसौदा साझा करने से पहले तथ्य जाँचें। वर्गीकरण केवल मसौदा तैयार करने में सहायता करता है। यहाँ सहेजने से आधिकारिक शिकायत या एफआईआर दर्ज नहीं होती।",
      "ਖਰੜਾ ਸਾਂਝਾ ਕਰਨ ਤੋਂ ਪਹਿਲਾਂ ਤੱਥ ਚੈੱਕ ਕਰੋ। ਵਰਗੀਕਰਨ ਖਰੜਾ ਬਣਾਉਣ ਲਈ ਹੈ। ਇੱਥੇ ਸੰਭਾਲਣ ਨਾਲ ਅਧਿਕਾਰਤ ਸ਼ਿਕਾਇਤ ਜਾਂ ਐੱਫਆਈਆਰ ਦਰਜ ਨਹੀਂ ਹੁੰਦੀ।",
    ],
  },
  privacy: {
    title: ["Privacy and data handling", "गोपनीयता और डेटा", "ਪਰਦੇਦਾਰੀ ਅਤੇ ਡਾਟਾ"],
    body: [
      "Your account stores your name and email. Saved drafts and conversation details allow you to resume and review your complaint. Remove drafts in your complaint list or use your profile to delete your history. Keep passwords, PINs and payment credentials out of incident descriptions.",
      "आपके खाते में नाम और ईमेल सहेजे जाते हैं। मसौदे और बातचीत सहेजने से आप शिकायत जारी रख सकते हैं। शिकायत सूची से मसौदा या प्रोफ़ाइल से इतिहास हटाएँ। विवरण में पासवर्ड, पिन या भुगतान क्रेडेंशियल न दें।",
      "ਤੁਹਾਡੇ ਖਾਤੇ ਵਿੱਚ ਨਾਂ ਅਤੇ ਈਮੇਲ ਸੰਭਾਲੇ ਜਾਂਦੇ ਹਨ। ਖਰੜੇ ਤੇ ਗੱਲਬਾਤ ਸੰਭਾਲਣ ਨਾਲ ਤੁਸੀਂ ਸ਼ਿਕਾਇਤ ਜਾਰੀ ਰੱਖ ਸਕਦੇ ਹੋ। ਸ਼ਿਕਾਇਤ ਸੂਚੀ ਤੋਂ ਖਰੜਾ ਜਾਂ ਪ੍ਰੋਫਾਈਲ ਤੋਂ ਇਤਿਹਾਸ ਮਿਟਾਓ। ਵੇਰਵੇ ਵਿੱਚ ਪਾਸਵਰਡ, ਪਿੰਨ ਜਾਂ ਭੁਗਤਾਨ ਕ੍ਰੈਡੈਂਸ਼ੀਅਲ ਨਾ ਦਿਓ।",
    ],
    extraParagraphs: [
      [
        "Sharing to the public community feed is optional. Visitors see the complaint type, the summary you select and the sharing date. You can remove your post from the complaint review screen.",
        "सामुदायिक फ़ीड में साझा करना वैकल्पिक है। लोग शिकायत का प्रकार, चुना हुआ सारांश और साझा करने की तारीख देख सकते हैं। शिकायत समीक्षा से पोस्ट हटा सकते हैं।",
        "ਭਾਈਚਾਰਕ ਫੀਡ ਵਿੱਚ ਸਾਂਝਾ ਕਰਨਾ ਤੁਹਾਡੀ ਚੋਣ ਹੈ। ਲੋਕ ਸ਼ਿਕਾਇਤ ਦੀ ਕਿਸਮ, ਚੁਣਿਆ ਸਾਰ ਅਤੇ ਸਾਂਝਾ ਕਰਨ ਦੀ ਤਾਰੀਖ ਵੇਖ ਸਕਦੇ ਹਨ। ਸ਼ਿਕਾਇਤ ਦੀ ਸਮੀਖਿਆ ਤੋਂ ਪੋਸਟ ਹਟਾ ਸਕਦੇ ਹੋ।",
      ],
      [
        "Admins can look up account names and email addresses to manage Member and Guide editor roles.",
        "प्रशासक सदस्य और मार्गदर्शिका संपादक भूमिकाएँ प्रबंधित करने के लिए खातों के नाम और ईमेल पते देख सकते हैं।",
        "ਪ੍ਰਬੰਧਕ ਮੈਂਬਰ ਅਤੇ ਗਾਈਡ ਸੰਪਾਦਕ ਭੂਮਿਕਾਵਾਂ ਦਾ ਪ੍ਰਬੰਧ ਕਰਨ ਲਈ ਖਾਤਿਆਂ ਦੇ ਨਾਂ ਅਤੇ ਈਮੇਲ ਪਤੇ ਵੇਖ ਸਕਦੇ ਹਨ।",
      ],
      [
        "Evidence files and notes are stored with your complaint. Only your signed-in account can retrieve them through CyberSahay. Removing a file, its complaint, or your account removes the associated files from the active database.",
        "साक्ष्य फ़ाइलें और नोट शिकायत के साथ सहेजे जाते हैं। CyberSahay में आपके साइन इन खाते से ही उन्हें पाया जा सकता है। फ़ाइल, उससे जुड़ी शिकायत या खाता हटाने से संबंधित फ़ाइलें सक्रिय डेटाबेस से हट जाती हैं।",
        "ਸਬੂਤ ਦੀਆਂ ਫ਼ਾਈਲਾਂ ਅਤੇ ਨੋਟ ਤੁਹਾਡੀ ਸ਼ਿਕਾਇਤ ਨਾਲ ਸੰਭਾਲੇ ਜਾਂਦੇ ਹਨ। CyberSahay ਵਿੱਚ ਤੁਹਾਡੇ ਸਾਈਨ ਇਨ ਖਾਤੇ ਰਾਹੀਂ ਹੀ ਉਹ ਮਿਲ ਸਕਦੇ ਹਨ। ਫ਼ਾਈਲ, ਉਸ ਦੀ ਸ਼ਿਕਾਇਤ ਜਾਂ ਖਾਤਾ ਮਿਟਾਉਣ ਨਾਲ ਸਬੰਧਿਤ ਫ਼ਾਈਲਾਂ ਚਾਲੂ ਡਾਟਾਬੇਸ ਤੋਂ ਮਿਟ ਜਾਂਦੀਆਂ ਹਨ।",
      ],
      [
        "When AI assistance is enabled, the provider receives your message, recent chat context, relevant incident fields and evidence status. Attachment contents and file names stay in CyberSahay. You can also enter incident details manually. A session cookie keeps you signed in.",
        "एआई सहायता चालू होने पर सेवा को आपका संदेश, हाल की बातचीत, घटना के संबंधित विवरण और सबूतों की स्थिति भेजी जाती है। फ़ाइलों की सामग्री और नाम CyberSahay में रहते हैं। आप विवरण खुद भी दर्ज कर सकते हैं। सत्र कुकी आपको लॉग इन रखती है।",
        "ਏਆਈ ਸਹਾਇਤਾ ਚਾਲੂ ਹੋਣ ’ਤੇ ਸੇਵਾ ਨੂੰ ਤੁਹਾਡਾ ਸੁਨੇਹਾ, ਹਾਲੀਆ ਗੱਲਬਾਤ, ਘਟਨਾ ਦੇ ਸਬੰਧਤ ਵੇਰਵੇ ਅਤੇ ਸਬੂਤਾਂ ਦੀ ਹਾਲਤ ਭੇਜੀ ਜਾਂਦੀ ਹੈ। ਫ਼ਾਈਲਾਂ ਦੀ ਸਮੱਗਰੀ ਅਤੇ ਨਾਂ CyberSahay ਵਿੱਚ ਰਹਿੰਦੇ ਹਨ। ਤੁਸੀਂ ਵੇਰਵੇ ਖ਼ੁਦ ਵੀ ਦਰਜ ਕਰ ਸਕਦੇ ਹੋ। ਸੈਸ਼ਨ ਕੂਕੀ ਤੁਹਾਨੂੰ ਲਾਗ ਇਨ ਰੱਖਦੀ ਹੈ।",
      ],
    ],
  },
};
