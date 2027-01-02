/**
 * Fails if a promise takes too long, or as soon as `signal` ends it. What it's
 * waiting for isn't stopped.
 */
export const withTimeout = <T>(
  promise: Promise<T>,
  time: number,
  name: string,
  signal?: AbortSignal,
): Promise<T> =>
  Promise.race([
    promise,
    new Promise<never>((_, reject) => {
      setTimeout(
        () => reject(new Error(`${name}: not ready after ${time / 1000} s`)),
        time,
      );
      signal?.addEventListener('abort', () => reject(signal.reason), {
        once: true,
      });
    }),
  ]);
