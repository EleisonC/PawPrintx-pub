# Project Description

**Deployed Frontend URL:** [PAWPRiNT - Donate A Sol To A Paw In Need](https://pawprint-steel.vercel.app/)

**Solana Program ID:** 6F6AFhptoFZ9qcMVcRLzEe1M6eb5H3ae8ezUZeXtcjhh

## Project Overview

### Description
#### 🐾 PAWPRiNT - Donate A Sol To A Paw In Need (Crowdfunding)
A decentralized platform for animal shelters to register and create donation vaults for animals(paws) in their care, built on Solana blockchain

### Key Features
- Feature 1 - **Shelter Registration**: Animal shelters can register their organization on-chain
- Feature 2 - **Paw Vaults**: Create individual donation vaults for each paw with microchip ID
- Feature 3 - **SOL Donations**: Accept donations directly to paw-specific vaults, Withdrawals require reasons and are permanently recorded, Ensures funds reach intended animals
- Feature 4 - **Shelter Management**: Each shelter operates independently through PDAs, Animals are uniquely identified by microchip IDs, Withdraw funds with transparent reasons for expenditure
  
### How to Use the dApp
1. **Connect Wallet** - Connect your Solana wallet (Devnet)
2. **Register Shelter** - Register your animal shelter on-chain
3. **Create Paw Vaults** - Set up donation vaults for individual animals
4. **Accept Donations** - Receive SOL donations for paw care
5. **Shelter Funds Management** - Withdraw with documented reasons
6. **Donate Sol To Paw** - Adjust your donation amount using the increment (▲) and decrement (▼) buttons, then click Donate

## Program Architecture
The 🐾 PAWPRiNT dApp uses an architecture with three(3) main account types and four(4) core instructions. The program leverages PDAs to create unique counter accounts for each a shelter(shelterRecord), animals under shelter care known as paws, have PawRecord and PawVault both are PDAs ensuring data isolation and preventing conflicts between different shelters, paws in shelter care(microshipID required) and funds management.

### PDA Usage
[TODO: Explain how you implemented Program Derived Addresses (PDAs) in your project. What seeds do you use and why?]

**PDAs Used:**
- PDA 1 **ShelterRecord** - Creates a unique account for each shelter using the shelter authority's public key. This ensures each shelter has its own isolated record with contact info, donation stats, and verification status.
- PDA 2 **PawRecord** - Creates a unique record for each animal using their microchip ID, the constant "pawprint-paw-record", and the shelter authority. This guarantees no duplicate animals and ties each paw to a specific shelter.
- PDA 3 **PawVault** - Creates a unique funding vault for each animal using the constant "pawprint-paw-vault" and the paw record address. This ensures each animal has its own donation wallet that only their shelter can withdraw from.

**Why These Seeds**
- **Microchip ID** - Ensures global uniqueness of animals (no two animals can have the same microchip under a shelter)
- **Shelter Authority** - Isolates data between different shelters and establishes ownership
- **Constant Strings** - Provide consistent namespacing and prevent account collisions with other programs

### Program Instructions
**Instructions Implemented:**
- Instruction 1 **initialize_shelter:** Sets up a new shelter account with contact information (name, email, phone, URI). Creates the foundation for a shelter to start managing animals and receiving donations
- Instruction 2 **initialize_paw:** Registers a new animal under shelter care using their microchip ID, name, breed, and metadata URI. Creates both the PawRecord and PawVault accounts simultaneously.
- Instruction 3 **donate_sol_to_paw**: Allows anyone to donate SOL directly to a specific animal's vault. Tracks the donation amount, donor, and timestamp for transparency.
- Instruction 4 **withdraw_sol_to_shelter**: Enables shelter authorities to withdraw funds from an animal's vault for care purposes. Requires a reason for the withdrawal and updates all tracking records

### Account Structure
[TODO: Describe your main account structures and their purposes]

```rust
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
```
```rust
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
```
**Paws**
```rust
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
```
```rust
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
    pub bump: u8
}
```
```rust
#[account]
#[derive(InitSpace)]
pub struct PawVault {
    pub shelter_authority: Pubkey,        // 32 bytes: Shelter owning the vault
    pub dog_record: Pubkey,     // 32 bytes: Links to DogRecord
    pub bump: u8
}
```

## Testing

### Test Coverage
🐾 PAWPRiNT program has comprehensive test coverage with 11 test cases covering both successful operations and error scenarios.

**Happy Path Tests:**
- Test 1 **Shelter Initialization** - Verifies successful creation of shelter PDA with proper metadata (name, email, phone, URI) and initial state values (0 total paws, proper authority assignment)
- Test 2 **Animal Registration** - Tests successful paw registration with microchip ID, creation of both PawRecord and PawVault PDAs, and proper linkage between shelter and animal accounts
- Test 3 **Donation Processing** - Validates SOL donations to animal vaults, balance updates in both vault and PawRecord, event emission with correct data, and transaction log verification
- Test 4 **Fund Withdrawal** - Tests authorized withdrawal from paw vault to shelter authority, balance updates, shelter record statistics updates, event emission, and withdrawal reason logging.

**Unhappy Path Tests:**
- Test 1: **Replay Attack Prevention** - Ensures shelters cannot be re-initialized with the same PDA, preventing account collision and duplicate shelter creation
- Test 2: **Authority Validation** - Verifies that only the correct shelter authority can register animals under their care, preventing imposter shelters from claiming animals through PDA seed constraint violations
- Test 3: **Zero Donation Rejection** - Tests that donations of zero SOL are properly rejected, preventing spam transactions and maintaining donation integrity
- Test 4: **Insufficient Balance Protection** - Tests withdrawal rejection when requested amount exceeds available vault balance, catching arithmetic overflow before fund transfer attempts
- Test 5: **Input Validation - Ensures withdrawal** transactions fail with empty or whitespace-only withdrawal reasons, maintaining audit trail requirements
- Test 6: **Unauthorized Access Prevention** - Validates that only authorized shelter authorities can withdraw funds from their animals' vaults, testing both wrong signer and wrong PDA scenarios
- Test 7: **Minimum Withdrawal Enforcement** (Already implemented)- Tests rejection of withdrawal amounts below MIN_WITHDRAWAL threshold, confirms proper error messaging for below-minimum requests

### Running Tests solana anchor program

```bash
# navigate to program folder anchor_project/pawprint
# Commands to run your tests
anchor test
```

### Testing Solana Dapp (frontend)

```bash
# configure your wallet(phantom to devnet)
# navigate to program folder frontend/pawprint4
# run yarn install deps
yarn

# run yarn dev
run yarn dev

# HAPPY EXPLORATION
```

### Additional Notes for Evaluators

[TODO: Add any specific notes or context that would help evaluators understand your project better]

    - Deployed on DEVNET
    - Future Vision: Beyond donations, PAWPRiNT aims to become a platform for creating digital pet profiles that act as “pet passports.” These passports can store and share essential information, enabling access to pet-friendly playgrounds, airports, and serving as a pocket reference for owners to manage their paw’s identity and records.
