export function surveyUrl(): string {
  return window.location.origin + '/';
}

export function personalityShareText(title: string, url: string): string {
  return `I'm "${title}" 🐢🍽️ — help Tortu fill its plate (30 sec): ${url}`;
}

export function scoreShareText(score: number, url: string): string {
  return `I caught ${score} snacks for Tortu 🐢 — your turn: ${url}`;
}

export function inviteShareText(url: string): string {
  return `Help Tortu fill its plate 🐢🍽️ (30 sec): ${url}`;
}

export function whatsappLink(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export function openWhatsApp(text: string) {
  window.open(whatsappLink(text), '_blank', 'noopener,noreferrer');
}

export function downloadBlob(blob: Blob, filename: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

/** Web Share with the PNG where supported; otherwise download it. */
export async function shareImage(blob: Blob, text: string, filename = 'tortu-food-personality.png') {
  const file = new File([blob], filename, { type: 'image/png' });
  try {
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file], text });
      return;
    }
  } catch (e) {
    if ((e as DOMException).name === 'AbortError') return; // user dismissed the sheet
  }
  downloadBlob(blob, filename);
}

/** Share plain text/link (used where there is no card). */
export async function shareText(text: string, url: string) {
  try {
    if (navigator.share) {
      await navigator.share({ text, url });
      return;
    }
  } catch (e) {
    if ((e as DOMException).name === 'AbortError') return;
  }
  openWhatsApp(text);
}
