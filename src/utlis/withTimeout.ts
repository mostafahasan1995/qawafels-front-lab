export class TimeoutError extends Error {
  readonly ms: number;

  constructor(ms: number) {
    super(`Timed out after ${ms}ms`);
    this.name = "TimeoutError";
    this.ms = ms;
  }
}

export function isTimeoutError(error: unknown): boolean {
  if (error instanceof TimeoutError) return true;
  const message = String((error as { message?: string })?.message || "");
  return /timed?\s*out|timeout|aborted/i.test(message);
}

/**
 * Rejects with a TimeoutError when `promise` does not settle within `ms`.
 *
 * Used to keep UI-critical flows (e.g. verifying an OTP) from hanging forever
 * behind a promise that may never resolve, such as a browser permission prompt
 * or a stalled network request. Handlers attached to the source promise stay
 * attached after the timeout, so a late rejection never becomes unhandled.
 */
export function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  if (!Number.isFinite(ms) || ms <= 0) return promise;

  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new TimeoutError(ms)), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}
