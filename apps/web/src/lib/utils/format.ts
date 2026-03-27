import { formatEther, parseEther } from "viem";

/**
 * Format a Wei amount to a readable CELO string
 */
export function formatCelo(wei: bigint, decimals: number = 4): string {
  const ether = formatEther(wei);
  return parseFloat(ether).toFixed(decimals);
}

/**
 * Parse a CELO amount string to Wei
 */
export function parseCelo(amount: string): bigint {
  try {
    return parseEther(amount);
  } catch (error) {
    return BigInt(0);
  }
}

/**
 * Format an address to a shortened version
 */
export function formatAddress(address: string): string {
  if (!address) return "";
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

/**
 * Format a timestamp to a readable date string
 */
export function formatDate(timestamp: bigint): string {
  const date = new Date(Number(timestamp) * 1000);
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/**
 * Calculate the total amount including fee
 */
export function calculateTotalWithFee(
  price: bigint,
  feePercentage: bigint,
): bigint {
  const fee = (price * feePercentage) / BigInt(10000);
  return price + fee;
}

/**
 * Calculate just the fee amount
 */
export function calculateFee(price: bigint, feePercentage: bigint): bigint {
  return (price * feePercentage) / BigInt(10000);
}

/**
 * Validate an Ethereum address
 */
export function isValidAddress(address: string): boolean {
  return /^0x[a-fA-F0-9]{40}$/.test(address);
}

/**
 * Get explorer URL for transaction
 */
export function getExplorerUrl(hash: string, chainId: number): string {
  // Celo Sepolia Testnet
  if (chainId === 44787) {
    return `https://explorer.celo.org/alfajores/tx/${hash}`;
  }
  // Celo Mainnet
  if (chainId === 42220) {
    return `https://explorer.celo.org/mainnet/tx/${hash}`;
  }
  return `https://explorer.celo.org/tx/${hash}`;
}

/**
 * Get explorer URL for address
 */
export function getAddressExplorerUrl(
  address: string,
  chainId: number,
): string {
  // Celo Sepolia Testnet
  if (chainId === 44787) {
    return `https://explorer.celo.org/alfajores/address/${address}`;
  }
  // Celo Mainnet
  if (chainId === 42220) {
    return `https://explorer.celo.org/mainnet/address/${address}`;
  }
  return `https://explorer.celo.org/address/${address}`;
}

/**
 * Format an SLA deadline timestamp into a human-readable countdown.
 * Works client-side; call with Date.now() / 1000 as nowSeconds when needed.
 *
 * @param deadlineTimestamp - Unix timestamp (bigint, seconds) of the SLA deadline
 * @returns label   Human-readable string e.g. "5 days 3 hrs remaining" or "Expired"
 * @returns isExpired  True when the deadline has passed
 */
export function formatCountdown(deadlineTimestamp: bigint): {
  label: string;
  isExpired: boolean;
} {
  if (deadlineTimestamp === 0n) {
    return { label: "No deadline", isExpired: false };
  }

  const nowSec = BigInt(Math.floor(Date.now() / 1000));
  const remaining = deadlineTimestamp - nowSec;

  if (remaining <= 0n) {
    return { label: "Expired", isExpired: true };
  }

  const totalSecs = Number(remaining);
  const days = Math.floor(totalSecs / 86400);
  const hours = Math.floor((totalSecs % 86400) / 3600);
  const minutes = Math.floor((totalSecs % 3600) / 60);

  if (days > 0) {
    return {
      label: `${days}d ${hours}h remaining`,
      isExpired: false,
    };
  }
  if (hours > 0) {
    return {
      label: `${hours}h ${minutes}m remaining`,
      isExpired: false,
    };
  }
  return {
    label: `${minutes}m remaining`,
    isExpired: false,
  };
}
