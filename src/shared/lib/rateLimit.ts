const FIVE_MINUTES_MS = 5 * 60 * 1000;

export function getRateLimitRemainingMs(key: string, windowMs: number = FIVE_MINUTES_MS): number {
  try {
    const raw = window.localStorage.getItem(`hp_rl_${key}`);
    if (!raw) return 0;
    const lastTs = Number(raw);
    if (!Number.isFinite(lastTs)) return 0;
    const elapsed = Date.now() - lastTs;
    return elapsed < windowMs ? windowMs - elapsed : 0;
  } catch {
    return 0;
  }
}

export function markRateLimitUsed(key: string): void {
  try {
    window.localStorage.setItem(`hp_rl_${key}`, String(Date.now()));
  } catch {
    // Ignore storage unavailability in private browsing
  }
}
