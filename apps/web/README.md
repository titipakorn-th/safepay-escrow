# SafePay Escrow Service - Web App

A modern escrow service built on the Celo blockchain using Next.js, Wagmi, and RainbowKit.

## 🚀 Features

- **Create Escrow**: Buyers can create escrow transactions with sellers
- **Send Payment**: Buyers send payment (price + 2% service fee) to escrow
- **Claim Payment**: Sellers acknowledge payment receipt
- **Confirm Delivery**: Buyers confirm goods/services delivery to release funds
- **Dispute Resolution**: Request mediation for disputed transactions
- **Mutual Cancellation**: Both parties can request cancellation (requires both to agree)
- **Real-time Updates**: Live tracking of all your escrow transactions
- **Service Statistics**: View total escrows, volume, and fees collected

## 🏗️ Architecture

### Smart Contract

- **Contract**: `EscrowService.sol`
- **Address (Celo Sepolia)**: `0x58AdDE7F3dbD89C118fbbA8A7267ac20dd391177`
- **Network**: Celo Sepolia Testnet

### Status Flow

1. **Created (0)** - Escrow created, awaiting payment
2. **Paid (1)** - Buyer sent payment, awaiting seller acknowledgment
3. **Claimed (2)** - Seller claimed payment, delivering goods/services
4. **Mediation (3)** - Dispute under mediation
5. **Disputed (4)** - Delivery denied by buyer
6. **Completed (5)** - Transaction completed successfully
7. **Cancelled (6)** - Transaction cancelled by mutual agreement

## 📁 Project Structure

```
apps/web/src/
├── app/
│   ├── page.tsx              # Main application page
│   ├── layout.tsx            # Root layout with providers
│   └── globals.css           # Global styles
├── components/
│   ├── escrow/
│   │   ├── create-escrow-form.tsx  # Form to create new escrow
│   │   ├── escrow-list.tsx         # List and manage user escrows
│   │   └── service-stats.tsx       # Display service statistics
│   ├── navbar.tsx            # Navigation bar with wallet connection
│   ├── wallet-provider.tsx   # Wagmi and RainbowKit setup
│   └── ui/                   # Reusable UI components
└── lib/
    ├── contracts/
    │   ├── escrow-config.ts  # Contract ABI, address, and constants
    │   └── escrow-hooks.ts   # Custom hooks for contract interactions
    └── utils/
        └── format.ts         # Utility functions for formatting
```

## 🛠️ Tech Stack

- **Framework**: Next.js 14 (App Router)
- **Blockchain**: Celo (Sepolia Testnet)
- **Wallet Connection**: RainbowKit
- **Ethereum Library**: Wagmi v2 + Viem
- **Styling**: Tailwind CSS
- **UI Components**: Radix UI + shadcn/ui
- **Language**: TypeScript

## 🚦 Getting Started

### Prerequisites

- Node.js 18+
- pnpm (or npm/yarn)
- A Celo-compatible wallet (e.g., MetaMask configured for Celo)
- Testnet CELO tokens for Sepolia

### Installation

1. Install dependencies:

```bash
cd apps/web
pnpm install
```

2. Set up environment variables (optional):

```bash
# .env.local
NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID=your_project_id
```

3. Run the development server:

```bash
pnpm dev
```

4. Open [http://localhost:3000](http://localhost:3000)

### Getting Testnet Tokens

1. Visit [Celo Faucet](https://faucet.celo.org/)
2. Switch to Celo Sepolia Testnet
3. Request testnet CELO tokens

## 📝 Usage Guide

### For Buyers

1. **Create Escrow**

   - Connect your wallet
   - Enter seller's address
   - Enter price in CELO
   - Review total (price + 2% fee)
   - Click "Create Escrow"

2. **Send Payment**

   - Find your created escrow in the list
   - Click "Send Payment"
   - Confirm transaction in wallet

3. **Confirm Delivery**
   - Once seller claims and delivers
   - Click "Confirm Delivery" to release funds
   - Or "Deny Delivery" if there's an issue

### For Sellers

1. **Wait for Escrow Creation**

   - Buyer creates escrow with your address
   - You'll see it in "Your Escrows" list

2. **Claim Payment**

   - After buyer sends payment
   - Click "Claim Payment"
   - Deliver goods/services

3. **Get Paid**
   - Funds released when buyer confirms delivery

### Cancellation

Either party can request cancellation before completion:

- Click "Request Cancellation"
- Both buyer and seller must approve
- Buyer receives refund if payment was made

## 🔧 Contract Interactions

### Read Functions

- `getEscrow(escrowId)` - Get escrow details
- `getUserEscrows(address)` - Get user's escrow IDs
- `getServiceStats()` - Get platform statistics
- `feePercentage()` - Get current service fee

### Write Functions

- `createEscrow(seller, price)` - Create new escrow
- `buyerSendPayment(escrowId)` - Send payment to escrow
- `sellerClaimPayment(escrowId)` - Acknowledge payment
- `buyerConfirmDeliver(escrowId)` - Confirm delivery
- `buyerDenyDeliver(escrowId)` - Deny delivery
- `requestCancellation(escrowId)` - Request cancellation
- `requestMediation(escrowId)` - Request agent mediation

## 🎨 Customization

### Update Contract Address

Edit [escrow-config.ts](src/lib/contracts/escrow-config.ts):

```typescript
export const ESCROW_CONTRACT_ADDRESS = "0xYourNewAddress" as const;
```

### Modify UI Theme

Edit [tailwind.config.js](tailwind.config.js) or [globals.css](src/app/globals.css)

### Add New Features

1. Add contract function to ESCROW_ABI
2. Create custom hook in `escrow-hooks.ts`
3. Add UI component in `components/escrow/`
4. Integrate into main page or escrow list

## 🧪 Testing

```bash
# Run the app in development mode
pnpm dev

# Build for production
pnpm build

# Run type checking
pnpm type-check

# Run linting
pnpm lint
```

## 🔐 Security Considerations

- Always verify contract addresses
- Never share private keys
- Test on testnet before mainnet
- Review transactions before signing
- Service fee is 2% (200 basis points)
- Funds are held in smart contract, not by third parties

## 📚 Resources

- [Celo Documentation](https://docs.celo.org)
- [Wagmi Documentation](https://wagmi.sh)
- [RainbowKit Documentation](https://www.rainbowkit.com)
- [Next.js Documentation](https://nextjs.org/docs)

## 🤝 Contributing

Contributions are welcome! Please feel free to submit pull requests.

## 📄 License

See LICENSE file in the root directory.
