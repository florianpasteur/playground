/** Removes Netlify's "Powered by Netlify" badge a few seconds after it appears. */
export function removeNetlifyBadge(delayMs = 3000): void {
  const schedule = () => {
    const badge = document.getElementById("nl-badge-frame");
    if (!badge) return false;
    setTimeout(() => badge.remove(), delayMs);
    return true;
  };

  if (schedule()) return;

  // The badge can appear after this code runs, so wait for it.
  const observer = new MutationObserver(() => {
    if (schedule()) observer.disconnect();
  });
  observer.observe(document.documentElement, { childList: true, subtree: true });
}
