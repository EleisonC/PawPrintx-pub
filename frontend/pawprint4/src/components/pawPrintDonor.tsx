"use client"

import { AnchorProvider, BN, Program, setProvider } from "@coral-xyz/anchor"
import { clusterApiUrl, Connection, LAMPORTS_PER_SOL, PublicKey, SystemProgram, SYSVAR_CLOCK_PUBKEY } from "@solana/web3.js"
import { useAnchorWallet } from "@solana/wallet-adapter-react"
import { useEffect, useState } from "react"
import idlJson from "../pawprint.json"
import bs58 from "bs58"
import type { Pawprint } from "../pawprint"
const programID = new PublicKey(idlJson.address)

export default function PawPrintDonate() {
  const myWallet = useAnchorWallet()
  const connection = new Connection(clusterApiUrl("devnet"), "confirmed")
  const [isLoading, setIsLoading] = useState(false)
  const [paws, setPaws] = useState([])
  const [dataRefreshKey, setDataRefreshKey] = useState(0)
  const [solPrice, setSolPrice] = useState(0)

  const fetchSolPrice = async () => {
    try {
      const response = await fetch("https://api.coingecko.com/api/v3/simple/price?ids=solana&vs_currencies=usd")
      const data = await response.json()
      setSolPrice(data.solana.usd)
    } catch (error) {
      console.error("Error fetching SOL price:", error)
    }
  }

  useEffect(() => {
    fetchSolPrice()
    const interval = setInterval(fetchSolPrice, 5 * 60 * 1000) // Update every 5 minutes
    return () => clearInterval(interval)
  }, [])

  function getProvider() {
    if (!myWallet) return null
    const provider = new AnchorProvider(connection, myWallet, {
      commitment: "confirmed",
    })
    setProvider(provider)
    return provider
  }

  // Load paws data
  useEffect(() => {
    const loadInitialData = async () => {
      try {
        setIsLoading(true)
        const paws = await getPaws()
        setPaws(paws || [])
      } catch (error) {
        console.error("Failed to load initial data:", error)
      } finally {
        setIsLoading(false)
      }
    }

    loadInitialData()
  }, [dataRefreshKey])

  const getPaws = async () => {
    try {
      const dummyWallet = {
        publicKey: new PublicKey("11111111111111111111111111111111"), // System program as dummy
        signTransaction: () => {
          throw new Error("No wallet connected")
        },
        signAllTransactions: () => {
          throw new Error("No wallet connected")
        },
      }

      const provider = new AnchorProvider(connection, dummyWallet, {
        commitment: "confirmed",
      })

      const program = new Program<Pawprint>(idlJson, provider)
      const discriminatorBytes = new Uint8Array([51, 85, 221, 170, 17, 89, 98, 122])
      const discriminatorBase58 = bs58.encode(discriminatorBytes)

      const config = {
        commitment: "finalized",
        filters: [
          {
            memcmp: {
              bytes: discriminatorBase58,
              offset: 0,
            },
          },
        ],
      }

      const pawAccounts = await connection.getParsedProgramAccounts(programID, config)
      const pawRecords = await Promise.all(
        pawAccounts.map(async (pawRecord) => ({
          ...(await program.account.pawRecord.fetch(pawRecord.pubkey)),
          pubkey: pawRecord.pubkey,
        })),
      )

      console.log("Fetched paw records:", pawRecords)
      return pawRecords
    } catch (error) {
      console.error("Error fetching paws:", error)
      return []
    }
  }

  const refreshData = () => {
    setDataRefreshKey((prev) => prev + 1)
  }

  const PawCard = ({ paw, onRefresh }) => {
    const [donateAmount, setDonateAmount] = useState(0)
    const [isProcessing, setIsProcessing] = useState(false)
    const [copiedField, setCopiedField] = useState("")
    const [vaultBalance, setVaultBalance] = useState(0)

    useEffect(() => {
      const fetchBalance = async () => {
        try {
          const pawVaultPda = getPawVaultPda()
          if (pawVaultPda) {
            const balance = await connection.getBalance(pawVaultPda)
            setVaultBalance(balance)
          }
        } catch (error) {
          console.error("Error fetching vault balance:", error)
          setVaultBalance(0)
        }
      }

      if (paw.pubkey) {
        fetchBalance()
      }
    }, [paw.pubkey])

    const solBalance = (vaultBalance / LAMPORTS_PER_SOL).toFixed(4)
    const usdValue = (Number.parseFloat(solBalance) * solPrice).toFixed(2)

    const getPawVaultPda = () => {
      try {
        const [pawVaultPda] = PublicKey.findProgramAddressSync(
          [Buffer.from("pawprint-paw-vault"), paw.pubkey.toBuffer()],
          programID,
        )
        return pawVaultPda
      } catch (error) {
        console.error("Error deriving PDA:", error)
        return null
      }
    }

    const truncateAddress = (address) => {
      if (!address) return ""
      const addressStr = address.toString ? address.toString() : String(address)
      if (addressStr.length < 10) return addressStr
      return `${addressStr.slice(0, 6)}...${addressStr.slice(-4)}`
    }

    const copyToClipboard = async (text, field) => {
      try {
        await navigator.clipboard.writeText(text)
        setCopiedField(field)
        setTimeout(() => setCopiedField(""), 2000)
      } catch (error) {
        console.error("Failed to copy:", error)
      }
    }

    const handleDonate = async () => {
      if (!myWallet) {
        alert("Please connect your wallet first")
        return
      }

      if (donateAmount <= 0) return

      const lamports = new BN(donateAmount * 1000000000)

      setIsProcessing(true)
      try {
        await handleDonateToPaw(paw.pubkey, paw.pawVault, lamports, paw.shelterAuthority)
        setDonateAmount(0)
        if (onRefresh) onRefresh()
      } catch (error) {
        console.error("Donation failed:", error)
      } finally {
        setIsProcessing(false)
      }
    }

    return (
      <div className="bg-white/80 backdrop-blur-sm border border-slate-200/60 rounded-2xl p-4 sm:p-6 w-full shadow-lg shadow-slate-900/5 mb-6 hover:shadow-xl hover:shadow-slate-900/10 transition-all duration-300">
        <div className="flex flex-col sm:flex-row justify-between items-start mb-4 sm:mb-6 gap-3 sm:gap-0">
          <div className="w-full sm:w-auto">
            <h3 className="text-xl sm:text-2xl font-semibold text-slate-900 tracking-tight mb-2 break-words">
              {paw.name}
            </h3>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs sm:text-sm font-medium text-slate-600 uppercase tracking-wide">Balance</span>
                <p className="text-xs sm:text-sm font-bold">
                  <span className="text-cyan-600">{solBalance} SOL</span>
                  <span className="text-slate-600 mx-2">|</span>
                  <span className="text-slate-800">${usdValue} USD</span>
                </p>
            </div>
          </div>
          <div className="w-full sm:w-auto sm:text-right">
             <div className="bg-gradient-to-r from-cyan-50 to-blue-50 px-3 sm:px-4 py-2 rounded-xl border border-cyan-200">
              <span className="text-xs sm:text-sm font-medium text-cyan-700">Active Vault</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 mb-4 sm:mb-6">
          <div className="space-y-2">
            <span className="text-xs sm:text-sm font-medium text-slate-600 uppercase tracking-wide">Microchip ID</span>
            <p className="text-sm sm:text-lg font-mono text-slate-900 bg-slate-50 px-3 py-2 rounded-lg border break-all">
              {paw.microchipId}
            </p>
          </div>
          <div className="space-y-2">
            <span className="text-xs sm:text-sm font-medium text-slate-600 uppercase tracking-wide">Live Balance</span>
            <p className="text-xs sm:text-sm font-mono">
              <span className="text-cyan-600">{solBalance} SOL</span>
              <span className="text-slate-600 mx-2">|</span>
              <span className="text-slate-800">${usdValue} USD</span>
            </p>
          </div>
          <div className="space-y-2">
            <span className="text-xs sm:text-xs font-medium text-slate-600 uppercase tracking-wide">Authority</span>
            <button
              onClick={() => copyToClipboard(paw.shelterAuthority.toString(), "authority")}
              className="text-sm font-mono text-slate-700 bg-slate-50 px-3 py-2 rounded-lg border hover:bg-slate-100 transition-colors cursor-pointer text-left w-full break-all"
              title="Click to copy full address"
            >
              {copiedField === "authority" ? "Copied!" : truncateAddress(paw.shelterAuthority)}
            </button>
          </div>
          <div className="space-y-2">
            <span className="text-xs sm:text-sm font-medium text-slate-600 uppercase tracking-wide">Vault Address</span>
            <button
              onClick={() => copyToClipboard(getPawVaultPda()?.toString() || "Unable to derive PDA", "vault")}
              className="text-sm font-mono text-slate-700 bg-slate-50 px-3 py-2 rounded-lg border hover:bg-slate-100 transition-colors cursor-pointer text-left w-full break-all"
              title="Click to copy full address"
            >
              {copiedField === "vault" ? "Copied!" : truncateAddress(getPawVaultPda())}
            </button>
          </div>
        </div>

        <div className="border-t border-slate-200 pt-6 space-y-6">
          <div>
            <label className="block text-sm font-semibold text-slate-900 mb-3">💝 Donate to {paw.name}</label>
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="number"
                step="0.0001"
                min="0"
                placeholder="Amount in SOL"
                value={donateAmount}
                onChange={(e) => setDonateAmount(e.target.value)}
                className="flex-1 h-12 sm:h-12 px-4 text-base border border-slate-300 rounded-xl focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 focus:outline-none transition-all duration-200 bg-white"
                disabled={isProcessing}
              />
              <button
                onClick={handleDonate}
                disabled={!donateAmount || Number.parseFloat(donateAmount) <= 0 || isProcessing}
                className="w-full sm:w-auto px-6 h-12 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-700 hover:to-blue-700 text-white font-medium rounded-xl shadow-lg shadow-cyan-500/25 hover:shadow-xl hover:shadow-cyan-500/30 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed min-w-[120px]"
              >
                {isProcessing ? "Donating..." : "Donate"}
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  const handleDonateToPaw = async (pawRecordPda, pawVaultAddress, amount, pawshelterAuth) => {
    try {
      const anchProvider = getProvider()
      if (!anchProvider) throw new Error("Wallet not connected")

      const program = new Program<Pawprint>(idlJson, anchProvider)

      const [pawVaultPda] = PublicKey.findProgramAddressSync(
        [Buffer.from("pawprint-paw-vault"), pawRecordPda.toBuffer()],
        program.programId,
      )

      const tx = await program.methods
        .donateSolToPaw(amount)
        .accountsStrict({
          pawDonor: anchProvider?.publicKey,
          pawRecord: pawRecordPda,
          pawVault: pawVaultPda,
          shelterAuthority: pawshelterAuth,
          systemProgram: SystemProgram.programId,
          clock: SYSVAR_CLOCK_PUBKEY,
        })
        .rpc()

      alert("Donated to Paw successfully!")
      console.log("Transaction:", "https://explorer.solana.com/tx/" + tx + "?cluster=devnet")
    } catch (error) {
      if (error.logs) {
        console.error("Program logs:", error.logs)
      }
      throw error
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pb-12 sm:pb-20">
      <div className="text-center mb-12 sm:mb-20">
        <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-slate-900 mb-4 sm:mb-6 text-balance tracking-tight text-crisp font-sans">
          Donate to Paws
        </h2>
        <p className="text-lg sm:text-xl text-slate-600 max-w-3xl mx-auto text-pretty leading-relaxed font-medium px-4">
          Each animal has their own secure vault. Your donation goes directly to their care.
        </p>
      </div>

      {!isLoading && paws.length === 0 && (
        <div className="text-center py-12 sm:py-20">
          <div className="max-w-md mx-auto px-4">
            <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-6">
              <span className="text-2xl">🐾</span>
            </div>
            <h3 className="text-xl font-semibold text-foreground mb-3">No Animals Available</h3>
            <p className="text-muted-foreground">No animals are currently available for donation. Check back soon!</p>
          </div>
        </div>
      )}

      {paws.length > 0 && (
        <div className="space-y-6 sm:space-y-8">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 px-4 sm:px-0">
            <h3 className="text-lg sm:text-xl font-semibold text-foreground">
              {paws.length} {paws.length === 1 ? "Animal" : "Animals"} Need Your Help
            </h3>
            <button
              onClick={refreshData}
              className="text-sm text-muted-foreground hover:text-foreground transition-colors duration-200 self-start sm:self-auto"
            >
              Refresh
            </button>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6 sm:gap-8">
            {paws.map((paw, index) => (
              <PawCard key={`${paw.pubkey}-${index}`} paw={paw} onRefresh={refreshData} />
            ))}
          </div>
        </div>
      )}

      {isLoading && (
        <div className="text-center py-20">
          <div className="flex items-center justify-center mb-4">
            <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
          </div>
          <p className="text-muted-foreground">Loading animals...</p>
        </div>
      )}
    </div>
  )
}
