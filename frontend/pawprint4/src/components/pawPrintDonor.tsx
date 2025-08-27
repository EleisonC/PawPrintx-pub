import { AnchorProvider, BN, Program, setProvider, utils } from "@coral-xyz/anchor";
import { clusterApiUrl, Connection, PublicKey, SystemProgram, type GetProgramAccountsConfig, type PublicKeyInitData, SYSVAR_CLOCK_PUBKEY} from "@solana/web3.js";
import { useConnection, useAnchorWallet } from "@solana/wallet-adapter-react";
import { WalletMultiButton } from "@solana/wallet-adapter-react-ui";
import { useEffect, useState } from "react";
import idlJson  from '../pawprint.json';
import bs58 from 'bs58';
import { Button } from "./button";
import { Input } from "./input";
import type { Pawprint } from "../pawprint";
const programID = new PublicKey(idlJson.address);

export default function PawPrintDonate (){
    const myWallet = useAnchorWallet();
    const connection = new Connection(clusterApiUrl("devnet"), "confirmed");
    const [isLoading, setIsLoading] = useState(false);
    const [paws, setPaws] = useState([]);
    const [dataRefreshKey, setDataRefreshKey] = useState(0);

    function getProvider() {
        if (!myWallet) return null;
        const provider = new AnchorProvider(connection, myWallet, {
          commitment: "confirmed",
        });
        setProvider(provider);
        return provider;
    }

    // Load paws data without requiring wallet - using public connection
    useEffect(() => {
        const loadInitialData = async () => {
            try {
                setIsLoading(true);       
                const paws = await getPaws();
                setPaws(paws || []);
            } catch (error) {
                console.error('Failed to load initial data:', error);
            } finally {
                setIsLoading(false);
            }
        };

        loadInitialData();
    }, [dataRefreshKey]);

    // Modified to work without wallet for fetching data
    const getPaws = async () => {
        try {
            // Create a dummy provider just for reading data - no wallet required
            const dummyWallet = {
                publicKey: new PublicKey("11111111111111111111111111111111"), // System program as dummy
                signTransaction: () => { throw new Error("No wallet connected"); },
                signAllTransactions: () => { throw new Error("No wallet connected"); }
            };
            
            const provider = new AnchorProvider(connection, dummyWallet, {
                commitment: "confirmed",
            });
            
            const program = new Program(idlJson, provider);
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

            console.log("Fetched paw records:", pawRecords);
            return pawRecords;

        } catch (error) {
            console.error("Error fetching paws:", error);
            return [];
        }
    };

    const refreshData = () => {
        setDataRefreshKey(prev => prev + 1);
    };

    const PawCard = ({ paw, onRefresh }) => {
        const [donateAmount, setDonateAmount] = useState(0);
        const [isProcessing, setIsProcessing] = useState(false);
        const [showWalletPrompt, setShowWalletPrompt] = useState(false);

        const solBalance = (paw.balance / 1000000000).toFixed(4);
        
        const truncateAddress = (address) => {
          if (!address) return '';
          const addressStr = address.toString ? address.toString() : String(address);
          if (addressStr.length < 10) return addressStr;
          return `${addressStr.slice(0, 6)}...${addressStr.slice(-4)}`;
        };

        const handleDonateClick = () => {
            // Check if wallet is connected
            if (!myWallet) {
                setShowWalletPrompt(true);
                return;
            }
            
            // If wallet connected, proceed with donation
            handleDonate();
        };

        const handleDonate = async () => {
            if (donateAmount <= 0) return;
            if (!myWallet) return; // Double check

            const lamports = new BN(donateAmount * 1000000000);
          
            setIsProcessing(true);
            try {
                await handleDonateToPaw(paw.pubkey, paw.pawVault, lamports, paw.shelterAuthority);
                setDonateAmount(0);
                setShowWalletPrompt(false);
                if (onRefresh) onRefresh();
            } catch (error) {
                console.error('Donation failed:', error);
            } finally {
                setIsProcessing(false);
            }
        };

        // Once wallet connects, automatically proceed with donation
        useEffect(() => {
            if (myWallet && showWalletPrompt && donateAmount > 0) {
                setShowWalletPrompt(false);
                handleDonate();
            }
        }, [myWallet]);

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
                                onClick={handleDonateClick}
                                disabled={!donateAmount || parseFloat(donateAmount) <= 0 || isProcessing}
                                className="px-3 py-1 text-xs"
                            >
                                {isProcessing ? 'Donating...' : 'Donate'}
                            </Button>
                        </div>
                    </div>

                    {/* Wallet connection prompt */}
                    {showWalletPrompt && (
                        <div className="mt-3 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                            <p className="text-xs text-blue-700 mb-2">
                                Please connect your wallet to donate to {paw.name}
                            </p>
                            <div className="flex gap-2">
                                <div className="flex-1">
                                    <WalletMultiButton />
                                </div>
                                <Button
                                    variant="outline"
                                    onClick={() => setShowWalletPrompt(false)}
                                    className="text-xs px-2 py-1"
                                >
                                    Cancel
                                </Button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        );
    };

    const handleDonateToPaw = async (pawRecordPda, pawVaultAddress, amount, pawshelterAuth) => {
        try {
            const anchProvider = getProvider();
            if (!anchProvider) throw new Error("Wallet not connected");
            
            const program = new Program<Pawprint>(idlJson, anchProvider);

            const [pawVaultPda] = PublicKey.findProgramAddressSync(
                [
                    Buffer.from("pawprint-paw-vault"),
                    pawRecordPda.toBuffer()
                ],
                program.programId
            );
          
            const tx = await program.methods.donateSolToPaw(amount).accountsStrict({
                pawDonor: anchProvider?.publicKey,
                pawRecord: pawRecordPda,
                pawVault: pawVaultPda,
                shelterAuthority: pawshelterAuth,
                systemProgram: SystemProgram.programId,
                clock: SYSVAR_CLOCK_PUBKEY
            }).rpc();

            alert('Donated to Paw successfully!');
            console.log('Transaction:', 'https://explorer.solana.com/tx/'+ tx + '?cluster=devnet');
        } catch (error) {
            if (error.logs) {
                console.error("Program logs:", error.logs);
            }
            throw error;
        }
    };

    return (
        <div className="max-w-6xl mx-auto p-6 bg-gray-50">
            <div className="text-center mb-8">
                <h2 className="text-3xl font-bold text-black mb-4">🐾 PAWPRiNT</h2>
                <p className="text-gray-600 mb-6">Donate Sols To Paws In Need</p>
                <p className="text-sm text-gray-500">
                    Browse all available animals • Connect wallet only when ready to donate
                </p>
            </div>
      
            {/* No paws message */}
            {!isLoading && paws.length === 0 && (
                <div className="text-center py-8">
                    <div className="bg-white border border-gray-300 rounded-lg p-8">
                        <h3 className="text-lg font-semibold text-gray-700 mb-2">No Paws Available</h3>
                        <p className="text-gray-600">
                            No animals are currently available for donation. Check back later!
                        </p>
                    </div>
                </div>
            )}

            {/* Paw cards grid */}
            {paws.length > 0 && (
                <div className="mb-6">
                    <div className="flex justify-between items-center mb-4">
                        <h3 className="text-xl font-semibold text-black">
                            Available Animals ({paws.length})
                        </h3>
                        <Button 
                            variant="outline" 
                            onClick={refreshData}
                            className="text-sm"
                        >
                            Refresh
                        </Button>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {paws.map((paw, index) => (
                            <PawCard key={`${paw.pubkey}-${index}`} paw={paw} onRefresh={refreshData} />
                        ))}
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
                            <span className="text-gray-600">Loading paws...</span>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};