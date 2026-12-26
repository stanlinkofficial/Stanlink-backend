const test = require("node:test");
const assert = require("node:assert/strict");

const {
  getAIResponse,
  normalizeMessage,
  detectLanguage
} = require("../src/services/stanlinkAI");

test("detects Swahili greetings", () => {
  assert.equal(detectLanguage("habari"), "sw");
});

test("detects English greetings", () => {
  assert.equal(detectLanguage("hello"), "en");
});

test("responds to Swahili greeting", () => {
  const result = getAIResponse("Habari");

  assert.equal(result.intent, "greeting");
  assert.equal(result.language, "sw");
  assert.ok(result.answer.includes("Karibu STANLINK"));
});

test("responds to English greeting", () => {
  const result = getAIResponse("Hello");

  assert.equal(result.intent, "greeting");
  assert.equal(result.language, "en");
});

test("recognizes voucher questions", () => {
  const result = getAIResponse("Nahitaji msaada wa vocha");

  assert.equal(result.intent, "voucher_help");
});

test("recognizes internet problems", () => {
  const result = getAIResponse("WiFi haifanyi kazi");

  assert.equal(result.intent, "internet_troubleshooting");
  assert.equal(result.language, "sw");
});

test("recognizes payment questions", () => {
  const result = getAIResponse("Nimelipa lakini sijapata huduma");

  assert.equal(result.intent, "payment_help");
  assert.equal(result.language, "sw");
});

test("recognizes package questions", () => {
  const result = getAIResponse("What packages are available?");

  assert.equal(result.intent, "package_help");
  assert.equal(result.language, "en");
});

test("returns fallback for unknown questions", () => {
  const result = getAIResponse("Tell me about something unusual");

  assert.equal(result.intent, "unknown");
});

test("normalizes messages", () => {
  assert.equal(normalizeMessage("  HABARI  "), "habari");
});

test("rejects empty messages", () => {
  assert.throws(() => normalizeMessage("  "));
});

test("rejects messages longer than 1000 characters", () => {
  assert.throws(() => normalizeMessage("a".repeat(1001)));
});
