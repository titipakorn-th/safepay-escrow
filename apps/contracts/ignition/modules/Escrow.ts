// This setup uses Hardhat Ignition to manage smart contract deployments.
// Learn more about it at https://hardhat.org/ignition

import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";

const EscrowModule = buildModule("EscrowModule", (m) => {
  // The new EscrowService contract no longer requires constructor parameters
  // The deployer automatically becomes the agent
  const escrow = m.contract("EscrowService", []);

  return { escrow };
});

export default EscrowModule;
