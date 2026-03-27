# Deploying SafePay to Vercel

## Prerequisites

1. **GitHub Account** - Push your code to GitHub
2. **Vercel Account** - Sign up at [vercel.com](https://vercel.com)
3. **WalletConnect Project ID** - Get one from [walletconnect.com](https://cloud.walletconnect.com)

## Deployment Steps

### 1. Push to GitHub

```bash
git add .
git commit -m "Prepare for Vercel deployment"
git push origin main
```

### 2. Import Project to Vercel

1. Go to [vercel.com/new](https://vercel.com/new)
2. Import your GitHub repository
3. Configure the project:
   - **Framework Preset**: Next.js
   - **Root Directory**: `apps/web` (important for monorepo)
   - **Build Command**: `pnpm build`
   - **Output Directory**: `.next`
   - **Install Command**: `pnpm install`

### 3. Set Environment Variables

In Vercel dashboard, add these environment variables:

**Required:**

```
NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID=your_project_id_here
```

**Optional (already hardcoded but you can override):**

```
NEXT_PUBLIC_CHAIN_ID=44787
NEXT_PUBLIC_ESCROW_CONTRACT_ADDRESS=0xdF009B16E7c93826862147A94238fe90Fa56278a
```

### 4. Deploy

Click **Deploy** and Vercel will build and deploy your app!

## Important Notes

### Contract Address

Your smart contract is deployed at:

```
0xdF009B16E7c93826862147A94238fe90Fa56278a
```

This is hardcoded in `apps/web/src/lib/contracts/escrow-config.ts`

### Monorepo Configuration

Since this is a pnpm monorepo, Vercel needs to:

- Install dependencies from the root with `pnpm install`
- Build from the `apps/web` directory
- The `vercel.json` at the root handles this automatically

### Build Settings (if vercel.json doesn't work)

If you need to configure manually in Vercel dashboard:

1. **Root Directory**: Leave empty or set to `apps/web`
2. **Build Command**:
   ```
   cd apps/web && pnpm build
   ```
3. **Output Directory**:
   ```
   apps/web/.next
   ```
4. **Install Command**:
   ```
   pnpm install
   ```

### Custom Domain

After deployment, you can:

1. Go to your project settings
2. Add a custom domain
3. Update DNS records as instructed

### Environment Management

- **Development**: Uses local `.env.local`
- **Preview**: Set in Vercel for preview deployments
- **Production**: Set in Vercel for production

## Troubleshooting

### Build Fails - Module Not Found

If build fails with module errors:

1. Make sure `vercel.json` is at the root
2. Check that `pnpm-workspace.yaml` is configured correctly
3. Verify all dependencies are in `apps/web/package.json`

### Contract Connection Issues

If the app deploys but can't connect to the contract:

1. Verify `NEXT_PUBLIC_ESCROW_CONTRACT_ADDRESS` is set correctly
2. Check network configuration matches deployed contract network
3. Ensure WalletConnect Project ID is valid

### Client-Side Rendering Issues

If you see hydration errors:

1. Make sure all wallet-related components use "use client" directive
2. Check that dynamic imports are configured correctly

## Testing

After deployment:

1. Visit your Vercel URL
2. Connect your wallet (use Celo Alfajores testnet)
3. Test creating listings and requests
4. Verify transactions work end-to-end

## Updates

To deploy updates:

```bash
git add .
git commit -m "Your update message"
git push origin main
```

Vercel will automatically redeploy on every push to main branch!

## Performance

Vercel provides:

- ✅ Automatic HTTPS
- ✅ Global CDN
- ✅ Serverless Functions
- ✅ Edge Network
- ✅ Analytics
- ✅ Web Vitals monitoring

## Support

- **Vercel Docs**: https://vercel.com/docs
- **Next.js Docs**: https://nextjs.org/docs
- **WalletConnect**: https://docs.walletconnect.com
