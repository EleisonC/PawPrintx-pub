use anchor_lang::prelude::*;
use crate::errors::{VaultError};
use crate::states::{
    PawRecord, PawVault, ShelterRecord, 
    PAW_VAULT_SEED, SHELTER_RECORD_SEED, 
    PAW_RECORD_SEED, MIN_WITHDRAWAL};
use crate::events::WithdrawEvent;

pub fn withdraw_to_shelter_wallet(ctx: Context<WithdrawToShelterVault>, amount: u64, reason: String) -> Result<()> {

    // Additional validation
    require!(amount > 0, VaultError::InvalidAmount);
    require!(!reason.is_empty(), VaultError::ProvideReasonForWithdraw);
    require!(amount >= MIN_WITHDRAWAL, VaultError::InvalidAmount);

    // Get the accounts involved
    let shelter_authority = &ctx.accounts.shelter_authority.to_account_info();
    let paw_vault = &ctx.accounts.paw_vault;
    let current_paw_balance = paw_vault.get_lamports();
    // explicit paw balance check against withdrawal amount
    require!(current_paw_balance >= amount, VaultError::InsufficientBalance);
    
    // manual transfer - on paw vault and + on shelter authority
    paw_vault.sub_lamports(amount)?;
    shelter_authority.add_lamports(amount)?;

    // Update shelter record
    let shelter_record = &mut ctx.accounts.shelter_record;
    shelter_record.total_donations_withdrawn = shelter_record.total_donations_withdrawn.checked_add(amount)
        .ok_or(VaultError::Overflow)?;

    // Emit withdraw event
    emit!(WithdrawEvent {
        amount,
        vault: paw_vault.key(),
        shelter_authority: shelter_authority.key(),
        paw_record: ctx.accounts.paw_record.key(),
        name: ctx.accounts.paw_record.name.to_string(),
        reason,
        timestamp: ctx.accounts.clock.unix_timestamp,
    });
    msg!("Successfully withdrew {} lamports to shelter wallet", amount);

    Ok(())
}

#[derive(Accounts)]
#[instruction(donation_amount: u64)]
pub struct WithdrawToShelterVault<'info> {
    #[account(mut)]
    pub shelter_authority: Signer<'info>, // The donor
    #[account(mut, has_one = shelter_authority,
        seeds = [
        PAW_VAULT_SEED,
        paw_record.key().as_ref()],
        bump
    )]
    pub paw_vault: Account<'info, PawVault>,
    #[account(mut, has_one = shelter_authority,
        seeds = [paw_record.microchip_id.as_bytes(),
        PAW_RECORD_SEED,
        shelter_authority.key().as_ref()],
        bump
    )] // Assuming vault can be locked
    pub paw_record: Account<'info, PawRecord>,
    #[account(mut, has_one = shelter_authority,
    seeds = [SHELTER_RECORD_SEED, shelter_authority.key().as_ref()],
    bump,
    )] // Assuming shelter can be locked
    pub shelter_record: Account<'info, ShelterRecord>,
    pub system_program: Program<'info, System>,
    pub clock: Sysvar<'info, Clock>,
}
