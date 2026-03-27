import hre from "hardhat";

async function main() {
  console.log("Deploying EscrowService contract...");

  const [deployer] = await hre.viem.getWalletClients();
  const publicClient = await hre.viem.getPublicClient();

  console.log("Deploying with account:", deployer.account.address);
  const balance = await publicClient.getBalance({
    address: deployer.account.address,
  });
  console.log("Account balance:", balance.toString());

  const escrow = await hre.viem.deployContract("EscrowService", []);

  console.log("EscrowService deployed to:", escrow.address);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
