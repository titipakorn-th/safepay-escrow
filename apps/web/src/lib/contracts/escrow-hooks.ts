"use client";

import {
  useAccount,
  useReadContract,
  useWriteContract,
  useWaitForTransactionReceipt,
} from "wagmi";
import { ESCROW_CONTRACT_ADDRESS, ESCROW_ABI } from "./escrow-config";
import { parseEther, formatEther } from "viem";

export type Escrow = {
  buyer: string;
  seller: string;
  price: bigint;
  paidAmount: bigint;
  fee: bigint;
  status: number;
  createdAt: bigint;
  updatedAt: bigint;
  buyerCancellationRequested: boolean;
  sellerCancellationRequested: boolean;
  itemName: string;
  creator: string;
  slaDeadline: bigint;
  returnTrackingId: string;
};

// Hook to get user's escrows
export function useUserEscrows() {
  const { address } = useAccount();

  const {
    data: escrowIds,
    isLoading,
    refetch,
  } = useReadContract({
    address: ESCROW_CONTRACT_ADDRESS,
    abi: ESCROW_ABI,
    functionName: "getUserEscrows",
    args: address ? [address] : undefined,
  });

  return {
    escrowIds: (escrowIds as bigint[]) || [],
    isLoading,
    refetch,
  };
}

// Hook to get escrow details
export function useEscrowDetails(escrowId: bigint | undefined) {
  const { data, isLoading, refetch } = useReadContract({
    address: ESCROW_CONTRACT_ADDRESS,
    abi: ESCROW_ABI,
    functionName: "getEscrow",
    args: escrowId !== undefined ? [escrowId] : undefined,
  });

  return {
    escrow: data as Escrow | undefined,
    isLoading,
    refetch,
  };
}

// Hook to get service stats
export function useServiceStats() {
  const { data, isLoading, refetch } = useReadContract({
    address: ESCROW_CONTRACT_ADDRESS,
    abi: ESCROW_ABI,
    functionName: "getServiceStats",
  });

  return {
    stats: data
      ? {
          totalEscrows: data[0] as bigint,
          totalVolume: data[1] as bigint,
          feesCollected: data[2] as bigint,
          feePercentage: data[3] as bigint,
        }
      : undefined,
    isLoading,
    refetch,
  };
}

// Hook to get fee percentage
export function useFeePercentage() {
  const { data, isLoading } = useReadContract({
    address: ESCROW_CONTRACT_ADDRESS,
    abi: ESCROW_ABI,
    functionName: "feePercentage",
  });

  return {
    feePercentage: data as bigint | undefined,
    isLoading,
  };
}

// Hook to create escrow
export function useCreateEscrow() {
  const { writeContract, data: hash, isPending, error } = useWriteContract();

  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({
    hash,
  });

  const createEscrow = (seller: string, priceInEther: string) => {
    writeContract({
      address: ESCROW_CONTRACT_ADDRESS,
      abi: ESCROW_ABI,
      functionName: "createEscrow",
      args: [seller as `0x${string}`, parseEther(priceInEther)],
    });
  };

  return {
    createEscrow,
    isPending,
    isConfirming,
    isSuccess,
    error,
    hash,
  };
}

// Hook to send payment
export function useSendPayment() {
  const { writeContract, data: hash, isPending, error } = useWriteContract();

  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({
    hash,
  });

  const sendPayment = (escrowId: bigint, totalAmount: bigint) => {
    writeContract({
      address: ESCROW_CONTRACT_ADDRESS,
      abi: ESCROW_ABI,
      functionName: "buyerSendPayment",
      args: [escrowId],
      value: totalAmount,
    });
  };

  return {
    sendPayment,
    isPending,
    isConfirming,
    isSuccess,
    error,
    hash,
  };
}

// Hook to claim payment (seller)
export function useClaimPayment() {
  const { writeContract, data: hash, isPending, error } = useWriteContract();

  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({
    hash,
  });

  const claimPayment = (escrowId: bigint) => {
    writeContract({
      address: ESCROW_CONTRACT_ADDRESS,
      abi: ESCROW_ABI,
      functionName: "sellerClaimPayment",
      args: [escrowId],
    });
  };

  return {
    claimPayment,
    isPending,
    isConfirming,
    isSuccess,
    error,
    hash,
  };
}

