/**
 * Native Web Share API helper with clipboard fallback for deep-linking.
 * Supports iOS Safari, Android Chrome, and modern desktop browsers.
 */

export interface ShareOptions {
  title: string;
  text?: string;
  url: string;
}

export interface ShareResult {
  shared: boolean;
  method: "native" | "clipboard";
  message: string;
}

export async function shareViaNativeApi({
  title,
  text,
  url,
}: ShareOptions): Promise<ShareResult> {
  const fullUrl =
    typeof window !== "undefined" && url.startsWith("/")
      ? `${window.location.origin}${url}`
      : url;

  const shareText = text || `Check out "${title}" on ShareDrobe!`;

  // 1. Attempt native Web Share API (Mobile / Modern Desktop)
  if (
    typeof navigator !== "undefined" &&
    typeof navigator.share === "function"
  ) {
    try {
      await navigator.share({
        title,
        text: shareText,
        url: fullUrl,
      });
      return {
        shared: true,
        method: "native",
        message: "Shared successfully!",
      };
    } catch (err: unknown) {
      // User cancelled share sheet
      if (err instanceof Error && err.name === "AbortError") {
        return {
          shared: false,
          method: "native",
          message: "Share cancelled.",
        };
      }
      // Fall through to clipboard if share threw an error
    }
  }

  // 2. Fallback: Copy URL to clipboard
  if (
    typeof navigator !== "undefined" &&
    navigator.clipboard &&
    typeof navigator.clipboard.writeText === "function"
  ) {
    try {
      await navigator.clipboard.writeText(fullUrl);
      return {
        shared: true,
        method: "clipboard",
        message: "Link copied to clipboard!",
      };
    } catch {
      return {
        shared: false,
        method: "clipboard",
        message: "Could not copy link to clipboard.",
      };
    }
  }

  return {
    shared: false,
    method: "clipboard",
    message: "Sharing is not supported on this browser.",
  };
}
