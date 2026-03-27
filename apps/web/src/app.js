// ============================================
// DEPRECATED: This file is no longer in use
// ============================================
//
// The escrow system has been migrated to a new EscrowService contract.
//
// New Implementation Location:
// - Contract Config: src/lib/contracts/escrow-config.ts
// - Hooks: src/lib/contracts/escrow-hooks.ts
// - Components: src/components/escrow/
// - Main Page: src/app/page.tsx
//
// The new implementation uses:
// - Next.js 14 with App Router
// - Wagmi v2 for Ethereum interactions
// - RainbowKit for wallet connection
// - TypeScript for type safety
//
// Contract Address (Celo Sepolia): 0xdF009B16E7c93826862147A94238fe90Fa56278a
//
// To use the new escrow system, please visit the main application page.
// ============================================

if (typeof console !== "undefined") {
  console.warn("⚠️ This legacy escrow implementation is deprecated.");
  console.log(
    "✅ Please use the new EscrowService implementation in the main app.",
  );
  console.log(
    "📍 Contract Address: 0xdF009B16E7c93826862147A94238fe90Fa56278a",
  );
}

export {};
