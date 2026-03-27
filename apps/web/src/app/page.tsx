"use client";

import { useState } from "react";
import {
  Shield,
  Lock,
  CheckCircle,
  Store,
  ShoppingBag,
  List,
  ShieldAlert,
} from "lucide-react";
import { SellerCreateForm } from "@/components/escrow/seller-create-form";
import { BuyerCreateForm } from "@/components/escrow/buyer-create-form";
import { OpenListings } from "@/components/escrow/open-listings";
import { OpenRequests } from "@/components/escrow/open-requests";
import { EscrowList } from "@/components/escrow/escrow-list";
import { ServiceStats } from "@/components/escrow/service-stats";
import { AgentDisputes } from "@/components/escrow/agent-disputes";
import { Button } from "@/components/ui/button";

type Tab =
  | "sell"
  | "buy"
  | "browse-listings"
  | "browse-requests"
  | "my-payments"
  | "agent-disputes";

export default function Home() {
  const [activeTab, setActiveTab] = useState<Tab>("browse-listings");

  return (
    <main className="flex-1">
      {/* Hero Section */}
      <section className="relative py-12 lg:py-20 bg-gradient-to-b from-primary/5 to-background">
        <div className="container px-4 mx-auto max-w-7xl">
          <div className="text-center max-w-4xl mx-auto">
            <div className="inline-flex items-center gap-2 px-3 py-1 mb-6 text-sm font-medium bg-primary/10 text-primary rounded-full border border-primary/20">
              <Shield className="h-4 w-4" />
              Secure Payment Platform
            </div>

            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight mb-4">
              SafePay <span className="text-primary">Payment Service</span>
            </h1>

            <p className="text-lg md:text-xl text-muted-foreground mb-8 max-w-2xl mx-auto leading-relaxed">
              Secure transactions with blockchain-powered payments on Celo.
              Build trust and transact safely.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-12">
              <div className="flex flex-col items-center p-4">
                <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mb-3">
                  <Shield className="h-6 w-6 text-primary" />
                </div>
                <h3 className="font-semibold mb-1">Secure</h3>
                <p className="text-sm text-muted-foreground text-center">
                  Smart contract protection
                </p>
              </div>
              <div className="flex flex-col items-center p-4">
                <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mb-3">
                  <Lock className="h-6 w-6 text-primary" />
                </div>
                <h3 className="font-semibold mb-1">Trustless</h3>
                <p className="text-sm text-muted-foreground text-center">
                  No third-party required
                </p>
              </div>
              <div className="flex flex-col items-center p-4">
                <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mb-3">
                  <CheckCircle className="h-6 w-6 text-primary" />
                </div>
                <h3 className="font-semibold mb-1">Transparent</h3>
                <p className="text-sm text-muted-foreground text-center">
                  All transactions on-chain
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Service Stats */}
      <section className="py-8">
        <div className="container px-4 mx-auto max-w-7xl">
          <ServiceStats />
        </div>
      </section>

      {/* Main Content */}
      <section className="py-12">
        <div className="container px-4 mx-auto max-w-7xl">
          {/* Tab Navigation */}
          <div className="flex flex-wrap gap-2 mb-8 border-b pb-4">
            <Button
              variant={activeTab === "browse-listings" ? "default" : "outline"}
              onClick={() => setActiveTab("browse-listings")}
              className="flex items-center gap-2"
            >
              <Store className="h-4 w-4" />
              My Listings
            </Button>
            <Button
              variant={activeTab === "browse-requests" ? "default" : "outline"}
              onClick={() => setActiveTab("browse-requests")}
              className="flex items-center gap-2"
            >
              <ShoppingBag className="h-4 w-4" />
              My Requests
            </Button>
            <Button
              variant={activeTab === "sell" ? "default" : "outline"}
              onClick={() => setActiveTab("sell")}
              className="flex items-center gap-2"
            >
              <Store className="h-4 w-4" />
              Create Listing
            </Button>
            <Button
              variant={activeTab === "buy" ? "default" : "outline"}
              onClick={() => setActiveTab("buy")}
              className="flex items-center gap-2"
            >
              <ShoppingBag className="h-4 w-4" />
              Create Request
            </Button>
            <Button
              variant={activeTab === "my-payments" ? "default" : "outline"}
              onClick={() => setActiveTab("my-payments")}
              className="flex items-center gap-2"
            >
              <List className="h-4 w-4" />
              My Payments
            </Button>
            <Button
              variant={activeTab === "agent-disputes" ? "default" : "outline"}
              onClick={() => setActiveTab("agent-disputes")}
              className="flex items-center gap-2"
            >
              <ShieldAlert className="h-4 w-4" />
              Agent Disputes
            </Button>
          </div>

          {/* Tab Content */}
          <div className="min-h-[500px]">
            {activeTab === "browse-listings" && (
              <div>
                <OpenListings ownerOnly={true} />
              </div>
            )}

            {activeTab === "browse-requests" && (
              <div>
                <OpenRequests ownerOnly={true} />
              </div>
            )}

            {activeTab === "sell" && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <SellerCreateForm
                  onSuccess={() => setActiveTab("browse-listings")}
                />
                <div className="space-y-6">
                  <div className="bg-muted p-6 rounded-lg">
                    <h3 className="font-bold text-lg mb-3">Create a Listing</h3>
                    <p className="text-sm mb-4">
                      As a seller, you can create open listings that buyers can
                      browse and accept.
                    </p>
                    <ol className="space-y-3 text-sm">
                      <li className="flex gap-2">
                        <span className="font-semibold min-w-[1.5rem]">1.</span>
                        <span>Enter item name and set your price</span>
                      </li>
                      <li className="flex gap-2">
                        <span className="font-semibold min-w-[1.5rem]">2.</span>
                        <span>Listing appears in Browse Listings</span>
                      </li>
                      <li className="flex gap-2">
                        <span className="font-semibold min-w-[1.5rem]">3.</span>
                        <span>Buyer finds and accepts your listing</span>
                      </li>
                      <li className="flex gap-2">
                        <span className="font-semibold min-w-[1.5rem]">4.</span>
                        <span>Buyer sends payment (your price + 2% fee)</span>
                      </li>
                      <li className="flex gap-2">
                        <span className="font-semibold min-w-[1.5rem]">5.</span>
                        <span>You deliver and mark as delivered</span>
                      </li>
                      <li className="flex gap-2">
                        <span className="font-semibold min-w-[1.5rem]">6.</span>
                        <span>Buyer confirms to release funds to you</span>
                      </li>
                    </ol>
                  </div>
                </div>
              </div>
            )}

            {activeTab === "buy" && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <BuyerCreateForm
                  onSuccess={() => setActiveTab("browse-requests")}
                />
                <div className="space-y-6">
                  <div className="bg-muted p-6 rounded-lg">
                    <h3 className="font-bold text-lg mb-3">Create a Request</h3>
                    <p className="text-sm mb-4">
                      As a buyer, you can create requests that sellers can
                      browse and accept.
                    </p>
                    <ol className="space-y-3 text-sm">
                      <li className="flex gap-2">
                        <span className="font-semibold min-w-[1.5rem]">1.</span>
                        <span>Describe what you need and set your budget</span>
                      </li>
                      <li className="flex gap-2">
                        <span className="font-semibold min-w-[1.5rem]">2.</span>
                        <span>Request appears in Browse Requests</span>
                      </li>
                      <li className="flex gap-2">
                        <span className="font-semibold min-w-[1.5rem]">3.</span>
                        <span>Seller finds and accepts your request</span>
                      </li>
                      <li className="flex gap-2">
                        <span className="font-semibold min-w-[1.5rem]">4.</span>
                        <span>You send payment (budget + 2% fee)</span>
                      </li>
                      <li className="flex gap-2">
                        <span className="font-semibold min-w-[1.5rem]">5.</span>
                        <span>Seller delivers and marks as delivered</span>
                      </li>
                      <li className="flex gap-2">
                        <span className="font-semibold min-w-[1.5rem]">6.</span>
                        <span>You confirm to release funds to seller</span>
                      </li>
                    </ol>
                  </div>
                </div>
              </div>
            )}

            {activeTab === "my-payments" && (
              <div>
                <EscrowList />
              </div>
            )}

            {activeTab === "agent-disputes" && (
              <div>
                <AgentDisputes />
              </div>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
