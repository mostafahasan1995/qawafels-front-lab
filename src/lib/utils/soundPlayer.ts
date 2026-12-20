/**
 * Utility for playing auction sounds
 */

let startGroupAuctionSound: HTMLAudioElement | null = null;
let bidAlertContext: AudioContext | null = null;
let bidAlertVolume = 0.5;

/** Resolve animal type from auction payload (REST item or similar). */
export function resolveBidSoundAnimalType(input: {
  animal_type?: string | null;
  animalType?: string | null;
  camel?: unknown;
}): "camel" {
  const raw = input?.animal_type ?? input?.animalType;
  const t = String(raw ?? "").trim().toLowerCase();
  if (t === "camel") return "camel";
  return "camel";
}

/**
 * Play sound when a new auction_group starts
 */
export function playStartGroupAuctionSound() {
  try {
    if (!startGroupAuctionSound) {
      startGroupAuctionSound = new Audio("/sounds/start group auction.mpeg");
      startGroupAuctionSound.volume = 0.5;
    }
    startGroupAuctionSound.currentTime = 0;
    startGroupAuctionSound.play().catch((error) => {
      console.warn("Failed to play start group auction sound:", error);
    });
  } catch (error) {
    console.warn("Error playing start group auction sound:", error);
  }
}

function getBidAlertContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctor) return null;
  if (!bidAlertContext) bidAlertContext = new Ctor();
  return bidAlertContext;
}

/**
 * Bid sound: a short two-note alert tone generated in the browser.
 * The client asked for a plain notification tone on every bid instead of the
 * recorded auctioneer voice that "bidding camel sound.mpeg" used to play.
 */
export function playAuctionSound(_animalType?: "camel") {
  try {
    const ctx = getBidAlertContext();
    if (!ctx || bidAlertVolume <= 0) return;
    if (ctx.state !== "running") {
      // Audio stays locked until the visitor interacts with the page. Try to
      // unlock it and skip this tone rather than queue it (queued tones would
      // all play at once when the context resumes).
      ctx.resume().catch(() => {});
      return;
    }
    const start = ctx.currentTime;
    const notes: Array<[frequency: number, offset: number]> = [
      [880, 0],
      [1318.5, 0.13],
    ];
    for (const [frequency, offset] of notes) {
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();
      const noteStart = start + offset;
      oscillator.type = "sine";
      oscillator.frequency.setValueAtTime(frequency, noteStart);
      gain.gain.setValueAtTime(0.0001, noteStart);
      gain.gain.exponentialRampToValueAtTime(
        0.4 * bidAlertVolume,
        noteStart + 0.01,
      );
      gain.gain.exponentialRampToValueAtTime(0.0001, noteStart + 0.3);
      oscillator.connect(gain);
      gain.connect(ctx.destination);
      oscillator.start(noteStart);
      oscillator.stop(noteStart + 0.32);
    }
  } catch (error) {
    console.warn("Error playing bid alert tone:", error);
  }
}

/**
 * Set the volume for auction sound (0.0 to 1.0)
 */
export function setAuctionSoundVolume(volume: number) {
  bidAlertVolume = Math.max(0, Math.min(1, volume));
}

