"use strict";

const token = sessionStorage.getItem("stan_admin_token");

const message = document.getElementById("message");
const adminName = document.getElementById("adminName");
const adminRole = document.getElementById("adminRole");
const adminDisplay = document.getElementById("adminDisplay");
const databaseStatus = document.getElementById("databaseStatus");
const moduleContent = document.getElementById("moduleContent");

let editingPackageId = null;
let editingVoucherId = null;

const pages = {
  overview: {
    title: "Overview",
    description: "Your STANLINK business summary."
  },
  customers: {
    title: "Customers",
    description: "Registered Wi-Fi customers."
  },
  packages: {
    title: "Packages",
    description: "Create and manage internet packages."
  },
  routers: {
    title: "Routers",
    description: "Registered network routers."
  },
  vouchers: {
    title: "Vouchers",
    description: "Generated internet vouchers."
  },
  payments: {
    title: "Payments",
    description: "Payment management will be connected after its API is ready."
  },
  reports: {
    title: "Reports",
    description: "Business reports will be added in a later stage."
  },
  settings: {
    title: "Settings",
    description: "System settings will be added in a later stage."
  }
};

const endpoints = {
  customers: "/api/admin/customers",
  packages: "/api/admin/packages",
  routers: "/api/admin/routers",
  vouchers: "/api/admin/vouchers"
};

async function apiRequest(url, options = {}) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 15000);

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + token,
        ...options.headers
      }
    });

    const data = await response.json().catch(() => ({}));

    if (response.status === 401) {
      sessionStorage.removeItem("stan_admin_token");
      window.location.replace("/");
      throw new Error("Session expired. Please sign in again.");
    }

    if (!response.ok) {
      throw new Error(data.error || data.message || "Request failed.");
    }

    return data;
  } catch (error) {
    if (error.name === "AbortError") {
      throw new Error("Request timed out. Please try again.");
    }

    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
}

function showMessage(text, type = "") {
  message.textContent = text;
  message.className = "message" + (type ? " " + type : "");
}

function setCount(id, value) {
  document.getElementById(id).textContent = value;
}

async function loadDatabaseStatus() {
  databaseStatus.textContent = "Checking...";
  databaseStatus.className = "";

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 15000);

  try {
    const response = await fetch("/api/health", {
      signal: controller.signal
    });

    const health = await response.json().catch(() => ({}));

    if (!response.ok || health.database !== "connected") {
      throw new Error("Database unavailable");
    }

    databaseStatus.textContent = "Connected";
    databaseStatus.className = "online";
  } catch (error) {
    databaseStatus.textContent = "Unavailable";
    databaseStatus.className = "";
  } finally {
    clearTimeout(timeoutId);
  }
}

async function loadOverview() {
  showMessage("Loading dashboard...");

  // Check database independently.
  // Do not make the dashboard wait for this check.
  loadDatabaseStatus();

  const results = await Promise.allSettled([
    apiRequest("/api/admin/customers"),
    apiRequest("/api/admin/packages"),
    apiRequest("/api/admin/routers"),
    apiRequest("/api/admin/vouchers")
  ]);

  const keys = ["customers", "packages", "routers", "vouchers"];
  const countIds = [
    "customerCount",
    "packageCount",
    "routerCount",
    "voucherCount"
  ];

  results.forEach((result, index) => {
    if (result.status !== "fulfilled") {
      setCount(countIds[index], "—");
      return;
    }

    const records = result.value[keys[index]] || [];

    let count = records.length;

    if (keys[index] === "packages") {
      count = records.filter(item => item.is_active === true).length;
    }

    setCount(countIds[index], count);
  });

  const failed = results.some(
    result => result.status === "rejected"
  );

  showMessage(
    failed
      ? "Dashboard loaded. Some information could not be retrieved."
      : "Dashboard loaded successfully.",
    failed ? "" : "success"
  );
}

function makeElement(tag, className, text) {
  const element = document.createElement(tag);

  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;

  return element;
}

