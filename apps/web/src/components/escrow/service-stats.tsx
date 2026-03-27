"use client";

import { useEffect } from "react";
import { Card } from "@/components/ui/card";
import { useServiceStats } from "@/lib/contracts/escrow-hooks";
import { formatEther } from "viem";

export function ServiceStats() {
  const { stats, isLoading, refetch } = useServiceStats();

  // Refetch stats periodically to stay updated
  useEffect(() => {
    const interval = setInterval(() => {
      refetch();
    }, 15000); // Refetch every 15 seconds
    return () => clearInterval(interval);
  }, [refetch]);

  if (isLoading || !stats) {
    return null;
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
      <Card className="p-6">
        <p className="text-sm text-muted-foreground mb-1">Total Payments</p>
        <p className="text-3xl font-bold">{stats.totalEscrows.toString()}</p>
      </Card>

      <Card className="p-6">
        <p className="text-sm text-muted-foreground mb-1">Total Volume</p>
        <p className="text-3xl font-bold">
          {formatEther(stats.totalVolume)} CELO
        </p>
      </Card>

      <Card className="p-6">
        <p className="text-sm text-muted-foreground mb-1">Fees Collected</p>
        <p className="text-3xl font-bold">
          {formatEther(stats.feesCollected)} CELO
        </p>
      </Card>

      <Card className="p-6">
        <p className="text-sm text-muted-foreground mb-1">Service Fee</p>
        <p className="text-3xl font-bold">
          {(Number(stats.feePercentage) / 100).toFixed(2)}%
        </p>
      </Card>
    </div>
  );
}
