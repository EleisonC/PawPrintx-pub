use anchor_lang::prelude::*;
pub const SHELTER_NFT_COLLECTION_SEED: &[u8] = b"pawprint-shelter-nft-collection";
pub const SHELTER_RECORD_SEED: &[u8] = b"pawprint-shelter-record";
pub const PAW_RECORD_SEED: &[u8] = b"pawprint-paw-record";
pub const PAW_MINT_SEED: &[u8] = b"pawprint-mint";
pub const PAW_VAULT_SEED: &[u8] = b"pawprint-paw-vault";

// Constants for safe arithmetic bounds
const MIN_WITHDRAWAL: u64 = 1; // 1 lamport minimum
const MAX_WITHDRAWAL: u64 = 1_000_000_000_000; // 1000 SOL max per withdrawal
const MAX_TOTAL_DONATIONS: u64 = u64::MAX - 1_000_000_000; // Leave buffer for overflow protection
#[account]
#[derive(InitSpace)]
pub struct ShelterRecord {
    pub shelter_authority: Pubkey,    // 32 bytes
    #[max_len(32)]                  // 36 bytes (4 + 32)
    pub name: String,
    #[max_len(15)]                  // 19 bytes (4 + 15) - handles most phone formats
    pub phone: String,              // Changed to String
    #[max_len(64)]                  // 68 bytes (4 + 64)
    pub email: String,
    #[max_len(64)]                  // 68 bytes (4 + 64)
    pub uri: String,
    pub locked: bool,
    pub verified_status: bool,
    pub shelter_nft_collection: Pubkey,
    pub payer: bool,
    // Across all paw sol vault accounts
    pub total_donations_received: u64,
    // shelter paw count
    pub total_paws: u64,
    // On every withdraw from a paw vault
    pub total_donations_withdrawn: u64,
    pub created_at: i64,
    pub bump: u8
}

pub const MICROCHIP_ID_PAW_NAME_MAX_LENGTH: usize = 32;
#[account]
#[derive(InitSpace)]
pub struct PawRecord {
    pub shelter_authority: Pubkey,                     // 32 bytes: Links to shelter for ownership/compliance
    pub paw_vault: Pubkey,
    #[max_len(MICROCHIP_ID_PAW_NAME_MAX_LENGTH)]
    pub name: String,                       // 20 bytes: Paw's name (shortened to save space)
    #[max_len(MICROCHIP_ID_PAW_NAME_MAX_LENGTH)]
    pub microchip_id: String,       // ~16 bytes if set: Microchip ID
    #[max_len(64)]
    pub metadata_uri: String,               // 60 bytes: Off-chain metadata (photo, details)
    pub balance: u64,          // 8 bytes: SOL stored (in lamports)
    pub bump: u8
}

#[account]
#[derive(InitSpace)]
pub struct PawVault {
    pub shelter_authority: Pubkey,        // 32 bytes: Shelter owning the vault
    pub dog_record: Pubkey,     // 32 bytes: Links to DogRecord
    pub balance: u64,          // 8 bytes: SOL stored (in lamports)
    pub bump: u8
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, PartialEq, InitSpace)]
pub enum Sex {
    Male,
    Female,
    Unknown,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, PartialEq, InitSpace)]
pub enum DogStatus {
    Available, // The dog is in the shelter and ready for adoption.
    Adopted,      // Placed with new owner
    InFoster,     // In foster care, still shelter-owned
    MedicalHold,  // Not adoptable due to medical issues
    Deceased,     // Dog has passed away
}