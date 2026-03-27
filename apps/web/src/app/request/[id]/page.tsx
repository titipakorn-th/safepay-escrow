"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  useEscrowDetails,
  useSellerAcceptTransaction,
} from "@/lib/contracts/escrow-hooks";
import { formatEther } from "viem";
import { useAccount } from "wagmi";
import { isUserRejection, getErrorMessage } from "@/lib/utils/errors";
import { ArrowLeft, ShieldCheck, Loader2, ShoppingBag } from "lucide-react";
import Link from "next/link";

export default function RequestPage() {
  const params = useParams();
  const { address, isConnected } = useAccount();
  const escrowId = BigInt(params.id as string);
  const { escrow, isLoading, refetch } = useEscrowDetails(escrowId);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const { sellerAcceptTransaction, isPending, isSuccess, error } =
    useSellerAcceptTransaction();

  useEffect(() => {
    const interval = setInterval(() => {
      refetch();
    }, 5000);
    return () => clearInterval(interval);
  }, [refetch]);

  useEffect(() => {
    if (isSuccess) {
      setTimeout(() => {
        refetch();
      }, 1500);
    }
  }, [isSuccess, refetch]);

  useEffect(() => {
    if (error) {
      if (isUserRejection(error)) {
        setErrorMessage(null);
      } else {
        setErrorMessage(getErrorMessage(error));
        setTimeout(() => setErrorMessage(null), 5000);
      }
    }
  }, [error]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <Card className="p-10 text-center">
          <div className="sp-spinner" />
          <p className="text-muted-foreground font-medium">Loading request…</p>
        </Card>
      </div>
    );
  }

  if (!escrow) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <Card className="p-10 text-center max-w-sm">
          <ShoppingBag className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
          <h1 className="text-xl font-bold mb-2">Request Not Found</h1>
          <p className="text-muted-foreground mb-6 text-sm">
            This request doesn't exist or has been removed.
          </p>
          <Link href="/">
            <Button variant="outline">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Go Home
            </Button>
          </Link>
        </Card>
      </div>
    );
  }

  const isBuyer = address?.toLowerCase() === escrow.buyer.toLowerCase();
  const isCreator = address?.toLowerCase() === escrow.creator.toLowerCase();
  const isAccepted =
    escrow.seller !== "0x0000000000000000000000000000000000000000";

  return (
    <div className="min-h-screen bg-slate-100 py-10">
      <div className="container px-4 mx-auto max-w-md">
        <Link href="/">
          <Button variant="ghost" size="sm" className="mb-5 text-slate-600">
            <ArrowLeft className="h-4 w-4 mr-1.5" />
            Back
          </Button>
        </Link>

        <Card className="overflow-hidden">
          {/* Screen header */}
          <div className="sp-screen-head">
            <div className="sp-head-icon purple">🛍️</div>
            <div className="flex-1">
              <div className="text-base font-bold text-foreground">
                {escrow.itemName}
              </div>
              <div className="text-xs text-muted-foreground mt-0.5">
                Requested by {escrow.buyer.slice(0, 6)}…{escrow.buyer.slice(-4)}
              </div>
            </div>
            {isAccepted ? (
              <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-700">
                Accepted
              </span>
            ) : (
              <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-purple-100 text-purple-700">
                Open Request
              </span>
            )}
          </div>

          <div className="p-5 space-y-4">
            {/* Amount block */}
            <div className="sp-amount-block">
              <div>
                <div className="sp-amount-label">You Will Receive</div>
                <div className="sp-amount-value">
                  {formatEther(escrow.price)} CELO
                </div>
              </div>
              <div className="sp-amount-badge">
                <span className="sp-amount-dot" />
                Protected
              </div>
            </div>

            {/* Info box */}
            {!isAccepted && !isCreator && !isBuyer && (
              <div className="sp-info-box">
                <span>💼</span>
                <p>
                  Accept this request to become the seller. The buyer's funds
                  will be held by <strong>SafePay</strong> until delivery is
                  confirmed.
                </p>
              </div>
            )}
            {isCreator && !isAccepted && (
              <div className="sp-info-box">
                <span>📢</span>
                <p>
                  Share this link with potential sellers. Once accepted, the
                  transaction is secured by escrow.
                </p>
              </div>
            )}
            {isAccepted && (
              <div className="sp-info-box green">
                <span>✅</span>
                <p>
                  This request has been accepted.{" "}
                  <strong>Funds are held in escrow</strong> pending delivery.
                </p>
              </div>
            )}

            {/* Detail rows */}
            <div>
              <div className="sp-detail-row">
                <span className="sp-detail-key">Budget</span>
                <span className="sp-detail-val">
                  {formatEther(escrow.price)} CELO
                </span>
              </div>
              <div className="sp-detail-row">
                <span className="sp-detail-key">
                  Service fee (paid by buyer)
                </span>
                <span className="sp-detail-val">
                  {formatEther(escrow.fee)} CELO
                </span>
              </div>
              <div className="sp-detail-row">
                <span className="sp-detail-key">Buyer total</span>
                <span className="sp-detail-val">
                  {formatEther(escrow.price + escrow.fee)} CELO
                </span>
              </div>
              <div className="sp-detail-row">
                <span className="sp-detail-key">Request ID</span>
                <span className="sp-detail-val blue">
                  #{escrowId.toString()}
                </span>
              </div>
            </div>

            {/* Error/Success messages */}
            {errorMessage && (
              <div className="sp-info-box red">
                <span>⚠️</span>
                <p>{errorMessage}</p>
              </div>
            )}
            {isSuccess && (
              <div className="sp-info-box green">
                <span>✓</span>
                <p>
                  <strong>Request accepted!</strong> The buyer will be notified
                  to send payment.
                </p>
              </div>
            )}

            {/* Action area */}
            {!isConnected ? (
              <div className="sp-info-box">
                <span>👛</span>
                <p>
                  <strong>Connect your wallet</strong> to accept this request.
                </p>
              </div>
            ) : isCreator && !isAccepted ? (
              <div className="text-center py-2 text-sm text-muted-foreground">
                This is your request — waiting for a seller.
              </div>
            ) : isAccepted ? (
              <div className="text-center py-2 text-sm text-muted-foreground">
                <ShieldCheck className="h-5 w-5 mx-auto mb-1 text-emerald-500" />
                Request accepted · funds held securely
              </div>
            ) : (
              <Button
                onClick={() => sellerAcceptTransaction(escrowId)}
                disabled={isPending}
                size="lg"
                className="w-full"
              >
                {isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Accepting…
                  </>
                ) : (
                  "Accept This Request"
                )}
              </Button>
            )}

            {/* How it works */}
            <div className="border-t pt-4">
              <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-3">
                How It Works
              </p>
              <ol className="space-y-2">
                {[
                  "Accept the request to become the seller",
                  "Buyer sends payment (budget + 2% fee) to escrow",
                  "You deliver the item/service and mark as delivered",
                  "Buyer confirms delivery to release funds to you",
                ].map((step, i) => (
                  <li
                    key={i}
                    className="flex gap-2 text-sm text-muted-foreground"
                  >
                    <span className="font-bold text-primary min-w-[1.25rem]">
                      {i + 1}.
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>

          {/* Footer */}
          <div className="border-t px-5 py-3 text-center text-xs text-muted-foreground bg-slate-50">
            Secured by <span className="font-bold text-primary">SafePay</span>
          </div>
        </Card>
      </div>
    </div>
  );
}
