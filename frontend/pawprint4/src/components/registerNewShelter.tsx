import { useEffect, useState } from "react";
import { useConnection, useAnchorWallet } from "@solana/wallet-adapter-react";
import { Label } from './label'
import { Input } from './input'
import idlJson  from '../pawprint.json'
import { AnchorProvider, BN, Program, setProvider} from "@coral-xyz/anchor";
import { clusterApiUrl, Connection, PublicKey, SystemProgram, type GetProgramAccountsConfig, type PublicKeyInitData, SYSVAR_CLOCK_PUBKEY} from "@solana/web3.js";
import type { Pawprint } from "../pawprint";
import { Button } from "./button";
import { Buffer } from 'buffer'
import bs58 from 'bs58'
const programID = new PublicKey(idlJson.address);

export default function RegisterShelter() {
  const myWallet = useAnchorWallet();
  const connection = new Connection(clusterApiUrl("devnet"), "confirmed");
  
  // Main state management
  const [shelterData, setShelterData] = useState([]);
  const [shelterPaws, setShelterPaws] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [dataRefreshKey, setDataRefreshKey] = useState(0); // Force refresh trigger

  // View states
  const [showRegisterForm, setShowRegisterForm] = useState(false);
  const [showPawForm, setShowPawForm] = useState(false);

  // Computed states
  const hasActiveShelter = shelterData && shelterData.length > 0;
  const anchProvider = getProvider();
  const isOwner = hasActiveShelter && 
    anchProvider?.publicKey?.toString() === shelterData[0]?.shelterAuthority?.toString();

  function getProvider() {
    if (!myWallet) return null;
    const provider = new AnchorProvider(connection, myWallet, {
      commitment: "confirmed",
    });
    setProvider(provider);
    return provider;
  }

  // Auto-load shelter data when wallet connects or changes
  useEffect(() => {
    const loadInitialData = async () => {
      if (!anchProvider?.publicKey) {
        setShelterData([]);
        setShelterPaws([]);
        return;
      }

      try {
        setIsLoading(true);
        
        // Load shelter data
        const shelters = await getMyShelters();
        setShelterData(shelters || []);
        
        // Auto-load paws if shelter exists
        if (shelters && shelters.length > 0) {
          const paws = await getMyShelterPaws();
          setShelterPaws(paws || []);
        }
      } catch (error) {
        console.error('Failed to load initial data:', error);
      } finally {
        setIsLoading(false);
      }
    };

    loadInitialData();
  }, [anchProvider?.publicKey, dataRefreshKey]); // dataRefreshKey forces reload

  // Force refresh function
  const refreshData = () => {
    setDataRefreshKey(prev => prev + 1);
  };

  const getMyShelters = async () => {
    try {
      const anchProvider = getProvider();
      if (!anchProvider) {
        console.log("No anchor provider found");
        return [];
      }
      
      const program = new Program<Pawprint>(idlJson, anchProvider);
      const discriminatorBytes = new Uint8Array([175, 93, 120, 104, 28, 246, 41, 84]);
      const discriminatorBase58 = bs58.encode(discriminatorBytes);

      const config = {
        commitment: "finalized",
        filters: [
          {
            memcmp: {
              bytes: discriminatorBase58,
              offset: 0
            }
          }
        ]
      };

      const shelterAccounts = await connection.getParsedProgramAccounts(programID, config);
      
      const shelterData = await Promise.all(
        shelterAccounts.map(async shelterRecord => ({
          ...(await program.account.shelterRecord.fetch(shelterRecord.pubkey)),
          pubkey: shelterRecord.pubkey
        }))
      );

      console.log("Fetched shelter data:", shelterData);
      return shelterData;

    } catch (error) {
      console.error("Error fetching shelters:", error);
      return [];
    }
  };

  const getMyShelterPaws = async () => {
    try {
      const anchProvider = getProvider();
      if (!anchProvider) return [];
      
      const program = new Program(idlJson, anchProvider);
      const discriminatorBytes = new Uint8Array([51, 85, 221, 170, 17, 89, 98, 122]);
      const discriminatorBase58 = bs58.encode(discriminatorBytes);

      const config = {
        commitment: "finalized",
        filters: [
          {
            memcmp: {
              bytes: discriminatorBase58,
              offset: 0
            }
          },
          {
            memcmp: {
              bytes: anchProvider.publicKey.toBase58(),
              offset: 8 // Offset where shelterAuthority is stored in the account data
            }
          }
        ]
      };
      
      const pawAccounts = await connection.getParsedProgramAccounts(programID, config);
      const pawRecords = await Promise.all(
        pawAccounts.map(async pawRecord => ({
          ...(await program.account.pawRecord.fetch(pawRecord.pubkey)),
          pubkey: pawRecord.pubkey
        }))
      );

       // Additional client-side filter as backup to ensure we only get our paws
      const myPawRecords = pawRecords.filter(paw => 
        paw.shelterAuthority.toString() === anchProvider.publicKey.toString()
      );

      console.log("Fetched my shelter's paw records:", myPawRecords);
      return myPawRecords;

    } catch (error) {
      console.error("Error fetching paws:", error);
      return [];
    }
  };

  // Show My Shelter Component
  const ShowMyShelter = () => {
    if (!hasActiveShelter || !isOwner) return null;

    const shelter = shelterData[0];

    const truncateAddress = (address) => {
      if (!address) return '';
      const addressStr = address.toString ? address.toString() : String(address);
      if (addressStr.length < 10) return addressStr;
      return `${addressStr.slice(0, 6)}...${addressStr.slice(-4)}`;
    };

    return (
      <div className="bg-white border border-gray-300 rounded-lg p-4 w-full shadow-sm mb-4">
        <div className="flex justify-between items-center mb-3">
          <h2 className="text-lg font-bold text-black">My Shelter</h2>
          <span className={`text-xs font-semibold px-2 py-1 rounded ${
            shelter?.verifiedStatus 
              ? 'bg-green-100 text-green-700' 
              : 'bg-red-100 text-red-600'
          }`}>
            {shelter?.verifiedStatus ? "Verified" : "Not Verified"}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 text-xs mb-4">
          <div>
            <span className="font-semibold text-black">Name:</span>
            <p className="text-gray-700">{shelter?.name || 'Happy Shelter'}</p>
          </div>
          <div>
            <span className="font-semibold text-black">Email:</span>
            <p className="text-gray-700">{shelter?.email || 'info@happyshelter.org'}</p>
          </div>
          <div>
            <span className="font-semibold text-black">Phone:</span>
            <p className="text-gray-700">{shelter?.phone || '+256700000000'}</p>
          </div>
          <div>
            <span className="font-semibold text-black">Authority:</span>
            <p className="text-gray-700 font-mono">{truncateAddress(shelter?.shelterAuthority)}</p>
          </div>
        </div>

        <div className="border-t border-gray-200 pt-3">
          <p className="text-xs text-gray-500">
            Shelter Owner Dashboard - Only you can see this card
          </p>
        </div>
      </div>
    );
  };

  // Paw Card Component
  const PawCard = ({ paw, onRefresh }) => {
    const [donateAmount, setDonateAmount] = useState(0);
    const [withdrawAmount, setWithdrawAmount] = useState('');
    const [withdrawReason, setWithdrawReason] = useState('');
    const [isProcessing, setIsProcessing] = useState(false);

    const solBalance = (paw.balance / 1000000000).toFixed(4);
    
    const truncateAddress = (address) => {
      if (!address) return '';
      const addressStr = address.toString ? address.toString() : String(address);
      if (addressStr.length < 10) return addressStr;
      return `${addressStr.slice(0, 6)}...${addressStr.slice(-4)}`;
    };

    const isOwner = anchProvider?.publicKey?.toString() === paw.shelterAuthority?.toString();

    const handleDonate = async () => {
      if (donateAmount <= 0) return;

      const lamports = new BN(donateAmount * 1000000000);
      
      setIsProcessing(true);
      try {
        await handleDonateToPaw(paw.pubkey, paw.pawVault, lamports, paw.shelterAuthority);
        setDonateAmount(0);
        if (onRefresh) onRefresh();
      } catch (error) {
        console.error('Donation failed:', error);
      } finally {
        setIsProcessing(false);
      }
    };

    const handleWithdraw = async () => {
      if (!withdrawAmount || parseFloat(withdrawAmount) <= 0 || !withdrawReason.trim()) return;
      
      setIsProcessing(true);
      try {
        await handleWithdrawToPawShelter(
          paw.pubkey, 
          new BN(parseFloat(withdrawAmount) * 1000000000),
          withdrawReason.trim()
        );
        setWithdrawAmount('');
        setWithdrawReason('');
        if (onRefresh) onRefresh();
      } catch (error) {
        console.error('Withdrawal failed:', error);
      } finally {
        setIsProcessing(false);
      }
    };

    return (
      <div className="bg-white border border-gray-300 rounded-lg p-4 w-full shadow-sm mb-4">
        <div className="flex justify-between items-center mb-3">
          <h3 className="text-lg font-bold text-black">{paw.name}</h3>
          <span className="text-sm font-semibold text-black">{solBalance} SOL</span>
        </div>

        <div className="grid grid-cols-2 gap-3 text-xs mb-4">
          <div>
            <span className="font-semibold text-black">Microchip:</span>
            <p className="text-gray-700 font-mono">{paw.microchipId}</p>
          </div>
          <div>
            <span className="font-semibold text-black">Balance:</span>
            <p className="text-gray-700">{paw.balance.toString()}</p>
          </div>
          <div>
            <span className="font-semibold text-black">Authority:</span>
            <p className="text-gray-700 font-mono">{truncateAddress(paw.shelterAuthority)}</p>
          </div>
          <div>
            <span className="font-semibold text-black">Vault:</span>
            <p className="text-gray-700 font-mono">{truncateAddress(paw.pawVault)}</p>
          </div>
        </div>

        <div className="border-t border-gray-200 pt-3">
          <div className="mb-3">
            <label className="block text-xs font-semibold text-black mb-1">
              Donate to {paw.name}
            </label>
            <div className="flex gap-2">
              <Input
                type="number"
                step="0.001"
                min="0"
                placeholder="Amount in SOL"
                value={donateAmount}
                onChange={(e) => setDonateAmount(e.target.value)}
                className="flex-1 text-xs"
                disabled={isProcessing}
              />
              <Button
                onClick={handleDonate}
                disabled={!donateAmount || parseFloat(donateAmount) <= 0 || isProcessing}
                className="px-3 py-1 text-xs"
              >
                {isProcessing ? 'Donating...' : 'Donate'}
              </Button>
            </div>
          </div>

          {isOwner && (
            <div>
              <label className="block text-xs font-semibold text-black mb-1">
                Withdraw (Owner Only)
              </label>
              <div className="space-y-2">
                <div className="flex gap-2">
                  <Input
                    type="number"
                    step="0.001"
                    min="0"
                    max={solBalance}
                    placeholder="Amount in SOL"
                    value={withdrawAmount}
                    onChange={(e) => setWithdrawAmount(e.target.value)}
                    className="flex-1 text-xs"
                    disabled={isProcessing}
                  />
                </div>
                <div className="flex gap-2">
                  <Input
                    type="text"
                    placeholder="Withdrawal reason (required)"
                    value={withdrawReason}
                    onChange={(e) => setWithdrawReason(e.target.value)}
                    className="flex-1 text-xs"
                    disabled={isProcessing}
                    maxLength={100}
                  />
                  <Button
                    onClick={handleWithdraw}
                    disabled={
                      !withdrawAmount || 
                      !withdrawReason.trim() ||
                      parseFloat(withdrawAmount) <= 0 || 
                      parseFloat(withdrawAmount) > parseFloat(solBalance) || 
                      isProcessing
                    }
                    className="px-3 py-1 text-xs bg-red-600 hover:bg-red-700"
                    variant="destructive"
                  >
                    {isProcessing ? 'Withdrawing...' : 'Withdraw'}
                  </Button>
                </div>
              </div>
              <p className="text-xs text-gray-500 mt-1">
                {paw.name}'s balance is {solBalance} SOL
              </p>
            </div>
          )}
        </div>
      </div>
    );
  };

  // Register Shelter Form Component
  const RegisterShelterForm = () => {
    const [shelterName, setShelterName] = useState("");
    const [shelterEmail, setShelterEmail] = useState("");
    const [phone, setPhone] = useState("");
    const [shelterUri, setShelterUri] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [errors, setErrors] = useState({});

    const validateForm = () => {
      const newErrors = {};
      
      if (!shelterName.trim()) newErrors.shelterName = 'Shelter name is required';
      if (!shelterEmail.trim()) newErrors.shelterEmail = 'Email address is required';
      if (!phone.trim()) newErrors.phone = 'Phone number is required';
      if (!shelterUri.trim()) newErrors.shelterUri = 'Shelter URI is required';
      
      setErrors(newErrors);
      return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = async () => {
      if (!validateForm()) return;

      setIsSubmitting(true);
      
      try {
        const anchProvider = getProvider();
        const program = new Program(idlJson, anchProvider);
        const [shelterRecordPda] = PublicKey.findProgramAddressSync(
          [
            Buffer.from("pawprint-shelter-record"),
            anchProvider.publicKey.toBuffer()
          ],
          program.programId
        );

        const tx = await program.methods
          .initializeShelter(shelterName, shelterEmail, phone, shelterUri)
          .accountsStrict({
            shelterAuthority: anchProvider.publicKey,
            shelterRecord: shelterRecordPda,
            systemProgram: SystemProgram.programId
          })
          .rpc();
                
        setShelterName("");
        setShelterEmail("");
        setPhone("");
        setShelterUri("");
        setErrors({});
        setShowRegisterForm(false);
        
        alert('Shelter registered successfully!');
        console.log('Transaction:', 'https://explorer.solana.com/tx/'+ tx + '?cluster=devnet');
        
        // Refresh data to show new shelter
        refreshData();
        
      } catch (error) {
        console.error("Error registering shelter:", error);
        alert('Failed to register shelter. Please try again.');
      } finally {
        setIsSubmitting(false);
      }
    };

    return (
      <div className="bg-white border border-gray-300 rounded-lg p-6 mb-6 shadow-sm">
        <h2 className="text-xl font-bold text-black mb-4">Register Shelter Account</h2>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Label htmlFor="shelter-name">Shelter Name <span className="text-red-500">*</span></Label>
            <Input
              id="shelter-name"
              placeholder="e.g. Happy Tails Rescue"
              value={shelterName}
              onChange={(e) => setShelterName(e.target.value)}
              className={errors.shelterName ? "border-red-500" : ""}
            />
            {errors.shelterName && <p className="mt-1 text-sm text-red-600">{errors.shelterName}</p>}
          </div>
          
          <div>
            <Label htmlFor="shelter-email">Shelter Email <span className="text-red-500">*</span></Label>
            <Input
              id="shelter-email"
              type="email"
              placeholder="contact@shelter.org"
              value={shelterEmail}
              onChange={(e) => setShelterEmail(e.target.value)}
              className={errors.shelterEmail ? "border-red-500" : ""}
            />
            {errors.shelterEmail && <p className="mt-1 text-sm text-red-600">{errors.shelterEmail}</p>}
          </div>
          
          <div>
            <Label htmlFor="phone">Phone Number <span className="text-red-500">*</span></Label>
            <Input
              id="phone"
              type="tel"
              placeholder="+1 555 123 4567"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className={errors.phone ? "border-red-500" : ""}
            />
            {errors.phone && <p className="mt-1 text-sm text-red-600">{errors.phone}</p>}
          </div>
          
          <div>
            <Label htmlFor="shelter-uri">Shelter URI <span className="text-red-500">*</span></Label>
            <Input
              id="shelter-uri"
              type="url"
              placeholder="https://example.com/shelter.json"
              value={shelterUri}
              onChange={(e) => setShelterUri(e.target.value)}
              className={errors.shelterUri ? "border-red-500" : ""}
            />
            {errors.shelterUri && <p className="mt-1 text-sm text-red-600">{errors.shelterUri}</p>}
          </div>
        </div>
        
        <div className="flex gap-2 mt-6">
          <Button onClick={handleSubmit} disabled={isSubmitting}>
            {isSubmitting ? 'Submitting...' : 'Submit'}
          </Button>
          <Button variant="outline" onClick={() => setShowRegisterForm(false)}>
            Cancel
          </Button>
        </div>
      </div>
    );
  };

  // Paw Vault Form Component
  const PawVaultForm = () => {
    const [microchipId, setMicrochipId] = useState('');
    const [pawName, setPawName] = useState('');
    const [breed, setBreed] = useState('');
    const [metadataUri, setMetadataUri] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [errors, setErrors] = useState({});

    const validateForm = () => {
      const newErrors = {};
      
      if (!microchipId.trim()) newErrors.microchipId = 'Microchip ID is required';
      if (!pawName.trim()) newErrors.pawName = 'Paw name is required';
      if (!breed.trim()) newErrors.breed = 'Breed is required';
      if (!metadataUri.trim()) newErrors.metadataUri = 'Metadata URI is required';
      
      setErrors(newErrors);
      return Object.keys(newErrors).length === 0;
    };

    const handleCreatePawVault = async () => {
      if (!validateForm()) return;

      setIsSubmitting(true);
      
      try {
        const anchProvider = getProvider();
        const program = new Program(idlJson, anchProvider);
        const [pawRecordPda] = PublicKey.findProgramAddressSync(
          [
              Buffer.from(microchipId),
              Buffer.from("pawprint-paw-record"),
              anchProvider.publicKey.toBuffer(),
          ],
          program.programId
        );

        const [pawVaultPda] = PublicKey.findProgramAddressSync(
          [
              Buffer.from("pawprint-paw-vault"),
              pawRecordPda.toBuffer()
          ],
          program.programId
        );
                  
        const tx = await program.methods
          .initializePaw(microchipId, pawName, breed, metadataUri)
          .accountsStrict({
            shelterAuthority: anchProvider.publicKey,
            pawRecord: pawRecordPda,
            pawVault: pawVaultPda,
            systemProgram: SystemProgram.programId
          }).rpc();
        
        setMicrochipId('');
        setPawName('');
        setBreed('');
        setMetadataUri('');
        setErrors({});
        setShowPawForm(false);
        
        alert('Paw Vault created successfully!');
        console.log('Transaction:', 'https://explorer.solana.com/tx/'+ tx + '?cluster=devnet');
        
        // Refresh data to show new paw
        refreshData();
        
      } catch (error) {
        console.error("Error creating Paw Vault:", error);
        alert('Failed to create Paw Vault. Please try again.');
      } finally {
        setIsSubmitting(false);
      }
    };

    return (
      <div className="bg-white border border-gray-300 rounded-lg p-6 mb-6 shadow-sm">
        <h2 className="text-xl font-bold text-black mb-4">Create A Paw Vault</h2>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Label htmlFor="microchip-id">Microchip ID <span className="text-red-500">*</span></Label>
            <Input
              id="microchip-id"
              placeholder="e.g. 123456789012345"
              value={microchipId}
              onChange={(e) => setMicrochipId(e.target.value)}
              className={errors.microchipId ? "border-red-500" : ""}
            />
            {errors.microchipId && <p className="mt-1 text-sm text-red-600">{errors.microchipId}</p>}
          </div>
          
          <div>
            <Label htmlFor="paw-name">Paw Name <span className="text-red-500">*</span></Label>
            <Input
              id="paw-name"
              placeholder="e.g. Buddy"
              value={pawName}
              onChange={(e) => setPawName(e.target.value)}
              className={errors.pawName ? "border-red-500" : ""}
            />
            {errors.pawName && <p className="mt-1 text-sm text-red-600">{errors.pawName}</p>}
          </div>
          
          <div>
            <Label htmlFor="breed">Breed <span className="text-red-500">*</span></Label>
            <Input
              id="breed"
              placeholder="e.g. Golden Retriever"
              value={breed}
              onChange={(e) => setBreed(e.target.value)}
              className={errors.breed ? "border-red-500" : ""}
            />
            {errors.breed && <p className="mt-1 text-sm text-red-600">{errors.breed}</p>}
          </div>
          
          <div>
            <Label htmlFor="metadata-uri">Metadata URI <span className="text-red-500">*</span></Label>
            <Input
              id="metadata-uri"
              placeholder="e.g. https://example.com/paw.json"
              value={metadataUri}
              onChange={(e) => setMetadataUri(e.target.value)}
              className={errors.metadataUri ? "border-red-500" : ""}
            />
            {errors.metadataUri && <p className="mt-1 text-sm text-red-600">{errors.metadataUri}</p>}
          </div>
        </div>
        
        <div className="flex gap-2 mt-6">
          <Button onClick={handleCreatePawVault} disabled={isSubmitting}>
            {isSubmitting ? 'Creating...' : 'Create Paw Vault'}
          </Button>
          <Button variant="outline" onClick={() => setShowPawForm(false)}>
            Cancel
          </Button>
        </div>
      </div>
    );
  };

  // Blockchain interaction functions
  const handleDonateToPaw = async (pawRecordPda, pawVaultAddress, amount, pawshelterAuth) => {
    try {
      const anchProvider = getProvider();
      const program = new Program<Pawprint>(idlJson, anchProvider);

      const [pawVaultPda] = PublicKey.findProgramAddressSync(
        [
          Buffer.from("pawprint-paw-vault"),
          pawRecordPda.toBuffer()
        ],
        program.programId
      );
      
      const tx = await program.methods.donateSolToPaw(amount).accountsStrict({
        pawDonor: anchProvider.publicKey,
        pawRecord: pawRecordPda,
        pawVault: pawVaultPda,
        shelterAuthority: pawshelterAuth,
        systemProgram: SystemProgram.programId,
        clock: SYSVAR_CLOCK_PUBKEY
      }).rpc();
      
      console.log("Donation successful:", tx);
    } catch (error) {
      if (error.logs) {
        console.error("Program logs:", error.logs);
      }
      throw error;
    }
  };

  const handleWithdrawToPawShelter = async (pawRecordPda, amount, withdrawReason) => {
    try {
      const anchProvider = getProvider();
      const program = new Program<Pawprint>(idlJson, anchProvider);
      
      const [pawVaultPda] = PublicKey.findProgramAddressSync(
        [
          Buffer.from("pawprint-paw-vault"),
          pawRecordPda.toBuffer()
        ],
        program.programId
      );

      const [shelterRecordPda] = PublicKey.findProgramAddressSync(
        [
          Buffer.from("pawprint-shelter-record"),
          anchProvider.publicKey.toBuffer()
        ],
        program.programId
      );
      
      const tx = await program.methods.withdrawSolToShelter(amount, withdrawReason).accounts({
        shelterAuthority: anchProvider.publicKey,
        pawVault: pawVaultPda,
        pawRecord: pawRecordPda,
        shelterRecord: shelterRecordPda,
        systemProgram: SystemProgram.programId,
        clock: SYSVAR_CLOCK_PUBKEY,
      }).rpc();
      
      console.log("Withdrawal successful:", tx);
    } catch (error) {
      if (error.logs) {
        console.error("Program logs:", error.message);
      }
      throw error;
    }
  };

  // Main render
  return (
    <div className="max-w-6xl mx-auto p-6 bg-gray-50">
      <div className="text-center mb-8">
        <div className="text-center mb-8">
            <h2 className="text-3xl font-bold text-black mb-4">🐾  PAWPRiNT 🐾</h2>
            <p className="text-gray-600 mb-6">🐾 Are You A Shelter Register To Set Up Paw Vaults to Recieve Sols 🐾</p>
        </div>
        {/* Always show shelter info if exists */}
        <ShowMyShelter />
        
        {/* Smart Action Buttons */}
        <div className="flex flex-wrap justify-center space-x-4 mb-6">
          {!hasActiveShelter && (
            <Button 
              variant="outline" 
              onClick={() => {
                setShowRegisterForm(!showRegisterForm);
                setShowPawForm(false);
              }}
            >
              Register Shelter Account
            </Button>
          )}
          
          {hasActiveShelter && (
            <Button 
              variant="outline" 
              onClick={() => {
                setShowPawForm(!showPawForm);
                setShowRegisterForm(false);
              }}
            >
              {!showPawForm ? 'Create A Paw Vault' : 'Show My Paws'}
            </Button>
          )}
          
          {hasActiveShelter && shelterPaws.length > 0 && (
            <Button variant="outline" onClick={refreshData}>
              Refresh Data
            </Button>
          )}
        </div>
      </div>

      {/* Content Area */}
      <div className="space-y-6">
        {/* Forms */}
        {showRegisterForm && <RegisterShelterForm />}
        {showPawForm && <PawVaultForm />}
        
        {/* Paw Records - show when no forms active and has paws */}
        {!showRegisterForm && !showPawForm && hasActiveShelter && shelterPaws.length > 0 && (
          <div>
            <h2 className="text-2xl font-bold text-black mb-4">
              Paw Records ({shelterPaws.length})
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {shelterPaws.map((paw, index) => (
                <PawCard key={`${paw.pubkey}-${index}`} paw={paw} onRefresh={refreshData} />
              ))}
            </div>
          </div>
        )}
        
        {/* No paws message */}
        {!showRegisterForm && !showPawForm && hasActiveShelter && shelterPaws.length === 0 && !isLoading && (
          <div className="text-center py-8">
            <div className="bg-gray-100 border border-gray-300 rounded-lg p-6">
              <h3 className="text-lg font-semibold text-gray-700 mb-2">No Paw Records Yet</h3>
              <p className="text-gray-600 mb-4">
                You haven't created any paw vaults yet. Create your first paw vault to start accepting donations for animals in your care.
              </p>
              <Button 
                onClick={() => setShowPawForm(true)}
                className="bg-blue-600 hover:bg-blue-700"
              >
                Create Your First Paw Vault
              </Button>
            </div>
          </div>
        )}
        
        {/* Loading state */}
        {isLoading && (
          <div className="text-center py-8">
            <div className="bg-white border border-gray-300 rounded-lg p-6">
              <div className="flex items-center justify-center">
                <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-gray-500" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                <span className="text-gray-600">Loading shelter data...</span>
              </div>
            </div>
          </div>
        )}
        
        {/* No wallet connected state */}
        {!myWallet && (
          <div className="text-center py-8">
            <div className="bg-yellow-50 border border-yellow-300 rounded-lg p-6">
              <h3 className="text-lg font-semibold text-yellow-800 mb-2">Wallet Not Connected</h3>
              <p className="text-yellow-700">
                Please connect your Solana wallet to access the shelter dashboard.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}