import { afterEach, describe, expect, it, vi } from "vitest";
import { isTimeoutError, TimeoutError, withTimeout } from "../withTimeout";

describe("withTimeout", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("resolves with the value when the promise settles in time", async () => {
    await expect(withTimeout(Promise.resolve("token"), 1000)).resolves.toBe(
      "token",
    );
  });

  it("rejects with TimeoutError when the promise never settles", async () => {
    vi.useFakeTimers();

    const hung = new Promise<string>(() => {});
    const result = withTimeout(hung, 3000);
    const assertion = expect(result).rejects.toBeInstanceOf(TimeoutError);

    await vi.advanceTimersByTimeAsync(3000);

    await assertion;
  });

  it("propagates the original rejection when it happens in time", async () => {
    const failure = new Error("permission denied");
    await expect(withTimeout(Promise.reject(failure), 1000)).rejects.toBe(
      failure,
    );
  });

  it("does not raise an unhandled rejection when the source fails after timing out", async () => {
    // Fake only the timer functions: the test itself still needs real
    // microtask/macrotask scheduling to observe unhandled rejections.
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });

    const unhandled: unknown[] = [];
    const onUnhandled = (reason: unknown) => unhandled.push(reason);
    process.on("unhandledRejection", onUnhandled);

    let rejectSource: (error: Error) => void = () => {};
    const source = new Promise<string>((_resolve, reject) => {
      rejectSource = reject;
    });

    const result = withTimeout(source, 100);
    const assertion = expect(result).rejects.toBeInstanceOf(TimeoutError);
    await vi.advanceTimersByTimeAsync(100);
    await assertion;

    rejectSource(new Error("late failure"));
    await new Promise((resolve) => setImmediate(resolve));

    process.off("unhandledRejection", onUnhandled);
    expect(unhandled).toEqual([]);
  });

  it("returns the promise untouched for a non-positive timeout", async () => {
    const promise = Promise.resolve(42);
    expect(withTimeout(promise, 0)).toBe(promise);
  });
});

describe("isTimeoutError", () => {
  it("recognizes TimeoutError instances and abort messages", () => {
    expect(isTimeoutError(new TimeoutError(1000))).toBe(true);
    expect(isTimeoutError(new Error("The operation was aborted"))).toBe(true);
    expect(isTimeoutError(new Error("socket hang up"))).toBe(false);
    expect(isTimeoutError(undefined)).toBe(false);
  });
});
