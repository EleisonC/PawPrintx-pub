use anchor_lang::prelude::*;
use crate::events::CustomPawEvent;
use crate::states::{
    PawRecord, PawVault, PAW_VAULT_SEED, 
    Sex, ShelterRecord, PAW_RECORD_SEED, 
    MICROCHIP_ID_PAW_NAME_MAX_LENGTH}
;
use crate::errors::PawError;
pub fn initialize_paw_vault(
    ctx: Context<InitializePetVault>, microchip_id: String,
    paw_name: &str, breed: &str, metadata_uri: &str,
) -> Result<()> {
    // name: required, <= 32
    require!(!paw_name.is_empty(), PawError::InvalidName);
    require!(paw_name.len() <= MICROCHIP_ID_PAW_NAME_MAX_LENGTH, PawError::InvalidName);

    // microchip_id: optional but cannot exceed 32
    require!(
            microchip_id.len() <= MICROCHIP_ID_PAW_NAME_MAX_LENGTH,
            PawError::InvalidMicrochipId
        );

    // metadata_uri: must be <= 64 and start with http(s)
    require!(metadata_uri.len() <= 64, PawError::InvalidMetadataUri);
    require!(
            metadata_uri.starts_with("http://")
                || metadata_uri.starts_with("https://"),
            PawError::InvalidMetadataUri
        );
    let creator  = &ctx.accounts.shelter_authority;
    let paw_record = &mut ctx.accounts.paw_record;
    let paw_vault = &mut ctx.accounts.paw_vault;
    
    
    
    // initialize pet record pda data account
    paw_record.shelter_authority = creator.key();
    paw_record.microchip_id = microchip_id;
    paw_record.metadata_uri = metadata_uri.to_owned();
    paw_record.name = paw_name.to_owned();
    paw_record.bump = ctx.bumps.paw_record;
    paw_record.balance = 0;
    paw_vault.bump = ctx.bumps.paw_vault;
    paw_vault.shelter_authority = creator.key();
    paw_vault.dog_record = paw_record.key();
    paw_record.paw_vault = paw_record.key();

    emit!(CustomPawEvent{
        message:  "Successfully minted PawPrint to Paw Destination".to_owned()
    });
    Ok(())
}

#[derive(Accounts)]
#[instruction(microchip_id: String)]
pub struct InitializePetVault<'info> {
    #[account(mut)]
    pub shelter_authority: Signer<'info>, // The shelter
    #[account(
        init,
        payer = shelter_authority,
        space = 8 + PawRecord::INIT_SPACE,
        seeds = [
            microchip_id.as_bytes(),
            PAW_RECORD_SEED,
            shelter_authority.key().as_ref(),
        ],
        bump
    )]
    pub paw_record: Account<'info, PawRecord>, // pda data account
    #[account(
        init,
        space = 8 + PawVault::INIT_SPACE,
        payer = shelter_authority,
        seeds = [
            PAW_VAULT_SEED,
            paw_record.key().as_ref(),
        ],
        bump
    )]
    pub paw_vault: Account<'info, PawVault>,      // PDA to hold donations (SOL)
    pub system_program: Program<'info, System>,
}