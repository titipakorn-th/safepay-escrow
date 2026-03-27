"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  useBuyerCreateTransaction,
  useFeePercentage,
} from "@/lib/contracts/escrow-hooks";
import { formatEther, parseEther, decodeEventLog } from "viem";
import { useAccount } from "wagmi";
import { isUserRejection, getErrorMessage } from "@/lib/utils/errors";
import { Copy, CheckCircle2 } from "lucide-react";
import { ESCROW_ABI } from "@/lib/contracts/escrow-config";

export function BuyerCreateForm({ onSuccess }: { onSuccess?: () => void }) {
  const { address, isConnected } = useAccount();
  const [itemName, setItemName] = useState("");
  const [price, setPrice] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [createdEscrowId, setCreatedEscrowId] = useState<bigint | null>(null);
  const [copied, setCopied] = useState(false);
  const {
    buyerCreateTransaction,
    isPending,
    isConfirming,
    isSuccess,
    error,
    hash,
    receipt,
  } = useBuyerCreateTransaction();
  const { feePercentage } = useFeePercentage();

  useEffect(() => {
    if (error) {
      if (isUserRejection(error)) {
        setErrorMessage(null);
      } else {
        setErrorMessage(getErrorMessage(error));
      }
    } else {
      setErrorMessage(null);
    }
  }, [error]);

  useEffect(() => {
    if (isSuccess && receipt) {
      setErrorMessage(null);
      // Parse the transaction logs to extract the escrow ID from EscrowCreated event
      try {
        const logs = receipt.logs;
        for (const log of logs) {
          try {
            const decoded = decodeEventLog({
              abi: ESCROW_ABI,
              data: log.data,
              topics: log.topics,
            });

            if (decoded.eventName === "EscrowCreated") {
              const escrowId = decoded.args.escrowId as bigint;
              setCreatedEscrowId(escrowId);
              break;
            }
          } catch (e) {
            // Skip logs that don't match our ABI
            continue;
          }
        }
      } catch (error) {
        console.error("Error parsing transaction logs:", error);
      }
    }
  }, [isSuccess, receipt, onSuccess]);

  const copyShareableUrl = () => {
    if (!createdEscrowId) return;
    const url = `${window.location.origin}/request/${createdEscrowId}`;
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemName || !price) return;
    buyerCreateTransaction(itemName, price);
  };

  const calculateFee = () => {
    if (!price || !feePercentage) return "0";
    try {
      const priceWei = parseEther(price);
      const feeWei = (priceWei * feePercentage) / BigInt(10000);
      return formatEther(feeWei);
    } catch {
      return "0";
    }
  };

  if (!isConnected) {
    return (
      <Card className="p-6">
        <p className="text-center text-muted-foreground">
          Please connect your wallet to create a request
        </p>
      </Card>
    );
  }

  return (
    <Card className="p-6">
      <h2 className="text-2xl font-bold mb-6">Create Buyer Request</h2>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="itemName" className="block text-sm font-medium mb-2">
            Service/Item Needed
          </label>
          <input
            id="itemName"
            type="text"
            value={itemName}
            onChange={(e) => setItemName(e.target.value)}
            placeholder="e.g., Logo Design, Website Development"
            className="w-full px-3 py-2 border rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-300"
            required
          />
        </div>

        <div>
          <label htmlFor="price" className="block text-sm font-medium mb-2">
            Budget (CELO)
          </label>
          <input
            id="price"
            type="number"
            step="0.001"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="0.0"
            className="w-full px-3 py-2 border rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-300"
            required
          />
        </div>

        {price && feePercentage && (
          <div className="sp-receipt">
            <div className="sp-receipt-row">
              <span>Budget</span>
              <span>{price} CELO</span>
            </div>
            <div className="sp-receipt-row">
              <span>Service fee ({Number(feePercentage) / 100}%)</span>
              <span>{calculateFee()} CELO</span>
            </div>
            <div className="sp-receipt-row" style={{ fontWeight: 700 }}>
              <span>Total Payment</span>
              <span>
                {(parseFloat(price) + parseFloat(calculateFee())).toFixed(4)}{" "}
                CELO
              </span>
            </div>
          </div>
        )}

        {isSuccess && (
          <div className="space-y-3">
            <div className="sp-info-box green">
              <span>✅</span>
              <p>
                <strong>Request created successfully!</strong>
              </p>
            </div>
            {createdEscrowId && (
              <div className="sp-info-box">
                <span>🔗</span>
                <div className="flex-1 space-y-2">
                  <p className="text-xs font-semibold text-blue-900">
                    Share this request with sellers:
                  </p>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      readOnly
                      value={`${window.location.origin}/request/${createdEscrowId}`}
                      className="flex-1 px-3 py-2 text-sm border rounded-xl bg-white font-mono"
                    />
                    <Button
                      type="button"
                      onClick={copyShareableUrl}
                      variant="outline"
                      size="sm"
                      className="flex items-center gap-2 flex-shrink-0"
                    >
                      {copied ? (
                        <>
                          <CheckCircle2 className="h-4 w-4" />
                          Copied!
                        </>
                      ) : (
                        <>
                          <Copy className="h-4 w-4" />
                          Copy
                        </>
                      )}
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    View your request in the "My Requests" tab
                  </p>
                </div>
              </div>
            )}
          </div>
        )}

        {errorMessage && (
          <div className="sp-info-box red">
            <span>⚠️</span>
            <p>{errorMessage}</p>
          </div>
        )}

        <Button
          type="submit"
          className="w-full"
          disabled={isPending || isConfirming || !itemName || !price}
        >
          {isPending || isConfirming ? "Creating..." : "Create Request"}
        </Button>
      </form>
    </Card>
  );
}
