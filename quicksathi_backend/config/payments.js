// Online (Razorpay) prepayment is off until it has been tested end to end in production
// (docs/fix-plan-mvp.md §4.1). Until then every booking is "pay after service" (cash on delivery).
// Turn it on with ONLINE_PAYMENTS=on. Verification and webhooks stay live either way, so a payment
// already started is still recorded.
export const onlinePaymentsEnabled = () => /^(on|true|1|yes)$/i.test(String(process.env.ONLINE_PAYMENTS || "").trim());

export const ONLINE_PAYMENTS_OFF_MESSAGE = "Online payment isn't available yet. Choose pay after service.";