// Hook to confirm delivery (buyer)
export function useConfirmDelivery() {
  const { writeContract, data: hash, isPending, error } = useWriteContract();

  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({
    hash,
  });

  const confirmDelivery = (escrowId: bigint) => {
    writeContract({
      address: ESCROW_CONTRACT_ADDRESS,
      abi: ESCROW_ABI,
      functionName: "buyerConfirmDeliver",
      args: [escrowId],
    });
  };

  return {
    confirmDelivery,
    isPending,
    isConfirming,
    isSuccess,
    error,
    hash,
  };
}

// Hook to deny delivery (buyer)
export function useDenyDelivery() {
  const { writeContract, data: hash, isPending, error } = useWriteContract();

  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({
    hash,
  });

  const denyDelivery = (escrowId: bigint) => {
    writeContract({
      address: ESCROW_CONTRACT_ADDRESS,
      abi: ESCROW_ABI,
      functionName: "buyerDenyDeliver",
      args: [escrowId],
    });
  };

  return {
    denyDelivery,
    isPending,
    isConfirming,
    isSuccess,
    error,
    hash,
  };
}

// Hook to request cancellation
export function useRequestCancellation() {
  const { writeContract, data: hash, isPending, error } = useWriteContract();

  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({
    hash,
  });

  const requestCancellation = (escrowId: bigint) => {
    writeContract({
      address: ESCROW_CONTRACT_ADDRESS,
      abi: ESCROW_ABI,
      functionName: "requestCancellation",
      args: [escrowId],
    });
  };

  return {
    requestCancellation,
    isPending,
    isConfirming,
    isSuccess,
    error,
    hash,
  };
}

// Hook to request mediation
export function useRequestMediation() {
  const { writeContract, data: hash, isPending, error } = useWriteContract();

  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({
    hash,
  });

  const requestMediation = (escrowId: bigint) => {
    writeContract({
      address: ESCROW_CONTRACT_ADDRESS,
      abi: ESCROW_ABI,
      functionName: "requestMediation",
      args: [escrowId],
    });
  };

  return {
    requestMediation,
    isPending,
    isConfirming,
    isSuccess,
    error,
    hash,
  };
}

// Hook for seller to create transaction (open listing)
export function useSellerCreateTransaction() {
  const { writeContract, data: hash, isPending, error } = useWriteContract();

  const {
    isLoading: isConfirming,
    isSuccess,
    data: receipt,
  } = useWaitForTransactionReceipt({
    hash,
  });

  const sellerCreateTransaction = (itemName: string, priceInEther: string) => {
    writeContract({
      address: ESCROW_CONTRACT_ADDRESS,
      abi: ESCROW_ABI,
      functionName: "sellerCreateTransaction" as any,
      args: [itemName, parseEther(priceInEther)] as any,
    } as any);
  };

  return {
    sellerCreateTransaction,
    isPending,
    isConfirming,
    isSuccess,
    error,
    hash,
    receipt,
  };
}

// Hook for buyer to create transaction request
export function useBuyerCreateTransaction() {
  const { writeContract, data: hash, isPending, error } = useWriteContract();

  const {
    isLoading: isConfirming,
    isSuccess,
    data: receipt,
  } = useWaitForTransactionReceipt({
    hash,
  });

  const buyerCreateTransaction = (itemName: string, priceInEther: string) => {
    writeContract({
      address: ESCROW_CONTRACT_ADDRESS,
      abi: ESCROW_ABI,
      functionName: "buyerCreateTransaction" as any,
      args: [itemName, parseEther(priceInEther)] as any,
    } as any);
  };

  return {
    buyerCreateTransaction,
    isPending,
    isConfirming,
    isSuccess,
    error,
    hash,
    receipt,
  };
}

// Hook for buyer to accept seller's transaction
export function useBuyerAcceptTransaction() {
  const { writeContract, data: hash, isPending, error } = useWriteContract();

  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({
    hash,
  });

  const buyerAcceptTransaction = (escrowId: bigint) => {
    writeContract({
      address: ESCROW_CONTRACT_ADDRESS,
      abi: ESCROW_ABI,
      functionName: "buyerAcceptTransaction" as any,
      args: [escrowId] as any,
    } as any);
  };

  return {
    buyerAcceptTransaction,
    isPending,
    isConfirming,
    isSuccess,
    error,
    hash,
  };
}

