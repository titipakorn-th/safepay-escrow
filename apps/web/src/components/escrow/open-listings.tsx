"use client";

import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  useUserEscrows,
  useEscrowDetails,
  useBuyerAcceptTransaction,
  useSendPayment,
  useClaimPayment,
  useConfirmDelivery,
  useDenyDelivery,
  useRequestCancellation,
  type Escrow,
} from "@/lib/contracts/escrow-hooks";
import {
  EscrowStatusLabels,
  EscrowStatus,
} from "@/lib/contracts/escrow-config";
import { formatEther } from "viem";
import { useAccount } from "wagmi";
import { isUserRejection, getErrorMessage } from "@/lib/utils/errors";
import { Copy, CheckCircle2 } from "lucide-react";

function ListingCard({
  escrowId,
  onUpdate,
  ownerOnly = false,
}: {
  escrowId: bigint;
  onUpdate?: () => void;
  ownerOnly?: boolean;
}) {
  const { address } = useAccount();
  const { escrow, isLoading, refetch } = useEscrowDetails(escrowId);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Auto-refresh escrow details every 5 seconds for real-time updates
  useEffect(() => {
    const interval = setInterval(() => {
      refetch();
    }, 5000);
    return () => clearInterval(interval);
  }, [refetch]);

  const { buyerAcceptTransaction, isPending, isSuccess, error } =
    useBuyerAcceptTransaction();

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

  useEffect(() => {
    if (
      isSuccess ||
      sendSuccess ||
      claimSuccess ||
      confirmSuccess ||
      denySuccess ||
      cancelSuccess
    ) {
      setTimeout(() => {
        refetch();
        onUpdate?.();
      }, 1000);
    }
  }, [
    isSuccess,
    sendSuccess,
    claimSuccess,
    confirmSuccess,
    denySuccess,
    cancelSuccess,
    refetch,
    onUpdate,
  ]);

  useEffect(() => {
    const allErrors =
      error ||
      sendError ||
      claimError ||
      confirmError ||
      denyError ||
      cancelError;
    if (allErrors) {
      if (isUserRejection(allErrors)) {
        setErrorMessage(null);
      } else {
        setErrorMessage(getErrorMessage(allErrors));
        setTimeout(() => setErrorMessage(null), 5000);
      }
    }
  }, [error, sendError, claimError, confirmError, denyError, cancelError]);

  if (isLoading || !escrow) {
    return (
      <Card className="p-5">
        <div className="animate-pulse space-y-3">
          <div className="h-5 bg-slate-200 rounded-xl w-3/4"></div>
          <div className="h-4 bg-slate-100 rounded-xl w-1/2"></div>
          <div className="h-8 bg-slate-100 rounded-xl"></div>
        </div>
      </Card>
    );
  }

  // Determine if this is a seller-created listing (buyer was initially zero)
  // We check by seeing if the user is the seller (for accepted) or creator (for open)
  const isCreator = address?.toLowerCase() === escrow.creator.toLowerCase();
  const isSeller = address?.toLowerCase() === escrow.seller.toLowerCase();
  const isBuyer = address?.toLowerCase() === escrow.buyer.toLowerCase();

  // Only show seller-initiated transactions (where creator === seller or seller was set later)
  // Skip if creator is the buyer (buyer-initiated transaction)
  const isBuyerInitiated =
    escrow.buyer.toLowerCase() === escrow.creator.toLowerCase();
  if (isBuyerInitiated) {
    return null;
  }

  // Filter: Only show this listing if ownerOnly matches creator
  if (ownerOnly && !isCreator) {
    return null;
  }

  const isAccepted =
    escrow.buyer !== "0x0000000000000000000000000000000000000000";
  const statusLabel =
    EscrowStatusLabels[escrow.status as keyof typeof EscrowStatusLabels];

  // Determine status for display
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
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const getStatusBadge = () => {
    if (!isAccepted) {
      return (
        <span className="px-3 py-1 rounded-full text-sm font-medium bg-blue-100 text-blue-800">
          Available
        </span>
      );
    }
    return (
      <span
        className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(
          escrow.status,
        )}`}
      >
        {statusLabel}
      </span>
    );
  };

  const copyShareableUrl = () => {
    const url = `${window.location.origin}/listing/${escrowId}`;
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Card className="p-6 space-y-4">
      <div className="flex justify-between items-start">
        <div>
          <h3 className="text-xl font-bold">{escrow.itemName}</h3>
          <p className="text-sm text-muted-foreground">
            Listed by {escrow.seller.slice(0, 6)}...{escrow.seller.slice(-4)}
          </p>
        </div>
        {getStatusBadge()}
      </div>

      <div className="grid grid-cols-2 gap-4 text-sm">
        <div>
          <p className="text-muted-foreground">Price</p>
          <p className="font-semibold">{formatEther(escrow.price)} CELO</p>
        </div>
        <div>
          <p className="text-muted-foreground">Buyer Fee</p>
          <p className="font-semibold">{formatEther(escrow.fee)} CELO</p>
        </div>
        <div className="col-span-2">
          <p className="text-muted-foreground">Total (Price + Fee)</p>
          <p className="font-bold text-lg">
            {formatEther(escrow.price + escrow.fee)} CELO
          </p>
        </div>
      </div>

      {escrow.buyerCancellationRequested && (
        <div className="sp-info-box amber">
          <span>⏳</span>
          <p>
            Buyer has <strong>requested cancellation</strong>.
          </p>
        </div>
      )}

      {escrow.sellerCancellationRequested && (
        <div className="sp-info-box amber">
          <span>⏳</span>
          <p>
            Seller has <strong>requested cancellation</strong>.
          </p>
        </div>
      )}

      {errorMessage && (
        <div className="sp-info-box red">
          <span>⚠️</span>
          <p>{errorMessage}</p>
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex flex-wrap gap-2">
        {/* Buyer Actions */}
        {isBuyer && escrow.status === EscrowStatus.CREATED && (
          <Button
            onClick={() => sendPayment(escrowId, escrow.price + escrow.fee)}
            disabled={isSending}
            size="sm"
          >
            {isSending ? "Sending…" : "💸 Send Payment"}
          </Button>
        )}

        {isBuyer && escrow.status === EscrowStatus.CLAIMED && (
          <>
            <Button
              onClick={() => confirmDelivery(escrowId)}
              disabled={isConfirming}
              variant="success"
              size="sm"
            >
              {isConfirming ? "Confirming…" : "✅ Confirm Receipt"}
            </Button>
            <Button
              onClick={() => denyDelivery(escrowId)}
              disabled={isDenying}
              variant="warning"
              size="sm"
            >
              {isDenying ? "Denying…" : "⚠️ Dispute Delivery"}
            </Button>
          </>
        )}

        {/* Seller Actions */}
        {isSeller && escrow.status === EscrowStatus.PAID && (
          <Button
            onClick={() => claimPayment(escrowId)}
            disabled={isClaiming}
            variant="success"
            size="sm"
          >
            {isClaiming ? "Claiming…" : "📦 Mark as Delivered"}
          </Button>
        )}

        {/* Cancellation Requests */}
        {(isBuyer || isSeller) && escrow.status <= EscrowStatus.CLAIMED && (
          <Button
            onClick={() => requestCancellation(escrowId)}
            disabled={isCancelling}
            variant="outline"
            size="sm"
          >
            {isCancelling
              ? "Processing…"
              : isBuyer && escrow.status === EscrowStatus.CREATED
              ? "Cancel Payment"
              : "Request Cancellation"}
          </Button>
        )}
      </div>

      {isCreator && !isAccepted && (
        <div className="sp-info-box border border-blue-200">
          <span>🔗</span>
          <div className="flex-1 space-y-2">
            <p className="text-xs font-semibold text-blue-900 mb-1">
              Share with buyers:
            </p>
            <div className="flex gap-2">
              <input
                type="text"
                readOnly
                value={`${window.location.origin}/listing/${escrowId}`}
                className="flex-1 px-2 py-1 text-xs border rounded-lg bg-white font-mono"
              />
              <Button
                type="button"
                onClick={copyShareableUrl}
                variant="outline"
                size="sm"
                className="flex items-center gap-1 text-xs flex-shrink-0"
              >
                {copied ? (
                  <>
                    <CheckCircle2 className="h-3 w-3" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" />
                    Copy
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      )}

      {!isAccepted && !isSeller && !isBuyer && (
        <Button
          onClick={() => buyerAcceptTransaction(escrowId)}
          disabled={isPending}
          className="w-full"
        >
          {isPending ? "Accepting…" : "Accept & Buy"}
        </Button>
      )}
      {isSeller && !isAccepted && (
        <p className="text-center text-xs text-muted-foreground py-1">
          🏪 Your listing · waiting for buyer
        </p>
      )}
    </Card>
  );
}

export function OpenListings({ ownerOnly = false }: { ownerOnly?: boolean }) {
  const { isConnected, address } = useAccount();
  const { escrowIds: allEscrowIds, isLoading, refetch } = useUserEscrows();
  const [filteredIds, setFilteredIds] = useState<bigint[]>([]);

  // Filter escrows to only show seller-created listings
  useEffect(() => {
    if (!allEscrowIds || allEscrowIds.length === 0) {
      setFilteredIds([]);
      return;
    }

    // We need to fetch each escrow to check if user is the creator and seller is not zero address initially
    const checkEscrows = async () => {
      const filtered: bigint[] = [];
      for (const id of allEscrowIds) {
        // Will be filtered in the card component itself
        filtered.push(id);
      }
      setFilteredIds(filtered);
    };
    checkEscrows();
  }, [allEscrowIds, address]);

  const escrowIds = filteredIds;

  useEffect(() => {
    if (isConnected) {
      const interval = setInterval(() => {
        refetch();
      }, 10000);
      return () => clearInterval(interval);
    }
  }, [isConnected, refetch]);

  if (!isConnected) {
    return (
      <Card className="p-6 text-center">
        <p className="text-muted-foreground">
          Please connect your wallet to view {ownerOnly ? "your" : ""} listings
        </p>
      </Card>
    );
  }

  if (isLoading) {
    return (
      <Card className="p-6 text-center">
        <p className="text-muted-foreground">Loading listings...</p>
      </Card>
    );
  }

  if (escrowIds.length === 0) {
    return (
      <Card className="p-6 text-center">
        <p className="text-muted-foreground">
          {ownerOnly
            ? "You haven't created any listings yet. Create one to get started!"
            : "No listings available. Be the first to create one!"}
        </p>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold">
        {ownerOnly ? "My Listings" : "Available Listings"}
      </h2>
      <div className="grid gap-4">
        {escrowIds.map((id) => (
          <ListingCard
            key={id.toString()}
            escrowId={id}
            onUpdate={refetch}
            ownerOnly={ownerOnly}
          />
        ))}
      </div>
    </div>
  );
}
