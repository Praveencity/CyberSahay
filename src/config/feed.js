// Public summaries are selected by the author from this vocabulary.
export const feedTypes = {
  payment: ["payment-and-investment-fraud", "An unexpected payment request appeared.", "A transfer went to an unintended recipient."],
  phishing: ["phishing-and-identity-theft", "A message asked the recipient to open a suspicious link.", "A sender impersonated a trusted organisation."],
  identity: ["phishing-and-identity-theft", "Someone used another person's identity online.", "An impersonator created a profile using someone else's details."],
  social: ["social-account-security", "The account owner lost access to a social media account.", "Messages appeared on an account without its owner's permission."],
  shopping: ["shopping-and-job-scams", "An online order arrived with a defective item.", "An online purchase never arrived."],
  job: ["shopping-and-job-scams", "A recruiter requested an upfront fee.", "A job offer asked for personal documents."],
  harassment: ["harassment-and-blackmail", "Repeated unwanted messages were reported.", "Abusive posts targeted someone online."],
  investment: ["payment-and-investment-fraud", "An investment offer promised guaranteed returns.", "An investment platform blocked a withdrawal."],
  blackmail: ["harassment-and-blackmail", "Someone threatened to publish private material.", "A threatening message demanded payment."],
  other: ["evidence-timeline", "A community member encountered suspicious activity online."],
};

// Members choose a preset public summary for their complaint category.
export function summaryOptions(category) {
  if (!Object.hasOwn(feedTypes, category)) {
    return [];
  }
  return [
    "A community member reported an incident in this category.",
    ...feedTypes[category].slice(1),
  ];
}
