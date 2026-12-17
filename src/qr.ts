// Only parse the exact link format printed by the cashier. Never navigate to scanned content.
export function purchaseCode(payload: string, origin: string) {
  const prefix = origin + "/confirm#";
  if (!payload.startsWith(prefix)) return;
  const digits = payload.slice(prefix.length);
  if (/^\d{6}$/.test(digits)) return digits;
}
