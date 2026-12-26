const { parsePhoneNumber } = require("libphonenumber-js");

function normalizePhoneNumber(phone, defaultCountry = "TZ") {
  if (typeof phone !== "string" || !phone.trim()) {
    throw new Error("Phone number is required.");
  }

  try {
    const parsed = parsePhoneNumber(phone.trim(), defaultCountry);

    if (!parsed || !parsed.isValid()) {
      throw new Error("Invalid phone number.");
    }

    return parsed.number;
  } catch (error) {
    throw new Error("Invalid phone number. Include a valid country code.");
  }
}

module.exports = { normalizePhoneNumber };