function createInput(labelText, name, type, value, required = true) {
  const wrapper = makeElement("label", "package-field");
  const label = makeElement("span", "", labelText);
  const input = document.createElement("input");

  input.name = name;
  input.type = type;
  input.value = value ?? "";
  input.required = required;

  if (type === "number") {
    input.min = "0.01";
  }

  wrapper.append(label, input);

  return wrapper;
}

function renderPackageForm() {
  const form = makeElement("form", "package-form");
  form.id = "packageForm";

  const heading = makeElement(
    "h3",
    "",
    editingPackageId ? "Edit Package" : "Add New Package"
  );

  const name = createInput("Package Name", "name", "text", "");
  const price = createInput("Price (TZS)", "price_tzs", "number", "");
  const duration = createInput(
    "Duration (Minutes)",
    "duration_minutes",
    "number",
    ""
  );
  const speed = createInput(
    "Speed Limit (Mbps)",
    "speed_limit_mbps",
    "number",
    ""
  );

  price.querySelector("input").step = "1";
  duration.querySelector("input").step = "1";
  speed.querySelector("input").step = "0.1";

  const description = makeElement("label", "package-field");
  description.append(
    makeElement("span", "", "Description (Optional)")
  );

  const descriptionInput = document.createElement("textarea");
  descriptionInput.name = "description";
  descriptionInput.maxLength = 500;
  description.append(descriptionInput);

  const actions = makeElement("div", "package-actions");

  const save = makeElement(
    "button",
    "package-save",
    editingPackageId ? "Save Changes" : "Create Package"
  );

  save.type = "submit";

  actions.appendChild(save);

  if (editingPackageId) {
    const cancel = makeElement(
      "button",
      "package-cancel",
      "Cancel"
    );

    cancel.type = "button";

    cancel.addEventListener("click", () => {
      editingPackageId = null;
      loadPackages();
    });

    actions.appendChild(cancel);
  }

  form.append(
    heading,
    name,
    price,
    duration,
    speed,
    description,
    actions
  );

  form.addEventListener("submit", savePackage);

  return form;
}

function renderPackageList(records) {
  const list = makeElement("div", "package-list");

  if (!records.length) {
    list.textContent = "No packages found.";
    return list;
  }

  records.forEach(item => {
    const card = makeElement("article", "package-card");

    const heading = makeElement("h3", "", item.name);
    const price = makeElement(
      "strong",
      "package-price",
      `${Number(item.price_tzs).toLocaleString()} TZS`
    );

    const details = makeElement("div", "package-details");

    details.append(
      makeElement("p", "", `Duration: ${item.duration_minutes} minutes`),
      makeElement("p", "", `Speed: ${item.speed_limit_mbps} Mbps`),
      makeElement("p", "", item.description || "No description")
    );

    const status = makeElement(
      "span",
      item.is_active ? "package-active" : "package-inactive",
      item.is_active ? "ACTIVE" : "INACTIVE"
    );

    const actions = makeElement("div", "package-actions");

    const edit = makeElement("button", "package-edit", "Edit");
    edit.type = "button";

    edit.addEventListener("click", () => {
      editingPackageId = item.id;
      renderPackagePage(records, item);
    });

    const toggle = makeElement(
      "button",
      item.is_active ? "package-deactivate" : "package-activate",
      item.is_active ? "Deactivate" : "Activate"
    );

    toggle.type = "button";

    toggle.addEventListener("click", async () => {
      const action = item.is_active ? "deactivate" : "activate";

      if (
        !window.confirm(
          `Are you sure you want to ${action} ${item.name}?`
        )
      ) return;

      try {
        if (item.is_active) {
          await apiRequest(`/api/admin/packages/${item.id}`, {
            method: "DELETE"
          });
        } else {
          await apiRequest(`/api/admin/packages/${item.id}`, {
            method: "PATCH",
            body: JSON.stringify({ is_active: true })
          });
        }

        showMessage(`Package ${action}d successfully.`, "success");
        await loadPackages();
        await loadOverviewCounts();
      } catch (error) {
        showMessage(error.message);
      }
    });

    actions.append(edit, toggle);
    card.append(heading, price, details, status, actions);
    list.appendChild(card);
  });

  return list;
}

