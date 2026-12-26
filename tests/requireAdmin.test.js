const test = require("node:test");
const assert = require("node:assert/strict");
const { createRequireAdmin } = require("../src/middleware/createRequireAdmin");

test("rejects request without Authorization token", async () => {
  const requireAdmin = createRequireAdmin({
    supabase: {},
    hashToken: () => "unused"
  });

  const req = { headers: {} };

  let responseStatus;
  let responseBody;
  let nextCalled = false;

  const res = {
    status(code) {
      responseStatus = code;
      return this;
    },
    json(body) {
      responseBody = body;
      return this;
    }
  };

  await requireAdmin(req, res, () => {
    nextCalled = true;
  });

  assert.equal(responseStatus, 401);
  assert.deepEqual(responseBody, {
    error: "Authentication required"
  });
  assert.equal(nextCalled, false);
});

test("rejects invalid Authorization token format", async () => {
  const requireAdmin = createRequireAdmin({
    supabase: {},
    hashToken: () => "unused"
  });

  const req = {
    headers: {
      authorization: "Bearer invalid-token"
    }
  };

  let responseStatus;
  let responseBody;
  let nextCalled = false;

  const res = {
    status(code) {
      responseStatus = code;
      return this;
    },
    json(body) {
      responseBody = body;
      return this;
    }
  };

  await requireAdmin(req, res, () => {
    nextCalled = true;
  });

  assert.equal(responseStatus, 401);
  assert.deepEqual(responseBody, {
    error: "Authentication required"
  });
  assert.equal(nextCalled, false);
});

test("rejects token when session does not exist", async () => {
  const supabase = {
    from(table) {
      assert.equal(table, "admin_sessions");

      return {
        select() {
          return {
            eq() {
              return {
                maybeSingle: async () => ({
                  data: null,
                  error: null
                })
              };
            }
          };
        }
      };
    }
  };

  const requireAdmin = createRequireAdmin({
    supabase,
    hashToken: () => "a".repeat(64)
  });

  const req = {
    headers: {
      authorization: `Bearer ${"a".repeat(64)}`
    }
  };

  let responseStatus;
  let responseBody;
  let nextCalled = false;

  const res = {
    status(code) {
      responseStatus = code;
      return this;
    },
    json(body) {
      responseBody = body;
      return this;
    }
  };

  await requireAdmin(req, res, () => {
    nextCalled = true;
  });

  assert.equal(responseStatus, 401);
  assert.deepEqual(responseBody, {
    error: "Invalid or expired session"
  });
  assert.equal(nextCalled, false);
});

test("rejects expired session", async () => {
  const supabase = {
    from(table) {
      assert.equal(table, "admin_sessions");

      return {
        select() {
          return {
            eq() {
              return {
                maybeSingle: async () => ({
                  data: {
                    id: "session-1",
                    admin_id: "admin-1",
                    expires_at: "2020-01-01T00:00:00.000Z",
                    revoked_at: null
                  },
                  error: null
                })
              };
            }
          };
        }
      };
    }
  };

  const requireAdmin = createRequireAdmin({
    supabase,
    hashToken: () => "a".repeat(64)
  });

  const req = {
    headers: {
      authorization: `Bearer ${"a".repeat(64)}`
    }
  };

  let responseStatus;
  let responseBody;
  let nextCalled = false;

  const res = {
    status(code) {
      responseStatus = code;
      return this;
    },
    json(body) {
      responseBody = body;
      return this;
    }
  };

  await requireAdmin(req, res, () => {
    nextCalled = true;
  });

  assert.equal(responseStatus, 401);
  assert.deepEqual(responseBody, {
    error: "Invalid or expired session"
  });
  assert.equal(nextCalled, false);
});

