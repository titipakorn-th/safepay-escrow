"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  useEscrowDetails,
  useBuyerAcceptTransaction,
  useSendPayment,
  useClaimPayment,
  useConfirmDelivery,
  useDenyDelivery,
  useRequestCancellation,
  useSubmitReturnTracking,
  useSellerAcceptReturn,
  useSellerCounterDispute,
  useTriggerDeliveryTimeout,
  useTriggerReturnTimeout,
  useTriggerPeerMediationTimeout,
  useDeadline,
} from "@/lib/contracts/escrow-hooks";
import { EscrowStatus } from "@/lib/contracts/escrow-config";
import { formatEther } from "viem";
import { useAccount } from "wagmi";
import { isUserRejection, getErrorMessage } from "@/lib/utils/errors";
import { formatCountdown } from "@/lib/utils/format";
import { ArrowLeft, Loader2, Store, Copy, CheckCircle2 } from "lucide-react";
import Link from "next/link";

export default function ListingPage() {
  const params = useParams();
  const { address, isConnected } = useAccount();
  const escrowId = BigInt(params.id as string);
  const { escrow, isLoading, refetch } = useEscrowDetails(escrowId);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [returnTrackingId, setReturnTrackingId] = useState("");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const { buyerAcceptTransaction, isPending, isSuccess, error } =
    useBuyerAcceptTransaction();

  const {
    sendPayment,
    isPending: isSendingPayment,
    isSuccess: isPaymentSuccess,
    error: sendPaymentError,
  } = useSendPayment();

  const {
    claimPayment,
    isPending: isClaiming,
    isSuccess: isClaimSuccess,
    error: claimError,
  } = useClaimPayment();

  const {
    confirmDelivery,
    isPending: isConfirming,
    isSuccess: isConfirmSuccess,
    error: confirmError,
  } = useConfirmDelivery();

  const {
    denyDelivery,
    isPending: isDenying,
    isSuccess: isDenySuccess,
    error: denyError,
  } = useDenyDelivery();

  const {
    requestCancellation,
    isPending: isCancelling,
    isSuccess: isCancelSuccess,
    error: cancelError,
  } = useRequestCancellation();

  const {
    submitReturnTracking,
    isPending: isSubmittingTracking,
    isSuccess: isTrackingSuccess,
    error: trackingError,
  } = useSubmitReturnTracking();

  const {
    sellerAcceptReturn,
    isPending: isAcceptingReturn,
    isSuccess: isAcceptReturnSuccess,
    error: acceptReturnError,
  } = useSellerAcceptReturn();

  const {
    sellerCounterDispute,
    isPending: isCounterDisputing,
    isSuccess: isCounterDisputeSuccess,
    error: counterDisputeError,
  } = useSellerCounterDispute();

  const {
    triggerDeliveryTimeout,
    isPending: isTriggeringDelivery,
    isSuccess: isDeliveryTimeoutSuccess,
    error: deliveryTimeoutError,
  } = useTriggerDeliveryTimeout();

  const {
    triggerReturnTimeout,
    isPending: isTriggeringReturn,
    isSuccess: isReturnTimeoutSuccess,
    error: returnTimeoutError,
  } = useTriggerReturnTimeout();

  const {
    triggerPeerMediationTimeout,
    isPending: isTriggeringPeerMediation,
    isSuccess: isPeerMediationTimeoutSuccess,
    error: peerMediationTimeoutError,
  } = useTriggerPeerMediationTimeout();

  const { isExpired: isDeadlineExpired } = useDeadline(escrowId);

  useEffect(() => {
    const interval = setInterval(() => {
      refetch();
    }, 5000);
    return () => clearInterval(interval);
  }, [refetch]);

  useEffect(() => {
    if (
      isSuccess ||
      isPaymentSuccess ||
      isClaimSuccess ||
      isConfirmSuccess ||
      isDenySuccess ||
      isCancelSuccess ||
      isTrackingSuccess ||
      isAcceptReturnSuccess ||
      isCounterDisputeSuccess ||
      isDeliveryTimeoutSuccess ||
      isReturnTimeoutSuccess ||
      isPeerMediationTimeoutSuccess
    ) {
      setTimeout(() => {
        refetch();
      }, 1500);
    }
  }, [
    isSuccess,
    isPaymentSuccess,
    isClaimSuccess,
    isConfirmSuccess,
    isDenySuccess,
    isCancelSuccess,
    isTrackingSuccess,
    isAcceptReturnSuccess,
    isCounterDisputeSuccess,
    isDeliveryTimeoutSuccess,
    isReturnTimeoutSuccess,
    isPeerMediationTimeoutSuccess,
    refetch,
  ]);

  useEffect(() => {
    const anyError =
      error ||
      sendPaymentError ||
      claimError ||
      confirmError ||
      denyError ||
      cancelError ||
      trackingError ||
      acceptReturnError ||
      counterDisputeError ||
      deliveryTimeoutError ||
      returnTimeoutError ||
      peerMediationTimeoutError;
    if (anyError) {
      if (isUserRejection(anyError)) {
        setErrorMessage(null);
      } else {
        setErrorMessage(getErrorMessage(anyError));
        setTimeout(() => setErrorMessage(null), 5000);
      }
    }
  }, [
    error,
    sendPaymentError,
    claimError,
    confirmError,
    denyError,
    cancelError,
    trackingError,
    acceptReturnError,
    counterDisputeError,
    deliveryTimeoutError,
    returnTimeoutError,
    peerMediationTimeoutError,
  ]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <Card className="p-10 text-center">
          <div className="sp-spinner" />
          <p className="text-muted-foreground font-medium">Loading listing…</p>
        </Card>
      </div>
    );
  }

  if (!escrow) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <Card className="p-10 text-center max-w-sm">
          <Store className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
          <h1 className="text-xl font-bold mb-2">Listing Not Found</h1>
          <p className="text-muted-foreground mb-6 text-sm">
            This listing doesn't exist or has been removed.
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

  const isSeller = address?.toLowerCase() === escrow.seller.toLowerCase();
  const isBuyer = address?.toLowerCase() === escrow.buyer.toLowerCase();
  const isCreator = address?.toLowerCase() === escrow.creator.toLowerCase();
  const isAccepted =
    escrow.buyer !== "0x0000000000000000000000000000000000000000";

  const isDispute =
    escrow.status === EscrowStatus.MEDIATION ||
    escrow.status === EscrowStatus.DISPUTED ||
    escrow.status === EscrowStatus.RETURN_SHIPPING ||
    escrow.status === EscrowStatus.PEER_MEDIATION;

  const countdown = formatCountdown(escrow.slaDeadline);

  const journeyActiveStep =
    escrow.status === EscrowStatus.CREATED
      ? 0
      : escrow.status === EscrowStatus.PAID
      ? 1
      : escrow.status === EscrowStatus.CLAIMED
      ? 2
      : isDispute
      ? 3
      : escrow.status === EscrowStatus.COMPLETED
      ? 4
      : -1;

  const journeyStages = [
    { icon: "💳", name: "Pay" },
    { icon: "🔒", name: "Held" },
    { icon: "📦", name: "Shipped" },
    { icon: "📬", name: "Received" },
    { icon: "✅", name: "Done" },
  ];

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
            <div className="sp-head-icon blue">🏪</div>
            <div className="flex-1">
              <div className="text-base font-bold text-foreground">
                {escrow.itemName}
              </div>
              <div className="text-xs text-muted-foreground mt-0.5">
                Listed by {escrow.seller.slice(0, 6)}…{escrow.seller.slice(-4)}
              </div>
            </div>
            {escrow.status === EscrowStatus.COMPLETED ? (
              <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-700">
                Completed
              </span>
            ) : escrow.status === EscrowStatus.CANCELLED ? (
              <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-red-100 text-red-600">
                Cancelled
              </span>
            ) : escrow.status === EscrowStatus.PEER_MEDIATION ? (
              <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-purple-100 text-purple-700">
                Peer Mediation
              </span>
            ) : escrow.status === EscrowStatus.RETURN_SHIPPING ? (
              <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-orange-100 text-orange-700">
                Return Shipping
              </span>
            ) : escrow.status === EscrowStatus.DISPUTED ||
              escrow.status === EscrowStatus.MEDIATION ? (
              <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-red-100 text-red-600">
                Disputed
              </span>
            ) : escrow.status === EscrowStatus.CLAIMED ? (
              <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-700">
                Delivered
              </span>
            ) : escrow.status === EscrowStatus.PAID ? (
              <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-700">
                Protected
              </span>
            ) : isAccepted ? (
              <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-100 text-blue-700">
                Accepted
              </span>
            ) : (
              <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-600">
                Available
              </span>
            )}
          </div>

          {/* Journey Bar */}
          <div className="sp-jbar">
            <div className="sp-jbar-label">
              <span>Payment Journey</span>
              <span
                className="text-[10px] font-semibold"
                style={{ color: "var(--blue-l)" }}
              >
                SP-{escrowId.toString().padStart(4, "0")}
              </span>
            </div>
            <div className="sp-jbar-stages">
              {journeyStages.flatMap((stage, i) => {
                const isDone = journeyActiveStep > i;
                const isActive = journeyActiveStep === i;
                const cls = isActive
                  ? isDispute
                    ? "dispute"
                    : "active"
                  : isDone
                  ? "done"
                  : "";
                const els = [
                  <div className="sp-jbs" key={`stage-${i}`}>
                    <div className={`sp-jbs-dot ${cls}`}>{stage.icon}</div>
                    <div className={`sp-jbs-name ${cls}`}>{stage.name}</div>
                  </div>,
                ];
                if (i < journeyStages.length - 1) {
                  els.push(
                    <div
                      key={`line-${i}`}
                      className={`sp-jbl ${isDone ? "done" : ""}`}
                    />,
                  );
                }
                return els;
              })}
            </div>
          </div>

          <div className="p-5 space-y-4">
            {/* Amount block */}
            <div className="sp-amount-block">
              <div>
                <div className="sp-amount-label">
                  {!isAccepted ? "Listing Price" : "Total Payment"}
                </div>
                <div className="sp-amount-value">
                  {formatEther(escrow.price + escrow.fee)} CELO
                </div>
              </div>
              {escrow.status >= EscrowStatus.PAID &&
              escrow.status !== EscrowStatus.CANCELLED ? (
                <div className="sp-amount-badge">
                  <span className="sp-amount-dot" />
                  Protected
                </div>
              ) : isAccepted ? (
                <div
                  className="sp-amount-badge"
                  style={{
                    background: "rgba(255,255,255,0.15)",
                    border: "1px solid rgba(255,255,255,0.3)",
                  }}
                >
                  <span
                    className="sp-amount-dot"
                    style={{ background: "rgba(255,255,255,0.8)" }}
                  />
                  Accepted
                </div>
              ) : (
                <div
                  className="sp-amount-badge"
                  style={{
                    background: "rgba(255,255,255,0.15)",
                    border: "1px solid rgba(255,255,255,0.3)",
                  }}
                >
                  <span
                    className="sp-amount-dot"
                    style={{ background: "rgba(255,255,255,0.6)" }}
                  />
                  Open
                </div>
              )}
            </div>

            {/* Status-specific information panels */}
            {escrow.status === EscrowStatus.DISPUTED && isBuyer && (
              <div className="border border-orange-200 rounded-2xl overflow-hidden">
                <div className="flex items-center gap-2 px-4 py-3 bg-orange-50 border-b border-orange-200">
                  <span className="text-base">📦</span>
                  <div>
                    <p className="text-sm font-bold text-orange-900">
                      Return Required
                    </p>
                    <p className="text-xs text-orange-700">
                      Ship the item back to the seller
                    </p>
                  </div>
                </div>
                <div className="p-4 space-y-3">
                  <div className="sp-info-box amber">
                    <span>📫</span>
                    <p>
                      Ship the item back to the seller. Contact them using the
                      wallet address below for their physical return address.
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground mb-1.5">
                      Seller's Wallet Address
                    </p>
                    <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-100 border border-slate-200">
                      <span className="flex-1 text-xs font-mono text-slate-700 break-all">
                        {escrow.seller}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(escrow.seller);
                          setCopiedKey("seller-return");
                          setTimeout(() => setCopiedKey(null), 2000);
                        }}
                        className="shrink-0 text-blue-600 hover:text-blue-800 transition-colors"
                      >
                        {copiedKey === "seller-return" ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                        ) : (
                          <Copy className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
            {escrow.status === EscrowStatus.DISPUTED && isSeller && (
              <div className="border border-orange-200 rounded-2xl overflow-hidden">
                <div className="flex items-center gap-2 px-4 py-3 bg-orange-50 border-b border-orange-200">
                  <span className="text-base">📦</span>
                  <div>
                    <p className="text-sm font-bold text-orange-900">
                      Delivery Disputed
                    </p>
                    <p className="text-xs text-orange-700">
                      Waiting for buyer to submit return tracking
                    </p>
                  </div>
                </div>
                <div className="p-4">
                  <div className="sp-info-box amber">
                    <span>⏳</span>
                    <p>
                      The buyer has denied delivery and will return the item.
                      They need to submit tracking information before you can
                      respond.
                    </p>
                  </div>
                </div>
              </div>
            )}
            {escrow.status === EscrowStatus.RETURN_SHIPPING && (
              <div className="border border-blue-200 rounded-2xl overflow-hidden">
                <div className="flex items-center gap-2 px-4 py-3 bg-blue-50 border-b border-blue-200">
                  <span className="text-base">🚚</span>
                  <div>
                    <p className="text-sm font-bold text-blue-900">
                      Return In Transit
                    </p>
                    <p className="text-xs text-blue-700">
                      {countdown.isExpired
                        ? "Response window expired"
                        : `Seller has ${countdown.label}`}
                    </p>
                  </div>
                </div>
                <div className="p-4 space-y-3">
                  {countdown.isExpired ? (
                    <div className="sp-info-box red">
                      <span>⏰</span>
                      <p>
                        <strong>3-day response window has expired.</strong>{" "}
                        Anyone can trigger auto-resolution to refund the buyer.
                      </p>
                    </div>
                  ) : (
                    <div className="sp-info-box amber">
                      <span>⏱️</span>
                      <p>
                        Seller must respond within:{" "}
                        <strong>{countdown.label}</strong>
                      </p>
                    </div>
                  )}
                  {escrow.returnTrackingId && (
                    <div>
                      <p className="text-xs font-semibold text-muted-foreground mb-1">
                        Return Tracking Reference
                      </p>
                      <p className="text-sm font-mono bg-slate-100 px-3 py-2 rounded-xl border border-slate-200 break-all">
                        {escrow.returnTrackingId}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}
            {escrow.status === EscrowStatus.PEER_MEDIATION && (
              <div className="border border-purple-200 rounded-2xl overflow-hidden">
                <div className="flex items-center gap-2 px-4 py-3 bg-purple-50 border-b border-purple-200">
                  <span className="text-base">🤝</span>
                  <div>
                    <p className="text-sm font-bold text-purple-900">
                      Peer Mediation — 10 Days
                    </p>
                    <p className="text-xs text-purple-700">
                      {countdown.isExpired
                        ? "Mediation period expired"
                        : `Auto-refund in ${countdown.label}`}
                    </p>
                  </div>
                </div>
                <div className="p-4 space-y-3">
                  {countdown.isExpired ? (
                    <div className="sp-info-box red">
                      <span>⏰</span>
                      <p>
                        <strong>Mediation period has expired.</strong> Anyone
                        can trigger auto-refund to the buyer.
                      </p>
                    </div>
                  ) : (
                    <div
                      className="sp-info-box"
                      style={{
                        background: "rgba(147,51,234,0.05)",
                        border: "1px solid rgba(147,51,234,0.2)",
                      }}
                    >
                      <span>⏱️</span>
                      <p>
                        Funds will auto-release to buyer in:{" "}
                        <strong>{countdown.label}</strong>
                      </p>
                    </div>
                  )}
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground mb-2">
                      Contact Details
                    </p>
                    <div className="space-y-2">
                      <div>
                        <p className="text-xs text-muted-foreground mb-1">
                          Buyer
                        </p>
                        <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-100 border border-slate-200">
                          <span className="flex-1 text-xs font-mono text-slate-700 break-all">
                            {escrow.buyer}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard.writeText(escrow.buyer);
                              setCopiedKey("buyer-med");
                              setTimeout(() => setCopiedKey(null), 2000);
                            }}
                            className="shrink-0 text-blue-600 hover:text-blue-800 transition-colors"
                          >
                            {copiedKey === "buyer-med" ? (
                              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                            ) : (
                              <Copy className="h-4 w-4" />
                            )}
                          </button>
                        </div>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground mb-1">
                          Seller
                        </p>
                        <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-100 border border-slate-200">
                          <span className="flex-1 text-xs font-mono text-slate-700 break-all">
                            {escrow.seller}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard.writeText(escrow.seller);
                              setCopiedKey("seller-med");
                              setTimeout(() => setCopiedKey(null), 2000);
                            }}
                            className="shrink-0 text-blue-600 hover:text-blue-800 transition-colors"
                          >
                            {copiedKey === "seller-med" ? (
                              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                            ) : (
                              <Copy className="h-4 w-4" />
                            )}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="sp-info-box">
                    <span>💬</span>
                    <p>
                      Use these wallet addresses to contact each other (e.g.
                      ENS, Telegram, or email) and arrange a meetup or mutual
                      agreement.
                    </p>
                  </div>
                </div>
              </div>
            )}
            {escrow.status === EscrowStatus.MEDIATION && (
              <div className="border border-amber-200 rounded-2xl overflow-hidden">
                <div className="flex items-center gap-2 px-4 py-3 bg-amber-50 border-b border-amber-200">
                  <span className="text-base">⚖️</span>
                  <div>
                    <p className="text-sm font-bold text-amber-900">
                      Agent Mediation in Progress
                    </p>
                    <p className="text-xs text-amber-700">
                      Funds are held — a SafePay agent is reviewing
                    </p>
                  </div>
                </div>
                <div className="p-4">
                  <div className="sp-info-box amber">
                    <span>🔒</span>
                    <p>
                      <strong>{formatEther(escrow.price)} CELO</strong> is held
                      until the agent resolves the dispute. Typical resolution:
                      3–5 business days.
                    </p>
                  </div>
                </div>
              </div>
            )}
            {/* Info box */}
            {!isAccepted && !isCreator && !isSeller && (
              <div className="sp-info-box">
                <span>🔒</span>
                <p>
                  Your payment will be held by <strong>SafePay</strong> until
                  you confirm receipt of the item.
                </p>
              </div>
            )}
            {isCreator && !isAccepted && (
              <div className="sp-info-box">
                <span>📢</span>
                <p>
                  Share this link with potential buyers. Once accepted, your
                  item will be purchased through escrow.
                </p>
              </div>
            )}
            {isAccepted && escrow.status === EscrowStatus.CREATED && (
              <div className="sp-info-box amber">
                <span>⏳</span>
                <p>
                  Listing accepted.{" "}
                  <strong>Waiting for buyer to send payment.</strong>
                </p>
              </div>
            )}
            {isAccepted &&
              escrow.status > EscrowStatus.CREATED &&
              escrow.status < EscrowStatus.COMPLETED &&
              escrow.status !== EscrowStatus.CANCELLED && (
                <div className="sp-info-box green">
                  <span>🔒</span>
                  <p>
                    <strong>Funds are held in escrow</strong> pending delivery.
                  </p>
                </div>
              )}

            {/* Detail rows */}
            <div>
              <div className="sp-detail-row">
                <span className="sp-detail-key">Item price</span>
                <span className="sp-detail-val">
                  {formatEther(escrow.price)} CELO
                </span>
              </div>
              <div className="sp-detail-row">
                <span className="sp-detail-key">Service fee (2%)</span>
                <span className="sp-detail-val">
                  {formatEther(escrow.fee)} CELO
                </span>
              </div>
              <div className="sp-detail-row">
                <span className="sp-detail-key">Listing ID</span>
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
            {isPaymentSuccess && (
              <div className="sp-info-box green">
                <span>🔒</span>
                <p>
                  <strong>Payment sent!</strong> Funds are now held in escrow.
                  The journey bar above will update shortly.
                </p>
              </div>
            )}
            {isSuccess && !isPaymentSuccess && (
              <div className="sp-info-box green">
                <span>✓</span>
                <p>
                  <strong>Listing accepted!</strong> Now send payment to lock
                  funds in escrow.
                </p>
              </div>
            )}

            {/* Action area */}
            {!isConnected ? (
              <div className="sp-info-box">
                <span>👛</span>
                <p>
                  <strong>Connect your wallet</strong> to participate in this
                  escrow.
                </p>
              </div>
            ) : escrow.status === EscrowStatus.CANCELLED ? (
              <div className="sp-info-box red">
                <span>❌</span>
                <p>
                  This escrow has been <strong>cancelled</strong>.
                </p>
              </div>
            ) : escrow.status === EscrowStatus.COMPLETED ? (
              <div className="sp-info-box green">
                <span>🎉</span>
                <p>
                  This escrow is <strong>complete</strong>. Funds have been
                  released to the seller.
                </p>
              </div>
            ) : isCreator && !isAccepted ? (
              <div className="text-center py-2 text-sm text-muted-foreground">
                This is your listing — waiting for a buyer to accept.
              </div>
            ) : !isAccepted && !isSeller ? (
              <Button
                onClick={() => buyerAcceptTransaction(escrowId)}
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
                  "Accept & Buy This Item"
                )}
              </Button>
            ) : isBuyer && escrow.status === EscrowStatus.CREATED ? (
              <Button
                onClick={() => sendPayment(escrowId, escrow.price + escrow.fee)}
                disabled={isSendingPayment}
                size="lg"
                className="w-full"
              >
                {isSendingPayment ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Sending Payment…
                  </>
                ) : (
                  `💸 Send Payment · ${formatEther(
                    escrow.price + escrow.fee,
                  )} CELO`
                )}
              </Button>
            ) : isSeller && escrow.status === EscrowStatus.PAID ? (
              <div className="space-y-2">
                <div className="sp-info-box amber">
                  <span>📦</span>
                  <p>
                    Payment received in escrow. Deliver the item/service, then
                    mark as delivered.
                  </p>
                </div>
                <Button
                  onClick={() => claimPayment(escrowId)}
                  disabled={isClaiming}
                  variant="success"
                  size="lg"
                  className="w-full"
                >
                  {isClaiming ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Marking Delivered…
                    </>
                  ) : (
                    "✅ Mark as Delivered"
                  )}
                </Button>
                <Button
                  onClick={() => requestCancellation(escrowId)}
                  disabled={isCancelling}
                  variant="outline"
                  size="sm"
                  className="w-full text-muted-foreground"
                >
                  {isCancelling ? "Requesting…" : "Request Cancellation"}
                </Button>
              </div>
            ) : isBuyer && escrow.status === EscrowStatus.PAID ? (
              <div className="space-y-2">
                <div className="sp-info-box green">
                  <span>🔒</span>
                  <p>
                    <strong>Funds are held securely.</strong> Waiting for the
                    seller to deliver and mark as delivered.
                  </p>
                </div>
                <Button
                  onClick={() => requestCancellation(escrowId)}
                  disabled={isCancelling}
                  variant="outline"
                  size="sm"
                  className="w-full text-muted-foreground"
                >
                  {isCancelling ? "Requesting…" : "Request Cancellation"}
                </Button>
              </div>
            ) : isBuyer && escrow.status === EscrowStatus.CLAIMED ? (
              <div className="space-y-2">
                {isDeadlineExpired ? (
                  <div className="sp-info-box amber">
                    <span>⏰</span>
                    <p>
                      The 7-day dispute window has expired. Anyone can trigger
                      auto-completion to release funds to the seller.
                    </p>
                  </div>
                ) : (
                  <div className="sp-info-box amber">
                    <span>📬</span>
                    <p>
                      Seller marked as delivered. Confirm receipt to release
                      funds, or dispute within{" "}
                      <strong>{countdown.label}</strong>.
                    </p>
                  </div>
                )}
                {!isDeadlineExpired && (
                  <>
                    <Button
                      onClick={() => confirmDelivery(escrowId)}
                      disabled={isConfirming}
                      variant="success"
                      size="lg"
                      className="w-full"
                    >
                      {isConfirming ? (
                        <>
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          Confirming…
                        </>
                      ) : (
                        "✅ Confirm Receipt & Release Funds"
                      )}
                    </Button>
                    <Button
                      onClick={() => denyDelivery(escrowId)}
                      disabled={isDenying}
                      variant="destructive"
                      size="sm"
                      className="w-full"
                    >
                      {isDenying ? "Opening Dispute…" : "❌ Dispute Delivery"}
                    </Button>
                  </>
                )}
                {isDeadlineExpired && (
                  <Button
                    onClick={() => triggerDeliveryTimeout(escrowId)}
                    disabled={isTriggeringDelivery}
                    variant="outline"
                    size="lg"
                    className="w-full border-amber-400 text-amber-700 hover:bg-amber-50"
                  >
                    {isTriggeringDelivery ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Processing…
                      </>
                    ) : (
                      "⏰ Trigger Auto-Complete → Release to Seller"
                    )}
                  </Button>
                )}
              </div>
            ) : isSeller && escrow.status === EscrowStatus.CLAIMED ? (
              <div className="space-y-2">
                <div className="sp-info-box">
                  <span>⏳</span>
                  <p>
                    Delivery marked. Waiting for the buyer to{" "}
                    <strong>confirm receipt</strong>.{" "}
                    {escrow.slaDeadline > 0n && !isDeadlineExpired && (
                      <>
                        Buyer can dispute for:{" "}
                        <strong>{countdown.label}</strong>.
                      </>
                    )}
                  </p>
                </div>
                {isDeadlineExpired && (
                  <Button
                    onClick={() => triggerDeliveryTimeout(escrowId)}
                    disabled={isTriggeringDelivery}
                    variant="success"
                    size="lg"
                    className="w-full"
                  >
                    {isTriggeringDelivery ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Processing…
                      </>
                    ) : (
                      "⏰ Buyer Silent — Trigger Auto-Payment"
                    )}
                  </Button>
                )}
              </div>
            ) : isBuyer && escrow.status === EscrowStatus.DISPUTED ? (
              <div className="space-y-2">
                <p className="text-xs font-semibold text-muted-foreground">
                  Tracking Reference (optional)
                </p>
                <input
                  type="text"
                  className="w-full px-3 py-2.5 text-sm rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-blue-400"
                  placeholder="Enter carrier tracking number or leave blank"
                  value={returnTrackingId}
                  onChange={(e) => setReturnTrackingId(e.target.value)}
                />
                <Button
                  onClick={() =>
                    submitReturnTracking(escrowId, returnTrackingId)
                  }
                  disabled={isSubmittingTracking}
                  size="lg"
                  className="w-full"
                >
                  {isSubmittingTracking ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Submitting…
                    </>
                  ) : (
                    "📦 My Package is Returning"
                  )}
                </Button>
              </div>
            ) : isSeller && escrow.status === EscrowStatus.DISPUTED ? (
              <div className="sp-info-box amber">
                <span>📦</span>
                <p>
                  Buyer has disputed delivery. Waiting for them to submit return
                  tracking before you can respond.
                </p>
              </div>
            ) : isSeller && escrow.status === EscrowStatus.RETURN_SHIPPING ? (
              <div className="space-y-2">
                {isDeadlineExpired ? (
                  <>
                    <div className="sp-info-box red">
                      <span>⏰</span>
                      <p>
                        3-day response window expired. Auto-resolution will
                        refund the buyer.
                      </p>
                    </div>
                    <Button
                      onClick={() => triggerReturnTimeout(escrowId)}
                      disabled={isTriggeringReturn}
                      variant="destructive"
                      size="lg"
                      className="w-full"
                    >
                      {isTriggeringReturn ? (
                        <>
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          Processing…
                        </>
                      ) : (
                        "⏰ Trigger Return Auto-Resolution"
                      )}
                    </Button>
                  </>
                ) : (
                  <>
                    <Button
                      onClick={() => sellerAcceptReturn(escrowId)}
                      disabled={isAcceptingReturn}
                      variant="success"
                      size="lg"
                      className="w-full"
                    >
                      {isAcceptingReturn ? (
                        <>
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          Processing…
                        </>
                      ) : (
                        "✅ Accept Return & Refund Buyer"
                      )}
                    </Button>
                    <Button
                      onClick={() => sellerCounterDispute(escrowId)}
                      disabled={isCounterDisputing}
                      variant="destructive"
                      size="sm"
                      className="w-full"
                    >
                      {isCounterDisputing
                        ? "Processing…"
                        : "⚡ Counter-Dispute → Peer Mediation"}
                    </Button>
                  </>
                )}
              </div>
            ) : isBuyer && escrow.status === EscrowStatus.RETURN_SHIPPING ? (
              <div className="sp-info-box amber">
                <span>⏳</span>
                <p>
                  Return submitted — waiting for the seller to respond
                  {!countdown.isExpired && (
                    <>
                      {" "}
                      (within <strong>{countdown.label}</strong>)
                    </>
                  )}
                  .
                </p>
              </div>
            ) : escrow.status === EscrowStatus.PEER_MEDIATION ? (
              <div className="space-y-2">
                {isDeadlineExpired ? (
                  <Button
                    onClick={() => triggerPeerMediationTimeout(escrowId)}
                    disabled={isTriggeringPeerMediation}
                    variant="destructive"
                    size="lg"
                    className="w-full"
                  >
                    {isTriggeringPeerMediation ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Processing…
                      </>
                    ) : (
                      "⏰ Trigger Peer Mediation Expiry → Refund Buyer"
                    )}
                  </Button>
                ) : (
                  <div className="sp-info-box">
                    <span>🤝</span>
                    <p>
                      Contact the other party using the wallet addresses above.
                      You have <strong>{countdown.label}</strong> to reach an
                      agreement before the buyer is automatically refunded.
                    </p>
                  </div>
                )}
              </div>
            ) : escrow.status === EscrowStatus.MEDIATION ? (
              <div className="sp-info-box red">
                <span>⚖️</span>
                <p>
                  This escrow is <strong>under agent review</strong>.
                </p>
              </div>
            ) : escrow.status === EscrowStatus.DISPUTED ? (
              <div className="sp-info-box amber">
                <span>📦</span>
                <p>Dispute in progress. Buyer is arranging a return.</p>
              </div>
            ) : escrow.status === EscrowStatus.RETURN_SHIPPING ? (
              <div className="sp-info-box amber">
                <span>🚚</span>
                <p>Return is in transit. Awaiting seller response.</p>
              </div>
            ) : (
              <div className="sp-info-box green">
                <span>🔒</span>
                <p>Funds held securely in escrow.</p>
              </div>
            )}

            {/* Cancellation request notices */}
            {escrow.buyerCancellationRequested && (
              <div className="sp-info-box amber">
                <span>🔔</span>
                <p>The buyer has requested cancellation.</p>
              </div>
            )}
            {escrow.sellerCancellationRequested && (
              <div className="sp-info-box amber">
                <span>🔔</span>
                <p>The seller has requested cancellation.</p>
              </div>
            )}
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