function renderPackagePage(records, selectedPackage = null) {
  moduleContent.replaceChildren();

  const form = renderPackageForm();

  if (selectedPackage) {
    form.elements.name.value = selectedPackage.name;
    form.elements.price_tzs.value = selectedPackage.price_tzs;
    form.elements.duration_minutes.value =
      selectedPackage.duration_minutes;
    form.elements.speed_limit_mbps.value =
      selectedPackage.speed_limit_mbps;
    form.elements.description.value =
      selectedPackage.description || "";
  }

  const listHeading = makeElement("h3", "", "Existing Packages");

  moduleContent.append(
    form,
    listHeading,
    renderPackageList(records)
  );
}

async function savePackage(event) {
  event.preventDefault();

  const form = event.currentTarget;
  const values = new FormData(form);

  const packageData = {
    name: values.get("name").trim(),
    price_tzs: Number(values.get("price_tzs")),
    duration_minutes: Number(values.get("duration_minutes")),
    speed_limit_mbps: Number(values.get("speed_limit_mbps")),
    description: values.get("description").trim() || null
  };

  if (
    !packageData.name ||
    !Number.isInteger(packageData.price_tzs) ||
    packageData.price_tzs <= 0 ||
    !Number.isInteger(packageData.duration_minutes) ||
    packageData.duration_minutes <= 0 ||
    !Number.isFinite(packageData.speed_limit_mbps) ||
    packageData.speed_limit_mbps <= 0
  ) {
    showMessage("Please enter valid package information.");
    return;
  }

  try {
    if (editingPackageId) {
      await apiRequest(
        `/api/admin/packages/${editingPackageId}`,
        {
          method: "PATCH",
          body: JSON.stringify(packageData)
        }
      );

      showMessage("Package updated successfully.", "success");
    } else {
      await apiRequest("/api/admin/packages", {
        method: "POST",
        body: JSON.stringify(packageData)
      });

      showMessage("Package created successfully.", "success");
    }

    editingPackageId = null;
    await loadPackages();
    await loadOverviewCounts();

  } catch (error) {
    showMessage(error.message);
  }
}

async function loadPackages() {
  const data = await apiRequest(endpoints.packages);

  renderPackagePage(data.packages || []);
}

async function loadOverviewCounts() {
  try {
    const data = await apiRequest(endpoints.packages);

    const active = (data.packages || []).filter(
      item => item.is_active === true
    );

    setCount("packageCount", active.length);
  } catch (error) {
    console.log("Package count update failed:", error.message);
  }
}


let editingRouterId = null;

function renderRouterForm(selectedRouter = null) {
  const form = makeElement("form", "package-form");
  form.id = "routerForm";

  const heading = makeElement(
    "h3",
    "",
    selectedRouter ? "Edit Router" : "Router Information"
  );

  const name = createInput(
    "Router Name", "name", "text",
    selectedRouter?.name || ""
  );

  const ip = createInput(
    "IP Address", "ip_address", "text",
    selectedRouter?.ip_address || ""
  );

  const port = createInput(
    "API Port", "api_port", "number",
    selectedRouter?.api_port ?? 8728
  );

  const username = createInput(
    "API Username", "api_username", "text",
    selectedRouter?.api_username || ""
  );

  port.querySelector("input").step = "1";

  const actions = makeElement("div", "package-actions");

  const save = makeElement(
    "button", "package-save",
    selectedRouter ? "Save Changes" : "Add Router"
  );
  save.type = "submit";
  actions.appendChild(save);

  if (selectedRouter) {
    const cancel = makeElement("button", "package-cancel", "Cancel");
    cancel.type = "button";
    cancel.addEventListener("click", () => {
      editingRouterId = null;
      loadRouters();
    });
    actions.appendChild(cancel);
  }

  form.append(heading, name, ip, port, username, actions);
  form.addEventListener("submit", saveRouter);

  return form;
}

