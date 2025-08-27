use anchor_lang::prelude::*;
mod events;
mod states;
mod instructions;
mod errors;
use crate::instructions::*;

declare_id!("6F6AFhptoFZ9qcMVcRLzEe1M6eb5H3ae8ezUZeXtcjhh");

#[program]
pub mod pawprint {
    use super::*;
    
    pub fn initialize_shelter(ctx: Context<InitializeShelterPdaAndMint>,
                      shelter_name: String, shelter_email: String,
                      phone: String, shelter_uri: String
    ) -> Result<()> {
        initialize_shelter_pda(ctx, shelter_name, shelter_email, phone, shelter_uri) }

    pub fn initialize_paw(
        ctx: Context<InitializePetVault>, microchip_id: String,
        paw_name: String, breed: String, metadata_uri: String,
    ) -> Result<()> {
        initialize_paw_vault(ctx, microchip_id, &paw_name, &breed, &metadata_uri)}

    pub fn donate_sol_to_paw(
        ctx: Context<DonateToPawVault>, donation_amount: u64,
    ) -> Result<()> {
        donate_to_paw_vault(ctx, donation_amount)
    }

    pub fn withdraw_sol_to_shelter(
        ctx: Context<WithdrawToShelterVault>, donation_amount: u64, reason: String
    ) -> Result<()> {
        withdraw_to_shelter_wallet(ctx, donation_amount, reason)
    }
}