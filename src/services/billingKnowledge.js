const BILLING_KNOWLEDGE = {
  joiningFeeTzs: 15000,
  joiningFeeDueDays: 7,
  feePerTierTzs: 15000,
  routersPerTier: 3,
  customersPerTier: 15,

  routerRules: {
    countedStatuses: ["online", "offline", "unknown"],
    excludedStatuses: ["disabled"]
  },

  customerRules: {
    countedStatuses: ["active"]
  },

  paymentRules: {
    prorating: false,
    percentageRevenueShare: false,
    weeklyPayments: false
  }
};

function calculateBillingKnowledge(routerCount, customerCount) {
  if (
    !Number.isSafeInteger(routerCount) ||
    !Number.isSafeInteger(customerCount) ||
    routerCount < 0 ||
    customerCount < 0
  ) {
    throw new Error("Counts must be non-negative integers");
  }

  const routerTiers = Math.ceil(
    routerCount / BILLING_KNOWLEDGE.routersPerTier
  );

  const customerTiers = Math.ceil(
    customerCount / BILLING_KNOWLEDGE.customersPerTier
  );

  const requiredTiers = Math.max(routerTiers, customerTiers);

  return {
    routerTiers,
    customerTiers,
    requiredTiers,
    monthlyFeeTzs:
      requiredTiers * BILLING_KNOWLEDGE.feePerTierTzs
  };
}

module.exports = {
  BILLING_KNOWLEDGE,
  calculateBillingKnowledge
};