function renderRouterPage(records, selectedRouter = null) {
  moduleContent.replaceChildren();

  const form = renderRouterForm(selectedRouter);
  const heading = makeElement("h3", "", "Registered Routers");

  const list = makeElement("div", "package-list");

  if (!records.length) {
    list.textContent = "No routers found.";
  }

  records.forEach(item => {
    const card = makeElement("article", "package-card");

    card.append(
      makeElement("h3", "", item.name),
      makeElement("p", "", `IP Address: ${item.ip_address}`),
      makeElement("p", "", `API Port: ${item.api_port}`),
      makeElement("p", "", `API Username: ${item.api_username}`)
    );

    const status = makeElement(
      "span",
      item.status === "disabled" ? "package-inactive" : "package-active",
      `STATUS: ${(item.status || "unknown").toUpperCase()}`
    );

    const actions = makeElement("div", "package-actions");

    const edit = makeElement("button", "package-edit", "Edit");
    edit.type = "button";
    edit.addEventListener("click", () => {
      editingRouterId = item.id;
      renderRouterPage(records, item);
    });

    const toggle = makeElement(
      "button",
      item.status === "disabled" ? "package-activate" : "package-deactivate",
      item.status === "disabled" ? "Enable" : "Disable"
    );
    toggle.type = "button";

    toggle.addEventListener("click", async () => {
      const enabling = item.status === "disabled";
      const action = enabling ? "enable" : "disable";

      if (!window.confirm(`Are you sure you want to ${action} ${item.name}?`)) {
        return;
      }

      try {
        await apiRequest(`/api/admin/routers/${item.id}`, {
          method: "PATCH",
          body: JSON.stringify({
            status: enabling ? "unknown" : "disabled"
          })
        });

        showMessage(`Router ${action}d successfully.`, "success");
        editingRouterId = null;
        await loadRouters();
      } catch (error) {
        showMessage(error.message);
      }
    });

    actions.append(edit, toggle);
    card.append(status, actions);
    list.appendChild(card);
  });

  moduleContent.append(form, heading, list);
}

async function saveRouter(event) {
  event.preventDefault();

  const form = event.currentTarget;
  const values = new FormData(form);

  const routerData = {
    name: values.get("name").trim(),
    ip_address: values.get("ip_address").trim(),
    api_port: Number(values.get("api_port")),
    api_username: values.get("api_username").trim()
  };

  if (
    routerData.name.length < 2 ||
    !routerData.ip_address ||
    !Number.isInteger(routerData.api_port) ||
    routerData.api_port < 1 ||
    routerData.api_port > 65535 ||
    !routerData.api_username
  ) {
    showMessage("Please enter valid router information.");
    return;
  }

  try {
    if (editingRouterId) {
      await apiRequest(`/api/admin/routers/${editingRouterId}`, {
        method: "PATCH",
        body: JSON.stringify(routerData)
      });
      showMessage("Router updated successfully.", "success");
    } else {
      await apiRequest("/api/admin/routers", {
        method: "POST",
        body: JSON.stringify(routerData)
      });
      showMessage("Router added successfully.", "success");
    }

    editingRouterId = null;
    await loadRouters();
  } catch (error) {
    showMessage(error.message);
  }
}

async function loadRouters() {
  const data = await apiRequest(endpoints.routers);
  renderRouterPage(data.routers || []);
}

