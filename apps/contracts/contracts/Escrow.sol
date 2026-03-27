//SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "./AccessControl.sol";

/// @title Multi-Escrow Service Contract
/// @author Refactored for multi-escrow capability
/// @notice A reusable escrow service allowing users to create and manage multiple escrow transactions
/// @dev Implements per-escrow access control, percentage-based fees, and mutual cancellation

contract EscrowService is AccessControl {
    
    // ============ State Variables ============
    
    bytes32 public constant AGENT_ROLE = keccak256("AGENT_ROLE");

    // ============ SLA Constants ============
    uint256 public constant DELIVERY_WINDOW = 7 days;         // buyer must act after seller ships
    uint256 public constant RETURN_RESPONSE_WINDOW = 3 days;  // seller must respond after buyer submits return
    uint256 public constant PEER_MEDIATION_WINDOW = 10 days;  // parties must resolve before auto-cancel
    
    address payable public immutable agent;
    uint256 public feePercentage = 200; // 2% in basis points (200/10000)
    uint256 public constant MAX_FEE = 500; // 5% maximum
    uint256 public escrowCounter;
    
    // Track total service statistics
    uint256 public totalEscrows;
    uint256 public totalVolume;
    uint256 public feesCollected;
    
    // ============ Structs ============
    
    struct Escrow {
        address payable buyer;
        address payable seller;
        uint256 price;
        uint256 paidAmount;
        uint256 fee;
        // 0: created, 1: paid, 2: claimed, 3: mediation, 4: disputed, 5: completed, 6: cancelled
        // 7: return_shipping, 8: peer_mediation
        uint32 status;
        uint256 createdAt;
        uint256 updatedAt;
        bool buyerCancellationRequested;
        bool sellerCancellationRequested;
        string itemName;
        address creator;
        uint256 slaDeadline;      // deadline for the current SLA window (0 = no deadline set)
        string returnTrackingId;  // tracking ID submitted by buyer during return (may be empty)
    }
    
    // ============ Storage ============
    
    mapping(uint256 => Escrow) public escrows;
    mapping(address => uint256[]) public userEscrows;
    
    // ============ Events ============
    
    event EscrowCreated(uint256 indexed escrowId, address indexed buyer, address indexed seller, uint256 price, uint256 fee);
    event BuyerAccepted(uint256 indexed escrowId, address indexed buyer);
    event SellerAccepted(uint256 indexed escrowId, address indexed seller);
    event PaymentSent(uint256 indexed escrowId, address indexed buyer, uint256 amount);
    event PaymentClaimed(uint256 indexed escrowId, address indexed seller);
    event DeliveryConfirmed(uint256 indexed escrowId, address indexed buyer, uint256 amountToSeller);
    event DeliveryDenied(uint256 indexed escrowId, address indexed buyer);
    event MediationRequested(uint256 indexed escrowId, address indexed requester);
    event DisputeResolvedForSeller(uint256 indexed escrowId, uint256 amount);
    event DisputeResolvedForBuyer(uint256 indexed escrowId, uint256 amount);
    event CancellationRequested(uint256 indexed escrowId, address indexed requester);
    event EscrowCancelled(uint256 indexed escrowId, uint256 refundAmount);
    event FeePercentageUpdated(uint256 oldFee, uint256 newFee);
    // SLA / dispute-return events
    event ReturnTrackingSubmitted(uint256 indexed escrowId, address indexed buyer, string trackingId);
    event ReturnAcceptedBySeller(uint256 indexed escrowId, address indexed seller, uint256 refundAmount);
    event CounterDisputeFiled(uint256 indexed escrowId, address indexed seller);
    event DeliveryAutoCompleted(uint256 indexed escrowId, uint256 amountToSeller);
    event ReturnAutoResolved(uint256 indexed escrowId, uint256 refundAmount);
    event PeerMediationExpired(uint256 indexed escrowId, uint256 refundAmount);
    
    // ============ Modifiers ============
    
    modifier onlyBuyer(uint256 escrowId) {
        require(msg.sender == escrows[escrowId].buyer, "Only buyer can call this");
        _;
    }
    
    modifier onlySeller(uint256 escrowId) {
        require(msg.sender == escrows[escrowId].seller, "Only seller can call this");
        _;
    }
    
    modifier escrowExists(uint256 escrowId) {
        require(escrows[escrowId].creator != address(0), "Escrow does not exist");
        _;
    }
    
    modifier inStatus(uint256 escrowId, uint32 requiredStatus) {
        require(escrows[escrowId].status == requiredStatus, "Invalid escrow status");
        _;
    }
    
    // ============ Constructor ============
    
    constructor() {
        agent = payable(msg.sender);
        _grantRole(AGENT_ROLE, agent);
    }
    
    // ============ Core Functions ============
    
    /// @notice Create a new escrow transaction (traditional: both parties specified)
    /// @param seller The seller's address
    /// @param price The transaction price in wei
    /// @return escrowId The ID of the created escrow
    function createEscrow(address payable seller, uint256 price) 
        external 
        returns (uint256) 
    {
        require(seller != address(0), "Invalid seller address");
        require(seller != msg.sender, "Buyer and seller cannot be the same");
        require(price > 0, "Price must be greater than 0");
        
        uint256 escrowId = escrowCounter++;
        uint256 fee = (price * feePercentage) / 10000;

        Escrow storage e = escrows[escrowId];
        e.buyer = payable(msg.sender);
        e.seller = seller;
        e.price = price;
        e.paidAmount = 0;
        e.fee = fee;
        e.status = 0;
        e.createdAt = block.timestamp;
        e.updatedAt = block.timestamp;
        e.buyerCancellationRequested = false;
        e.sellerCancellationRequested = false;
        e.itemName = "";
        e.creator = msg.sender;
        e.slaDeadline = 0;
        e.returnTrackingId = "";
        
        userEscrows[msg.sender].push(escrowId);
        userEscrows[seller].push(escrowId);
        
        totalEscrows++;
        
        emit EscrowCreated(escrowId, msg.sender, seller, price, fee);
        
        return escrowId;
    }
    
    /// @notice Seller creates a transaction with item description (buyer accepts later)
    /// @param itemName Description of the item/service
    /// @param price The transaction price in wei
    /// @return escrowId The ID of the created escrow
    function sellerCreateTransaction(string calldata itemName, uint256 price)
        external
        returns (uint256)
    {
        require(bytes(itemName).length > 0, "Item name required");
        require(price > 0, "Price must be greater than 0");
        
        uint256 escrowId = escrowCounter++;
        uint256 fee = (price * feePercentage) / 10000;

        Escrow storage e = escrows[escrowId];
        e.buyer = payable(address(0));
        e.seller = payable(msg.sender);
        e.price = price;
        e.paidAmount = 0;
        e.fee = fee;
        e.status = 0;
        e.createdAt = block.timestamp;
        e.updatedAt = block.timestamp;
        e.buyerCancellationRequested = false;
        e.sellerCancellationRequested = false;
        e.itemName = itemName;
        e.creator = msg.sender;
        e.slaDeadline = 0;
        e.returnTrackingId = "";
        
        userEscrows[msg.sender].push(escrowId);
        totalEscrows++;
        
        emit EscrowCreated(escrowId, address(0), msg.sender, price, fee);
        
        return escrowId;
    }
    
    /// @notice Buyer accepts a seller-created open transaction
    /// @param escrowId The ID of the escrow
    function buyerAcceptTransaction(uint256 escrowId)
        external
        escrowExists(escrowId)
    {
        Escrow storage escrow = escrows[escrowId];
        require(escrow.status == 0, "Invalid escrow status");
        require(escrow.buyer == address(0), "Buyer already set");
        require(escrow.creator == escrow.seller, "Not a seller-created transaction");
        require(msg.sender != escrow.seller, "Seller cannot be buyer");
        
        escrow.buyer = payable(msg.sender);
        escrow.updatedAt = block.timestamp;
        userEscrows[msg.sender].push(escrowId);
        
        emit BuyerAccepted(escrowId, msg.sender);
    }
    
    /// @notice Buyer creates a transaction request (seller accepts later)
    /// @param itemName Description of the item/service requested
    /// @param price The transaction price in wei
    /// @return escrowId The ID of the created escrow
    function buyerCreateTransaction(string calldata itemName, uint256 price)
        external
        returns (uint256)
    {
        require(bytes(itemName).length > 0, "Item name required");
        require(price > 0, "Price must be greater than 0");
        
        uint256 escrowId = escrowCounter++;
        uint256 fee = (price * feePercentage) / 10000;

        Escrow storage e = escrows[escrowId];
        e.buyer = payable(msg.sender);
        e.seller = payable(address(0));
        e.price = price;
        e.paidAmount = 0;
        e.fee = fee;
        e.status = 0;
        e.createdAt = block.timestamp;
        e.updatedAt = block.timestamp;
        e.buyerCancellationRequested = false;
        e.sellerCancellationRequested = false;
        e.itemName = itemName;
        e.creator = msg.sender;
        e.slaDeadline = 0;
        e.returnTrackingId = "";
        
        userEscrows[msg.sender].push(escrowId);
        totalEscrows++;
        
        emit EscrowCreated(escrowId, msg.sender, address(0), price, fee);
        
        return escrowId;
    }
    
    /// @notice Seller accepts a buyer-created open transaction request
    /// @param escrowId The ID of the escrow
    function sellerAcceptTransaction(uint256 escrowId)
        external
        escrowExists(escrowId)
    {
        Escrow storage escrow = escrows[escrowId];
        require(escrow.status == 0, "Invalid escrow status");
        require(escrow.seller == address(0), "Seller already set");
        require(escrow.creator == escrow.buyer, "Not a buyer-created transaction");
        require(msg.sender != escrow.buyer, "Buyer cannot be seller");
        
        escrow.seller = payable(msg.sender);
        escrow.updatedAt = block.timestamp;
        userEscrows[msg.sender].push(escrowId);
        
        emit SellerAccepted(escrowId, msg.sender);
    }
    
    /// @notice Buyer sends payment to escrow
    /// @param escrowId The ID of the escrow
    function buyerSendPayment(uint256 escrowId) 
        external 
        payable 
        escrowExists(escrowId)
        onlyBuyer(escrowId)
        inStatus(escrowId, 0)
    {
        Escrow storage escrow = escrows[escrowId];
        require(escrow.buyer != address(0), "Buyer not set");
        require(escrow.seller != address(0), "Seller not set");
        uint256 totalRequired = escrow.price + escrow.fee;
        
        require(msg.value >= totalRequired, "Insufficient payment amount");
        
        escrow.paidAmount = msg.value;
        escrow.status = 1;
        escrow.updatedAt = block.timestamp;
        
        // Transfer fee to agent immediately
        (bool success, ) = agent.call{value: escrow.fee}("");
        require(success, "Fee transfer failed");
        
        feesCollected += escrow.fee;
        totalVolume += escrow.price;
        
        emit PaymentSent(escrowId, msg.sender, msg.value);
    }
    
    /// @notice Seller claims/acknowledges payment received
    /// @param escrowId The ID of the escrow
    function sellerClaimPayment(uint256 escrowId)
        external
        escrowExists(escrowId)
        onlySeller(escrowId)
        inStatus(escrowId, 1)
    {
        Escrow storage escrow = escrows[escrowId];
        escrow.status = 2;
        escrow.updatedAt = block.timestamp;
        escrow.slaDeadline = block.timestamp + DELIVERY_WINDOW; // 7-day buyer action window starts now
        
        emit PaymentClaimed(escrowId, msg.sender);
    }
    
    /// @notice Buyer confirms successful delivery
    /// @param escrowId The ID of the escrow
    function buyerConfirmDeliver(uint256 escrowId)
        external
        escrowExists(escrowId)
        onlyBuyer(escrowId)
        inStatus(escrowId, 2)
    {
        Escrow storage escrow = escrows[escrowId];
        uint256 amountToSeller = escrow.price;
        
        escrow.status = 5;
        escrow.updatedAt = block.timestamp;
        
        (bool success, ) = escrow.seller.call{value: amountToSeller}("");
        require(success, "Transfer to seller failed");
        
        emit DeliveryConfirmed(escrowId, msg.sender, amountToSeller);
    }
    
    /// @notice Buyer denies delivery
    /// @param escrowId The ID of the escrow
    function buyerDenyDeliver(uint256 escrowId)
        external
        escrowExists(escrowId)
        onlyBuyer(escrowId)
        inStatus(escrowId, 2)
    {
        Escrow storage escrow = escrows[escrowId];
        require(
            escrow.slaDeadline == 0 || block.timestamp <= escrow.slaDeadline,
            "7-day dispute window has expired"
        );
        escrow.status = 4;
        escrow.slaDeadline = 0;
        escrow.updatedAt = block.timestamp;
        
        emit DeliveryDenied(escrowId, msg.sender);
    }
    
    /// @notice Request agent mediation for dispute resolution
    /// @param escrowId The ID of the escrow
    function requestMediation(uint256 escrowId)
        external
        escrowExists(escrowId)
        inStatus(escrowId, 4)
    {
        Escrow storage escrow = escrows[escrowId];
        require(
            msg.sender == escrow.buyer || msg.sender == escrow.seller,
            "Only buyer or seller can request mediation"
        );
        
        escrow.status = 3;
        escrow.updatedAt = block.timestamp;
        
        emit MediationRequested(escrowId, msg.sender);
    }

    // ============ SLA / Dispute Return Flow ============

    /// @notice Buyer submits return tracking after denying delivery (status 4 → 7)
    /// @dev trackingId may be empty string for manual status update
    /// @param escrowId The ID of the escrow
    /// @param trackingId Carrier tracking number (may be empty)
    function buyerSubmitReturnTracking(uint256 escrowId, string calldata trackingId)
        external
        escrowExists(escrowId)
        onlyBuyer(escrowId)
        inStatus(escrowId, 4)
    {
        Escrow storage escrow = escrows[escrowId];
        escrow.returnTrackingId = trackingId;
        escrow.status = 7;
        escrow.slaDeadline = block.timestamp + RETURN_RESPONSE_WINDOW; // 3-day seller response window
        escrow.updatedAt = block.timestamp;

        emit ReturnTrackingSubmitted(escrowId, msg.sender, trackingId);
    }

    /// @notice Seller accepts the returned item, refunding the buyer (status 7 → 5/COMPLETED)
    /// @param escrowId The ID of the escrow
    function sellerAcceptReturn(uint256 escrowId)
        external
        escrowExists(escrowId)
        onlySeller(escrowId)
        inStatus(escrowId, 7)
    {
        Escrow storage escrow = escrows[escrowId];
        require(block.timestamp <= escrow.slaDeadline, "3-day response window has expired");

        uint256 refundAmount = escrow.price;
        escrow.status = 5; // COMPLETED — buyer gets refund
        escrow.slaDeadline = 0;
        escrow.updatedAt = block.timestamp;

        (bool success, ) = escrow.buyer.call{value: refundAmount}("");
        require(success, "Refund to buyer failed");

        emit ReturnAcceptedBySeller(escrowId, msg.sender, refundAmount);
    }

    /// @notice Seller counter-disputes the return, entering peer mediation (status 7 → 8)
    /// @param escrowId The ID of the escrow
    function sellerCounterDispute(uint256 escrowId)
        external
        escrowExists(escrowId)
        onlySeller(escrowId)
        inStatus(escrowId, 7)
    {
        Escrow storage escrow = escrows[escrowId];
        require(block.timestamp <= escrow.slaDeadline, "3-day response window has expired");

        escrow.status = 8; // PEER_MEDIATION
        escrow.slaDeadline = block.timestamp + PEER_MEDIATION_WINDOW; // 10-day peer resolution window
        escrow.updatedAt = block.timestamp;

        emit CounterDisputeFiled(escrowId, msg.sender);
    }

    /// @notice Anyone can trigger delivery auto-completion after the 7-day window (status 2 → 5)
    /// @dev Buyer silence = delivery accepted; funds released to seller
    /// @param escrowId The ID of the escrow
    function triggerDeliveryTimeout(uint256 escrowId)
        external
        escrowExists(escrowId)
        inStatus(escrowId, 2)
    {
        Escrow storage escrow = escrows[escrowId];
        require(escrow.slaDeadline > 0, "SLA deadline not set");
        require(block.timestamp > escrow.slaDeadline, "Delivery window has not expired");

        uint256 amountToSeller = escrow.price;
        escrow.status = 5;
        escrow.slaDeadline = 0;
        escrow.updatedAt = block.timestamp;

        (bool success, ) = escrow.seller.call{value: amountToSeller}("");
        require(success, "Transfer to seller failed");

        emit DeliveryAutoCompleted(escrowId, amountToSeller);
    }

    /// @notice Anyone can trigger return auto-resolution after the 3-day window (status 7 → 6)
    /// @dev Seller silence = return accepted; buyer is refunded
    /// @param escrowId The ID of the escrow
    function triggerReturnTimeout(uint256 escrowId)
        external
        escrowExists(escrowId)
        inStatus(escrowId, 7)
    {
        Escrow storage escrow = escrows[escrowId];
        require(escrow.slaDeadline > 0, "SLA deadline not set");
        require(block.timestamp > escrow.slaDeadline, "Return response window has not expired");

        uint256 refundAmount = escrow.price;
        escrow.status = 6; // CANCELLED
        escrow.slaDeadline = 0;
        escrow.updatedAt = block.timestamp;

        (bool success, ) = escrow.buyer.call{value: refundAmount}("");
        require(success, "Refund to buyer failed");

        emit ReturnAutoResolved(escrowId, refundAmount);
    }

    /// @notice Anyone can trigger peer-mediation expiry after the 10-day window (status 8 → 6)
    /// @dev No agreement reached; buyer is refunded automatically
    /// @param escrowId The ID of the escrow
    function triggerPeerMediationTimeout(uint256 escrowId)
        external
        escrowExists(escrowId)
        inStatus(escrowId, 8)
    {
        Escrow storage escrow = escrows[escrowId];
        require(escrow.slaDeadline > 0, "SLA deadline not set");
        require(block.timestamp > escrow.slaDeadline, "Peer mediation window has not expired");

        uint256 refundAmount = escrow.price;
        escrow.status = 6; // CANCELLED
        escrow.slaDeadline = 0;
        escrow.updatedAt = block.timestamp;

        (bool success, ) = escrow.buyer.call{value: refundAmount}("");
        require(success, "Refund to buyer failed");

        emit PeerMediationExpired(escrowId, refundAmount);
    }
    
    /// @notice Agent resolves dispute in favor of seller
    /// @param escrowId The ID of the escrow
    function agentConfirmTransaction(uint256 escrowId)
        external
        escrowExists(escrowId)
        onlyRole(AGENT_ROLE)
        inStatus(escrowId, 3)
    {
        Escrow storage escrow = escrows[escrowId];
        uint256 amountToSeller = escrow.price;
        
        escrow.status = 5;
        escrow.updatedAt = block.timestamp;
        
        (bool success, ) = escrow.seller.call{value: amountToSeller}("");
        require(success, "Transfer to seller failed");
        
        emit DisputeResolvedForSeller(escrowId, amountToSeller);
    }
    
    /// @notice Agent resolves dispute in favor of buyer (refund)
    /// @param escrowId The ID of the escrow
    function agentCancelTransaction(uint256 escrowId)
        external
        escrowExists(escrowId)
        onlyRole(AGENT_ROLE)
        inStatus(escrowId, 3)
    {
        Escrow storage escrow = escrows[escrowId];
        uint256 refundAmount = escrow.price;
        
        escrow.status = 5;
        escrow.updatedAt = block.timestamp;
        
        (bool success, ) = escrow.buyer.call{value: refundAmount}("");
        require(success, "Refund to buyer failed");
        
        emit DisputeResolvedForBuyer(escrowId, refundAmount);
    }
    
    // ============ Cancellation Functions ============
    
    /// @notice Request cancellation of escrow (requires both parties' consent)
    /// @param escrowId The ID of the escrow
    function requestCancellation(uint256 escrowId)
        external
        escrowExists(escrowId)
    {
        Escrow storage escrow = escrows[escrowId];
        require(escrow.status <= 2, "Cannot cancel escrow in this status");
        require(
            msg.sender == escrow.buyer || msg.sender == escrow.seller,
            "Only buyer or seller can request cancellation"
        );
        
        if (msg.sender == escrow.buyer) {
            escrow.buyerCancellationRequested = true;
        } else {
            escrow.sellerCancellationRequested = true;
        }
        
        emit CancellationRequested(escrowId, msg.sender);
        
        // If buyer requests cancellation before payment, auto-cancel without seller approval
        if (msg.sender == escrow.buyer && escrow.status == 0) {
            _executeCancellation(escrowId);
        }
        // If both parties have requested, execute cancellation
        else if (escrow.buyerCancellationRequested && escrow.sellerCancellationRequested) {
            _executeCancellation(escrowId);
        }
    }
    
    /// @dev Internal function to execute cancellation
    function _executeCancellation(uint256 escrowId) private {
        Escrow storage escrow = escrows[escrowId];
        uint256 refundAmount = 0;
        
        // Only refund if payment was made
        if (escrow.status >= 1) {
            refundAmount = escrow.price;
            (bool success, ) = escrow.buyer.call{value: refundAmount}("");
            require(success, "Refund failed");
        }
        
        escrow.status = 6;
        escrow.updatedAt = block.timestamp;
        
        emit EscrowCancelled(escrowId, refundAmount);
    }
    
    // ============ Admin Functions ============
    
    /// @notice Update the service fee percentage
    /// @param newFeePercentage New fee in basis points (e.g., 200 = 2%)
    function setFeePercentage(uint256 newFeePercentage) 
        external 
        onlyRole(AGENT_ROLE) 
    {
        require(newFeePercentage <= MAX_FEE, "Fee exceeds maximum");
        
        uint256 oldFee = feePercentage;
        feePercentage = newFeePercentage;
        
        emit FeePercentageUpdated(oldFee, newFeePercentage);
    }
    
    // ============ View Functions ============
    
    /// @notice Get complete escrow details
    /// @param escrowId The ID of the escrow
    function getEscrow(uint256 escrowId) 
        external 
        view 
        escrowExists(escrowId)
        returns (Escrow memory) 
    {
        return escrows[escrowId];
    }
    
    /// @notice Get all escrow IDs for a user
    /// @param user The user's address
    function getUserEscrows(address user) 
        external 
        view 
        returns (uint256[] memory) 
    {
        return userEscrows[user];
    }
    
    /// @notice Get escrows for a user filtered by status
    /// @param user The user's address
    /// @param status The status to filter by
    function getEscrowsByStatus(address user, uint32 status)
        external
        view
        returns (uint256[] memory)
    {
        uint256[] memory allEscrows = userEscrows[user];
        uint256 count = 0;
        
        // Count matching escrows
        for (uint256 i = 0; i < allEscrows.length; i++) {
            if (escrows[allEscrows[i]].status == status) {
                count++;
            }
        }
        
        // Create result array
        uint256[] memory result = new uint256[](count);
        uint256 index = 0;
        
        for (uint256 i = 0; i < allEscrows.length; i++) {
            if (escrows[allEscrows[i]].status == status) {
                result[index] = allEscrows[i];
                index++;
            }
        }
        
        return result;
    }
    
    /// @notice Get balance held for a specific escrow
    /// @param escrowId The ID of the escrow
    function getEscrowBalance(uint256 escrowId)
        external
        view
        escrowExists(escrowId)
        returns (uint256)
    {
        Escrow memory escrow = escrows[escrowId];
        // Status 1 (paid), 2 (claimed), 3 (mediation), 4 (disputed),
        // 7 (return_shipping), 8 (peer_mediation) all hold funds in the contract
        if ((escrow.status >= 1 && escrow.status <= 4) ||
            escrow.status == 7 || escrow.status == 8) {
            return escrow.price;
        }
        return 0;
    }
    
    /// @notice Get service statistics
    function getServiceStats()
        external
        view
        returns (uint256 _totalEscrows, uint256 _totalVolume, uint256 _feesCollected, uint256 _feePercentage)
    {
        return (totalEscrows, totalVolume, feesCollected, feePercentage);
    }
    
    /// @notice Get all open seller transactions (waiting for buyers)
    function getOpenSellerTransactions()
        external
        view
        returns (uint256[] memory)
    {
        uint256[] memory temp = new uint256[](escrowCounter);
        uint256 count = 0;
        
        for (uint256 i = 0; i < escrowCounter; i++) {
            if (escrows[i].buyer == address(0) && 
                escrows[i].seller != address(0) && 
                escrows[i].status == 0) {
                temp[count] = i;
                count++;
            }
        }
        
        uint256[] memory result = new uint256[](count);
        for (uint256 i = 0; i < count; i++) {
            result[i] = temp[i];
        }
        return result;
    }
    
    /// @notice Get all open buyer requests (waiting for sellers)
    function getOpenBuyerTransactions()
        external
        view
        returns (uint256[] memory)
    {
        uint256[] memory temp = new uint256[](escrowCounter);
        uint256 count = 0;
        
        for (uint256 i = 0; i < escrowCounter; i++) {
            if (escrows[i].seller == address(0) && 
                escrows[i].buyer != address(0) && 
                escrows[i].status == 0) {
                temp[count] = i;
                count++;
            }
        }
        
        uint256[] memory result = new uint256[](count);
        for (uint256 i = 0; i < count; i++) {
            result[i] = temp[i];
        }
        return result;
    }
    
    /// @notice Get contract balance
    function getContractBalance() 
        external 
        view 
        onlyRole(AGENT_ROLE) 
        returns (uint256) 
    {
        return address(this).balance;
    }

    /// @notice Get the SLA deadline and expiry state for an escrow
    /// @param escrowId The ID of the escrow
    /// @return deadline The UNIX timestamp of the current SLA deadline (0 if none set)
    /// @return isExpired True when the deadline has passed
    function getDeadline(uint256 escrowId)
        external
        view
        escrowExists(escrowId)
        returns (uint256 deadline, bool isExpired)
    {
        deadline = escrows[escrowId].slaDeadline;
        isExpired = deadline > 0 && block.timestamp > deadline;
    }
    
    /// @notice Allow contract to receive ETH
    receive() external payable {}
}