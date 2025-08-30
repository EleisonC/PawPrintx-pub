"use client"

import { useEffect, useMemo, useState } from "react"
import { ConnectionProvider, useConnection, useWallet, WalletProvider } from "@solana/wallet-adapter-react"
import { WalletAdapterNetwork } from "@solana/wallet-adapter-base"
import { WalletModalProvider, WalletMultiButton } from "@solana/wallet-adapter-react-ui"
import { clusterApiUrl, LAMPORTS_PER_SOL } from "@solana/web3.js"
import { Buffer } from "buffer"

// Default styles that can be overridden by your app
import "@solana/wallet-adapter-react-ui/styles.css"
import RegisterShelter from "../src/components/registerNewShelter"
import PawPrintDonate from "../src/components/pawPrintDonor"

if (typeof window !== "undefined") {
  // @ts-ignore
  window.Buffer = Buffer
}

function WalletBalance() {
  const { connection } = useConnection()
  const { publicKey, connected } = useWallet()
  const [balance, setBalance] = useState<number | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!connected || !publicKey) {
      setBalance(null)
      return
    }

    const fetchBalance = async () => {
      try {
        setLoading(true)
        const walletBalance = await connection.getBalance(publicKey)
        setBalance(walletBalance / LAMPORTS_PER_SOL)
      } catch (error) {
        console.error("Error fetching wallet balance:", error)
        setBalance(0)
      } finally {
        setLoading(false)
      }
    }

    fetchBalance()

    // Refresh balance every 30 seconds
    const interval = setInterval(fetchBalance, 30000)
    return () => clearInterval(interval)
  }, [connection, publicKey, connected])

  if (!connected) {
    return null
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 pb-8 sm:pb-12">
      <div className="bg-background/80 backdrop-blur-sm rounded-2xl sm:rounded-3xl p-6 sm:p-8 shadow-premium-lg border border-border/50 text-center">
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 sm:gap-6">
          <div className="flex items-center gap-3">
            <span className="text-muted-foreground font-medium text-sm sm:text-base">Wallet Balance:</span>
          </div>
          <div className="flex items-center gap-2">
            {loading ? (
              <div className="animate-pulse bg-muted rounded-lg h-8 w-24"></div>
            ) : (
              <>
                <span className="text-2xl sm:text-3xl font-bold text-foreground text-crisp">
                  {balance !== null ? balance.toFixed(4) : "0.0000"}
                </span>
                <span className="text-lg sm:text-xl font-semibold text-primary">SOL</span>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default function Page() {
  // The network can be set to 'devnet', 'testnet', or 'mainnet-beta'.
  const network = WalletAdapterNetwork.Devnet
  // You can also provide a custom RPC endpoint.
  const endpoint = useMemo(() => clusterApiUrl(network), [network])

  const wallets = useMemo(
    () => [
      // if desired, manually define specific/custom wallets here (normally not required)
      // otherwise, the wallet-adapter will auto detect the wallets a user's browser has available
    ],
    [network],
  )

  // Tab state management
  const [activeTab, setActiveTab] = useState("donate") // 'donate' or 'shelter'

  return (
    <ConnectionProvider endpoint={endpoint}>
      <WalletProvider wallets={wallets} autoConnect>
        <WalletModalProvider>
          <div className="bg-background/98 backdrop-blur-md border-b border-border/40 sticky top-0 z-50 shadow-premium">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 sm:py-6">
              <div className="flex flex-col sm:flex-row justify-between items-center gap-4 sm:gap-0">
                <div className="flex items-center space-x-3 sm:space-x-4">
                  <div className="w-10 h-10 sm:w-12 sm:h-12 bg-white border-2 border-black flex items-center justify-center shadow-premium-lg relative">
                    <div className="absolute inset-1 border border-black/30"></div>
                    <span className="text-xl sm:text-2xl">🐾</span>
                  </div>
                  <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-foreground tracking-tight text-crisp font-sans">
                    PAWPRiNT
                  </h1>
                </div>
                <div className="flex items-center">
                  <WalletMultiButton className="!bg-primary hover:!bg-primary/90 !text-primary-foreground !border-0 !rounded-2xl !font-semibold !px-4 sm:!px-8 !py-3 sm:!py-4 !text-sm sm:!text-base !transition-all !duration-300 !shadow-premium hover:!shadow-premium-lg hover:!-translate-y-0.5" />
                </div>
              </div>
            </div>
          </div>

          <div className="bg-background paw-watermark">
            <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-24 lg:py-32 text-center relative z-10">
              <h2 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl xl:text-7xl font-bold text-foreground mb-6 sm:mb-8 text-balance leading-tight text-crisp font-sans tracking-tight">
                Donate SOL to Paws in Need
              </h2>
              <p className="text-lg sm:text-xl lg:text-2xl text-muted-foreground mb-12 sm:mb-16 lg:mb-20 text-pretty max-w-4xl mx-auto leading-relaxed font-medium px-4">
                Every donation directly helps shelter animals get the care they deserve. Simple, transparent, and
                powered by Solana Devent blockchain technology.
              </p>

              <div className="flex justify-center mb-12 sm:mb-16 px-4">
                <div className="bg-muted/80 backdrop-blur-sm rounded-2xl sm:rounded-3xl p-2 sm:p-3 inline-flex shadow-premium-lg border border-border/50 w-full max-w-md sm:max-w-none sm:w-auto">
                  <button
                    onClick={() => setActiveTab("donate")}
                    className={`flex-1 sm:flex-none px-6 sm:px-12 py-4 sm:py-5 rounded-xl sm:rounded-2xl font-semibold text-base sm:text-lg transition-all duration-300 text-crisp ${
                      activeTab === "donate"
                        ? "bg-background text-foreground shadow-premium-lg border border-border/30"
                        : "text-muted-foreground hover:text-foreground hover:bg-background/50"
                    }`}
                  >
                    Donate to Paws
                  </button>
                  <button
                    onClick={() => setActiveTab("shelter")}
                    className={`flex-1 sm:flex-none px-6 sm:px-12 py-4 sm:py-5 rounded-xl sm:rounded-2xl font-semibold text-base sm:text-lg transition-all duration-300 text-crisp ${
                      activeTab === "shelter"
                        ? "bg-background text-foreground shadow-premium-lg border border-border/30"
                        : "text-muted-foreground hover:text-foreground hover:bg-background/50"
                    }`}
                  >
                    Shelter Dashboard
                  </button>
                </div>
              </div>
            </div>
            <WalletBalance />
          </div>

          <div className="min-h-screen bg-background">
            {activeTab === "donate" && <PawPrintDonate />}
            {activeTab === "shelter" && <RegisterShelter />}
          </div>
        </WalletModalProvider>
      </WalletProvider>
    </ConnectionProvider>
  )
}
