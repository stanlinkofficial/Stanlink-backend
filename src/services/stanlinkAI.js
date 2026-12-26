const { BILLING_KNOWLEDGE, calculateBillingKnowledge } = require("./billingKnowledge");
function normalizeMessage(message) {
  if (typeof message !== "string" || !message.trim()) {
    throw new Error("Message must be a non-empty string");
  }

  if (message.length > 1000) {
    throw new Error("Message must not exceed 1000 characters");
  }

  return message.trim().toLowerCase();
}


function numberWordsToDigits(message) {
  const numbers = {
    "kumi na tano": 15,
    "moja": 1, "mbili": 2, "tatu": 3, "nne": 4,
    "tano": 5, "sita": 6, "saba": 7, "nane": 8,
    "tisa": 9, "kumi": 10, "ishirini": 20,
    "thelathini": 30, "arobaini": 40, "hamsini": 50,
    "one": 1, "two": 2, "three": 3, "four": 4,
    "five": 5, "six": 6, "seven": 7, "eight": 8,
    "nine": 9, "ten": 10, "fifteen": 15,
    "twenty": 20, "thirty": 30, "forty": 40,
    "fifty": 50
  };

  const words = Object.keys(numbers)
    .sort((a, b) => b.length - a.length)
    .join("|");

  const pattern = new RegExp("\\b(" + words + ")\\b", "g");

  return message.replace(pattern, word => numbers[word]);
}

function containsAny(message, keywords) {
  return keywords.some(keyword => message.includes(keyword));
}

function detectLanguage(message) {
  const swahiliWords = [
    "habari", "msaada", "nina", "nataka", "malipo",
    "bando", "kifurushi", "haifanyi", "sijapata",
    "imekatika", "tafadhali", "nifanye", "vipi",
    "ada", "kujiunga", "mwezi", "gharama",
    "wateja", "nitalipa", "nitalipia", "wangu",
    "yangu", "ni kiasi gani", "je",
    "zinahesabiwa", "zinahesabiwa?", "offline",
    "disabled", "zinahesabika", "router"
  ];

  const englishWords = [
    "hello", "i have", "how much", "monthly fee",
    "joining fee", "customers", "routers",
    "billing", "payment", "please", "what is",
    "how does", "my", "the"
  ];

  const hasSwahili = containsAny(message, swahiliWords);
  const hasEnglish = containsAny(message, englishWords);

  if (hasSwahili && !hasEnglish) return "sw";
  if (hasEnglish && !hasSwahili) return "en";

  return hasSwahili ? "sw" : "en";
}

function getBillingResponse(text, language) {
  const billingKeywords = [
    "billing", "bill", "joining fee", "monthly fee",
    "tier", "tiers", "gharama ya admin",
    "ada ya kujiunga", "ada ya mwezi",
    "malipo ya admin", "bei ya admin",
    "nitalipa", "nitalipia", "how much",
    "offline routers", "disabled routers",
    "zinahesabiwa", "zinahesabika",
    "do disabled", "do offline", "count",
    "router status"
  ];

  const routerMatch = text.match(
    /\b(\d+)\s*(?:active\s*)?routers?\b|\brouters?\s*(\d+)\b|\b(\d+)\s*router\b|\brouter\s*(\d+)\b/
  );

  const customerMatch = text.match(
    /\b(\d+)\s*(?:active\s*)?customers?\b|\bcustomers?\s*(\d+)\b|\b(\d+)\s*wateja\b|\bwateja\s*(\d+)\b/
  );

  const routerCount = routerMatch
    ? Number(routerMatch[1] || routerMatch[2] || routerMatch[3] || routerMatch[4])
    : null;

  const customerCount = customerMatch
    ? Number(customerMatch[1] || customerMatch[2] || customerMatch[3] || customerMatch[4])
    : null;

  const hasCounts = routerCount !== null || customerCount !== null;

  if (!containsAny(text, billingKeywords) && !hasCounts) {
    return null;
  }

  if (hasCounts) {
    if (routerCount === null || customerCount === null) {
      return {
        language,
        intent: "billing_calculation",
        answer: language === "sw"
          ? "Tafadhali niambie idadi ya routers na wateja active ili nihesabu ada yako."
          : "Please provide both the router count and active customer count."
      };
    }

    const result = calculateBillingKnowledge(routerCount, customerCount);
    const money = result.monthlyFeeTzs.toLocaleString("en-US");

    return {
      language,
      intent: "billing_calculation",
      routerCount,
      customerCount,
      routerTiers: result.routerTiers,
      customerTiers: result.customerTiers,
      requiredTiers: result.requiredTiers,
      monthlyFeeTzs: result.monthlyFeeTzs,
      answer: language === "sw"
        ? `Hesabu ya ada yako:\nRouters: ${routerCount}\nWateja active: ${customerCount}\nTier za routers: ${result.routerTiers}\nTier za wateja: ${result.customerTiers}\nTier zinazohitajika: ${result.requiredTiers}\nAda ya mwezi: TZS ${money}.`
        : `Your billing calculation:\nRouters: ${routerCount}\nActive customers: ${customerCount}\nRouter tiers: ${result.routerTiers}\nCustomer tiers: ${result.customerTiers}\nRequired tiers: ${result.requiredTiers}\nMonthly fee: TZS ${money}.`
    };
  }

  const k = BILLING_KNOWLEDGE;

  return {
    language,
    intent: "billing_help",
    answer: language === "sw"
      ? `Ada ya kujiunga ni TZS ${k.joiningFeeTzs.toLocaleString("en-US")}, na inalipwa ndani ya siku ${k.joiningFeeDueDays} baada ya usajili. Ada ya mwezi ni TZS ${k.feePerTierTzs.toLocaleString("en-US")} kwa kila tier. Kila tier inajumuisha hadi routers ${k.routersPerTier} au wateja ${k.customersPerTier}. Routers za offline zinahesabiwa, lakini disabled hazihesabiwi. Wateja active pekee ndio wanahesabiwa. Hakuna prorating wala asilimia ya mapato.`
      : `The joining fee is TZS ${k.joiningFeeTzs.toLocaleString("en-US")}, due within ${k.joiningFeeDueDays} days after registration. The monthly fee is TZS ${k.feePerTierTzs.toLocaleString("en-US")} per tier. Each tier covers up to ${k.routersPerTier} routers or ${k.customersPerTier} customers. Offline routers count, disabled routers do not. Only active customers count. There is no prorating or percentage revenue share.`
  };
}

