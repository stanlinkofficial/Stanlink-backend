"use strict";

(function () {
  const translations = {
    sw: {
      "Overview": "Muhtasari",
      "Customers": "Wateja",
      "Packages": "Vifurushi",
      "Routers": "Ruta",
      "Vouchers": "Vocha",
      "Payments": "Malipo",
      "Reports": "Ripoti",
      "Settings": "Mipangilio",
      "MAIN MENU": "MENYU KUU",
      "MANAGEMENT": "USIMAMIZI",
      "ADMINISTRATION": "USIMAMIZI",
      "Administrator": "Msimamizi",
      "Admin": "Msimamizi",
      "Sign Out": "Toka",
      "Welcome to STANLINK management system": "Karibu kwenye mfumo wa usimamizi wa STANLINK",
      "Network Overview": "Muhtasari wa Mtandao",
      "Manage your Wi-Fi business from one place.": "Simamia biashara yako ya Wi-Fi sehemu moja.",
      "STANLINK ADMIN PANEL": "PANELI YA MSIMAMIZI WA STANLINK",
      "Total Customers": "Jumla ya Wateja",
      "Registered customers": "Wateja Waliosajiliwa",
      "Active Packages": "Vifurushi Vinavyotumika",
      "Available packages": "Vifurushi Vilivyopo",
      "Routers": "Ruta",
      "Registered routers": "Ruta Zilizosajiliwa",
      "Vouchers": "Vocha",
      "Generated vouchers": "Vocha Zilizotengenezwa",
      "System Information": "Taarifa za Mfumo",
      "Authentication": "Uthibitishaji",
      "Verified": "Imethibitishwa",
      "Database": "Hifadhidata",
      "Checking...": "Inakagua...",
      "Connected": "Imeunganishwa",
      "Unavailable": "Haipatikani",
      "Database unavailable": "Hifadhidata haipatikani",
      "Module": "Sehemu",
      "Select a module to view its information.": "Chagua sehemu ili kuona taarifa zake.",
      "Your STANLINK business summary.": "Muhtasari wa biashara yako ya STANLINK.",
      "Registered Wi-Fi customers.": "Wateja wa Wi-Fi waliosajiliwa.",
      "Create and manage internet packages.": "Tengeneza na simamia vifurushi vya intaneti.",
      "Registered network routers.": "Ruta za mtandao zilizosajiliwa.",
      "Generated internet vouchers.": "Vocha za intaneti zilizotengenezwa.",
      "Payment management will be connected after its API is ready.": "Usimamizi wa malipo utaunganishwa API yake itakapokuwa tayari.",
      "Business reports will be added in a later stage.": "Ripoti za biashara zitaongezwa katika hatua inayofuata.",
      "System settings will be added in a later stage.": "Mipangilio ya mfumo itaongezwa katika hatua inayofuata.",
      "Loading...": "Inapakia...",
      "Loading dashboard...": "Inapakia dashibodi...",
      "Dashboard loaded successfully.": "Dashibodi imefunguliwa kikamilifu.",
      "Dashboard loaded. Some information could not be retrieved.": "Dashibodi imefunguliwa, lakini baadhi ya taarifa hazikupatikana.",
      "Session expired. Please sign in again.": "Muda wa kikao umeisha. Tafadhali ingia tena.",
      "Request failed.": "Ombi halikufanikiwa.",
      "Request timed out. Please try again.": "Ombi limechukua muda mrefu. Tafadhali jaribu tena.",
      "No records found.": "Hakuna taarifa zilizopatikana.",
      "No packages found.": "Hakuna vifurushi vilivyopatikana.",
      "No routers found.": "Hakuna ruta zilizopatikana.",
      "Package Name": "Jina la Kifurushi",
      "Price (TZS)": "Bei (TZS)",
      "Duration (Minutes)": "Muda (Dakika)",
      "Speed Limit (Mbps)": "Kikomo cha Kasi (Mbps)",
      "Description (Optional)": "Maelezo (Si lazima)",
      "Edit Package": "Hariri Kifurushi",
      "Add New Package": "Ongeza Kifurushi Kipya",
      "Save Changes": "Hifadhi Mabadiliko",
      "Create Package": "Tengeneza Kifurushi",
      "Cancel": "Ghairi",
      "No description": "Hakuna maelezo",
      "Existing Packages": "Vifurushi Vilivyopo",
      "Duration:": "Muda:",
      "minutes": "dakika",
      "Speed:": "Kasi:",
      "ACTIVE": "INAENDELEA",
      "INACTIVE": "HAIFANYI KAZI",
      "Edit": "Hariri",
      "Deactivate": "Zima",
      "Activate": "Washa",
      "Are you sure you want to": "Una uhakika unataka",
      "Package updated successfully.": "Kifurushi kimesasishwa kikamilifu.",
      "Package created successfully.": "Kifurushi kimetengenezwa kikamilifu.",
      "Please enter valid package information.": "Tafadhali weka taarifa sahihi za kifurushi.",
      "Router Name": "Jina la Ruta",
      "IP Address": "Anwani ya IP",
      "API Port": "Lango la API",
      "API Username": "Jina la Mtumiaji la API",
      "Edit Router": "Hariri Ruta",
      "Router Information": "Taarifa za Ruta",
      "Add Router": "Ongeza Ruta",
      "Registered Routers": "Ruta Zilizosajiliwa",
      "Enable": "Washa",
      "Disable": "Zima",
      "Please enter valid router information.": "Tafadhali weka taarifa sahihi za ruta.",
      "Router updated successfully.": "Ruta imesasishwa kikamilifu.",
      "Router added successfully.": "Ruta imeongezwa kikamilifu.",
      "Learning Center": "Kituo cha Mafunzo",
      "Open Learning Center →": "Fungua Kituo cha Mafunzo →",
      "Manage your STANLINK preferences and learn how to use the platform.": "Simamia mapendeleo yako ya STANLINK na jifunze kutumia mfumo.",
      "Learn how to manage your STANLINK Wi-Fi business through step-by-step lessons and tutorials.": "Jifunze kusimamia biashara yako ya STANLINK Wi-Fi kupitia masomo ya hatua kwa hatua.",
      "Getting Started": "Utangulizi",
      "Learn the STANLINK dashboard basics.": "Jifunze misingi ya dashibodi ya STANLINK.",
      "MikroTik Router Connection": "Kuunganisha Ruta ya MikroTik",
      "Learn the concepts behind connecting a router.": "Jifunze misingi ya kuunganisha ruta.",
      "Packages Management": "Usimamizi wa Vifurushi",
      "Learn how to create and manage internet packages.": "Jifunze kutengeneza na kusimamia vifurushi vya intaneti.",
      "Customer Management": "Usimamizi wa Wateja",
      "Understand customer records and account status.": "Elewa taarifa za wateja na hali ya akaunti zao.",
      "Voucher Management": "Usimamizi wa Vocha",
      "Learn how to manage internet access vouchers.": "Jifunze kusimamia vocha za kupata intaneti.",
      "Payments": "Malipo",
      "Understand payment records and transactions.": "Elewa taarifa za malipo na miamala.",
      "Reports and Earnings": "Ripoti na Mapato",
      "Learn how to understand business reports.": "Jifunze kuelewa ripoti za biashara.",
      "Account Security": "Usalama wa Akaunti",
      "Learn how to protect your STANLINK account.": "Jifunze kulinda akaunti yako ya STANLINK.",
      "Troubleshooting": "Utatuzi wa Matatizo",
      "Learn how to recognise common problems.": "Jifunze kutambua matatizo yanayotokea mara kwa mara.",
      "minutes": "dakika",
      "Back to lessons": "Rudi kwenye masomo",
      "Estimated learning time: ": "Muda unaokadiriwa wa kujifunza: ",
      "AI tutorial video coming soon": "Video ya mafunzo ya AI inakuja hivi karibuni",
      "The video will appear here after it has been created and reviewed.": "Video itaonekana hapa baada ya kutengenezwa na kukaguliwa.",
      "What you will learn": "Utajifunza nini",
      "Important: Actual router connection instructions will be published after STANLINK RouterOS integration has been implemented and tested. Never expose router management access or credentials publicly.": "Muhimu: Maelekezo halisi ya kuunganisha ruta yatawekwa baada ya STANLINK RouterOS integration kutekelezwa na kujaribiwa. Usionyeshe hadharani njia za usimamizi wa ruta au taarifa zake za siri.",
      "This lesson is being prepared. The final video and practical instructions will be added after review.": "Somo hili linaandaliwa. Video na maelekezo ya vitendo vitaongezwa baada ya kukaguliwa.",
      "Learn how to manage your STANLINK Wi-Fi business step by step.": "Jifunze kusimamia biashara yako ya STANLINK Wi-Fi hatua kwa hatua.",
      "Your learning progress": "Maendeleo yako ya kujifunza",
      "Progress tracking will be enabled when lesson records are connected to the database.": "Ufuatiliaji wa maendeleo utawezeshwa masomo yatakapounganishwa na hifadhidata.",
      "Available learning topics": "Mada za Mafunzo Zinazopatikana",
      "View lesson →": "Tazama somo →",
      "Welcome back": "Karibu tena",
      "Sign in to manage your Wi-Fi network.": "Ingia ili kusimamia mtandao wako wa Wi-Fi.",
      "Username": "Jina la Mtumiaji",
      "Password": "Nenosiri",
      "Enter your username": "Weka jina lako la mtumiaji",
      "Enter your password": "Weka nenosiri lako",
      "Show": "Onyesha",
      "Hide": "Ficha",
      "Sign In": "Ingia",
      "Signing in...": "Inaingia...",
      "Opening Dashboard...": "Inafungua Dashibodi...",
      "Login successful. Opening dashboard...": "Umeingia kikamilifu. Inafungua dashibodi...",
      "Account locked. Please wait 15 minutes.": "Akaunti imefungwa kwa muda. Tafadhali subiri dakika 15.",
      "Login failed. Check your details.": "Kuingia kumeshindikana. Hakikisha taarifa zako ni sahihi.",
      "Login response did not contain a session token.": "Majibu ya login hayakuwa na token ya kikao.",
      "Connection error. Please try again.": "Hitilafu ya muunganisho. Tafadhali jaribu tena.",
      "Signing out...": "Inatoka...",
      "Secure administrator access": "Ufikiaji salama wa msimamizi",
      "Language": "Lugha",
      "English": "Kiingereza",
      "Kiswahili": "Kiswahili",
      "Choose system language": "Chagua lugha ya mfumo",
      "Yes": "Ndiyo",
      "No": "Hapana",
      "active": "Inatumika",
      "inactive": "Haitumiki",
      "disabled": "Imezimwa",
      "enabled": "Imewezeshwa",
      "name": "jina",
      "username": "jina la mtumiaji",
      "full name": "jina kamili",
      "phone": "simu",
      "email": "barua pepe",
      "status": "hali",
      "created at": "imetengenezwa tarehe",
      "updated at": "imesasishwa tarehe",
      "ip address": "anwani ya IP",
      "package id": "kitambulisho cha kifurushi",
      "customer id": "kitambulisho cha mteja",
      "activated": "imewashwa",
      "deactivated": "imezimwa",
      "enabled": "imewezeshwa",
      "disabled": "imezimwa"
    }
  };

  let language = localStorage.getItem("stanlink_language") || "en";

  function translate(value) {
    if (language !== "sw" || !value) return value;
    if (translations.sw[value]) return translations.sw[value];

    let match = value.match(/^Duration: (.+) minutes$/);
    if (match) return "Muda: " + match[1] + " dakika";

    match = value.match(/^Speed: (.+) Mbps$/);
    if (match) return "Kasi: " + match[1] + " Mbps";

    match = value.match(/^IP Address: (.+)$/);
    if (match) return "Anwani ya IP: " + match[1];

    match = value.match(/^API Port: (.+)$/);
    if (match) return "Lango la API: " + match[1];

    match = value.match(/^API Username: (.+)$/);
    if (match) return "Jina la Mtumiaji la API: " + match[1];

    match = value.match(/^STATUS: (.+)$/);
    if (match) return "HALI: " + match[1];

    match = value.match(/^Estimated learning time: (.+)$/);
    if (match) return "Muda unaokadiriwa wa kujifunza: " + match[1];

    match = value.match(/^Package (activated|deactivated) successfully\\.$/);
    if (match) {
      return match[1] === "activated"
        ? "Kifurushi kimewashwa kikamilifu."
        : "Kifurushi kimezimwa kikamilifu.";
    }

    match = value.match(/^Router (enabled|disabled) successfully\\.$/);
    if (match) {
      return match[1] === "enabled"
        ? "Ruta imewezeshwa kikamilifu."
        : "Ruta imezimwa kikamilifu.";
    }

    match = value.match(/^Are you sure you want to (activate|deactivate|enable|disable) (.+)\\?$/);
    if (match) {
      const actions = {
        activate: "kuwasha",
        deactivate: "kuzima",
        enable: "kuwezesha",
        disable: "kuzima"
      };
      return "Una uhakika unataka " + actions[match[1]] + " " + match[2] + "?";
    }

    return value;
  }

  function applyTranslations(root = document.body) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(node => {
      const translated = translate(node.nodeValue.trim());
      if (translated !== node.nodeValue.trim()) {
        node.nodeValue = node.nodeValue.replace(node.nodeValue.trim(), translated);
      }
    });

    root.querySelectorAll("input[placeholder],button[aria-label]").forEach(el => {
      if (el.placeholder) el.placeholder = translate(el.placeholder);
      if (el.getAttribute("aria-label")) {
        el.setAttribute("aria-label", translate(el.getAttribute("aria-label")));
      }
    });

    document.documentElement.lang = language === "sw" ? "sw" : "en";
  }

  function createSelector() {
    const wrapper = document.createElement("label");
    wrapper.className = "language-switcher";
    const label = document.createElement("span");
    label.textContent = translate("Language");
    const select = document.createElement("select");
    select.setAttribute("aria-label", translate("Choose system language"));

    [
      { value: "en", text: "English" },
      { value: "sw", text: "Kiswahili" }
    ].forEach(item => {
      const option = document.createElement("option");
      option.value = item.value;
      option.textContent = item.text;
      select.appendChild(option);
    });

    select.value = language;
    select.addEventListener("change", () => {
      localStorage.setItem("stanlink_language", select.value);
      window.location.reload();
    });

    wrapper.append(label, select);
    return wrapper;
  }

  window.STANLINK_I18N = {
    getLanguage: () => language,
    t: translate,
    apply: applyTranslations,
    createSelector
  };

  document.addEventListener("DOMContentLoaded", () => {
    applyTranslations();
    const loginCard = document.querySelector(".login-card");
    if (loginCard) loginCard.prepend(createSelector());

    const observer = new MutationObserver(() => applyTranslations());
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true
    });
  });
})();