// Hook for seller to accept buyer's request
export function useSellerAcceptTransaction() {
  const { writeContract, data: hash, isPending, error } = useWriteContract();

  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({
    hash,
  });

  const sellerAcceptTransaction = (escrowId: bigint) => {
    writeContract({
      address: ESCROW_CONTRACT_ADDRESS,
      abi: ESCROW_ABI,
      functionName: "sellerAcceptTransaction" as any,
      args: [escrowId] as any,
    } as any);
  };

  return {
    sellerAcceptTransaction,
    isPending,
    isConfirming,
    isSuccess,
    error,
    hash,
  };
}

// Hook to get open seller transactions (listings)
export function useOpenSellerTransactions() {
  const { data, isLoading, refetch } = useReadContract({
    address: ESCROW_CONTRACT_ADDRESS,
    abi: ESCROW_ABI,
    functionName: "getOpenSellerTransactions" as any,
  } as any);

  return {
    escrowIds: (data as unknown as bigint[]) || [],
    isLoading,
    refetch,
  };
}

// Hook to get open buyer requests
export function useOpenBuyerTransactions() {
  const { data, isLoading, refetch } = useReadContract({
    address: ESCROW_CONTRACT_ADDRESS,
    abi: ESCROW_ABI,
    functionName: "getOpenBuyerTransactions" as any,
  } as any);

  return {
    escrowIds: (data as unknown as bigint[]) || [],
    isLoading,
    refetch,
  };
}

// Hook to get agent address
export function useAgentAddress() {
  const { data, isLoading } = useReadContract({
    address: ESCROW_CONTRACT_ADDRESS,
    abi: ESCROW_ABI,
    functionName: "agent" as any,
  } as any);

  return {
    agentAddress: (data as string) || "",
    isLoading,
  };
}

// Hook to get disputed transactions (mediation + disputed status)
export function useDisputedTransactions() {
  const { address } = useAccount();

  const {
    data: mediationData,
    isLoading: loadingMediation,
    refetch: refetchMediation,
  } = useReadContract({
    address: ESCROW_CONTRACT_ADDRESS,
    abi: ESCROW_ABI,
    functionName: "getEscrowsByStatus" as any,
    args: address ? [address, 3] : undefined, // Status 3 = MEDIATION
  } as any);

  const {
    data: disputedData,
    isLoading: loadingDisputed,
    refetch: refetchDisputed,
  } = useReadContract({
    address: ESCROW_CONTRACT_ADDRESS,
    abi: ESCROW_ABI,
    functionName: "getEscrowsByStatus" as any,
    args: address ? [address, 4] : undefined, // Status 4 = DISPUTED
  } as any);

  const mediationIds = (mediationData as unknown as bigint[]) || [];
  const disputedIds = (disputedData as unknown as bigint[]) || [];
  const allDisputedIds = [...mediationIds, ...disputedIds];

  return {
    escrowIds: allDisputedIds,
    isLoading: loadingMediation || loadingDisputed,
    refetch: () => {
      refetchMediation();
      refetchDisputed();
    },
  };
}

// Hook for agent to cancel/refund a transaction
export function useAgentCancelTransaction() {
  const { writeContract, data: hash, isPending, error } = useWriteContract();

  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({
    hash,
  });

  const agentCancelTransaction = (escrowId: bigint) => {
    writeContract({
      address: ESCROW_CONTRACT_ADDRESS,
      abi: ESCROW_ABI,
      functionName: "agentCancelTransaction" as any,
      args: [escrowId] as any,
    } as any);
  };

  return {
    agentCancelTransaction,
    isPending,
    isConfirming,
    isSuccess,
    error,
    hash,
  };
}

// Hook for agent to confirm/complete a transaction
export function useAgentConfirmTransaction() {
  const { writeContract, data: hash, isPending, error } = useWriteContract();

  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({
    hash,
  });

  const agentConfirmTransaction = (escrowId: bigint) => {
    writeContract({
      address: ESCROW_CONTRACT_ADDRESS,
      abi: ESCROW_ABI,
      functionName: "agentConfirmTransaction" as any,
      args: [escrowId] as any,
    } as any);
  };

  return {
    agentConfirmTransaction,
    isPending,
    isConfirming,
    isSuccess,
    error,
    hash,
  };
}

