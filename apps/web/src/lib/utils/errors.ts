/**
 * Check if an error is a user rejection
 */
export function isUserRejection(error: any): boolean {
  if (!error) return false;

  const message =
    error.message?.toLowerCase() || error.toString().toLowerCase();

  return (
    message.includes("user rejected") ||
    message.includes("user denied") ||
    message.includes("user cancelled") ||
    message.includes("user canceled") ||
    message.includes("rejected the request") ||
    message.includes("denied transaction signature")
  );
}

/**
 * Get a user-friendly error message
 */
export function getErrorMessage(error: any): string {
  if (!error) return "An unknown error occurred";

  if (isUserRejection(error)) {
    return "Transaction cancelled";
  }

  // Extract the main error message without the verbose details
  const message = error.message || error.toString();

  // Remove "Error: " prefix if present
  const cleanMessage = message.replace(/^Error:\s*/i, "");

  // If it's too long, truncate it
  if (cleanMessage.length > 100) {
    const shortMessage = cleanMessage.split("\n")[0];
    return shortMessage.substring(0, 100) + "...";
  }

  return cleanMessage;
}

/**
 * Show a simple alert for errors
 */
export function showErrorAlert(error: any) {
  if (isUserRejection(error)) {
    // For user rejections, just show a brief notification
    console.log("ℹ️ Transaction cancelled by user");
    return;
  }

  // For other errors, show the error but keep it clean
  const message = getErrorMessage(error);
  console.error("Transaction error:", message);
}
