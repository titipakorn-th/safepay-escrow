"use client";

import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  useAgentAddress,
  useDisputedTransactions,
  useEscrowDetails,
  useAgentCancelTransaction,
  useAgentConfirmTransaction,
} from "@/lib/contracts/escrow-hooks";
import { EscrowStatusLabels } from "@/lib/contracts/escrow-config";
import { formatEther } from "viem";
import { useAccount } from "wagmi";
import { isUserRejection, getErrorMessage } from "@/lib/utils/errors";
import { ShieldAlert, CheckCircle, XCircle } from "lucide-react";

function DisputeCard({
  escrowId,
  onUpdate,
}: {
  escrowId: bigint;
  onUpdate?: () => void;
}) {
  const { escrow, isLoading, refetch } = useEscrowDetails(escrowId);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [actionType, setActionType] = useState<"cancel" | "confirm" | null>(
    null,
  );

  const {
    agentCancelTransaction,
    isPending: isCancelling,
    isSuccess: cancelSuccess,
    error: cancelError,
  } = useAgentCancelTransaction();

  const {
    agentConfirmTransaction,
    isPending: isConfirming,
    isSuccess: confirmSuccess,
    error: confirmError,
  } = useAgentConfirmTransaction();

  useEffect(() => {
    if (cancelSuccess || confirmSuccess) {
      setTimeout(() => {
        refetch();
        onUpdate?.();
        setActionType(null);
      }, 1000);
    }
  }, [cancelSuccess, confirmSuccess, refetch, onUpdate]);

  useEffect(() => {
    const error = cancelError || confirmError;
    if (error) {
      if (isUserRejection(error)) {
        setErrorMessage(null);
      } else {
        setErrorMessage(getErrorMessage(error));
        setTimeout(() => setErrorMessage(null), 5000);
      }
    }
  }, [cancelError, confirmError]);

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

  const isPending = isCancelling || isConfirming;
  const statusLabel =
    EscrowStatusLabels[escrow.status as keyof typeof EscrowStatusLabels];

  return (
    <Card className="p-6 space-y-4 border-orange-200 bg-orange-50/50">
      <div className="flex justify-between items-start">
        <div className="flex items-center gap-3">
          <ShieldAlert className="h-6 w-6 text-orange-600" />
          <div>
            <h3 className="text-xl font-bold">
              {escrow.itemName || `Payment #${escrowId.toString()}`}
            </h3>
            <p className="text-sm text-muted-foreground">
              Escrow ID: {escrowId.toString()}
            </p>
          </div>
        </div>
        <span className="px-3 py-1 rounded-full text-sm font-medium bg-orange-200 text-orange-900">
          {statusLabel}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-4 text-sm bg-white p-4 rounded-lg">
        <div>
          <p className="text-muted-foreground">Buyer</p>
          <p className="font-mono text-xs break-all">{escrow.buyer}</p>
        </div>
        <div>
          <p className="text-muted-foreground">Seller</p>
          <p className="font-mono text-xs break-all">{escrow.seller}</p>
        </div>
        <div>
          <p className="text-muted-foreground">Price</p>
          <p className="font-semibold">{formatEther(escrow.price)} CELO</p>
        </div>
        <div>
          <p className="text-muted-foreground">Paid Amount</p>
          <p className="font-semibold">{formatEther(escrow.paidAmount)} CELO</p>
        </div>
        <div>
          <p className="text-muted-foreground">Fee Collected</p>
          <p className="font-semibold">{formatEther(escrow.fee)} CELO</p>
        </div>
        <div>
          <p className="text-muted-foreground">Status</p>
          <p className="font-semibold">{statusLabel}</p>
        </div>
        <div className="col-span-2">
          <p className="text-muted-foreground text-xs mb-1">
            Cancellation Requests
          </p>
          <div className="flex gap-4 text-xs">
            <span
              className={
                escrow.buyerCancellationRequested
                  ? "text-orange-600 font-medium"
                  : "text-gray-400"
              }
            >
              Buyer: {escrow.buyerCancellationRequested ? "Yes" : "No"}
            </span>
            <span
              className={
                escrow.sellerCancellationRequested
                  ? "text-orange-600 font-medium"
                  : "text-gray-400"
              }
            >
              Seller: {escrow.sellerCancellationRequested ? "Yes" : "No"}
            </span>
          </div>
        </div>
      </div>

      {errorMessage && (
        <div className="bg-red-50 text-red-800 px-3 py-2 rounded text-sm">
          {errorMessage}
        </div>
      )}

      {(cancelSuccess || confirmSuccess) && (
        <div className="bg-green-50 text-green-800 px-3 py-2 rounded text-sm">
          ✅ Dispute resolved successfully
        </div>
      )}

      <div className="flex gap-3">
        <Button
          onClick={() => {
            setActionType("cancel");
            agentCancelTransaction(escrowId);
          }}
          disabled={isPending}
          variant="destructive"
          className="flex-1 flex items-center justify-center gap-2"
        >
          <XCircle className="h-4 w-4" />
          {isCancelling && actionType === "cancel"
            ? "Cancelling..."
            : "Cancel & Refund Buyer"}
        </Button>
        <Button
          onClick={() => {
            setActionType("confirm");
            agentConfirmTransaction(escrowId);
          }}
          disabled={isPending}
          className="flex-1 flex items-center justify-center gap-2"
        >
          <CheckCircle className="h-4 w-4" />
          {isConfirming && actionType === "confirm"
            ? "Confirming..."
            : "Confirm & Pay Seller"}
        </Button>
      </div>

      <div className="text-xs text-muted-foreground bg-white p-3 rounded border border-orange-200">
        <p className="font-medium mb-1">Agent Actions:</p>
        <ul className="space-y-1 ml-4 list-disc">
          <li>
            <strong>Cancel & Refund:</strong> Refunds paid amount to buyer
            (minus fee)
          </li>
          <li>
            <strong>Confirm & Pay:</strong> Releases payment to seller
          </li>
        </ul>
      </div>
    </Card>
  );
}

