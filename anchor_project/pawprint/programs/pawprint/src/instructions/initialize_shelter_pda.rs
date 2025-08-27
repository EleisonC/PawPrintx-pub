use anchor_lang::prelude::*;
use crate::events::{InitializeShelterEvent, CustomPawEvent};
use crate::states::{ShelterRecord, SHELTER_NFT_COLLECTION_SEED, SHELTER_RECORD_SEED};
use crate::errors::ShelterError;

pub fn initialize_shelter_pda(
    ctx: Context<InitializeShelterPdaAndMint>,
    shelter_name: String,
    shelter_email: String,
    phone: String,
    shelter_uri: String,
) -> Result<()> {

    require!(!shelter_name.is_empty(), ShelterError::InvalidName);
    require!(shelter_name.len() <= 32, ShelterError::InvalidName);
    

    // phone <= 15 (basic check, you can add regex for formatting)
    require!(phone.len() <= 15, ShelterError::InvalidPhone);

    // email <= 64 and must contain "@" 
    require!(shelter_email.len() <= 64, ShelterError::InvalidEmail);
    require!(shelter_email.contains("@"), ShelterError::InvalidEmail);

    // uri <= 64 and must start with http(s)
    require!(shelter_uri.len() <= 64, ShelterError::InvalidUri);
    require!(
            shelter_uri.starts_with("http://") || shelter_uri.starts_with("https://"),
            ShelterError::InvalidUri
        );
    
    let shelter_acc = &mut ctx.accounts.shelter_record;
    let payer = &ctx.accounts.shelter_authority;

    // Initialize Shelter PDA
    shelter_acc.shelter_authority = payer.key();
    shelter_acc.bump = ctx.bumps.shelter_record;
    shelter_acc.name = shelter_name;
    shelter_acc.email = shelter_email;
    shelter_acc.phone = phone;
    shelter_acc.uri = shelter_uri;
    shelter_acc.locked = true;
    shelter_acc.total_paws = 0;
    shelter_acc.total_donations_received = 0;
    shelter_acc.total_donations_withdrawn = 0;
    shelter_acc.created_at = Clock::get()?.unix_timestamp;
    
    emit!(CustomPawEvent {
        message: "Initialized shelter Volt".to_owned(),
    });
    Ok(())
}

#[derive(Accounts)]
pub struct InitializeShelterPdaAndMint<'info> {
    #[account(mut)]
    pub shelter_authority: Signer<'info>,
    #[account(
        init,
        space = 8 + ShelterRecord::INIT_SPACE,
        payer = shelter_authority,
        seeds = [SHELTER_RECORD_SEED, shelter_authority.key().as_ref()],
        bump
    )]
    pub shelter_record: Account<'info, ShelterRecord>,
    pub system_program: Program<'info, System>,
}
