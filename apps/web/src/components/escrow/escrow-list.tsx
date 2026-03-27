"use client";

import { useAccount } from "wagmi";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  useUserEscrows,
  useEscrowDetails,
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
  type Escrow,
} from "@/lib/contracts/escrow-hooks";
import {
  EscrowStatusLabels,
  EscrowStatus,
} from "@/lib/contracts/escrow-config";
import { formatEther } from "viem";
import { useState, useEffect } from "react";
import { isUserRejection, getErrorMessage } from "@/lib/utils/errors";
import { formatCountdown } from "@/lib/utils/format";

function EscrowCard({
  escrowId,
  onUpdate,
}: {
  escrowId: bigint;
  onUpdate?: () => void;
}) {
  const { address } = useAccount();
  const { escrow, isLoading, refetch } = useEscrowDetails(escrowId);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Auto-refresh escrow details every 5 seconds for real-time updates
  useEffect(() => {
    const interval = setInterval(() => {
      refetch();
    }, 5000);
    return () => clearInterval(interval);
  }, [refetch]);

  const {
    sendPayment,
    isPending: isSending,
    isSuccess: sendSuccess,
    error: sendError,
  } = useSendPayment();
  const {
    claimPayment,
    isPending: isClaiming,
    isSuccess: claimSuccess,
    error: claimError,
  } = useClaimPayment();
  const {
    confirmDelivery,
    isPending: isConfirming,
    isSuccess: confirmSuccess,
    error: confirmError,
  } = useConfirmDelivery();
  const {
    denyDelivery,
    isPending: isDenying,
    isSuccess: denySuccess,
    error: denyError,
  } = useDenyDelivery();
  const {
    requestCancellation,
    isPending: isCancelling,
    isSuccess: cancelSuccess,
    error: cancelError,
  } = useRequestCancellation();

  const {
    submitReturnTracking,
    isPending: isSubmittingReturn,
    isSuccess: returnSubmitSuccess,
    error: returnSubmitError,
  } = useSubmitReturnTracking();

  const {
    sellerAcceptReturn,
    isPending: isAcceptingReturn,
    isSuccess: acceptReturnSuccess,
    error: acceptReturnError,
  } = useSellerAcceptReturn();

  const {
    sellerCounterDispute,
    isPending: isCounterDisputing,
    isSuccess: counterDisputeSuccess,
    error: counterDisputeError,
  } = useSellerCounterDispute();

  const {
    triggerDeliveryTimeout,
    isPending: isTriggeringDelivery,
    isSuccess: deliveryTimeoutSuccess,
    error: deliveryTimeoutError,
  } = useTriggerDeliveryTimeout();

  const {
    triggerReturnTimeout,
    isPending: isTriggeringReturn,
    isSuccess: returnTimeoutSuccess,
    error: returnTimeoutError,
  } = useTriggerReturnTimeout();

  const {
    triggerPeerMediationTimeout,
    isPending: isTriggeringPeerMediation,
    isSuccess: peerMediationTimeoutSuccess,
    error: peerMediationTimeoutError,
  } = useTriggerPeerMediationTimeout();

  // Refetch escrow data after successful transactions
  useEffect(() => {
    if (
      sendSuccess ||
      claimSuccess ||
      confirmSuccess ||
      denySuccess ||
      cancelSuccess ||
      returnSubmitSuccess ||
      acceptReturnSuccess ||
      counterDisputeSuccess ||
      deliveryTimeoutSuccess ||
      returnTimeoutSuccess ||
      peerMediationTimeoutSuccess
    ) {
      setTimeout(() => {
        refetch();
        onUpdate?.();
      }, 1000);
    }
  }, [
    sendSuccess,
    claimSuccess,
    confirmSuccess,
    denySuccess,
    cancelSuccess,
    returnSubmitSuccess,
    acceptReturnSuccess,
    counterDisputeSuccess,
    deliveryTimeoutSuccess,
    returnTimeoutSuccess,
    peerMediationTimeoutSuccess,
    refetch,
    onUpdate,
  ]);

  // Handle errors from any action
  useEffect(() => {
    const error =
      sendError ||
      claimError ||
      confirmError ||
      denyError ||
      cancelError ||
      returnSubmitError ||
      acceptReturnError ||
      counterDisputeError ||
      deliveryTimeoutError ||
      returnTimeoutError ||
      peerMediationTimeoutError;
    if (error) {
      if (isUserRejection(error)) {
        setErrorMessage(null);
      } else {
        setErrorMessage(getErrorMessage(error));
        setTimeout(() => setErrorMessage(null), 5000);
      }
    }
  }, [
    sendError,
    claimError,
    confirmError,
    denyError,
    cancelError,
    returnSubmitError,
    acceptReturnError,
    counterDisputeError,
    deliveryTimeoutError,
    returnTimeoutError,
    peerMediationTimeoutError,
  ]);

  if (isLoading || !escrow) {
    return (
      <Card className="p-4">
        <div className="animate-pulse space-y-2">
          <div className="h-4 bg-gray-200 rounded w-3/4"></div>
          <div className="h-4 bg-gray-200 rounded w-1/2"></div>
        </div>
      </Card>
    );
  }

  const isBuyer = address?.toLowerCase() === escrow.buyer.toLowerCase();
  const isSeller = address?.toLowerCase() === escrow.seller.toLowerCase();
  const statusLabel =
    EscrowStatusLabels[escrow.status as keyof typeof EscrowStatusLabels];

  const nowSec = BigInt(Math.floor(Date.now() / 1000));
  const isSLAExpired = escrow.slaDeadline > 0n && nowSec > escrow.slaDeadline;
  const countdown = formatCountdown(escrow.slaDeadline);

  const getStatusColor = (status: number) => {
    switch (status) {
      case EscrowStatus.CREATED:
        return "bg-blue-100 text-blue-800";
      case EscrowStatus.PAID:
        return "bg-yellow-100 text-yellow-800";
      case EscrowStatus.CLAIMED:
        return "bg-indigo-100 text-indigo-800";
      case EscrowStatus.MEDIATION:
        return "bg-orange-100 text-orange-800";
      case EscrowStatus.DISPUTED:
        return "bg-red-100 text-red-800";
      case EscrowStatus.COMPLETED:
        return "bg-green-100 text-green-800";
      case EscrowStatus.CANCELLED:
        return "bg-gray-100 text-gray-800";
      case EscrowStatus.RETURN_SHIPPING:
        return "bg-orange-100 text-orange-800";
      case EscrowStatus.PEER_MEDIATION:
        return "bg-purple-100 text-purple-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  return (
    <Card className="p-6 space-y-4">
      <div className="flex justify-between items-start">
        <div>
          <h3 className="text-xl font-bold">Payment #{escrowId.toString()}</h3>
          <p className="text-sm text-muted-foreground">
            {isBuyer
              ? "You are the Buyer"
              : isSeller
              ? "You are the Seller"
              : "Observer"}
          </p>
        </div>
        <span
          className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(
            escrow.status,
          )}`}
        >
          {statusLabel}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-4 text-sm">
        <div>
          <p className="text-muted-foreground">Buyer</p>
          <p className="font-mono text-xs">
            {escrow.buyer.slice(0, 6)}...{escrow.buyer.slice(-4)}
          </p>
        </div>
        <div>
          <p className="text-muted-foreground">Seller</p>
          <p className="font-mono text-xs">
            {escrow.seller.slice(0, 6)}...{escrow.seller.slice(-4)}
          </p>
        </div>
        <div>
          <p className="text-muted-foreground">Price</p>
          <p className="font-semibold">{formatEther(escrow.price)} CELO</p>
        </div>
        <div>
          <p className="text-muted-foreground">Fee</p>
          <p className="font-semibold">{formatEther(escrow.fee)} CELO</p>
        </div>
      </div>

      {escrow.buyerCancellationRequested && (
        <div className="bg-yellow-50 text-yellow-800 px-3 py-2 rounded text-sm">
          Buyer requested cancellation
        </div>
      )}

      {escrow.sellerCancellationRequested && (
        <div className="bg-yellow-50 text-yellow-800 px-3 py-2 rounded text-sm">
          Seller requested cancellation
        </div>
      )}

      {errorMessage && (
        <div className="bg-red-50 text-red-800 px-3 py-2 rounded text-sm">
          {errorMessage}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {/* Buyer Actions */}
        {isBuyer && escrow.status === EscrowStatus.CREATED && (
          <Button
            onClick={() => sendPayment(escrowId, escrow.price + escrow.fee)}
            disabled={isSending}
            size="sm"
          >
            {isSending ? "Sending..." : "Send Payment"}
          </Button>
        )}

        {isBuyer && escrow.status === EscrowStatus.CLAIMED && (
          <>
            <Button
              onClick={() => confirmDelivery(escrowId)}
              disabled={isConfirming}
              size="sm"
            >
              {isConfirming ? "Confirming..." : "Confirm Receipt"}
            </Button>
            <Button
              onClick={() => denyDelivery(escrowId)}
              disabled={isDenying}
              variant="destructive"
              size="sm"
            >
              {isDenying ? "Denying..." : "Dispute Delivery"}
            </Button>
          </>
        )}

        {/* Seller Actions */}
        {isSeller && escrow.status === EscrowStatus.PAID && (
          <Button
            onClick={() => claimPayment(escrowId)}
            disabled={isClaiming}
            size="sm"
          >
            {isClaiming ? "Marking..." : "Mark as Delivered"}
          </Button>
        )}

        {/* Cancellation - Both parties */}
        {(isBuyer || isSeller) && escrow.status <= EscrowStatus.CLAIMED && (
          <Button
            onClick={() => requestCancellation(escrowId)}
            disabled={isCancelling}
            variant="outline"
            size="sm"
          >
            {isCancelling
              ? "Processing..."
              : isBuyer && escrow.status === EscrowStatus.CREATED
              ? "Cancel Payment"
              : "Request Cancellation"}
          </Button>
        )}

        {/* SLA timeout trigger — CLAIMED (7-day buyer window expired) */}
        {escrow.status === EscrowStatus.CLAIMED && isSLAExpired && (
          <Button
            onClick={() => triggerDeliveryTimeout(escrowId)}
            disabled={isTriggeringDelivery}
            variant="outline"
            size="sm"
            className="border-amber-400 text-amber-700 hover:bg-amber-50"
          >
            {isTriggeringDelivery ? "Processing..." : "⏰ Auto-Complete"}
          </Button>
        )}

        {/* Buyer at DISPUTED — submit return tracking */}
        {isBuyer && escrow.status === EscrowStatus.DISPUTED && (
          <Button
            onClick={() => submitReturnTracking(escrowId, "")}
            disabled={isSubmittingReturn}
            size="sm"
          >
            {isSubmittingReturn ? "Submitting..." : "📦 Submit Return"}
          </Button>
        )}

        {/* Seller at RETURN_SHIPPING — accept or counter-dispute */}
        {isSeller &&
          escrow.status === EscrowStatus.RETURN_SHIPPING &&
          !isSLAExpired && (
            <>
              <Button
                onClick={() => sellerAcceptReturn(escrowId)}
                disabled={isAcceptingReturn}
                variant="success"
                size="sm"
              >
                {isAcceptingReturn ? "Processing..." : "✅ Accept Return"}
              </Button>
              <Button
                onClick={() => sellerCounterDispute(escrowId)}
                disabled={isCounterDisputing}
                variant="destructive"
                size="sm"
              >
                {isCounterDisputing ? "Processing..." : "⚡ Counter-Dispute"}
              </Button>
            </>
          )}

        {/* Return timeout — expired 3-day seller window */}
        {escrow.status === EscrowStatus.RETURN_SHIPPING && isSLAExpired && (
          <Button
            onClick={() => triggerReturnTimeout(escrowId)}
            disabled={isTriggeringReturn}
            variant="outline"
            size="sm"
            className="border-orange-400 text-orange-700 hover:bg-orange-50"
          >
            {isTriggeringReturn ? "Processing..." : "⏰ Auto-Refund"}
          </Button>
        )}

        {/* Peer mediation timeout */}
        {escrow.status === EscrowStatus.PEER_MEDIATION && isSLAExpired && (
          <Button
            onClick={() => triggerPeerMediationTimeout(escrowId)}
            disabled={isTriggeringPeerMediation}
            variant="destructive"
            size="sm"
          >
            {isTriggeringPeerMediation
              ? "Processing..."
              : "⏰ Trigger Mediation Expiry"}
          </Button>
        )}

        {/* Countdown badge for CLAIMED, RETURN_SHIPPING, PEER_MEDIATION */}
        {(escrow.status === EscrowStatus.CLAIMED ||
          escrow.status === EscrowStatus.RETURN_SHIPPING ||
          escrow.status === EscrowStatus.PEER_MEDIATION) &&
          escrow.slaDeadline > 0n && (
            <span
              className={`self-center px-2 py-0.5 rounded-full text-xs font-semibold ${
                isSLAExpired
                  ? "bg-red-100 text-red-700"
                  : "bg-slate-100 text-slate-600"
              }`}
            >
              {isSLAExpired ? "⏰ Expired" : countdown.label}
            </span>
          )}
      </div>
    </Card>
  );
}

export function EscrowList() {
  const { address, isConnected } = useAccount();
  const { escrowIds, isLoading, refetch: refetchEscrows } = useUserEscrows();

  // Refetch escrows periodically to catch new ones
  useEffect(() => {
    if (isConnected) {
      const interval = setInterval(() => {
        refetchEscrows();
      }, 10000); // Refetch every 10 seconds
      return () => clearInterval(interval);
    }
  }, [isConnected, refetchEscrows]);

  if (!isConnected) {
    return (
      <Card className="p-6 text-center">
        <p className="text-muted-foreground">
          Please connect your wallet to view your payments
        </p>
      </Card>
    );
  }

  if (isLoading) {
    return (
      <Card className="p-6 text-center">
        <p className="text-muted-foreground">Loading payments...</p>
      </Card>
    );
  }

  if (escrowIds.length === 0) {
    return (
      <Card className="p-6 text-center">
        <p className="text-muted-foreground">
          No payments found. Create your first payment above!
        </p>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold">Your Payments ({escrowIds.length})</h2>
      <div className="grid gap-4">
        {escrowIds.map((id) => (
          <EscrowCard
            key={id.toString()}
            escrowId={id}
            onUpdate={refetchEscrows}
          />
        ))}
      </div>
    </div>
  );
}