export function AgentDisputes() {
  const { address, isConnected } = useAccount();
  const { agentAddress, isLoading: loadingAgent } = useAgentAddress();
  const { escrowIds, isLoading, refetch } = useDisputedTransactions();

  const isAgent = address?.toLowerCase() === agentAddress?.toLowerCase();

  useEffect(() => {
    if (isConnected && isAgent) {
      const interval = setInterval(() => {
        refetch();
      }, 10000);
      return () => clearInterval(interval);
    }
  }, [isConnected, isAgent, refetch]);

  if (!isConnected) {
    return (
      <Card className="p-6 text-center">
        <ShieldAlert className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
        <p className="text-muted-foreground">
          Please connect your wallet to access agent functions
        </p>
      </Card>
    );
  }

  if (loadingAgent) {
    return (
      <Card className="p-6 text-center">
        <p className="text-muted-foreground">Verifying agent permissions...</p>
      </Card>
    );
  }

  if (!isAgent) {
    return (
      <Card className="p-6 text-center">
        <ShieldAlert className="h-12 w-12 text-orange-600 mx-auto mb-3" />
        <h3 className="font-bold text-lg mb-2">Access Denied</h3>
        <p className="text-muted-foreground mb-2">
          Only the contract agent can access dispute resolution
        </p>
        <p className="text-xs text-muted-foreground font-mono">
          Agent Address: {agentAddress}
        </p>
        <p className="text-xs text-muted-foreground font-mono">
          Your Address: {address}
        </p>
      </Card>
    );
  }

  if (isLoading) {
    return (
      <Card className="p-6 text-center">
        <p className="text-muted-foreground">Loading disputes...</p>
      </Card>
    );
  }

  if (escrowIds.length === 0) {
    return (
      <Card className="p-6 text-center">
        <CheckCircle className="h-12 w-12 text-green-600 mx-auto mb-3" />
        <h3 className="font-bold text-lg mb-2">No Active Disputes</h3>
        <p className="text-muted-foreground">
          All transactions are running smoothly! 🎉
        </p>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold flex items-center gap-2">
          <ShieldAlert className="h-6 w-6 text-orange-600" />
          Dispute Resolution ({escrowIds.length})
        </h2>
        <span className="px-3 py-1 rounded-full text-sm font-medium bg-green-100 text-green-800">
          You are the Agent
        </span>
      </div>
      <div className="grid gap-4">
        {escrowIds.map((id) => (
          <DisputeCard key={id.toString()} escrowId={id} onUpdate={refetch} />
        ))}
      </div>
    </div>
  );
}
