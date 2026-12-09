export const logger = {
  info(message: string, meta?: unknown): void {
    if (import.meta.env.DEV) {
      console.info(`[HotelPalace] ${message}`, meta ?? '');
    }
  },
  warn(message: string, meta?: unknown): void {
    console.warn(`[HotelPalace] ${message}`, meta ?? '');
  },
  error(message: string, error?: unknown): void {
    console.error(`[HotelPalace] ${message}`, error ?? '');
  },
};