// Hook for buyer to submit return tracking (status 4 → 7)
export function useSubmitReturnTracking() {
  const { writeContract, data: hash, isPending, error } = useWriteContract();

  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({
    hash,
  });

  const submitReturnTracking = (escrowId: bigint, trackingId: string) => {
    writeContract({
      address: ESCROW_CONTRACT_ADDRESS,
      abi: ESCROW_ABI,
      functionName: "buyerSubmitReturnTracking" as any,
      args: [escrowId, trackingId] as any,
    } as any);
  };

  return {
    submitReturnTracking,
    isPending,
    isConfirming,
    isSuccess,
    error,
    hash,
  };
}

// Hook for seller to accept a return (status 7 → 5, refunds buyer)
export function useSellerAcceptReturn() {
  const { writeContract, data: hash, isPending, error } = useWriteContract();

  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({
    hash,
  });

  const sellerAcceptReturn = (escrowId: bigint) => {
    writeContract({
      address: ESCROW_CONTRACT_ADDRESS,
      abi: ESCROW_ABI,
      functionName: "sellerAcceptReturn" as any,
      args: [escrowId] as any,
    } as any);
  };

  return {
    sellerAcceptReturn,
    isPending,
    isConfirming,
    isSuccess,
    error,
    hash,
  };
}

// Hook for seller to counter-dispute (status 7 → 8)
export function useSellerCounterDispute() {
  const { writeContract, data: hash, isPending, error } = useWriteContract();

  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({
    hash,
  });

  const sellerCounterDispute = (escrowId: bigint) => {
    writeContract({
      address: ESCROW_CONTRACT_ADDRESS,
      abi: ESCROW_ABI,
      functionName: "sellerCounterDispute" as any,
      args: [escrowId] as any,
    } as any);
  };

  return {
    sellerCounterDispute,
    isPending,
    isConfirming,
    isSuccess,
    error,
    hash,
  };
}

// Hook to trigger delivery timeout (status 2 → 5, pays seller)
export function useTriggerDeliveryTimeout() {
  const { writeContract, data: hash, isPending, error } = useWriteContract();

  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({
    hash,
  });

  const triggerDeliveryTimeout = (escrowId: bigint) => {
    writeContract({
      address: ESCROW_CONTRACT_ADDRESS,
      abi: ESCROW_ABI,
      functionName: "triggerDeliveryTimeout" as any,
      args: [escrowId] as any,
    } as any);
  };

  return {
    triggerDeliveryTimeout,
    isPending,
    isConfirming,
    isSuccess,
    error,
    hash,
  };
}

// Hook to trigger return timeout (status 7 → 6, refunds buyer on seller silence)
export function useTriggerReturnTimeout() {
  const { writeContract, data: hash, isPending, error } = useWriteContract();

  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({
    hash,
  });

  const triggerReturnTimeout = (escrowId: bigint) => {
    writeContract({
      address: ESCROW_CONTRACT_ADDRESS,
      abi: ESCROW_ABI,
      functionName: "triggerReturnTimeout" as any,
      args: [escrowId] as any,
    } as any);
  };

  return {
    triggerReturnTimeout,
    isPending,
    isConfirming,
    isSuccess,
    error,
    hash,
  };
}

// Hook to trigger peer-mediation timeout (status 8 → 6, refunds buyer)
export function useTriggerPeerMediationTimeout() {
  const { writeContract, data: hash, isPending, error } = useWriteContract();

  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({
    hash,
  });

  const triggerPeerMediationTimeout = (escrowId: bigint) => {
    writeContract({
      address: ESCROW_CONTRACT_ADDRESS,
      abi: ESCROW_ABI,
      functionName: "triggerPeerMediationTimeout" as any,
      args: [escrowId] as any,
    } as any);
  };

  return {
    triggerPeerMediationTimeout,
    isPending,
    isConfirming,
    isSuccess,
    error,
    hash,
  };
}

// Hook to read the SLA deadline for an escrow
export function useDeadline(escrowId: bigint | undefined) {
  const { data, isLoading, refetch } = useReadContract({
    address: ESCROW_CONTRACT_ADDRESS,
    abi: ESCROW_ABI,
    functionName: "getDeadline" as any,
    args: escrowId !== undefined ? [escrowId] : undefined,
  } as any);

  const raw = data as unknown as [bigint, boolean] | undefined;

  return {
    deadline: raw ? raw[0] : 0n,
    isExpired: raw ? raw[1] : false,
    isLoading,
    refetch,
  };
}