function displayRecords(records, page) {
  moduleContent.replaceChildren();

  if (!records.length) {
    moduleContent.textContent = "No records found.";
    return;
  }

  const fields = {
    customers: ["full_name", "phone", "status"],
    routers: ["name", "ip_address", "status"],
    vouchers: ["code", "status", "batch_name"]
  };

  const table = document.createElement("table");
  table.className = "module-table";

  const head = document.createElement("tr");

  fields[page].forEach(field => {
    head.appendChild(makeElement("th", "", field.replaceAll("_", " ")));
  });

  const thead = document.createElement("thead");
  thead.appendChild(head);
  table.appendChild(thead);

  const tbody = document.createElement("tbody");

  records.forEach(record => {
    const tr = document.createElement("tr");

    fields[page].forEach(field => {
      const td = makeElement("td");

      const value = record[field];

      td.textContent =
        value === null || value === undefined
          ? "—"
          : typeof value === "boolean"
            ? value ? "Yes" : "No"
            : String(value);

      tr.appendChild(td);
    });

    tbody.appendChild(tr);
  });

  table.appendChild(tbody);

  const wrapper = makeElement("div", "table-wrap");
  wrapper.appendChild(table);
  moduleContent.appendChild(wrapper);
}



function renderSettingsPage() {
  moduleContent.replaceChildren();

  const intro = makeElement(
    "div",
    "learning-intro",
    "Manage your STANLINK preferences and learn how to use the platform."
  );

  const card = makeElement("article", "learning-center-entry");

  const icon = makeElement("div", "learning-center-icon", "▶");
  const title = makeElement("h2", "", "Learning Center");
  const description = makeElement(
    "p",
    "",
    "Learn how to manage your STANLINK Wi-Fi business through step-by-step lessons and tutorials."
  );

  const button = makeElement(
    "button",
    "learning-open",
    "Open Learning Center →"
  );

  button.type = "button";
  button.addEventListener("click", renderLearningLessons);

  card.append(icon, title, description, button);
  const languageCard = makeElement("article", "learning-center-entry");
  const languageTitle = makeElement("h2", "", "Language");
  const languageDescription = makeElement(
    "p",
    "",
    "Choose the language used throughout the STANLINK system."
  );

  const languageSelector = window.STANLINK_I18N.createSelector();

  languageCard.append(languageTitle, languageDescription, languageSelector);
  moduleContent.append(intro, card, languageCard);
}

