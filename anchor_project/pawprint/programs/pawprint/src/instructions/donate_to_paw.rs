use anchor_lang::prelude::*;
use anchor_lang::solana_program::program::invoke;
use anchor_lang::solana_program::system_instruction::transfer;
use crate::states::{
    PawRecord, ShelterRecord, 
    SHELTER_RECORD_SEED,
    PAW_RECORD_SEED, PAW_VAULT_SEED,
    PawVault
};
use crate::errors::VaultError;
use crate::events::DonationEvent;

pub fn donate_to_paw_vault(
    ctx: Context<DonateToPawVault>,
    donation_amount: u64
) -> Result<()> {
    // Get the accounts involved
    let donor = &ctx.accounts.paw_donor.to_account_info();
    let vault = &ctx.accounts.paw_vault;
    let system_program = &ctx.accounts.system_program;
    let paw_record = &mut ctx.accounts.paw_record;
    // Additional validation
    require!(donation_amount > 0, VaultError::InsufficientBalance);

    // Transfer lamports from donor to vault using CPI
    invoke(
        &transfer(
            donor.key,
            vault.to_account_info().key,
            donation_amount,
        ),
        &[
            donor.clone(),
            vault.to_account_info(),
            system_program.to_account_info(),
        ]
    )?;
    
    paw_record.balance = paw_record.balance.checked_add(donation_amount).ok_or(VaultError::Overflow)?;
    

    // Emit donation event
    emit!(DonationEvent {
        donor: donor.key(),
        paw_vault: vault.key(),
        amount: donation_amount,
        shelter_authority: ctx.accounts.shelter_authority.key(),
        timestamp: Clock::get()?.unix_timestamp,
        message: format!("Successfully donated {} lamports to paw vault", donation_amount)
    });

    msg!("Successfully donated {} lamports to paw vault", donation_amount);

    Ok(())
}
#[derive(Accounts)]
#[instruction(donation_amount: u64)]
pub struct DonateToPawVault<'info> {
    #[account(mut)]
    pub paw_donor: Signer<'info>, // The donor
    #[account(
        mut,
        seeds = [
            paw_record.microchip_id.as_bytes(),
            PAW_RECORD_SEED,
            shelter_authority.key().as_ref(),
        ],
        bump
    )]
    pub paw_record: Account<'info, PawRecord>,
    #[account(mut, 
        seeds = [
            PAW_VAULT_SEED,
            paw_record.key().as_ref(),
        ],
        bump
    )]
    pub paw_vault: Account<'info, PawVault>,
    /// CHECK: Shelter authority for PDA reference
    pub shelter_authority: UncheckedAccount<'info>,
    pub system_program: Program<'info, System>,
    pub clock: Sysvar<'info, Clock>,
}
