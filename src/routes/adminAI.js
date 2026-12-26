const express = require("express");
const { z } = require("zod");
const { requireAdmin } = require("../middleware/requireAdmin");
const { getAIResponse } = require("../services/stanlinkAI");
const { getAdminAIContext } = require("../services/adminAIContext");
const { rateLimit } = require("express-rate-limit");

const router = express.Router();

const chatSchema = z.object({
  message: z.string().trim().min(1).max(1000)
}).strict();

router.use(requireAdmin);

router.use(rateLimit({
  windowMs: 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false
}));

function isLiveDataQuestion(message) {
  const text = message.toLowerCase();

  const liveDataTerms = [
    "live",
    "database",
    "muhtasari",
    "idadi",
    "ngapi",
    "onyesha",
    "taarifa za",
    "hali ya",
    "how many",
    "show me",
    "my data",
    "my routers",
    "my customers",
    "my payments",
    "routers zangu",
    "router zangu",
    "wateja wangu",
    "customers wangu",
    "packages zangu",
    "vouchers zangu",
    "vocha zangu",
    "malipo yangu",
    "payments zangu",
    "invoice",
    "ankara",
    "billing yangu",
    "deni langu",
    "balance yangu",
    "outstanding balance"
  ];

  return liveDataTerms.some(term => text.includes(term));
}

router.post("/chat", async (req, res, next) => {
  try {
    const parsed = chatSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        status: "error",
        error: "Message must contain 1 to 1000 characters"
      });
    }

    const result = getAIResponse(parsed.data.message);

    if (isLiveDataQuestion(parsed.data.message)) {
      const liveData = await getAdminAIContext(req.admin.id);

      return res.json({
        status: "success",
        assistant: "STANLINK AI",
        ...result,
        liveData
      });
    }

    return res.json({
      status: "success",
      assistant: "STANLINK AI",
      ...result
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