function renderLearningLessons() {
  const lessons = [
    {
      id: "getting-started",
      title: "Getting Started",
      description: "Learn the STANLINK dashboard basics.",
      duration: "2 minutes",
      topics: [
        "Understanding the admin dashboard",
        "Navigating the main menu",
        "Understanding your account"
      ]
    },
    {
      id: "router-connection",
      title: "MikroTik Router Connection",
      description: "Learn the concepts behind connecting a router.",
      duration: "6 minutes",
      topics: [
        "Understanding MikroTik and RouterOS",
        "Preparing your router for integration",
        "Creating a dedicated management account",
        "Restricting management access to trusted systems",
        "Testing the connection securely"
      ]
    },
    {
      id: "packages",
      title: "Packages Management",
      description: "Learn how to create and manage internet packages.",
      duration: "3 minutes",
      topics: [
        "Creating a package",
        "Setting price and duration",
        "Choosing internet speed",
        "Activating and deactivating packages"
      ]
    },
    {
      id: "customers",
      title: "Customer Management",
      description: "Understand customer records and account status.",
      duration: "3 minutes",
      topics: [
        "Viewing registered customers",
        "Understanding customer status",
        "Suspending and managing customers"
      ]
    },
    {
      id: "vouchers",
      title: "Voucher Management",
      description: "Learn how to manage internet access vouchers.",
      duration: "3 minutes",
      topics: [
        "Creating vouchers",
        "Understanding voucher status",
        "Managing unused and used vouchers"
      ]
    },
    {
      id: "payments",
      title: "Payments",
      description: "Understand payment records and transactions.",
      duration: "3 minutes",
      topics: [
        "Understanding payment statuses",
        "Viewing transaction records",
        "Recognising pending and completed payments"
      ]
    },
    {
      id: "reports",
      title: "Reports and Earnings",
      description: "Learn how to understand business reports.",
      duration: "2 minutes",
      topics: [
        "Understanding business summaries",
        "Reading revenue reports",
        "Understanding administrator earnings"
      ]
    },
    {
      id: "security",
      title: "Account Security",
      description: "Learn how to protect your STANLINK account.",
      duration: "2 minutes",
      topics: [
        "Protecting your login credentials",
        "Using secure passwords",
        "Signing out on shared devices"
      ]
    },
    {
      id: "troubleshooting",
      title: "Troubleshooting",
      description: "Learn how to recognise common problems.",
      duration: "4 minutes",
      topics: [
        "Understanding router connection problems",
        "Checking internet availability",
        "Recognising payment problems",
        "When to contact support"
      ]
    }
  ];

  function showLesson(lesson) {
    moduleContent.replaceChildren();

    const back = makeElement("button", "learning-back", "← Back to lessons");
    back.type = "button";
    back.addEventListener("click", renderLearningLessons);

    const heading = makeElement("h2", "learning-heading", lesson.title);
    const description = makeElement("p", "learning-description", lesson.description);

    const duration = makeElement("span", "learning-duration",
      "Estimated learning time: " + lesson.duration);

    const video = makeElement("div", "learning-video-placeholder");
    video.append(
      makeElement("span", "learning-video-icon", "▶"),
      makeElement("strong", "", "AI tutorial video coming soon"),
      makeElement("p", "", "The video will appear here after it has been created and reviewed.")
    );

    const topicHeading = makeElement("h3", "", "What you will learn");
    const list = makeElement("ol", "learning-topics");

    lesson.topics.forEach(topic => {
      list.appendChild(makeElement("li", "", topic));
    });

    const note = makeElement(
      "p",
      "learning-note",
      lesson.id === "router-connection"
        ? "Important: Actual router connection instructions will be published after STANLINK RouterOS integration has been implemented and tested. Never expose router management access or credentials publicly."
        : "This lesson is being prepared. The final video and practical instructions will be added after review."
    );

    moduleContent.append(back, heading, description, duration, video, topicHeading, list, note);
  }

  moduleContent.replaceChildren();

  const intro = makeElement(
    "div",
    "learning-intro",
    "Learn how to manage your STANLINK Wi-Fi business step by step."
  );

  const progress = makeElement("div", "learning-progress");
  progress.append(
    makeElement("strong", "", "Your learning progress"),
    makeElement("p", "", "Progress tracking will be enabled when lesson records are connected to the database.")
  );

  const heading = makeElement("h2", "learning-heading", "Available learning topics");
  const grid = makeElement("div", "learning-grid");

  lessons.forEach(lesson => {
    const card = makeElement("article", "learning-card");
    const title = makeElement("h3", "", lesson.title);
    const description = makeElement("p", "", lesson.description);
    const duration = makeElement("span", "learning-duration", lesson.duration);
    const button = makeElement("button", "learning-open", "View lesson →");

    button.type = "button";
    button.addEventListener("click", () => showLesson(lesson));

    card.append(title, description, duration, button);
    grid.appendChild(card);
  });

  moduleContent.append(intro, progress, heading, grid);
}

async function openPage(page) {
  if (!pages[page]) return;

  document.getElementById("pageTitle").textContent = pages[page].title;
  document.getElementById("moduleTitle").textContent = pages[page].title;
  document.getElementById("moduleDescription").textContent =
    pages[page].description;

  document.querySelectorAll(".nav-item").forEach(button => {
    button.classList.toggle("active", button.dataset.page === page);
  });

  document.getElementById("sidebar").classList.remove("open");

  const overview = document.getElementById("overviewPage");
  const module = document.getElementById("modulePage");

  if (page === "overview") {
    overview.classList.remove("hidden");
    module.classList.add("hidden");
    await loadOverview();
    return;
  }

  overview.classList.add("hidden");
  module.classList.remove("hidden");
  moduleContent.textContent = "Loading...";
  if (page === "settings") {
    renderSettingsPage();
    return;
  }


  if (page === "packages") {
    try {
      editingPackageId = null;
      await loadPackages();
      showMessage("Packages loaded successfully.", "success");
    } catch (error) {
      showMessage(error.message);
      moduleContent.textContent = error.message;
    }

    return;
  }

  if (page === "routers") {
    try {
      editingRouterId = null;
      await loadRouters();
      showMessage("Routers loaded successfully.", "success");
    } catch (error) {
      showMessage(error.message);
      moduleContent.textContent = error.message;
    }

    return;
  }

  if (!endpoints[page]) {
    moduleContent.textContent = pages[page].description;
    return;
  }

  try {
    const data = await apiRequest(endpoints[page]);
    displayRecords(data[page] || [], page);
  } catch (error) {
    moduleContent.textContent = error.message;
  }
}

