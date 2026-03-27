import { expect } from "chai";
import hre from "hardhat";
import { parseEther } from "viem";
import { loadFixture } from "@nomicfoundation/hardhat-toolbox-viem/network-helpers";
import { time } from "@nomicfoundation/hardhat-network-helpers";

describe("EscrowService - Multi-Escrow", function () {
  // Deploy fixture for the escrow service contract
  async function deployEscrowServiceFixture() {
    const [agent, buyer, seller, buyer2, seller2, otherAccount] =
      await hre.viem.getWalletClients();

    // Deploy with no constructor arguments - agent is deployer
    const escrow = await hre.viem.deployContract("EscrowService", []);

    const publicClient = await hre.viem.getPublicClient();

    return {
      escrow,
      agent,
      buyer,
      seller,
      buyer2,
      seller2,
      otherAccount,
      publicClient,
    };
  }

  describe("Deployment", function () {
    it("Should set the deployer as agent", async function () {
      const { escrow, agent } = await loadFixture(deployEscrowServiceFixture);

      expect((await escrow.read.agent()).toLowerCase()).to.equal(
        agent.account.address.toLowerCase(),
      );
    });

    it("Should set default fee percentage to 2%", async function () {
      const { escrow } = await loadFixture(deployEscrowServiceFixture);

      expect(await escrow.read.feePercentage()).to.equal(200n); // 200 basis points = 2%
    });

    it("Should initialize counters at zero", async function () {
      const { escrow } = await loadFixture(deployEscrowServiceFixture);

      expect(await escrow.read.escrowCounter()).to.equal(0n);
      expect(await escrow.read.totalEscrows()).to.equal(0n);
      expect(await escrow.read.totalVolume()).to.equal(0n);
      expect(await escrow.read.feesCollected()).to.equal(0n);
    });

    it("Should grant agent role to deployer", async function () {
      const { escrow, agent } = await loadFixture(deployEscrowServiceFixture);

      const AGENT_ROLE = await escrow.read.AGENT_ROLE();
      expect(await escrow.read.hasRole([AGENT_ROLE, agent.account.address])).to
        .be.true;
    });
  });

  describe("Creating Escrows", function () {
    it("Should create an escrow successfully", async function () {
      const { escrow, buyer, seller } = await loadFixture(
        deployEscrowServiceFixture,
      );

      const escrowAsBuyer = await hre.viem.getContractAt(
        "EscrowService",
        escrow.address,
        { client: { wallet: buyer } },
      );

      const price = parseEther("10");
      const escrowId = await escrowAsBuyer.write.createEscrow([
        seller.account.address,
        price,
      ]);

      expect(await escrow.read.escrowCounter()).to.equal(1n);
      expect(await escrow.read.totalEscrows()).to.equal(1n);

      // Access escrow data via public mapping
      const escrowData = await escrow.read.escrows([0n]);
      expect(escrowData[0].toLowerCase()).to.equal(
        buyer.account.address.toLowerCase(),
      );
      expect(escrowData[1].toLowerCase()).to.equal(
        seller.account.address.toLowerCase(),
      );
      expect(escrowData[2]).to.equal(price);
      expect(escrowData[5]).to.equal(0); // status should be 0
    });

    it("Should calculate correct fee (2%)", async function () {
      const { escrow, buyer, seller } = await loadFixture(
        deployEscrowServiceFixture,
      );

      const escrowAsBuyer = await hre.viem.getContractAt(
        "EscrowService",
        escrow.address,
        { client: { wallet: buyer } },
      );

      const price = parseEther("10");
      await escrowAsBuyer.write.createEscrow([seller.account.address, price]);

      const escrowData = await escrow.read.escrows([0n]);
      const fee = escrowData[4]; // fee field
      const expectedFee = parseEther("0.2"); // 2% of 10 = 0.2

      expect(fee).to.equal(expectedFee);
    });

    it("Should track escrows for both buyer and seller", async function () {
      const { escrow, buyer, seller } = await loadFixture(
        deployEscrowServiceFixture,
      );

      const escrowAsBuyer = await hre.viem.getContractAt(
        "EscrowService",
        escrow.address,
        { client: { wallet: buyer } },
      );

      await escrowAsBuyer.write.createEscrow([
        seller.account.address,
        parseEther("10"),
      ]);

      const buyerEscrows = await escrow.read.getUserEscrows([
        buyer.account.address,
      ]);
      const sellerEscrows = await escrow.read.getUserEscrows([
        seller.account.address,
      ]);

      expect(buyerEscrows.length).to.equal(1);
      expect(sellerEscrows.length).to.equal(1);
      expect(buyerEscrows[0]).to.equal(0n);
      expect(sellerEscrows[0]).to.equal(0n);
    });

    it("Should emit EscrowCreated event", async function () {
      const { escrow, buyer, seller, publicClient } = await loadFixture(
        deployEscrowServiceFixture,
      );

      const escrowAsBuyer = await hre.viem.getContractAt(
        "EscrowService",
        escrow.address,
        { client: { wallet: buyer } },
      );

      const price = parseEther("10");
      const hash = await escrowAsBuyer.write.createEscrow([
        seller.account.address,
        price,
      ]);

      const receipt = await publicClient.waitForTransactionReceipt({ hash });
      expect(receipt.logs.length).to.be.greaterThan(0);
    });

    it("Should reject invalid seller address", async function () {
      const { escrow, buyer } = await loadFixture(deployEscrowServiceFixture);

      const escrowAsBuyer = await hre.viem.getContractAt(
        "EscrowService",
        escrow.address,
        { client: { wallet: buyer } },
      );

      await expect(
        escrowAsBuyer.write.createEscrow([
          "0x0000000000000000000000000000000000000000",
          parseEther("10"),
        ]),
      ).to.be.rejected; // reverts with "Invalid seller address"
    });

    it("Should reject if buyer and seller are the same", async function () {
      const { escrow, buyer } = await loadFixture(deployEscrowServiceFixture);

      const escrowAsBuyer = await hre.viem.getContractAt(
        "EscrowService",
        escrow.address,
        { client: { wallet: buyer } },
      );

      await expect(
        escrowAsBuyer.write.createEscrow([
          buyer.account.address,
          parseEther("10"),
        ]),
      ).to.be.rejected; // reverts with "Buyer and seller cannot be the same"
    });

    it("Should create multiple escrows", async function () {
      const { escrow, buyer, seller, buyer2, seller2 } = await loadFixture(
        deployEscrowServiceFixture,
      );

      const escrowAsBuyer = await hre.viem.getContractAt(
        "EscrowService",
        escrow.address,
        { client: { wallet: buyer } },
      );

      const escrowAsBuyer2 = await hre.viem.getContractAt(
        "EscrowService",
        escrow.address,
        { client: { wallet: buyer2 } },
      );

      await escrowAsBuyer.write.createEscrow([
        seller.account.address,
        parseEther("10"),
      ]);
      await escrowAsBuyer.write.createEscrow([
        seller2.account.address,
        parseEther("20"),
      ]);
      await escrowAsBuyer2.write.createEscrow([
        seller.account.address,
        parseEther("15"),
      ]);

      expect(await escrow.read.escrowCounter()).to.equal(3n);
      expect(await escrow.read.totalEscrows()).to.equal(3n);

      const buyer1Escrows = await escrow.read.getUserEscrows([
        buyer.account.address,
      ]);
      expect(buyer1Escrows.length).to.equal(2);
    });
  });

  describe("Seller-Initiated Transactions", function () {
    it("Should allow seller to create transaction with item name", async function () {
      const { escrow, seller } = await loadFixture(deployEscrowServiceFixture);

      const escrowAsSeller = await hre.viem.getContractAt(
        "EscrowService",
        escrow.address,
        { client: { wallet: seller } },
      );

      const price = parseEther("10");
      await escrowAsSeller.write.sellerCreateTransaction([
        "iPhone 15 Pro",
        price,
      ]);

      expect(await escrow.read.escrowCounter()).to.equal(1n);
      expect(await escrow.read.totalEscrows()).to.equal(1n);

      const escrowData = await escrow.read.escrows([0n]);
      expect(escrowData[0]).to.equal(
        "0x0000000000000000000000000000000000000000",
      ); // buyer is address(0)
      expect(escrowData[1].toLowerCase()).to.equal(
        seller.account.address.toLowerCase(),
      );
      expect(escrowData[2]).to.equal(price);
      expect(escrowData[10]).to.equal("iPhone 15 Pro"); // itemName
      expect(escrowData[11].toLowerCase()).to.equal(
        seller.account.address.toLowerCase(),
      ); // creator
    });

    it("Should allow buyer to accept seller's transaction", async function () {
      const { escrow, buyer, seller } = await loadFixture(
        deployEscrowServiceFixture,
      );

      const escrowAsSeller = await hre.viem.getContractAt(
        "EscrowService",
        escrow.address,
        { client: { wallet: seller } },
      );

      await escrowAsSeller.write.sellerCreateTransaction([
        "Laptop",
        parseEther("20"),
      ]);

      const escrowAsBuyer = await hre.viem.getContractAt(
        "EscrowService",
        escrow.address,
        { client: { wallet: buyer } },
      );

      await escrowAsBuyer.write.buyerAcceptTransaction([0n]);

      const escrowData = await escrow.read.escrows([0n]);
      expect(escrowData[0].toLowerCase()).to.equal(
        buyer.account.address.toLowerCase(),
      );

      const buyerEscrows = await escrow.read.getUserEscrows([
        buyer.account.address,
      ]);
      expect(buyerEscrows.length).to.equal(1);
    });

    it("Should reject if item name is empty", async function () {
      const { escrow, seller } = await loadFixture(deployEscrowServiceFixture);

      const escrowAsSeller = await hre.viem.getContractAt(
        "EscrowService",
        escrow.address,
        { client: { wallet: seller } },
      );

      await expect(
        escrowAsSeller.write.sellerCreateTransaction(["", parseEther("10")]),
      ).to.be.rejectedWith("Item name required");
    });

    it("Should reject if seller tries to accept their own transaction", async function () {
      const { escrow, seller } = await loadFixture(deployEscrowServiceFixture);

      const escrowAsSeller = await hre.viem.getContractAt(
        "EscrowService",
        escrow.address,
        { client: { wallet: seller } },
      );

      await escrowAsSeller.write.sellerCreateTransaction([
        "Item",
        parseEther("10"),
      ]);

      await expect(
        escrowAsSeller.write.buyerAcceptTransaction([0n]),
      ).to.be.rejectedWith("Seller cannot be buyer");
    });

    it("Should get open seller transactions", async function () {
      const { escrow, seller, seller2 } = await loadFixture(
        deployEscrowServiceFixture,
      );

      const escrowAsSeller = await hre.viem.getContractAt(
        "EscrowService",
        escrow.address,
        { client: { wallet: seller } },
      );

      const escrowAsSeller2 = await hre.viem.getContractAt(
        "EscrowService",
        escrow.address,
        { client: { wallet: seller2 } },
      );

      await escrowAsSeller.write.sellerCreateTransaction([
        "Item 1",
        parseEther("10"),
      ]);
      await escrowAsSeller2.write.sellerCreateTransaction([
        "Item 2",
        parseEther("20"),
      ]);

      const openTransactions = await escrow.read.getOpenSellerTransactions();
      expect(openTransactions.length).to.equal(2);
      expect(openTransactions[0]).to.equal(0n);
      expect(openTransactions[1]).to.equal(1n);
    });
  });

  describe("Buyer-Initiated Transactions", function () {
    it("Should allow buyer to create transaction request with item name", async function () {
      const { escrow, buyer } = await loadFixture(deployEscrowServiceFixture);

      const escrowAsBuyer = await hre.viem.getContractAt(
        "EscrowService",
        escrow.address,
        { client: { wallet: buyer } },
      );

      const price = parseEther("15");
      await escrowAsBuyer.write.buyerCreateTransaction([
        "Website Design",
        price,
      ]);

      expect(await escrow.read.escrowCounter()).to.equal(1n);
      expect(await escrow.read.totalEscrows()).to.equal(1n);

      const escrowData = await escrow.read.escrows([0n]);
      expect(escrowData[0].toLowerCase()).to.equal(
        buyer.account.address.toLowerCase(),
      );
      expect(escrowData[1]).to.equal(
        "0x0000000000000000000000000000000000000000",
      ); // seller is address(0)
      expect(escrowData[2]).to.equal(price);
      expect(escrowData[10]).to.equal("Website Design"); // itemName
      expect(escrowData[11].toLowerCase()).to.equal(
        buyer.account.address.toLowerCase(),
      ); // creator
    });

    it("Should allow seller to accept buyer's transaction request", async function () {
      const { escrow, buyer, seller } = await loadFixture(
        deployEscrowServiceFixture,
      );

      const escrowAsBuyer = await hre.viem.getContractAt(
        "EscrowService",
        escrow.address,
        { client: { wallet: buyer } },
      );

      await escrowAsBuyer.write.buyerCreateTransaction([
        "Logo Design",
        parseEther("5"),
      ]);

      const escrowAsSeller = await hre.viem.getContractAt(
        "EscrowService",
        escrow.address,
        { client: { wallet: seller } },
      );

      await escrowAsSeller.write.sellerAcceptTransaction([0n]);

      const escrowData = await escrow.read.escrows([0n]);
      expect(escrowData[1].toLowerCase()).to.equal(
        seller.account.address.toLowerCase(),
      );

      const sellerEscrows = await escrow.read.getUserEscrows([
        seller.account.address,
      ]);
      expect(sellerEscrows.length).to.equal(1);
    });

    it("Should reject if buyer tries to accept their own request", async function () {
      const { escrow, buyer } = await loadFixture(deployEscrowServiceFixture);

      const escrowAsBuyer = await hre.viem.getContractAt(
        "EscrowService",
        escrow.address,
        { client: { wallet: buyer } },
      );

      await escrowAsBuyer.write.buyerCreateTransaction([
        "Service",
        parseEther("10"),
      ]);

      await expect(
        escrowAsBuyer.write.sellerAcceptTransaction([0n]),
      ).to.be.rejectedWith("Buyer cannot be seller");
    });

    it("Should get open buyer requests", async function () {
      const { escrow, buyer, buyer2 } = await loadFixture(
        deployEscrowServiceFixture,
      );

      const escrowAsBuyer = await hre.viem.getContractAt(
        "EscrowService",
        escrow.address,
        { client: { wallet: buyer } },
      );

      const escrowAsBuyer2 = await hre.viem.getContractAt(
        "EscrowService",
        escrow.address,
        { client: { wallet: buyer2 } },
      );

      await escrowAsBuyer.write.buyerCreateTransaction([
        "Request 1",
        parseEther("10"),
      ]);
      await escrowAsBuyer2.write.buyerCreateTransaction([
        "Request 2",
        parseEther("20"),
      ]);

      const openRequests = await escrow.read.getOpenBuyerTransactions();
      expect(openRequests.length).to.equal(2);
      expect(openRequests[0]).to.equal(0n);
      expect(openRequests[1]).to.equal(1n);
    });

    it("Should complete workflow: buyer creates, seller accepts, buyer pays", async function () {
      const { escrow, buyer, seller, agent, publicClient } = await loadFixture(
        deployEscrowServiceFixture,
      );

      const escrowAsBuyer = await hre.viem.getContractAt(
        "EscrowService",
        escrow.address,
        { client: { wallet: buyer } },
      );

      // Buyer creates request
      await escrowAsBuyer.write.buyerCreateTransaction([
        "Custom Art",
        parseEther("10"),
      ]);

      const escrowAsSeller = await hre.viem.getContractAt(
        "EscrowService",
        escrow.address,
        { client: { wallet: seller } },
      );

      // Seller accepts
      await escrowAsSeller.write.sellerAcceptTransaction([0n]);

      // Buyer pays
      await escrowAsBuyer.write.buyerSendPayment([0n], {
        value: parseEther("10.2"),
      });

      const escrowData = await escrow.read.escrows([0n]);
      expect(escrowData[5]).to.equal(1); // status = paid
    });
  });

  describe("Buyer Sends Payment", function () {
    async function createEscrowFixture() {
      const fixtures = await deployEscrowServiceFixture();
      const { escrow, buyer, seller } = fixtures;

      const escrowAsBuyer = await hre.viem.getContractAt(
        "EscrowService",
        escrow.address,
        { client: { wallet: buyer } },
      );

      await escrowAsBuyer.write.createEscrow([
        seller.account.address,
        parseEther("10"),
      ]);

      return { ...fixtures, escrowId: 0n };
    }

    it("Should allow buyer to send payment", async function () {
      const { escrow, buyer, agent, publicClient, escrowId } =
        await loadFixture(createEscrowFixture);

      const escrowAsBuyer = await hre.viem.getContractAt(
        "EscrowService",
        escrow.address,
        { client: { wallet: buyer } },
      );

      const agentBalanceBefore = await publicClient.getBalance({
        address: agent.account.address,
      });

      const totalPayment = parseEther("10.2"); // 10 + 0.2 fee
      await escrowAsBuyer.write.buyerSendPayment([escrowId], {
        value: totalPayment,
      });

      const escrowData = await escrow.read.escrows([escrowId]);
      expect(escrowData[5]).to.equal(1); // status should be 1

      const agentBalanceAfter = await publicClient.getBalance({
        address: agent.account.address,
      });
      const balanceDiff = agentBalanceAfter - agentBalanceBefore;
      expect(balanceDiff > parseEther("0.19")).to.be.true; // Agent received fee (accounting for gas)
    });

    it("Should reject insufficient payment", async function () {
      const { escrow, buyer, escrowId } = await loadFixture(
        createEscrowFixture,
      );

      const escrowAsBuyer = await hre.viem.getContractAt(
        "EscrowService",
        escrow.address,
        { client: { wallet: buyer } },
      );

      await expect(
        escrowAsBuyer.write.buyerSendPayment([escrowId], {
          value: parseEther("5"),
        }),
      ).to.be.rejectedWith("Insufficient payment amount");
    });

    it("Should reject if not buyer", async function () {
      const { escrow, seller, escrowId } = await loadFixture(
        createEscrowFixture,
      );

      const escrowAsSeller = await hre.viem.getContractAt(
        "EscrowService",
        escrow.address,
        { client: { wallet: seller } },
      );

      await expect(
        escrowAsSeller.write.buyerSendPayment([escrowId], {
          value: parseEther("10.2"),
        }),
      ).to.be.rejectedWith("Only buyer can call this");
    });

    it("Should update service statistics", async function () {
      const { escrow, buyer, escrowId } = await loadFixture(
        createEscrowFixture,
      );

      const escrowAsBuyer = await hre.viem.getContractAt(
        "EscrowService",
        escrow.address,
        { client: { wallet: buyer } },
      );

      await escrowAsBuyer.write.buyerSendPayment([escrowId], {
        value: parseEther("10.2"),
      });

      const stats = await escrow.read.getServiceStats();
      expect(stats[1]).to.equal(parseEther("10")); // totalVolume
      expect(stats[2]).to.equal(parseEther("0.2")); // feesCollected
    });

    it("Should reject payment if seller not set yet", async function () {
      const { escrow, buyer } = await loadFixture(deployEscrowServiceFixture);

      const escrowAsBuyer = await hre.viem.getContractAt(
        "EscrowService",
        escrow.address,
        { client: { wallet: buyer } },
      );

      // Buyer creates request without seller
      await escrowAsBuyer.write.buyerCreateTransaction([
        "Service",
        parseEther("10"),
      ]);

      // Try to pay before seller accepts
      await expect(
        escrowAsBuyer.write.buyerSendPayment([0n], {
          value: parseEther("10.2"),
        }),
      ).to.be.rejectedWith("Seller not set");
    });

    it("Should reject payment if buyer not set yet", async function () {
      const { escrow, seller, buyer } = await loadFixture(
        deployEscrowServiceFixture,
      );

      const escrowAsSeller = await hre.viem.getContractAt(
        "EscrowService",
        escrow.address,
        { client: { wallet: seller } },
      );

      // Seller creates listing without buyer
      await escrowAsSeller.write.sellerCreateTransaction([
        "Item",
        parseEther("10"),
      ]);

      const escrowAsBuyer = await hre.viem.getContractAt(
        "EscrowService",
        escrow.address,
        { client: { wallet: buyer } },
      );

      // Try to pay before accepting (should fail with "Only buyer" since buyer is address(0))
      await expect(
        escrowAsBuyer.write.buyerSendPayment([0n], {
          value: parseEther("10.2"),
        }),
      ).to.be.rejected; // Will fail at onlyBuyer modifier
    });
  });

  describe("Seller Claims Payment", function () {
    async function paidEscrowFixture() {
      const fixtures = await createEscrowFixture();
      const { escrow, buyer } = fixtures;

      const escrowAsBuyer = await hre.viem.getContractAt(
        "EscrowService",
        escrow.address,
        { client: { wallet: buyer } },
      );

      await escrowAsBuyer.write.buyerSendPayment([0n], {
        value: parseEther("10.2"),
      });

      return { ...fixtures, escrowId: 0n };
    }

    async function createEscrowFixture() {
      const fixtures = await deployEscrowServiceFixture();
      const { escrow, buyer, seller } = fixtures;

      const escrowAsBuyer = await hre.viem.getContractAt(
        "EscrowService",
        escrow.address,
        { client: { wallet: buyer } },
      );

      await escrowAsBuyer.write.createEscrow([
        seller.account.address,
        parseEther("10"),
      ]);

      return fixtures;
    }

    it("Should allow seller to claim payment", async function () {
      const { escrow, seller, escrowId } = await loadFixture(paidEscrowFixture);

      const escrowAsSeller = await hre.viem.getContractAt(
        "EscrowService",
        escrow.address,
        { client: { wallet: seller } },
      );

      await escrowAsSeller.write.sellerClaimPayment([escrowId]);

      const escrowData = await escrow.read.escrows([escrowId]);
      expect(escrowData[5]).to.equal(2); // status should be 2
    });

    it("Should reject if not seller", async function () {
      const { escrow, buyer, escrowId } = await loadFixture(paidEscrowFixture);

      const escrowAsBuyer = await hre.viem.getContractAt(
        "EscrowService",
        escrow.address,
        { client: { wallet: buyer } },
      );

      await expect(
        escrowAsBuyer.write.sellerClaimPayment([escrowId]),
      ).to.be.rejectedWith("Only seller can call this");
    });

    it("Should reject if status is not 1", async function () {
      const { escrow, seller } = await loadFixture(createEscrowFixture);

      const escrowAsSeller = await hre.viem.getContractAt(
        "EscrowService",
        escrow.address,
        { client: { wallet: seller } },
      );

      await expect(
        escrowAsSeller.write.sellerClaimPayment([0n]),
      ).to.be.rejectedWith("Invalid escrow status");
    });
  });

  describe("Buyer Confirms Delivery", function () {
    async function claimedEscrowFixture() {
      const fixtures = await deployEscrowServiceFixture();
      const { escrow, buyer, seller } = fixtures;

      const escrowAsBuyer = await hre.viem.getContractAt(
        "EscrowService",
        escrow.address,
        { client: { wallet: buyer } },
      );

      await escrowAsBuyer.write.createEscrow([
        seller.account.address,
        parseEther("10"),
      ]);

      await escrowAsBuyer.write.buyerSendPayment([0n], {
        value: parseEther("10.2"),
      });

      const escrowAsSeller = await hre.viem.getContractAt(
        "EscrowService",
        escrow.address,
        { client: { wallet: seller } },
      );

      await escrowAsSeller.write.sellerClaimPayment([0n]);

      return { ...fixtures, escrowId: 0n };
    }

    it("Should allow buyer to confirm delivery and pay seller", async function () {
      const { escrow, buyer, seller, publicClient, escrowId } =
        await loadFixture(claimedEscrowFixture);

      const sellerBalanceBefore = await publicClient.getBalance({
        address: seller.account.address,
      });

      const escrowAsBuyer = await hre.viem.getContractAt(
        "EscrowService",
        escrow.address,
        { client: { wallet: buyer } },
      );

      await escrowAsBuyer.write.buyerConfirmDeliver([escrowId]);

      const escrowData = await escrow.read.escrows([escrowId]);
      expect(escrowData[5]).to.equal(5); // status should be 5 (completed)

      const sellerBalanceAfter = await publicClient.getBalance({
        address: seller.account.address,
      });
      const balanceDiff = sellerBalanceAfter - sellerBalanceBefore;
      expect(balanceDiff > parseEther("9.5")).to.be.true; // Seller received payment
    });

    it("Should reject if not buyer", async function () {
      const { escrow, seller, escrowId } = await loadFixture(
        claimedEscrowFixture,
      );

      const escrowAsSeller = await hre.viem.getContractAt(
        "EscrowService",
        escrow.address,
        { client: { wallet: seller } },
      );

      await expect(
        escrowAsSeller.write.buyerConfirmDeliver([escrowId]),
      ).to.be.rejectedWith("Only buyer can call this");
    });
  });

  describe("Buyer Denies Delivery & Mediation", function () {
    async function claimedEscrowFixture() {
      const fixtures = await deployEscrowServiceFixture();
      const { escrow, buyer, seller } = fixtures;

      const escrowAsBuyer = await hre.viem.getContractAt(
        "EscrowService",
        escrow.address,
        { client: { wallet: buyer } },
      );

      await escrowAsBuyer.write.createEscrow([
        seller.account.address,
        parseEther("10"),
      ]);

      await escrowAsBuyer.write.buyerSendPayment([0n], {
        value: parseEther("10.2"),
      });

      const escrowAsSeller = await hre.viem.getContractAt(
        "EscrowService",
        escrow.address,
        { client: { wallet: seller } },
      );

      await escrowAsSeller.write.sellerClaimPayment([0n]);

      return { ...fixtures, escrowId: 0n };
    }

    it("Should allow buyer to deny delivery", async function () {
      const { escrow, buyer, escrowId } = await loadFixture(
        claimedEscrowFixture,
      );

      const escrowAsBuyer = await hre.viem.getContractAt(
        "EscrowService",
        escrow.address,
        { client: { wallet: buyer } },
      );

      await escrowAsBuyer.write.buyerDenyDeliver([escrowId]);

      const escrowData = await escrow.read.escrows([escrowId]);
      expect(escrowData[5]).to.equal(4); // status should be 4 (disputed)
    });

    it("Should allow requesting mediation after dispute", async function () {
      const { escrow, buyer, escrowId } = await loadFixture(
        claimedEscrowFixture,
      );

      const escrowAsBuyer = await hre.viem.getContractAt(
        "EscrowService",
        escrow.address,
        { client: { wallet: buyer } },
      );

      await escrowAsBuyer.write.buyerDenyDeliver([escrowId]);
      await escrowAsBuyer.write.requestMediation([escrowId]);

      const escrowData = await escrow.read.escrows([escrowId]);
      expect(escrowData[5]).to.equal(3); // status should be 3 (mediation)
    });

    it("Should allow agent to resolve dispute for seller", async function () {
      const { escrow, buyer, seller, agent, publicClient, escrowId } =
        await loadFixture(claimedEscrowFixture);

      const escrowAsBuyer = await hre.viem.getContractAt(
        "EscrowService",
        escrow.address,
        { client: { wallet: buyer } },
      );

      await escrowAsBuyer.write.buyerDenyDeliver([escrowId]);
      await escrowAsBuyer.write.requestMediation([escrowId]);

      const escrowAsAgent = await hre.viem.getContractAt(
        "EscrowService",
        escrow.address,
        { client: { wallet: agent } },
      );

      const sellerBalanceBefore = await publicClient.getBalance({
        address: seller.account.address,
      });

      await escrowAsAgent.write.agentConfirmTransaction([escrowId]);

      const escrowData = await escrow.read.escrows([escrowId]);
      expect(escrowData[5]).to.equal(5); // completed

      const sellerBalanceAfter = await publicClient.getBalance({
        address: seller.account.address,
      });
      const balanceDiff = sellerBalanceAfter - sellerBalanceBefore;
      expect(balanceDiff > parseEther("9.5")).to.be.true;
    });

    it("Should allow agent to resolve dispute for buyer (refund)", async function () {
      const { escrow, buyer, agent, publicClient, escrowId } =
        await loadFixture(claimedEscrowFixture);

      const escrowAsBuyer = await hre.viem.getContractAt(
        "EscrowService",
        escrow.address,
        { client: { wallet: buyer } },
      );

      await escrowAsBuyer.write.buyerDenyDeliver([escrowId]);
      await escrowAsBuyer.write.requestMediation([escrowId]);

      const escrowAsAgent = await hre.viem.getContractAt(
        "EscrowService",
        escrow.address,
        { client: { wallet: agent } },
      );

      const buyerBalanceBefore = await publicClient.getBalance({
        address: buyer.account.address,
      });

      await escrowAsAgent.write.agentCancelTransaction([escrowId]);

      const escrowData = await escrow.read.escrows([escrowId]);
      expect(escrowData[5]).to.equal(5); // completed

      const buyerBalanceAfter = await publicClient.getBalance({
        address: buyer.account.address,
      });
      const balanceDiff = buyerBalanceAfter - buyerBalanceBefore;
      expect(balanceDiff > parseEther("9.5")).to.be.true; // Buyer got refunded
    });
  });

  describe("Cancellation", function () {
    async function createEscrowFixture() {
      const fixtures = await deployEscrowServiceFixture();
      const { escrow, buyer, seller } = fixtures;

      const escrowAsBuyer = await hre.viem.getContractAt(
        "EscrowService",
        escrow.address,
        { client: { wallet: buyer } },
      );

      await escrowAsBuyer.write.createEscrow([
        seller.account.address,
        parseEther("10"),
      ]);

      return { ...fixtures, escrowId: 0n };
    }

    async function paidEscrowFixture() {
      const fixtures = await createEscrowFixture();
      const { escrow, buyer } = fixtures;

      const escrowAsBuyer = await hre.viem.getContractAt(
        "EscrowService",
        escrow.address,
        { client: { wallet: buyer } },
      );

      await escrowAsBuyer.write.buyerSendPayment([0n], {
        value: parseEther("10.2"),
      });

      return { ...fixtures, escrowId: 0n };
    }

    it("Should allow buyer to request cancellation", async function () {
      const { escrow, buyer, escrowId } = await loadFixture(
        createEscrowFixture,
      );

      const escrowAsBuyer = await hre.viem.getContractAt(
        "EscrowService",
        escrow.address,
        { client: { wallet: buyer } },
      );

      await escrowAsBuyer.write.requestCancellation([escrowId]);

      const escrowData = await escrow.read.escrows([escrowId]);
      expect(escrowData[8]).to.be.true; // buyerCancellationRequested
    });

    it("Should auto-cancel when buyer cancels before payment", async function () {
      const { escrow, buyer, seller, publicClient, escrowId } =
        await loadFixture(createEscrowFixture);

      const escrowAsBuyer = await hre.viem.getContractAt(
        "EscrowService",
        escrow.address,
        { client: { wallet: buyer } },
      );

      // Buyer cancels before sending payment
      const hash = await escrowAsBuyer.write.requestCancellation([escrowId]);

      // Wait for transaction receipt
      await publicClient.waitForTransactionReceipt({ hash });

      const escrowData = await escrow.read.escrows([escrowId]);
      expect(escrowData[5]).to.equal(6); // status 6 = cancelled immediately, no seller approval needed
      expect(escrowData[8]).to.be.true; // buyerCancellationRequested still true
    });

    it("Should NOT auto-cancel when buyer cancels after payment", async function () {
      const { escrow, buyer, seller, escrowId } = await loadFixture(
        paidEscrowFixture,
      );

      const escrowAsBuyer = await hre.viem.getContractAt(
        "EscrowService",
        escrow.address,
        { client: { wallet: buyer } },
      );

      // Buyer cancels after payment - should require seller approval
      await escrowAsBuyer.write.requestCancellation([escrowId]);

      const escrowData = await escrow.read.escrows([escrowId]);
      expect(escrowData[5]).to.equal(1); // status still 1 = paid, not cancelled
      expect(escrowData[8]).to.be.true; // buyerCancellationRequested marked true
      expect(escrowData[9]).to.be.false; // sellerCancellationRequested still false
    });

    it("Should cancel when both parties agree", async function () {
      const { escrow, buyer, seller, publicClient, escrowId } =
        await loadFixture(paidEscrowFixture);

      const escrowAsBuyer = await hre.viem.getContractAt(
        "EscrowService",
        escrow.address,
        { client: { wallet: buyer } },
      );

      const escrowAsSeller = await hre.viem.getContractAt(
        "EscrowService",
        escrow.address,
        { client: { wallet: seller } },
      );

      const buyerBalanceBefore = await publicClient.getBalance({
        address: buyer.account.address,
      });

      await escrowAsBuyer.write.requestCancellation([escrowId]);
      await escrowAsSeller.write.requestCancellation([escrowId]);

      const escrowData = await escrow.read.escrows([escrowId]);
      expect(escrowData[5]).to.equal(6); // status 6 = cancelled

      const buyerBalanceAfter = await publicClient.getBalance({
        address: buyer.account.address,
      });
      const balanceDiff = buyerBalanceAfter - buyerBalanceBefore;
      expect(balanceDiff > parseEther("9.8")).to.be.true; // Buyer got refunded (minus gas)
    });

    it("Should emit CancellationRequested and EscrowCancelled events on auto-cancel", async function () {
      const { escrow, buyer, publicClient, escrowId } = await loadFixture(
        createEscrowFixture,
      );

      const escrowAsBuyer = await hre.viem.getContractAt(
        "EscrowService",
        escrow.address,
        { client: { wallet: buyer } },
      );

      // Buyer cancels before sending payment
      const hash = await escrowAsBuyer.write.requestCancellation([escrowId]);

      const receipt = await publicClient.waitForTransactionReceipt({ hash });
      const logs = await publicClient.getContractEvents({
        address: escrow.address,
        abi: escrow.abi,
        fromBlock: receipt.blockNumber,
        toBlock: receipt.blockNumber,
      });

      // Should emit both CancellationRequested and EscrowCancelled events
      const cancellationRequestedEvent = logs.find(
        (log) => log.eventName === "CancellationRequested",
      );
      const escrowCancelledEvent = logs.find(
        (log) => log.eventName === "EscrowCancelled",
      );

      expect(cancellationRequestedEvent).to.not.be.undefined;
      expect(escrowCancelledEvent).to.not.be.undefined;
    });
  });

  describe("Query Functions", function () {
    it("Should get escrows by status", async function () {
      const { escrow, buyer, seller } = await loadFixture(
        deployEscrowServiceFixture,
      );

      const escrowAsBuyer = await hre.viem.getContractAt(
        "EscrowService",
        escrow.address,
        { client: { wallet: buyer } },
      );

      await escrowAsBuyer.write.createEscrow([
        seller.account.address,
        parseEther("10"),
      ]);
      await escrowAsBuyer.write.createEscrow([
        seller.account.address,
        parseEther("20"),
      ]);
      await escrowAsBuyer.write.buyerSendPayment([0n], {
        value: parseEther("10.2"),
      });

      const activeEscrows = await escrow.read.getEscrowsByStatus([
        buyer.account.address,
        0,
      ]);
      const paidEscrows = await escrow.read.getEscrowsByStatus([
        buyer.account.address,
        1,
      ]);

      expect(activeEscrows.length).to.equal(1);
      expect(paidEscrows.length).to.equal(1);
    });

    it("Should get service statistics", async function () {
      const { escrow, buyer, seller } = await loadFixture(
        deployEscrowServiceFixture,
      );

      const escrowAsBuyer = await hre.viem.getContractAt(
        "EscrowService",
        escrow.address,
        { client: { wallet: buyer } },
      );

      await escrowAsBuyer.write.createEscrow([
        seller.account.address,
        parseEther("10"),
      ]);
      await escrowAsBuyer.write.buyerSendPayment([0n], {
        value: parseEther("10.2"),
      });

      const stats = await escrow.read.getServiceStats();
      expect(stats[0]).to.equal(1n); // totalEscrows
      expect(stats[1]).to.equal(parseEther("10")); // totalVolume
      expect(stats[2]).to.equal(parseEther("0.2")); // feesCollected
      expect(stats[3]).to.equal(200n); // feePercentage
    });
  });

  describe("Admin Functions", function () {
    it("Should allow agent to update fee percentage", async function () {
      const { escrow, agent } = await loadFixture(deployEscrowServiceFixture);

      const escrowAsAgent = await hre.viem.getContractAt(
        "EscrowService",
        escrow.address,
        { client: { wallet: agent } },
      );

      await escrowAsAgent.write.setFeePercentage([300n]); // 3%

      expect(await escrow.read.feePercentage()).to.equal(300n);
    });

    it("Should reject fee update above maximum", async function () {
      const { escrow, agent } = await loadFixture(deployEscrowServiceFixture);

      const escrowAsAgent = await hre.viem.getContractAt(
        "EscrowService",
        escrow.address,
        { client: { wallet: agent } },
      );

      await expect(
        escrowAsAgent.write.setFeePercentage([600n]),
      ).to.be.rejectedWith("Fee exceeds maximum");
    });

    it("Should reject fee update from non-agent", async function () {
      const { escrow, buyer } = await loadFixture(deployEscrowServiceFixture);

      const escrowAsBuyer = await hre.viem.getContractAt(
        "EscrowService",
        escrow.address,
        { client: { wallet: buyer } },
      );

      await expect(escrowAsBuyer.write.setFeePercentage([300n])).to.be.rejected;
    });
  });

  describe("Full Workflow", function () {
    it("Should complete successful transaction", async function () {
      const { escrow, buyer, seller } = await loadFixture(
        deployEscrowServiceFixture,
      );

      const escrowAsBuyer = await hre.viem.getContractAt(
        "EscrowService",
        escrow.address,
        { client: { wallet: buyer } },
      );

      const escrowAsSeller = await hre.viem.getContractAt(
        "EscrowService",
        escrow.address,
        { client: { wallet: seller } },
      );

      // Create escrow
      await escrowAsBuyer.write.createEscrow([
        seller.account.address,
        parseEther("10"),
      ]);
      let escrowData = await escrow.read.escrows([0n]);
      expect(escrowData[5]).to.equal(0);

      // Buyer pays
      await escrowAsBuyer.write.buyerSendPayment([0n], {
        value: parseEther("10.2"),
      });
      escrowData = await escrow.read.escrows([0n]);
      expect(escrowData[5]).to.equal(1);

      // Seller claims
      await escrowAsSeller.write.sellerClaimPayment([0n]);
      escrowData = await escrow.read.escrows([0n]);
      expect(escrowData[5]).to.equal(2);

      // Buyer confirms
      await escrowAsBuyer.write.buyerConfirmDeliver([0n]);
      escrowData = await escrow.read.escrows([0n]);
      expect(escrowData[5]).to.equal(5);
    });

    it("Should handle multiple concurrent escrows", async function () {
      const { escrow, buyer, seller, buyer2, seller2 } = await loadFixture(
        deployEscrowServiceFixture,
      );

      const escrowAsBuyer = await hre.viem.getContractAt(
        "EscrowService",
        escrow.address,
        { client: { wallet: buyer } },
      );

      const escrowAsBuyer2 = await hre.viem.getContractAt(
        "EscrowService",
        escrow.address,
        { client: { wallet: buyer2 } },
      );

      // Create two escrows
      await escrowAsBuyer.write.createEscrow([
        seller.account.address,
        parseEther("10"),
      ]);
      await escrowAsBuyer2.write.createEscrow([
        seller2.account.address,
        parseEther("20"),
      ]);

      // Both buyers pay
      await escrowAsBuyer.write.buyerSendPayment([0n], {
        value: parseEther("10.2"),
      });
      await escrowAsBuyer2.write.buyerSendPayment([1n], {
        value: parseEther("20.4"),
      });

      const escrow1 = await escrow.read.escrows([0n]);
      const escrow2 = await escrow.read.escrows([1n]);

      expect(escrow1[5]).to.equal(1);
      expect(escrow2[5]).to.equal(1);
      expect(await escrow.read.totalEscrows()).to.equal(2n);
    });
  });

  describe("SLA Time Limits", function () {
    // Base fixture: escrow created, paid, and claimed (status 2) with slaDeadline set
    async function claimedEscrowSLAFixture() {
      const [agent, buyer, seller, , , otherAccount] =
        await hre.viem.getWalletClients();
      const escrow = await hre.viem.deployContract("EscrowService", []);
      const publicClient = await hre.viem.getPublicClient();

      const escrowAsBuyer = await hre.viem.getContractAt(
        "EscrowService",
        escrow.address,
        { client: { wallet: buyer } },
      );
      const escrowAsSeller = await hre.viem.getContractAt(
        "EscrowService",
        escrow.address,
        { client: { wallet: seller } },
      );

      const price = parseEther("10");
      await escrowAsBuyer.write.createEscrow([seller.account.address, price]);
      await escrowAsBuyer.write.buyerSendPayment([0n], {
        value: parseEther("10.2"),
      });
      await escrowAsSeller.write.sellerClaimPayment([0n]);

      return {
        escrow,
        agent,
        buyer,
        seller,
        otherAccount,
        publicClient,
        escrowAsBuyer,
        escrowAsSeller,
        escrowId: 0n,
      };
    }

    // Disputed fixture: buyer denied delivery (status 4)
    async function disputedSLAFixture() {
      const fixtures = await claimedEscrowSLAFixture();
      await fixtures.escrowAsBuyer.write.buyerDenyDeliver([fixtures.escrowId]);
      return fixtures;
    }

    // Return-shipping fixture: buyer submitted tracking (status 7)
    async function returnShippingSLAFixture() {
      const fixtures = await disputedSLAFixture();
      await fixtures.escrowAsBuyer.write.buyerSubmitReturnTracking([
        fixtures.escrowId,
        "TRACK123",
      ]);
      return fixtures;
    }

    describe("7-day Delivery Window", function () {
      it("Should set slaDeadline after sellerClaimPayment", async function () {
        const { escrow, escrowId } = await loadFixture(claimedEscrowSLAFixture);

        const [deadline, isExpired] = await escrow.read.getDeadline([escrowId]);
        expect(deadline > 0n).to.be.true;
        expect(isExpired).to.be.false;
      });

      it("Should auto-complete and pay seller after 7-day buyer inaction", async function () {
        const { escrow, seller, publicClient, escrowId } = await loadFixture(
          claimedEscrowSLAFixture,
        );

        await time.increase(7 * 24 * 60 * 60 + 1);

        const sellerBalanceBefore = await publicClient.getBalance({
          address: seller.account.address,
        });

        await escrow.write.triggerDeliveryTimeout([escrowId]);

        const escrowData = await escrow.read.escrows([escrowId]);
        expect(escrowData[5]).to.equal(5); // COMPLETED

        const sellerBalanceAfter = await publicClient.getBalance({
          address: seller.account.address,
        });
        expect(sellerBalanceAfter - sellerBalanceBefore > parseEther("9.9")).to
          .be.true;
      });

      it("Should revert triggerDeliveryTimeout before 7-day window expires", async function () {
        const { escrow, escrowId } = await loadFixture(claimedEscrowSLAFixture);

        await time.increase(3 * 24 * 60 * 60); // Only 3 days

        await expect(
          escrow.write.triggerDeliveryTimeout([escrowId]),
        ).to.be.rejectedWith("Delivery window has not expired");
      });

      it("Should revert buyerDenyDeliver after 7-day window expires", async function () {
        const { escrowAsBuyer, escrowId } = await loadFixture(
          claimedEscrowSLAFixture,
        );

        await time.increase(7 * 24 * 60 * 60 + 1);

        await expect(
          escrowAsBuyer.write.buyerDenyDeliver([escrowId]),
        ).to.be.rejectedWith("7-day dispute window has expired");
      });

      it("Should mark deadline as expired via getDeadline after 7 days", async function () {
        const { escrow, escrowId } = await loadFixture(claimedEscrowSLAFixture);

        await time.increase(7 * 24 * 60 * 60 + 1);

        const [, isExpired] = await escrow.read.getDeadline([escrowId]);
        expect(isExpired).to.be.true;
      });
    });

    describe("Return Tracking Flow (3-day Seller Window)", function () {
      it("Should allow buyer to submit return tracking (status 4 -> 7)", async function () {
        const { escrow, escrowId, escrowAsBuyer } = await loadFixture(
          disputedSLAFixture,
        );

        await escrowAsBuyer.write.buyerSubmitReturnTracking([
          escrowId,
          "TRACK999",
        ]);

        const escrowData = await escrow.read.escrows([escrowId]);
        expect(escrowData[5]).to.equal(7); // RETURN_SHIPPING
      });

      it("Should refund buyer when seller accepts return (status 7 -> 5)", async function () {
        const {
          escrow,
          buyer,
          publicClient,
          escrowId,
          escrowAsBuyer,
          escrowAsSeller,
        } = await loadFixture(disputedSLAFixture);

        await escrowAsBuyer.write.buyerSubmitReturnTracking([escrowId, ""]);

        const buyerBalanceBefore = await publicClient.getBalance({
          address: buyer.account.address,
        });

        await escrowAsSeller.write.sellerAcceptReturn([escrowId]);

        const escrowData = await escrow.read.escrows([escrowId]);
        expect(escrowData[5]).to.equal(5); // COMPLETED

        const buyerBalanceAfter = await publicClient.getBalance({
          address: buyer.account.address,
        });
        expect(buyerBalanceAfter - buyerBalanceBefore > parseEther("9.9")).to.be
          .true;
      });

      it("Should auto-refund buyer after 3-day seller silence (status 7 -> 6)", async function () {
        const { escrow, buyer, publicClient, escrowId, escrowAsBuyer } =
          await loadFixture(disputedSLAFixture);

        await escrowAsBuyer.write.buyerSubmitReturnTracking([escrowId, ""]);

        await time.increase(3 * 24 * 60 * 60 + 1); // Past 3-day window

        const buyerBalanceBefore = await publicClient.getBalance({
          address: buyer.account.address,
        });

        await escrow.write.triggerReturnTimeout([escrowId]);

        const escrowData = await escrow.read.escrows([escrowId]);
        expect(escrowData[5]).to.equal(6); // CANCELLED

        const buyerBalanceAfter = await publicClient.getBalance({
          address: buyer.account.address,
        });
        expect(buyerBalanceAfter - buyerBalanceBefore > parseEther("9.9")).to.be
          .true;
      });

      it("Should revert triggerReturnTimeout before 3-day window expires", async function () {
        const { escrow, escrowId, escrowAsBuyer } = await loadFixture(
          disputedSLAFixture,
        );

        await escrowAsBuyer.write.buyerSubmitReturnTracking([escrowId, ""]);
        await time.increase(1 * 24 * 60 * 60); // Only 1 day

        await expect(
          escrow.write.triggerReturnTimeout([escrowId]),
        ).to.be.rejectedWith("Return response window has not expired");
      });

      it("Should revert sellerAcceptReturn after 3-day deadline", async function () {
        const { escrowId, escrowAsBuyer, escrowAsSeller } = await loadFixture(
          disputedSLAFixture,
        );

        await escrowAsBuyer.write.buyerSubmitReturnTracking([escrowId, ""]);
        await time.increase(3 * 24 * 60 * 60 + 1);

        await expect(
          escrowAsSeller.write.sellerAcceptReturn([escrowId]),
        ).to.be.rejectedWith("3-day response window has expired");
      });
    });

    describe("Counter-Dispute and Peer Mediation (10-day Window)", function () {
      it("Should allow seller to counter-dispute (status 7 -> 8)", async function () {
        const { escrow, escrowId, escrowAsSeller } = await loadFixture(
          returnShippingSLAFixture,
        );

        await escrowAsSeller.write.sellerCounterDispute([escrowId]);

        const escrowData = await escrow.read.escrows([escrowId]);
        expect(escrowData[5]).to.equal(8); // PEER_MEDIATION
      });

      it("Should set 10-day deadline after counter-dispute", async function () {
        const { escrow, escrowId, escrowAsSeller } = await loadFixture(
          returnShippingSLAFixture,
        );

        await escrowAsSeller.write.sellerCounterDispute([escrowId]);

        const [deadline, isExpired] = await escrow.read.getDeadline([escrowId]);
        expect(deadline > 0n).to.be.true;
        expect(isExpired).to.be.false;
      });

      it("Should refund buyer when peer mediation expires (status 8 -> 6)", async function () {
        const { escrow, buyer, publicClient, escrowId, escrowAsSeller } =
          await loadFixture(returnShippingSLAFixture);

        await escrowAsSeller.write.sellerCounterDispute([escrowId]);

        await time.increase(10 * 24 * 60 * 60 + 1); // Past 10-day window

        const buyerBalanceBefore = await publicClient.getBalance({
          address: buyer.account.address,
        });

        await escrow.write.triggerPeerMediationTimeout([escrowId]);

        const escrowData = await escrow.read.escrows([escrowId]);
        expect(escrowData[5]).to.equal(6); // CANCELLED

        const buyerBalanceAfter = await publicClient.getBalance({
          address: buyer.account.address,
        });
        expect(buyerBalanceAfter - buyerBalanceBefore > parseEther("9.9")).to.be
          .true;
      });

      it("Should revert triggerPeerMediationTimeout before 10-day window expires", async function () {
        const { escrow, escrowId, escrowAsSeller } = await loadFixture(
          returnShippingSLAFixture,
        );

        await escrowAsSeller.write.sellerCounterDispute([escrowId]);
        await time.increase(5 * 24 * 60 * 60); // Only 5 days

        await expect(
          escrow.write.triggerPeerMediationTimeout([escrowId]),
        ).to.be.rejectedWith("Peer mediation window has not expired");
      });

      it("Should revert sellerCounterDispute after 3-day window expires", async function () {
        const { escrowId, escrowAsSeller } = await loadFixture(
          returnShippingSLAFixture,
        );

        await time.increase(3 * 24 * 60 * 60 + 1); // Past 3-day seller window

        await expect(
          escrowAsSeller.write.sellerCounterDispute([escrowId]),
        ).to.be.rejectedWith("3-day response window has expired");
      });
    });
  });
});