test("rejects revoked session", async () => {
  const supabase = {
    from(table) {
      assert.equal(table, "admin_sessions");

      return {
        select() {
          return {
            eq() {
              return {
                maybeSingle: async () => ({
                  data: {
                    id: "session-1",
                    admin_id: "admin-1",
                    expires_at: "2099-01-01T00:00:00.000Z",
                    revoked_at: "2026-12-25T10:00:00.000Z"
                  },
                  error: null
                })
              };
            }
          };
        }
      };
    }
  };

  const requireAdmin = createRequireAdmin({
    supabase,
    hashToken: () => "a".repeat(64)
  });

  const req = {
    headers: {
      authorization: `Bearer ${"a".repeat(64)}`
    }
  };

  let responseStatus;
  let responseBody;
  let nextCalled = false;

  const res = {
    status(code) {
      responseStatus = code;
      return this;
    },
    json(body) {
      responseBody = body;
      return this;
    }
  };

  await requireAdmin(req, res, () => {
    nextCalled = true;
  });

  assert.equal(responseStatus, 401);
  assert.deepEqual(responseBody, {
    error: "Invalid or expired session"
  });
  assert.equal(nextCalled, false);
});

test("rejects session belonging to disabled admin", async () => {
  const supabase = {
    from(table) {
      if (table === "admin_sessions") {
        return {
          select() {
            return {
              eq() {
                return {
                  maybeSingle: async () => ({
                    data: {
                      id: "session-1",
                      admin_id: "admin-1",
                      expires_at: "2099-01-01T00:00:00.000Z",
                      revoked_at: null
                    },
                    error: null
                  })
                };
              }
            };
          }
        };
      }

      if (table === "admins") {
        return {
          select() {
            return {
              eq() {
                return {
                  maybeSingle: async () => ({
                    data: {
                      id: "admin-1",
                      username: "disabled_admin",
                      role: "admin",
                      is_active: false
                    },
                    error: null
                  })
                };
              }
            };
          }
        };
      }

      throw new Error("Unexpected table: " + table);
    }
  };

  const requireAdmin = createRequireAdmin({
    supabase,
    hashToken: () => "a".repeat(64)
  });

  const req = {
    headers: {
      authorization: `Bearer ${"a".repeat(64)}`
    }
  };

  let responseStatus;
  let responseBody;
  let nextCalled = false;

  const res = {
    status(code) {
      responseStatus = code;
      return this;
    },
    json(body) {
      responseBody = body;
      return this;
    }
  };

  await requireAdmin(req, res, () => {
    nextCalled = true;
  });

  assert.equal(responseStatus, 401);
  assert.deepEqual(responseBody, {
    error: "Admin account unavailable"
  });
  assert.equal(nextCalled, false);
});

test("allows valid active admin session", async () => {
  const session = {
    id: "session-1",
    admin_id: "admin-1",
    expires_at: "2099-01-01T00:00:00.000Z",
    revoked_at: null
  };

  const admin = {
    id: "admin-1",
    username: "test_admin",
    role: "admin",
    is_active: true
  };

  const updatedSession = {
    value: null
  };

  const supabase = {
    from(table) {
      if (table === "admin_sessions") {
        return {
          select() {
            return {
              eq() {
                return {
                  maybeSingle: async () => ({
                    data: session,
                    error: null
                  })
                };
              }
            };
          },
          update(value) {
            updatedSession.value = value;

            return {
              eq() {
                return Promise.resolve({ error: null });
              }
            };
          }
        };
      }

      if (table === "admins") {
        return {
          select() {
            return {
              eq() {
                return {
                  maybeSingle: async () => ({
                    data: admin,
                    error: null
                  })
                };
              }
            };
          }
        };
      }

      throw new Error("Unexpected table: " + table);
    }
  };

  const requireAdmin = createRequireAdmin({
    supabase,
    hashToken: () => "a".repeat(64)
  });

  const req = {
    headers: {
      authorization: `Bearer ${"a".repeat(64)}`
    }
  };

  const res = {
    status() {
      throw new Error("Unexpected response status");
    },
    json() {
      throw new Error("Unexpected response body");
    }
  };

  let nextCalled = false;

  await requireAdmin(req, res, () => {
    nextCalled = true;
  });

  assert.equal(nextCalled, true);
  assert.deepEqual(req.admin, {
    id: "admin-1",
    username: "test_admin",
    role: "admin"
  });
  assert.deepEqual(req.adminSession, session);
  assert.ok(updatedSession.value.last_seen_at);
  assert.ok(!Number.isNaN(Date.parse(updatedSession.value.last_seen_at)));
});
