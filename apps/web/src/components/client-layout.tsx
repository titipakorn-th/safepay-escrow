"use client";

import { WalletProvider } from "@/components/wallet-provider";
import { Navbar } from "@/components/navbar";
import { ErrorHandler } from "@/components/error-handler";

export function ClientLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <ErrorHandler />
      <WalletProvider>
        <Navbar />
        <main className="flex-1">{children}</main>
      </WalletProvider>
    </>
  );
}
