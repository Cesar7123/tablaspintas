export type CheckoutProvider = "stripe" | "paypal";

export type CheckoutReturnContext = {
  course_id: string;
  provider: CheckoutProvider;
};

const CHECKOUT_RETURN_CONTEXT_KEY = "tablas-pintas-checkout-return";

export function saveCheckoutReturnContext(context: CheckoutReturnContext) {
  try {
    window.sessionStorage.setItem(CHECKOUT_RETURN_CONTEXT_KEY, JSON.stringify(context));
  } catch {
    // Checkout can still continue if browser storage is unavailable.
  }
}

export function readCheckoutReturnContext(): CheckoutReturnContext | null {
  try {
    const raw = window.sessionStorage.getItem(CHECKOUT_RETURN_CONTEXT_KEY);
    if (!raw) return null;
    const value: unknown = JSON.parse(raw);
    if (
      typeof value === "object" &&
      value !== null &&
      "course_id" in value &&
      typeof value.course_id === "string" &&
      value.course_id.length > 0 &&
      "provider" in value &&
      (value.provider === "stripe" || value.provider === "paypal")
    ) {
      return { course_id: value.course_id, provider: value.provider };
    }
  } catch {
    // Ignore malformed or inaccessible browser storage.
  }
  return null;
}

export function clearCheckoutReturnContext() {
  try {
    window.sessionStorage.removeItem(CHECKOUT_RETURN_CONTEXT_KEY);
  } catch {
    // Ignore inaccessible browser storage.
  }
}
