"use client"

import { useEffect, useState } from "react"
import { useAnchorWallet } from "@solana/wallet-adapter-react"
import { Label } from "../../components/ui/label"
import { Input } from "../../components/ui/input"
import { Button } from "../../components/ui/button"
import idlJson from "../pawprint.json"
import { AnchorProvider, BN, Program, setProvider } from "@coral-xyz/anchor"
import { clusterApiUrl, Connection, LAMPORTS_PER_SOL, PublicKey, SystemProgram, SYSVAR_CLOCK_PUBKEY } from "@solana/web3.js"
import type { Pawprint } from "../pawprint"
import { Buffer } from "buffer"
import bs58 from "bs58"
const programID = new PublicKey(idlJson.address)

export default function RegisterShelter() {
  const myWallet = useAnchorWallet()
  const connection = new Connection(clusterApiUrl("devnet"), "confirmed")

  // Main state management
  const [shelterData, setShelterData] = useState([])
  const [shelterPaws, setShelterPaws] = useState([])
  const [isLoading, setIsLoading] = useState(false)
  const [dataRefreshKey, setDataRefreshKey] = useState(0) // Force refresh trigger
  const [solPrice, setSolPrice] = useState(0) // Added SOL price state for USD conversion

  // View states
  const [showRegisterForm, setShowRegisterForm] = useState(false)
  const [showPawForm, setShowPawForm] = useState(false)

  // Form states for Paw Vault
  // const [microchipId, setMicrochipId] = useState("")
  // const [pawName, setPawName] = useState("")
  // const [breed, setBreed] = useState("")
  // const [metadataUri, setMetadataUri] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errors, setErrors] = useState({})

  // Computed states
  const hasActiveShelter = shelterData && shelterData.length > 0
  const anchProvider = getProvider()
  const isOwner =
    hasActiveShelter && anchProvider?.publicKey?.toString() === shelterData[0]?.shelterAuthority?.toString()

  function getProvider() {
    if (!myWallet) return null
    const provider = new AnchorProvider(connection, myWallet, {
      commitment: "confirmed",
    })
    setProvider(provider)
    return provider
  }

  // Auto-load shelter data when wallet connects or changes
  useEffect(() => {
    const loadInitialData = async () => {
      if (!anchProvider?.publicKey) {
        setShelterData([])
        setShelterPaws([])
        return
      }

      try {
        setIsLoading(true)

        // Load shelter data
        const shelters = await getMyShelters()
        setShelterData(shelters || [])

        // Auto-load paws if shelter exists
        if (shelters && shelters.length > 0) {
          const paws = await getMyShelterPaws()
          setShelterPaws(paws || [])
        }
      } catch (error) {
        console.error("Failed to load initial data:", error)
      } finally {
        setIsLoading(false)
      }
    }

    loadInitialData()
  }, [anchProvider?.publicKey, dataRefreshKey]) // dataRefreshKey forces reload

  // Force refresh function
  const refreshData = () => {
    setDataRefreshKey((prev) => prev + 1)
  }

  const getMyShelters = async () => {
    try {
      const anchProvider = getProvider()
      if (!anchProvider) {
        console.log("No anchor provider found")
        return []
      }

      const program = new Program<Pawprint>(idlJson, anchProvider)
      const discriminatorBytes = new Uint8Array([175, 93, 120, 104, 28, 246, 41, 84])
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

      const shelterAccounts = await connection.getParsedProgramAccounts(programID, config)

      const shelterData = await Promise.all(
        shelterAccounts.map(async (shelterRecord) => ({
          ...(await program.account.shelterRecord.fetch(shelterRecord.pubkey)),
          pubkey: shelterRecord.pubkey,
        })),
      )

      console.log("Fetched shelter data:", shelterData)
      return shelterData
    } catch (error) {
      console.error("Error fetching shelters:", error)
      return []
    }
  }

  const getMyShelterPaws = async () => {
    try {
      const anchProvider = getProvider()
      if (!anchProvider) return []

      console.log("[v0] Starting to fetch shelter paws...")

      const program = new Program(idlJson, anchProvider)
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
          {
            memcmp: {
              bytes: anchProvider.publicKey.toBase58(),
              offset: 8,
            },
          },
        ],
      }

      const pawAccounts = await connection.getParsedProgramAccounts(programID, config)

      const batchSize = 5
      const pawRecords = []

      for (let i = 0; i < pawAccounts.length; i += batchSize) {
        const batch = pawAccounts.slice(i, i + batchSize)
        const batchResults = await Promise.all(
          batch.map(async (pawRecord) => ({
            ...(await program.account.pawRecord.fetch(pawRecord.pubkey)),
            pubkey: pawRecord.pubkey,
          })),
        )
        pawRecords.push(...batchResults)

        if (i + batchSize < pawAccounts.length) {
          await new Promise((resolve) => setTimeout(resolve, 100))
        }
      }

      const myPawRecords = pawRecords.filter(
        (paw) => paw.shelterAuthority.toString() === anchProvider.publicKey.toString(),
      )

      console.log("[v0] Fetched my shelter's paw records:", myPawRecords)
      return myPawRecords
    } catch (error) {
      console.error("Error fetching paws:", error)
      return []
    }
  }

  // Show My Shelter Component
  const ShowMyShelter = () => {
    if (!hasActiveShelter || !isOwner) return null

    const shelter = shelterData[0]

    const truncateAddress = (address) => {
      if (!address) return ""
      const addressStr = address.toString ? address.toString() : String(address)
      if (addressStr.length < 10) return addressStr
      return `${addressStr.slice(0, 6)}...${addressStr.slice(-4)}`
    }

    return (
      <div className="bg-white/80 backdrop-blur-sm border border-slate-200/60 rounded-2xl p-4 sm:p-6 lg:p-8 w-full shadow-lg shadow-slate-900/5 mb-6 sm:mb-8">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 sm:mb-6 gap-3 sm:gap-0">
          <h2 className="text-xl sm:text-2xl font-semibold text-slate-900 tracking-tight">My Shelter</h2>
          <span
            className={`text-xs sm:text-sm font-medium px-3 sm:px-4 py-2 rounded-full ${
              shelter?.verifiedStatus
                ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                : "bg-amber-50 text-amber-700 border border-amber-200"
            }`}
          >
            {shelter?.verifiedStatus ? "✓ Verified" : "⏳ Pending Verification"}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6 mb-4 sm:mb-6">
          <div className="space-y-2">
            <span className="text-xs sm:text-sm font-medium text-slate-600 uppercase tracking-wide">Shelter Name</span>
            <p className="text-base sm:text-lg font-medium text-slate-900 break-words">
              {shelter?.name || "Happy Shelter"}
            </p>
          </div>
          <div className="space-y-2">
            <span className="text-xs sm:text-sm font-medium text-slate-600 uppercase tracking-wide">Contact Email</span>
            <p className="text-base sm:text-lg text-slate-700 break-words">
              {shelter?.email || "info@happyshelter.org"}
            </p>
          </div>
          <div className="space-y-2">
            <span className="text-xs sm:text-sm font-medium text-slate-600 uppercase tracking-wide">Phone Number</span>
            <p className="text-base sm:text-lg text-slate-700">{shelter?.phone || "+256700000000"}</p>
          </div>
          <div className="space-y-2">
            <span className="text-xs sm:text-sm font-medium text-slate-600 uppercase tracking-wide">Authority</span>
            <p className="text-sm sm:text-lg font-mono text-slate-700 bg-slate-50 px-3 py-1 rounded-lg border break-all">
              {truncateAddress(shelter?.shelterAuthority)}
            </p>
          </div>
        </div>

        <div className="border-t border-slate-200 pt-4 sm:pt-6">
          <p className="text-xs sm:text-sm text-slate-500 flex items-center gap-2">
            <span className="w-2 h-2 bg-cyan-500 rounded-full flex-shrink-0"></span>
            <span>Shelter Owner Dashboard - Only you can see this information</span>
          </p>
        </div>
      </div>
    )
  }

  // Paw Card Component
  const PawCard = ({ paw, onRefresh }) => {
    const [donateAmount, setDonateAmount] = useState(0)
    const [withdrawAmount, setWithdrawAmount] = useState("")
    const [withdrawReason, setWithdrawReason] = useState("")
    const [isProcessing, setIsProcessing] = useState(false)
    const [copiedField, setCopiedField] = useState("")
    const [vaultBalance, setVaultBalance] = useState(0)

    const MIN_WITHDRAWAL_SOL = 0.001 // 0.001 SOL = 1,000,000 lamports
    const MIN_WITHDRAWAL_LAMPORTS = MIN_WITHDRAWAL_SOL * LAMPORTS_PER_SOL

    useEffect(() => {
      const fetchBalance = async () => {
        try {
          await new Promise((resolve) => setTimeout(resolve, Math.random() * 1000))

          const pawVaultPda = getPawVaultPda(paw.pubkey)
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

    const copyToClipboard = async (text, field) => {
      try {
        await navigator.clipboard.writeText(text)
        setCopiedField(field)
        setTimeout(() => setCopiedField(""), 2000)
      } catch (error) {
        console.error("Failed to copy:", error)
      }
    }

    const truncateAddress = (address) => {
      if (!address) return ""
      const addressStr = address.toString ? address.toString() : String(address)
      if (addressStr.length < 10) return addressStr
      return `${addressStr.slice(0, 6)}...${addressStr.slice(-4)}`
    }

    const isOwner = anchProvider?.publicKey?.toString() === paw.shelterAuthority?.toString()

    const handleDonate = async () => {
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

    const handleWithdraw = async () => {
      if (!withdrawReason.trim()) return

      const withdrawAmountLamports = new BN(Number.parseFloat(withdrawAmount) * LAMPORTS_PER_SOL)
  
      // Check minimum withdrawal amount
      if (withdrawAmountLamports.lt(new BN(MIN_WITHDRAWAL_LAMPORTS))) {
        alert(`Minimum withdrawal amount is ${MIN_WITHDRAWAL_SOL} SOL`)
        return
      }

      setIsProcessing(true)
      try {
        await handleWithdrawToPawShelter(
          paw.pubkey,
          withdrawAmountLamports,
          withdrawReason.trim(),
        )
        setWithdrawAmount("")
        setWithdrawReason("")
        if (onRefresh) onRefresh()
      } catch (error) {
        console.error("Withdrawal failed:", error)
      } finally {
        setIsProcessing(false)
      }
    }

    const displayVaultAddress = getPawVaultPda(paw.pubkey)

    return (
      <div className="bg-white/80 backdrop-blur-sm border border-slate-200/60 rounded-2xl p-4 sm:p-6 w-full shadow-lg shadow-slate-900/5 mb-4 sm:mb-6 hover:shadow-xl hover:shadow-slate-900/10 transition-all duration-300">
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
              className="text-xs sm:text-sm font-mono text-slate-700 bg-slate-50 px-3 py-2 rounded-lg border hover:bg-slate-100 transition-colors cursor-pointer text-left w-full break-all"
              title="Click to copy full address"
            >
              {copiedField === "authority" ? "Copied!" : truncateAddress(paw.shelterAuthority)}
            </button>
          </div>
          <div className="space-y-2">
            <span className="text-xs sm:text-sm font-medium text-slate-600 uppercase tracking-wide">Vault Address</span>
            <button
              onClick={() => copyToClipboard(displayVaultAddress?.toString() || "", "vault")}
              className="text-xs sm:text-sm font-mono text-slate-700 bg-slate-50 px-3 py-2 rounded-lg border hover:bg-slate-100 transition-colors cursor-pointer text-left w-full break-all"
              title="Click to copy full address"
            >
              {copiedField === "vault" ? "Copied!" : truncateAddress(displayVaultAddress)}
            </button>
          </div>
        </div>

        <div className="border-t border-slate-200 pt-4 sm:pt-6 space-y-4 sm:space-y-6">
          <div>
            <label className="block text-sm font-semibold text-slate-900 mb-3">💝 Donate to {paw.name}</label>
            <div className="flex flex-col sm:flex-row gap-3">
              <Input
                type="number"
                step="0.0001"
                min="0"
                placeholder="Amount in SOL"
                value={donateAmount}
                onChange={(e) => setDonateAmount(e.target.value)}
                className="flex-1 h-11 sm:h-12 text-base border-slate-300 focus:border-cyan-500 focus:ring-cyan-500"
                disabled={isProcessing}
              />
              <Button
                onClick={handleDonate}
                disabled={!donateAmount || Number.parseFloat(donateAmount) <= 0 || isProcessing}
                className="w-full sm:w-auto px-4 sm:px-6 h-11 sm:h-12 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-700 hover:to-blue-700 text-white font-medium rounded-xl shadow-lg shadow-cyan-500/25 hover:shadow-xl hover:shadow-cyan-500/30 transition-all duration-300"
              >
                {isProcessing ? "Donating..." : "Donate"}
              </Button>
            </div>
          </div>

          {isOwner && (
            <div className="bg-slate-50 rounded-xl p-3 sm:p-4 border border-slate-200">
              <label className="block text-sm font-semibold text-slate-900 mb-3">🏦 Withdraw Funds (Owner Only)</label>
              <div className="space-y-3">
                <div className="flex flex-col sm:flex-row gap-3">
                  <Input
                    type="number"
                    step="0.001"
                    min={MIN_WITHDRAWAL_SOL}
                    placeholder={`Amount in SOL (min: ${MIN_WITHDRAWAL_SOL})`}
                    max={solBalance}
                    value={withdrawAmount}
                    onChange={(e) => setWithdrawAmount(e.target.value)}
                    className="flex-1 h-10 sm:h-11 text-base border-slate-300 focus:border-orange-500 focus:ring-orange-500"
                    disabled={isProcessing}
                  />
                </div>
                <div className="flex flex-col sm:flex-row gap-3">
                  <Input
                    type="text"
                    placeholder="Withdrawal reason (required)"
                    value={withdrawReason}
                    onChange={(e) => setWithdrawReason(e.target.value)}
                    className="flex-1 h-10 sm:h-11 text-base border-slate-300 focus:border-orange-500 focus:ring-orange-500"
                    disabled={isProcessing}
                    maxLength={100}
                  />
                  <Button
                    onClick={handleWithdraw}
                    disabled={
                      !withdrawAmount ||
                      !withdrawReason.trim() ||
                      Number.parseFloat(withdrawAmount) <= MIN_WITHDRAWAL_SOL ||
                      Number.parseFloat(withdrawAmount) > Number.parseFloat(solBalance) ||
                      isProcessing
                    }
                    className="w-full sm:w-auto px-4 h-10 sm:h-11 bg-gradient-to-r from-orange-600 to-red-600 hover:from-orange-700 hover:to-red-700 text-white font-medium rounded-lg"
                    variant="destructive"
                  >
                    {isProcessing ? "Withdrawing..." : "Withdraw"}
                  </Button>
                </div>
              </div>
              <p className="text-xs sm:text-sm text-slate-600 mt-2 flex items-center gap-2">
                <span className="w-2 h-2 bg-orange-500 rounded-full flex-shrink-0"></span>
                <span>Available balance: {solBalance} SOL</span>
              </p>
            </div>
          )}
        </div>
      </div>
    )
  }

  // Register Shelter Form Component
  const RegisterShelterForm = () => {
    const [shelterName, setShelterName] = useState("")
    const [shelterEmail, setShelterEmail] = useState("")
    const [phone, setPhone] = useState("")
    const [shelterUri, setShelterUri] = useState("")

    const [microchipId, setMicrochipId] = useState("")
    const [pawName, setPawName] = useState("")
    const [breed, setBreed] = useState("")
    const [metadataUri, setMetadataUri] = useState("")

    const [isSubmitting, setIsSubmitting] = useState(false)
    const [errors, setErrors] = useState({})

    const validateForm = () => {
      const newErrors = {}

      if (!shelterName.trim()) newErrors.shelterName = "Shelter name is required"
      if (!shelterEmail.trim()) newErrors.shelterEmail = "Email address is required"
      if (!phone.trim()) newErrors.phone = "Phone number is required"
      if (!shelterUri.trim()) newErrors.shelterUri = "Shelter URI is required"

      setErrors(newErrors)
      return Object.keys(newErrors).length === 0
    }

    const validateFormPaw = () => {
    const newErrors = {}

    if (!microchipId.trim()) newErrors.microchipId = "Microchip ID is required"
    if (!pawName.trim()) newErrors.pawName = "Paw name is required"
    if (!breed.trim()) newErrors.breed = "Breed is required"
    if (!metadataUri.trim()) newErrors.metadataUri = "Metadata URI is required"

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

    const handleCreatePawVault = async () => {
      if (!validateFormPaw()) return

      setIsSubmitting(true)

      try {
        const anchProvider = getProvider()
        const program = new Program(idlJson, anchProvider)
        const [pawRecordPda] = PublicKey.findProgramAddressSync(
          [Buffer.from(microchipId), Buffer.from("pawprint-paw-record"), anchProvider.publicKey.toBuffer()],
          program.programId,
        )

        const [pawVaultPda] = PublicKey.findProgramAddressSync(
          [Buffer.from("pawprint-paw-vault"), pawRecordPda.toBuffer()],
          program.programId,
        )

        const tx = await program.methods
          .initializePaw(microchipId, pawName, breed, metadataUri)
          .accountsStrict({
            shelterAuthority: anchProvider.publicKey,
            pawRecord: pawRecordPda,
            pawVault: pawVaultPda,
            systemProgram: SystemProgram.programId,
          })
          .rpc()

        setMicrochipId("")
        setPawName("")
        setBreed("")
        setMetadataUri("")
        setErrors({})
        setShowPawForm(false)

        alert("Paw Vault created successfully!")
        console.log("Transaction:", "https://explorer.solana.com/tx/" + tx + "?cluster=devnet")

        // Refresh data to show new paw
        refreshData()
      } catch (error) {
        console.error("Error creating Paw Vault:", error)
        alert("Failed to create Paw Vault. Please try again.")
      } finally {
        setIsSubmitting(false)
      }
    }

    const handleSubmit = async () => {
    if (!validateForm()) return

    setIsSubmitting(true)

    try {
      const anchProvider = getProvider()
      const program = new Program<Pawprint>(idlJson, anchProvider)
      const [shelterRecordPda] = PublicKey.findProgramAddressSync(
        [Buffer.from("pawprint-shelter-record"), anchProvider.publicKey.toBuffer()],
        program.programId,
      )

      const tx = await program.methods
        .initializeShelter(shelterName, shelterEmail, phone, shelterUri)
        .accountsStrict({
          shelterAuthority: anchProvider.publicKey,
          shelterRecord: shelterRecordPda,
          systemProgram: SystemProgram.programId,
        })
        .rpc()

      setShelterName("")
      setShelterEmail("")
      setPhone("")
      setShelterUri("")
      setErrors({})
      setShowRegisterForm(false)

      alert("Shelter registered successfully!")
      console.log("Transaction:", "https://explorer.solana.com/tx/" + tx + "?cluster=devnet")

      // Refresh data to show new shelter
      refreshData()
    } catch (error) {
      console.error("Error registering shelter:", error)
      alert("Failed to register shelter. Please try again.")
    } finally {
      setIsSubmitting(false)
    }
    }

    return (
      <div className="bg-white/80 backdrop-blur-sm border border-slate-200/60 rounded-2xl p-4 sm:p-6 lg:p-8 mb-6 sm:mb-8 shadow-lg shadow-slate-900/5">
        <div className="text-center mb-6 sm:mb-8">
          <div className="relative mb-6 sm:mb-8">
            <div className="absolute inset-0 flex items-center justify-center opacity-5">
              <svg
                width="120"
                height="120"
                viewBox="0 0 24 24"
                fill="currentColor"
                className="text-cyan-600 sm:w-40 sm:h-40"
              >
                <path d="M12 2C13.1 2 14 2.9 14 4C14 5.1 13.1 6 12 6C10.9 6 10 5.1 10 4C10 2.9 10.9 2 12 2ZM21 9V7L15 7C14.4 7 14 7.4 14 8S14.4 9 15 9H21ZM9 7C9.6 7 10 7.4 10 8S9.6 9 9 9H3V7H9ZM11 10C11 10.6 11.4 11 12 11S13 10.6 13 11V22H11V10Z" />
              </svg>
            </div>
            <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold text-slate-900 tracking-tight mb-3 sm:mb-4 relative text-crisp font-sans">
              🐾 PAWPRiNT
            </h1>
            <p className="text-base sm:text-lg md:text-xl lg:text-2xl text-slate-600 max-w-2xl mx-auto leading-relaxed font-medium px-4">
              Shelter Dashboard - Manage your shelter and create donation vaults
            </p>
          </div>

          <div className="flex flex-col sm:flex-row flex-wrap justify-center gap-3 sm:gap-4 mb-6 sm:mb-8 px-4">
            {!hasActiveShelter && (
              <Button
                onClick={() => {
                  setShowRegisterForm(!showRegisterForm)
                  setShowPawForm(false)
                }}
                className="w-full sm:w-auto px-6 sm:px-8 h-12 sm:h-14 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-700 hover:to-blue-700 text-white font-bold rounded-2xl shadow-premium-lg hover:shadow-premium-xl transition-all duration-300 text-base sm:text-lg"
              >
                {!showRegisterForm ? "Register Shelter Account" : "Hide Registration Form"}
              </Button>
            )}

            {hasActiveShelter && (
              <>
                <Button
                  onClick={() => {
                    setShowPawForm(!showPawForm)
                    setShowRegisterForm(false)
                  }}
                  className="w-full sm:w-auto px-6 sm:px-8 h-12 sm:h-14 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-700 hover:to-blue-700 text-white font-bold rounded-2xl shadow-premium-lg hover:shadow-premium-xl transition-all duration-300 text-base sm:text-lg"
                >
                  {!showPawForm ? "Create A Paw Vault" : "Hide Paw Form"}
                </Button>

                {shelterPaws.length > 0 && (
                  <Button
                    variant="outline"
                    onClick={refreshData}
                    className="w-full sm:w-auto px-6 sm:px-8 h-12 sm:h-14 border-slate-300/60 text-slate-700 hover:bg-slate-50/80 font-semibold rounded-2xl bg-white/80 backdrop-blur-sm shadow-premium hover:shadow-premium-lg transition-all duration-300 text-base sm:text-lg border"
                  >
                    Refresh Data
                  </Button>
                )}
              </>
            )}
          </div>
        </div>

        <ShowMyShelter />

        {/* Content Area */}
        <div className="space-y-4 sm:space-y-6">
          {showRegisterForm && (
            <div className="bg-white/80 backdrop-blur-sm border border-slate-200/60 rounded-2xl p-4 sm:p-6 lg:p-8 w-full shadow-lg shadow-slate-900/5 mb-6 sm:mb-8">
              <div className="space-y-4 sm:space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="shelterName" className="text-sm sm:text-base font-medium">
                    Shelter Name
                  </Label>
                  <Input
                    id="shelterName"
                    type="text"
                    placeholder="Enter shelter name"
                    value={shelterName}
                    onChange={(e) => setShelterName(e.target.value)}
                    className="h-11 sm:h-12 text-base border-slate-300 focus:border-cyan-500 focus:ring-cyan-500"
                    error={errors.shelterName}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="shelterEmail" className="text-sm sm:text-base font-medium">
                    Contact Email
                  </Label>
                  <Input
                    id="shelterEmail"
                    type="email"
                    placeholder="Enter email address"
                    value={shelterEmail}
                    onChange={(e) => setShelterEmail(e.target.value)}
                    className="h-11 sm:h-12 text-base border-slate-300 focus:border-cyan-500 focus:ring-cyan-500"
                    error={errors.shelterEmail}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="phone" className="text-sm sm:text-base font-medium">
                    Phone Number
                  </Label>
                  <Input
                    id="phone"
                    type="tel"
                    placeholder="Enter phone number"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="h-11 sm:h-12 text-base border-slate-300 focus:border-cyan-500 focus:ring-cyan-500"
                    error={errors.phone}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="shelterUri" className="text-sm sm:text-base font-medium">
                    Shelter URI
                  </Label>
                  <Input
                    id="shelterUri"
                    type="text"
                    placeholder="Enter shelter URI"
                    value={shelterUri}
                    onChange={(e) => setShelterUri(e.target.value)}
                    className="h-11 sm:h-12 text-base border-slate-300 focus:border-cyan-500 focus:ring-cyan-500"
                    error={errors.shelterUri}
                  />
                </div>

                <Button
                  onClick={handleSubmit}
                  disabled={isSubmitting}
                  className="w-full px-6 h-12 sm:h-14 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-700 hover:to-blue-700 text-white font-bold rounded-2xl shadow-premium-lg hover:shadow-premium-xl transition-all duration-300 text-base sm:text-lg"
                >
                  {isSubmitting ? "Registering..." : "Register Shelter"}
                </Button>
              </div>
            </div>
          )}

          {showPawForm && (
            <div className="bg-white/80 backdrop-blur-sm border border-slate-200/60 rounded-2xl p-4 sm:p-6 lg:p-8 w-full shadow-lg shadow-slate-900/5 mb-6 sm:mb-8">
              <div className="space-y-4 sm:space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="microchipId" className="text-sm sm:text-base font-medium">
                    Microchip ID <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="microchipId"
                    type="text"
                    placeholder="e.g., 123456789012345 (15 digits)"
                    value={microchipId}
                    onChange={(e) => {
                      const value = e.target.value.replace(/[^0-9]/g, "").slice(0, 15)
                      setMicrochipId(value)
                      // Clear error when user starts typing
                      if (errors.microchipId && value.trim()) {
                        setErrors((prev) => ({ ...prev, microchipId: "" }))
                      }
                    }}
                    className={`h-11 sm:h-12 text-base border-slate-300 focus:border-cyan-500 focus:ring-cyan-500 transition-colors ${
                      errors.microchipId ? "border-red-300 focus:border-red-500 focus:ring-red-500" : ""
                    }`}
                    maxLength={15}
                    autoFocus
                  />
                  {errors.microchipId && (
                    <p className="text-sm text-red-600 flex items-center gap-1">
                      <span>⚠️</span> {errors.microchipId}
                    </p>
                  )}
                  <p className="text-xs text-slate-500">Enter the 15-digit microchip identification number</p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="pawName" className="text-sm sm:text-base font-medium">
                    Paw Name <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="pawName"
                    type="text"
                    placeholder="e.g., Buddy, Luna, Max"
                    value={pawName}
                    onChange={(e) => {
                      const value = e.target.value.slice(0, 50)
                      setPawName(value)
                      // Clear error when user starts typing
                      if (errors.pawName && value.trim()) {
                        setErrors((prev) => ({ ...prev, pawName: "" }))
                      }
                    }}
                    className={`h-11 sm:h-12 text-base border-slate-300 focus:border-cyan-500 focus:ring-cyan-500 transition-colors ${
                      errors.pawName ? "border-red-300 focus:border-red-500 focus:ring-red-500" : ""
                    }`}
                    maxLength={50}
                  />
                  {errors.pawName && (
                    <p className="text-sm text-red-600 flex items-center gap-1">
                      <span>⚠️</span> {errors.pawName}
                    </p>
                  )}
                  <div className="flex justify-between items-center">
                    <p className="text-xs text-slate-500">The animal's name or identifier</p>
                    <p className="text-xs text-slate-400">{pawName.length}/50</p>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="breed" className="text-sm sm:text-base font-medium">
                    Breed <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="breed"
                    type="text"
                    placeholder="e.g., Golden Retriever, Mixed Breed, Persian Cat"
                    value={breed}
                    onChange={(e) => {
                      const value = e.target.value.slice(0, 100)
                      setBreed(value)
                      // Clear error when user starts typing
                      if (errors.breed && value.trim()) {
                        setErrors((prev) => ({ ...prev, breed: "" }))
                      }
                    }}
                    className={`h-11 sm:h-12 text-base border-slate-300 focus:border-cyan-500 focus:ring-cyan-500 transition-colors ${
                      errors.breed ? "border-red-300 focus:border-red-500 focus:ring-red-500" : ""
                    }`}
                    maxLength={100}
                  />
                  {errors.breed && (
                    <p className="text-sm text-red-600 flex items-center gap-1">
                      <span>⚠️</span> {errors.breed}
                    </p>
                  )}
                  <div className="flex justify-between items-center">
                    <p className="text-xs text-slate-500">Animal breed or type (use "Mixed Breed" if unknown)</p>
                    <p className="text-xs text-slate-400">{breed.length}/100</p>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="metadataUri" className="text-sm sm:text-base font-medium">
                    Metadata URI <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="metadataUri"
                    type="url"
                    placeholder="https://example.com/animal-profile.json"
                    value={metadataUri}
                    onChange={(e) => {
                      const value = e.target.value.slice(0, 200)
                      setMetadataUri(value)
                      // Clear error when user starts typing
                      if (errors.metadataUri && value.trim()) {
                        setErrors((prev) => ({ ...prev, metadataUri: "" }))
                      }
                    }}
                    className={`h-11 sm:h-12 text-base border-slate-300 focus:border-cyan-500 focus:ring-cyan-500 transition-colors ${
                      errors.metadataUri ? "border-red-300 focus:border-red-500 focus:ring-red-500" : ""
                    }`}
                    maxLength={200}
                  />
                  {errors.metadataUri && (
                    <p className="text-sm text-red-600 flex items-center gap-1">
                      <span>⚠️</span> {errors.metadataUri}
                    </p>
                  )}
                  <div className="flex justify-between items-center">
                    <p className="text-xs text-slate-500">URL to animal's profile, photos, or metadata JSON</p>
                    <p className="text-xs text-slate-400">{metadataUri.length}/200</p>
                  </div>
                </div>

                <Button
                  onClick={handleCreatePawVault}
                  disabled={
                    isSubmitting || !microchipId.trim() || !pawName.trim() || !breed.trim() || !metadataUri.trim()
                  }
                  className="w-full px-6 h-12 sm:h-14 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-700 hover:to-blue-700 disabled:from-slate-400 disabled:to-slate-500 disabled:cursor-not-allowed text-white font-bold rounded-2xl shadow-premium-lg hover:shadow-premium-xl transition-all duration-300 text-base sm:text-lg"
                >
                  {isSubmitting ? (
                    <span className="flex items-center gap-2">
                      <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                        <circle
                          className="opacity-25"
                          cx="12"
                          cy="12"
                          r="10"
                          stroke="currentColor"
                          strokeWidth="4"
                        ></circle>
                        <path
                          className="opacity-75"
                          fill="currentColor"
                          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                        ></path>
                      </svg>
                      Creating Paw Vault...
                    </span>
                  ) : (
                    "Create Paw Vault"
                  )}
                </Button>

                <div className="bg-slate-50 rounded-xl p-3 border border-slate-200">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-600">Form Completion:</span>
                    <span className="font-medium text-slate-900">
                      {[microchipId, pawName, breed, metadataUri].filter((field) => field.trim()).length}/4 fields
                    </span>
                  </div>
                  <div className="w-full bg-slate-200 rounded-full h-2 mt-2">
                    <div
                      className="bg-gradient-to-r from-cyan-500 to-blue-500 h-2 rounded-full transition-all duration-300"
                      style={{
                        width: `${([microchipId, pawName, breed, metadataUri].filter((field) => field.trim()).length / 4) * 100}%`,
                      }}
                    ></div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Paw Records - show when no forms active and has paws */}
          {!showRegisterForm && !showPawForm && hasActiveShelter && shelterPaws.length > 0 && (
            <div className="px-2 sm:px-0">
              <h2 className="text-xl sm:text-2xl md:text-3xl font-bold text-slate-900 tracking-tight mb-4 sm:mb-6 text-center">
                Your Paw Vaults ({shelterPaws.length})
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-6">
                {shelterPaws.map((paw, index) => (
                  <PawCard key={`${paw.pubkey}-${index}`} paw={paw} onRefresh={refreshData} />
                ))}
              </div>
            </div>
          )}

          {!showRegisterForm && !showPawForm && hasActiveShelter && shelterPaws.length === 0 && !isLoading && (
            <div className="text-center py-8 sm:py-12 px-4">
              <div className="bg-amber-50/80 backdrop-blur-sm border border-amber-200/60 rounded-2xl p-6 sm:p-10 max-w-xl mx-auto shadow-lg shadow-amber-900/5">
                <div className="text-4xl sm:text-5xl mb-4">🐾</div>
                <h3 className="text-xl sm:text-2xl font-bold text-amber-900 mb-3">Ready to Help Animals</h3>
                <p className="text-sm sm:text-base text-amber-700 mb-6 leading-relaxed">
                  Create your first paw vault to start accepting donations for animals in your care.
                </p>
                <Button
                  onClick={() => setShowPawForm(true)}
                  className="w-full sm:w-auto px-6 h-11 sm:h-12 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-700 hover:to-blue-700 text-white font-semibold rounded-xl shadow-lg shadow-cyan-500/25 hover:shadow-xl hover:shadow-cyan-500/30 transition-all duration-300"
                >
                  Create Your First Paw Vault
                </Button>
              </div>
            </div>
          )}

          {/* Loading state */}
          {isLoading && (
            <div className="text-center py-8 sm:py-12 px-4">
              <div className="bg-white/80 backdrop-blur-sm border border-slate-200/60 rounded-2xl p-6 sm:p-8 max-w-md mx-auto shadow-lg shadow-slate-900/5">
                <div className="flex items-center justify-center mb-3">
                  <svg className="animate-spin h-6 w-6 text-cyan-600" fill="none" viewBox="0 0 24 24">
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    ></circle>
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    ></path>
                  </svg>
                </div>
                <span className="text-sm sm:text-base text-slate-600 font-medium">Loading shelter data...</span>
              </div>
            </div>
          )}

          {/* No wallet connected state */}
          {!myWallet && (
            <div className="text-center py-8 sm:py-12 px-4">
              <div className="bg-amber-50/80 backdrop-blur-sm border border-amber-200/60 rounded-2xl p-6 sm:p-10 max-w-xl mx-auto shadow-lg shadow-amber-900/5">
                <div className="text-4xl sm:text-5xl mb-4">🔐</div>
                <h3 className="text-xl sm:text-2xl font-bold text-amber-900 mb-3">Connect Your Wallet</h3>
                <p className="text-sm sm:text-base text-amber-700 leading-relaxed">
                  Connect your Solana wallet to access the shelter dashboard and manage your paw vaults.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    )
  }

  // Blockchain interaction functions
  const handleDonateToPaw = async (pawRecordPda, pawVaultAddress, amount, pawshelterAuth) => {
    try {
      const anchProvider = getProvider()
      const program = new Program<Pawprint>(idlJson, anchProvider)

      const [pawVaultPda] = PublicKey.findProgramAddressSync(
        [Buffer.from("pawprint-paw-vault"), pawRecordPda.toBuffer()],
        program.programId,
      )

      const tx = await program.methods
        .donateSolToPaw(amount)
        .accountsStrict({
          pawDonor: anchProvider.publicKey,
          pawRecord: pawRecordPda,
          pawVault: pawVaultPda,
          shelterAuthority: pawshelterAuth,
          systemProgram: SystemProgram.programId,
          clock: SYSVAR_CLOCK_PUBKEY,
        })
        .rpc()

      console.log("Donation successful:", tx)
    } catch (error) {
      if (error.logs) {
        console.error("Program logs:", error.logs)
      }
      throw error
    }
  }

  const handleWithdrawToPawShelter = async (pawRecordPda, amount, withdrawReason) => {
    try {
      const anchProvider = getProvider()
      const program = new Program<Pawprint>(idlJson, anchProvider)

      const [pawVaultPda] = PublicKey.findProgramAddressSync(
        [Buffer.from("pawprint-paw-vault"), pawRecordPda.toBuffer()],
        program.programId,
      )

      const [shelterRecordPda] = PublicKey.findProgramAddressSync(
        [Buffer.from("pawprint-shelter-record"), anchProvider.publicKey.toBuffer()],
        program.programId,
      )

      const tx = await program.methods
        .withdrawSolToShelter(amount, withdrawReason)
        .accounts({
          shelterAuthority: anchProvider.publicKey,
          pawVault: pawVaultPda,
          pawRecord: pawRecordPda,
          shelterRecord: shelterRecordPda,
          systemProgram: SystemProgram.programId,
          clock: SYSVAR_CLOCK_PUBKEY,
        })
        .rpc()

      console.log("Withdrawal successful:", tx)
    } catch (error) {
      if (error.logs) {
        console.error("Program logs:", error.message)
      }
      throw error
    }
  }
  
  const getPawVaultPda = (pawRecordPda) => {
    try {
      const [pawVaultPda] = PublicKey.findProgramAddressSync(
        [Buffer.from("pawprint-paw-vault"), pawRecordPda.toBuffer()],
        programID,
      )
      return pawVaultPda
    } catch (error) {
      console.error("Error deriving paw vault PDA:", error)
      return null
    }
  }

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

  return <RegisterShelterForm />
}