async function startDashboard() {
  if (!token) {
    window.location.replace("/");
    return;
  }

  try {
    const data = await apiRequest("/api/admin/auth/me");
    const admin = data.admin;

    adminName.textContent = admin.username || "Administrator";
    adminRole.textContent = admin.role || "Admin";
    adminDisplay.textContent = admin.username || "Administrator";

    await openPage("overview");
  } catch (error) {
    showMessage(error.message);
  }
}

document.querySelectorAll(".nav-item").forEach(button => {
  button.addEventListener("click", () => {
    openPage(button.dataset.page);
  });
});

document.getElementById("logoutButton").addEventListener("click", async () => {
  const button = document.getElementById("logoutButton");

  button.disabled = true;
  button.textContent = "Signing out...";

  try {
    await apiRequest("/api/admin/auth/logout", {
      method: "POST"
    });
  } catch (error) {
    console.log("Logout response:", error.message);
  }

  sessionStorage.removeItem("stan_admin_token");
  window.location.replace("/");
});

document.getElementById("menuButton").addEventListener("click", () => {
  document.getElementById("sidebar").classList.toggle("open");
});


// STANLINK AI CHAT CONNECTION
(() => {
  const launchButton = document.getElementById("aiLaunchButton");
  const closeButton = document.getElementById("aiCloseButton");
  const chatPanel = document.getElementById("aiChatPanel");
  const chatForm = document.getElementById("aiChatForm");
  const chatInput = document.getElementById("aiChatInput");
  const chatMessages = document.getElementById("aiChatMessages");
  const sendButton = document.getElementById("aiSendButton");

  if (!launchButton || !closeButton || !chatPanel ||
      !chatForm || !chatInput || !chatMessages || !sendButton) {
    console.error("STANLINK AI: Chat elements not found.");
    return;
  }

  function addAIMessage(message, role = "assistant") {
    const bubble = document.createElement("div");
    bubble.className = `ai-message ${role}`;
    bubble.textContent = String(message);
    chatMessages.appendChild(bubble);
    chatMessages.scrollTop = chatMessages.scrollHeight;
    return bubble;
  }

  launchButton.addEventListener("click", () => {
    chatPanel.classList.toggle("hidden");

    if (!chatPanel.classList.contains("hidden")) {
      chatInput.focus();
    }
  });

  closeButton.addEventListener("click", () => {
    chatPanel.classList.add("hidden");
  });

  chatForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const message = chatInput.value.trim();

    if (!message || sendButton.disabled) return;

    addAIMessage(message, "user");
    chatInput.value = "";
    sendButton.disabled = true;
    sendButton.textContent = "Sending...";

    const loadingMessage = addAIMessage("STANLINK AI is thinking...");

    try {
      const result = await apiRequest("/api/admin/ai/chat", {
        method: "POST",
        body: JSON.stringify({ message })
      });

      loadingMessage.remove();
      addAIMessage(result.answer || "Samahani, sijapata jibu kwa sasa.");
    } catch (error) {
      loadingMessage.remove();
      addAIMessage(
        error.message || "Imeshindikana kuwasiliana na STANLINK AI."
      );
    } finally {
      sendButton.disabled = false;
      sendButton.textContent = "Send";
      chatInput.focus();
    }
  });

  console.log("STANLINK AI chat connected.");
})();

startDashboard();
