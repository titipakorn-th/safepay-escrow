"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  useCreateEscrow,
  useFeePercentage,
  useUserEscrows,
} from "@/lib/contracts/escrow-hooks";
import { formatEther, parseEther } from "viem";
import { useAccount } from "wagmi";
import { isUserRejection, getErrorMessage } from "@/lib/utils/errors";

export function CreateEscrowForm() {
  const { address, isConnected } = useAccount();
  const [sellerAddress, setSellerAddress] = useState("");
  const [price, setPrice] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const { createEscrow, isPending, isConfirming, isSuccess, error } =
    useCreateEscrow();
  const { feePercentage } = useFeePercentage();
  const { refetch: refetchEscrows } = useUserEscrows();

  // Handle errors
  useEffect(() => {
    if (error) {
      if (isUserRejection(error)) {
        setErrorMessage(null); // Don't show anything for user cancellations
      } else {
        setErrorMessage(getErrorMessage(error));
      }
    } else {
      setErrorMessage(null);
    }
  }, [error]);

  // Clear error and reset form on success, and refetch escrows list
  useEffect(() => {
    if (isSuccess) {
      setErrorMessage(null);
      setSellerAddress("");
      setPrice("");
      // Refetch escrows list after a small delay
      setTimeout(() => {
        refetchEscrows();
      }, 1000);
    }
  }, [isSuccess, refetchEscrows]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sellerAddress || !price) return;
    createEscrow(sellerAddress, price);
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

  const calculateTotal = () => {
    if (!price) return "0";
    try {
      const feeAmount = calculateFee();
      return (parseFloat(price) + parseFloat(feeAmount)).toFixed(4);
    } catch {
      return "0";
    }
  };

  if (!isConnected) {
    return (
      <Card className="p-6">
        <p className="text-center text-muted-foreground">
          Please connect your wallet to create a payment
        </p>
      </Card>
    );
  }

  return (
    <Card className="p-6">
      <h2 className="text-2xl font-bold mb-6">Create New Payment</h2>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="seller" className="block text-sm font-medium mb-2">
            Seller Address
          </label>
          <input
            id="seller"
            type="text"
            value={sellerAddress}
            onChange={(e) => setSellerAddress(e.target.value)}
            placeholder="0x..."
            className="w-full px-3 py-2 border rounded-md"
            required
          />
        </div>

        <div>
          <label htmlFor="price" className="block text-sm font-medium mb-2">
            Price (CELO)
          </label>
          <input
            id="price"
            type="number"
            step="0.001"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="0.0"
            className="w-full px-3 py-2 border rounded-md"
            required
          />
        </div>

        {price && feePercentage && (
          <div className="bg-muted p-4 rounded-md space-y-1">
            <div className="flex justify-between text-sm">
              <span>Price:</span>
              <span>{price} CELO</span>
            </div>
            <div className="flex justify-between text-sm">
              <span>Service Fee ({Number(feePercentage) / 100}%):</span>
              <span>{calculateFee()} CELO</span>
            </div>
            <div className="flex justify-between font-bold pt-2 border-t">
              <span>Total:</span>
              <span>{calculateTotal()} CELO</span>
            </div>
          </div>
        )}

        {isSuccess && (
          <div className="bg-green-50 text-green-800 px-4 py-3 rounded-md">
            ✓ Payment created successfully!
          </div>
        )}

        {errorMessage && (
          <div className="bg-red-50 text-red-800 px-4 py-3 rounded-md">
            {errorMessage}
          </div>
        )}

        <Button
          type="submit"
          className="w-full"
          disabled={isPending || isConfirming || !sellerAddress || !price}
        >
          {isPending || isConfirming ? "Creating..." : "Create Payment"}
        </Button>
      </form>
    </Card>
  );
}
