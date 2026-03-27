"use client";

import { useEffect } from "react";
import { isUserRejection } from "@/lib/utils/errors";

/**
 * Global error handler to suppress verbose user rejection errors
 */
export function ErrorHandler() {
  useEffect(() => {
    // Store the original console.error
    const originalError = console.error;

    // Override console.error
    console.error = (...args: any[]) => {
      // Check if this is a user rejection error
      const errorString = args.join(" ");

      if (isUserRejection(errorString)) {
        // Log a clean message instead
        console.log("ℹ️ Transaction cancelled by user");
        return;
      }

      // For other errors, check if it's a verbose contract error
      if (
        errorString.includes("Request Arguments:") ||
        errorString.includes("Contract Call:") ||
        (errorString.includes("User rejected") &&
          errorString.includes("Details:"))
      ) {
        // Extract just the main error message
        const match = errorString.match(/Error: ([^\\n]+)/);
        if (match) {
          originalError("Transaction error:", match[1]);
        }
        return;
      }

      // For all other errors, use the original console.error
      originalError(...args);
    };

    // Cleanup on unmount
    return () => {
      console.error = originalError;
    };
  }, []);

  return null;
}