function getAIResponse(message) {
  const text = normalizeMessage(message);
  const language = detectLanguage(text);
  const billingText = numberWordsToDigits(text);

  const billingResponse = getBillingResponse(billingText, language);
  if (billingResponse) return billingResponse;

  if (containsAny(text, ["habari", "hello", "mambo"])) {
    return {
      language,
      intent: "greeting",
      answer: language === "sw"
        ? "Habari! Karibu STANLINK. Naweza kukusaidia kuhusu Wi-Fi, vifurushi, vocha na malipo."
        : "Hello! Welcome to STANLINK. I can help with Wi-Fi, packages, vouchers and payments."
    };
  }

  if (containsAny(text, [
    "voucher", "vocha", "code ya wifi", "namba ya vocha"
  ])) {
    return {
      language,
      intent: "voucher_help",
      answer: language === "sw"
        ? "Kama una vocha, ingiza username na password zilizo kwenye vocha kwenye ukurasa wa kuingia Wi-Fi. Usimpe mtu mwingine code yako."
        : "If you have a voucher, enter its username and password on the Wi-Fi login page. Do not share your voucher code."
    };
  }

  if (containsAny(text, [
    "internet haipo", "wifi haifanyi", "wifi haifanyi kazi",
    "siwezi kuconnect", "haiunganishi", "no internet",
    "internet not working", "cannot connect", "can't connect"
  ])) {
    return {
      language,
      intent: "internet_troubleshooting",
      answer: language === "sw"
        ? "Jaribu kuzima na kuwasha Wi-Fi kwenye simu yako, kisha unganisha tena. Hakikisha kifurushi au vocha yako bado inatumika. Tatizo likiendelea, wasiliana na admin wa Wi-Fi."
        : "Try turning Wi-Fi off and on, then reconnect. Check that your package or voucher is still valid. If the problem continues, contact the Wi-Fi administrator."
    };
  }

  if (containsAny(text, [
    "malipo", "nimelipa", "pesa imekatwa",
    "payment", "paid", "money deducted", "payment failed"
  ])) {
    return {
      language,
      intent: "payment_help",
      answer: language === "sw"
        ? "Kama umelipa lakini hujapata huduma, hifadhi ujumbe wa uthibitisho wa malipo na wasiliana na admin. Usiwahi kutoa PIN au OTP yako."
        : "If you paid but have not received the service, keep your payment confirmation and contact the administrator. Never share your PIN or OTP."
    };
  }

  if (containsAny(text, [
    "kifurushi", "vifurushi", "bando", "package", "packages",
    "bei ya wifi", "gharama ya wifi"
  ])) {
    return {
      language,
      intent: "package_help",
      answer: language === "sw"
        ? "Unaweza kuona vifurushi vinavyopatikana kwenye ukurasa wa STANLINK Wi-Fi. Chagua kifurushi kinachokufaa na fuata maelekezo ya malipo."
        : "You can view available packages on the STANLINK Wi-Fi page. Choose a suitable package and follow the payment instructions."
    };
  }

  if (containsAny(text, [
    "router", "routa", "mtandao wa admin",
    "kuunganisha router"
  ])) {
    return {
      language,
      intent: "router_help",
      answer: language === "sw"
        ? "Kwa msaada wa kuunganisha router na STANLINK, admin anapaswa kufuata maelekezo ya Router Connection kwenye Learning Center."
        : "To connect a router to STANLINK, the administrator should follow the Router Connection lessons in the Learning Center."
    };
  }

  if (containsAny(text, [
    "msaada", "support", "admin", "wasiliana",
    "contact", "help me"
  ])) {
    return {
      language,
      intent: "support",
      answer: language === "sw"
        ? "Kwa msaada zaidi, wasiliana na msimamizi wa Wi-Fi yako kupitia njia rasmi ya support."
        : "For further help, contact your Wi-Fi administrator through the official support channel."
    };
  }

  return {
    language,
    intent: "unknown",
    answer: language === "sw"
      ? "Samahani, bado sijalielewa swali lako. Jaribu kuuliza kuhusu Wi-Fi, vocha, vifurushi au malipo."
      : "Sorry, I do not understand your question yet. Try asking about Wi-Fi, vouchers, packages or payments."
  };
}

module.exports = {
  getAIResponse,
  normalizeMessage,
  detectLanguage
};
