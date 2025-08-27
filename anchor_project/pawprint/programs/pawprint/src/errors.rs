use anchor_lang::prelude::*;
#[error_code]
pub enum VaultError {
    #[msg("Vault is locked")]
    VaultLocked,
    #[msg("Overflow")]
    Overflow,
    #[msg("Insufficient balance")]
    InsufficientBalance,
    #[msg("Invalid Amount")]
    InvalidAmount,
    #[msg("Provide a reason < 200 words")]
    ProvideReasonForWithdraw,
    #[msg("Arithmetic underflow")]
    Underflow,
}

#[error_code]
pub enum ShelterError {
    #[msg("Invalid shelter name")]
    InvalidName,
    #[msg("Invalid location")]
    InvalidLocation,
    #[msg("Invalid phone")]
    InvalidPhone,
    #[msg("Invalid email")]
    InvalidEmail,
    #[msg("Invalid URI")]
    InvalidUri,
}

#[error_code]
pub enum PawError {
    #[msg("Invalid paw name")]
    InvalidName,
    #[msg("Invalid microchip ID")]
    InvalidMicrochipId,
    #[msg("Invalid metadata URI")]
    InvalidMetadataUri,
}