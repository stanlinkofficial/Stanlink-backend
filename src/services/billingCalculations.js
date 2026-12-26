const FEE_PER_TIER = 15000;
const ROUTERS_PER_TIER = 3;
const CUSTOMERS_PER_TIER = 15;

function calculateMonthlyFee(activeRouters, activeCustomers) {
  if (
    !Number.isSafeInteger(activeRouters) ||
    !Number.isSafeInteger(activeCustomers) ||
    activeRouters < 0 ||
    activeCustomers < 0
  ) {
    throw new Error("Router and customer counts must be non-negative integers");
  }

  const routerTiers = Math.ceil(activeRouters / ROUTERS_PER_TIER);
  const customerTiers = Math.ceil(activeCustomers / CUSTOMERS_PER_TIER);

  const requiredTiers = Math.max(routerTiers, customerTiers);

  return requiredTiers * FEE_PER_TIER;
}

function calculateAdjustment(currentFee, newFee) {
  if (
    !Number.isSafeInteger(currentFee) ||
    !Number.isSafeInteger(newFee) ||
    currentFee < 0 ||
    newFee < 0
  ) {
    throw new Error("Fees must be non-negative integers");
  }

  return Math.max(0, newFee - currentFee);
}

module.exports = {
  calculateMonthlyFee,
  calculateAdjustment
};
