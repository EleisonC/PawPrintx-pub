use anchor_lang::prelude::*;
#[event]
pub struct InitializeShelterEvent {
    pub vault: Pubkey,
    pub vault_authority: Pubkey,
    pub nft_collection: Pubkey,
    pub message:  String,
}

#[event]
pub struct DonationEvent {
    pub donor: Pubkey,
    pub paw_vault: Pubkey,
    pub amount: u64,
    pub shelter_authority: Pubkey,
    pub timestamp: i64,   
    pub message: String,
}

#[event]
pub struct CustomPawEvent {
    pub message: String,
}

#[event]
pub struct WithdrawEvent{
    pub amount: u64,
    pub vault: Pubkey,
    pub shelter_authority: Pubkey,
    pub paw_record: Pubkey,
    pub name: String,
    pub reason: String,
    pub timestamp: i64
}