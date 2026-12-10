import { useEffect } from "react";

// Keeps a gate tablet from dimming while this screen is open, where supported.
export function useWakeLock() {
  useEffect(() => {
    let lock = null;
    let disposed = false;
    const acquire = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const next = await navigator.wakeLock?.request("screen");
        if (disposed) await next?.release();
        else lock = next;
      } catch {
        // Denied or low battery: the device's normal sleep settings apply.
      }
    };
    acquire();
    document.addEventListener("visibilitychange", acquire);
    return () => {
      disposed = true;
      document.removeEventListener("visibilitychange", acquire);
      lock?.release().catch(() => {});
    };
  }, []);
}
