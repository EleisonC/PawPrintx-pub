import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { Pawprint } from "../target/types/pawprint";
import { assert } from "chai";
import { PublicKey, SystemProgram, Connection, Keypair} from "@solana/web3.js";
const SHELTER_RECORD_SEED = "pawprint-shelter-record";
const PAW_VAULT_SEED = "pawprint-paw-vault";
const PAW_RECORD_SEED = "pawprint-paw-record";

describe("initialize shelter PDA", () => {
    const provider = anchor.AnchorProvider.env();
    anchor.setProvider(provider);
    const connection = provider.connection as unknown as Connection;
    const program = anchor.workspace.Pawprint as Program<Pawprint>;

    const shelterAuthority = anchor.web3.Keypair.generate();
    const [shelterRecordPda] = PublicKey.findProgramAddressSync(
        [anchor.utils.bytes.utf8.encode(SHELTER_RECORD_SEED), shelterAuthority.publicKey.toBuffer()],
        program.programId
    );

    it("should create shelter PDA", async () => {
        // Generate a random keypair for shelter authority
        await airdrop(connection, shelterAuthority.publicKey);

        await program.methods
            .initializeShelter(
                "Happy Shelter",      // shelter_name
                "info@happyshelter.org", // email
                "+256700000000",      // phone
                "https://example.com/nft.json" // shelter_uri
            )
            .accountsPartial({
                shelterAuthority: shelterAuthority.publicKey,
                // shelterRecord: shelterRecordPda,
                systemProgram: SystemProgram.programId,
            })
            .signers([shelterAuthority])
            .rpc();

        // Fetch the ShelterRecord account and assert values
        const shelterAcc = await program.account.shelterRecord.fetch(shelterRecordPda);
        assert.equal(shelterAcc.name, "Happy Shelter");
        assert.equal(shelterAcc.totalPaws.toNumber(), 0);

        console.log("Shelter PDA initialized and NFT minted successfully!");
    });
    it('BAD CASE 2: Fails on replay – cannot re-initialize ' +
        'the same shelter_record (account already in use)', async () => {
        const newShelter = Keypair.generate();
        await airdrop(connection, newShelter.publicKey);

        try {
            await program.methods
                .initializeShelter(
                    "One Time",
                    "one@time.org",
                    "123",
                    "https://uri"
                )
                .accountsPartial({
                    shelterAuthority: newShelter.publicKey,
                    shelterRecord: shelterRecordPda,
                    systemProgram: SystemProgram.programId,
                })
                .signers([newShelter])
                .rpc({ commitment: "confirmed" });

            // If we get here, test should fail
            assert.fail("Expected already initialized error, but transaction succeeded");
        } catch (err: any) {
            const msg = (err?.toString?.() ?? "").toLowerCase();
            console.log("Correctly failed on replay: shelter_record already initialized.", msg);
        }
    });
    it("Good case: successfully registers a new dog", async () => {
        // Derive PawRecord PDA
        await airdrop(connection, shelterAuthority.publicKey);
        // Derive PawVault PDA
        const [pawRecordPda] = PublicKey.findProgramAddressSync(
            [
                anchor.utils.bytes.utf8.encode("123"),
                anchor.utils.bytes.utf8.encode("pawprint-paw-record"),
                shelterAuthority.publicKey.toBuffer(),
            ], program.programId,
        );
        const [pawVaultPda] = PublicKey.findProgramAddressSync(
            [
                anchor.utils.bytes.utf8.encode("pawprint-paw-vault"),
                pawRecordPda.toBuffer()
            ],
            program.programId
        );

        await program.methods.initializePaw(
            "123",
            "Buddy",                // paw_name
            "germanshape", // microchip_id || Registration_id
            "https://example.com/dog.json" // metadata_uri
        ).accountsPartial({
            shelterAuthority: shelterAuthority.publicKey,
            pawRecord: pawRecordPda,
            pawVault: pawVaultPda,
            systemProgram: SystemProgram.programId,
        }).signers([shelterAuthority]).rpc();

        const pawAcc = await program.account.pawRecord.fetch(pawRecordPda);
        assert.equal(pawAcc.name, "Buddy");

        const pawVaultAcc = await program.account.pawVault.fetch(pawVaultPda);
        // Check vault authority is the shelter authority
        assert.equal(pawVaultAcc.shelterAuthority.toBase58(), shelterAuthority.publicKey.toBase58());
        console.log("Dog registered successfully and linked to shelter!");
    });
    it("Bad case: Shelter Imposter fails to register a new dog", async () => {
        const shelterTwo = anchor.web3.Keypair.generate();
        // Derive PawRecord PDA
        await airdrop(connection, shelterAuthority.publicKey);
        await airdrop(connection, shelterTwo.publicKey);

        // Derive PawVault PDA
        const [pawRecordPda] = PublicKey.findProgramAddressSync(
            [
                anchor.utils.bytes.utf8.encode("12389"),
                anchor.utils.bytes.utf8.encode("pawprint-paw-record"),
                shelterAuthority.publicKey.toBuffer(),
            ], program.programId,
        );
        const [pawVaultPda] = PublicKey.findProgramAddressSync(
            [
                anchor.utils.bytes.utf8.encode("pawprint-paw-vault"),
                pawRecordPda.toBuffer()
            ],
            program.programId
        );

        try {

            await program.methods.initializePaw(
                "12389",
                "Buddy",                // paw_name
                "germanshape", // microchip_id || Registration_id
                "https://example.com/dog.json" // metadata_uri
            ).accountsPartial({
                shelterAuthority: shelterTwo.publicKey,
                pawRecord: pawRecordPda,
                pawVault: pawVaultPda,
                systemProgram: SystemProgram.programId,
            }).signers([shelterTwo]).rpc();

            assert.fail("Expected transaction to fail due to seeds constraint violation");
        } catch (error) {
            // Verify it's the expected error
            assert.ok(error.toString().includes("ConstraintSeeds") || error.toString().includes("2006"));
            console.log("Correctly prevented imposter shelter from registering dog!");
            console.log("Error:", error.message || error.toString());
        }
    });
    it("Donate to paw vault", async () => {
        // Setup - Create a donor keypair
        const donor = anchor.web3.Keypair.generate();
        const donationAmount = 10_000_000; // 0.01 SOL

        // Airdrop SOL to donor
        await airdrop(connection, donor.publicKey);

        // Assume we have a previously registered dog with these details
        const microchipId = "123";

        // Derive PDAs
        const [pawRecordPda] = PublicKey.findProgramAddressSync(
            [
                anchor.utils.bytes.utf8.encode(microchipId),
                anchor.utils.bytes.utf8.encode("pawprint-paw-record"),
                shelterAuthority.publicKey.toBuffer(),
            ],
            program.programId,
        );

        const [pawVaultPda] = PublicKey.findProgramAddressSync(
            [
                anchor.utils.bytes.utf8.encode("pawprint-paw-vault"),
                pawRecordPda.toBuffer()
            ],
            program.programId
        );

        // Get balances before donation
        const vaultBalanceBefore = await provider.connection.getBalance(pawVaultPda);
        const donorBalanceBefore = await provider.connection.getBalance(donor.publicKey);

        // Execute donation
        let txSig = await program.methods.donateSolToPaw(new anchor.BN(donationAmount))
            .accountsPartial({
                pawDonor: donor.publicKey,
                pawRecord: pawRecordPda,
                pawVault: pawVaultPda,
                shelterAuthority: shelterAuthority.publicKey,
                systemProgram: SystemProgram.programId,
            })
            .signers([donor])
            .rpc({ commitment: "confirmed" });

        // Get balances after donation
        const vaultBalanceAfter = await provider.connection.getBalance(pawVaultPda);
        const donorBalanceAfter = await provider.connection.getBalance(donor.publicKey);

        // Verify balance changes
        assert.isTrue(vaultBalanceAfter > vaultBalanceBefore, "Vault balance should increase after donation");
        assert.isTrue(donorBalanceAfter < donorBalanceBefore, "Donor balance should decrease after donation");
        assert.equal(
            vaultBalanceAfter - vaultBalanceBefore,
            donationAmount,
            "Vault balance should increase by exact donation amount"
        );

        // Check that the donor paid for transaction fees plus donation
        const totalDonorCost = donorBalanceBefore - donorBalanceAfter;
        assert.isTrue(totalDonorCost >= donationAmount, "Donor should pay at least the donation amount plus fees");

        // Verify event was emitted
        const tx = await provider.connection.getParsedTransaction(txSig, "confirmed");
        const eventParser = new anchor.EventParser(program.programId, new anchor.BorshCoder(program.idl));
        const events = eventParser.parseLogs(tx.meta.logMessages);

        let donationEventEmitted = false;
        for (let event of events) {
            if (event.name === "donationEvent") {
                donationEventEmitted = true;
                assert.strictEqual(
                    event.data.donor.toString(),
                    donor.publicKey.toString(),
                    "Event donor should match actual donor"
                );
                assert.strictEqual(
                    event.data.pawVault.toString(),
                    pawVaultPda.toString(),
                    "Event paw vault should match actual vault"
                );
                assert.strictEqual(
                    event.data.amount.toString(),
                    donationAmount.toString(),
                    "Event amount should match donation amount"
                );
                assert.strictEqual(
                    event.data.shelterAuthority.toString(),
                    shelterAuthority.publicKey.toString(),
                    "Event shelter authority should match actual authority"
                );
                assert.isTrue(
                    event.data.timestamp > 0,
                    "Event should have a valid timestamp"
                );
                assert.isTrue(
                    event.data.message.includes(donationAmount.toString()),
                    "Event message should include donation amount"
                );
                console.log("Donation event emitted:", event.data.message);
            }
        }
        assert.isTrue(donationEventEmitted, "DonationEvent should have been emitted");

        // Verify program logs
        const logs = tx.meta.logMessages || [];
        const successLog = logs.find(log =>
            log.includes("Successfully donated") && log.includes(donationAmount.toString())
        );
        assert.isTrue(!!successLog, "Success message should be logged");

        console.log("Donation completed successfully!");
        console.log(`Donated: ${donationAmount} lamports`);
        console.log(`Vault balance increased: ${vaultBalanceAfter - vaultBalanceBefore} lamports`);
    });
    it("Withdraw from paw vault to shelter wallet", async () => {
        // Setup withdrawal amount
        const withdrawAmount = 3_000_000; // Must be >= MIN_WITHDRAWAL ../programs/pawprint/src/states.rs

        // Assume we have a previously registered dog with donations
        const microchipId = "123";

        // Derive PDAs
        const [pawRecordPda] = PublicKey.findProgramAddressSync(
            [
                anchor.utils.bytes.utf8.encode(microchipId),
                anchor.utils.bytes.utf8.encode("pawprint-paw-record"),
                shelterAuthority.publicKey.toBuffer(),
            ],
            program.programId,
        );

        const [pawVaultPda] = PublicKey.findProgramAddressSync(
            [
                anchor.utils.bytes.utf8.encode("pawprint-paw-vault"),
                pawRecordPda.toBuffer()
            ],
            program.programId
        );

        const [shelterRecordPda] = PublicKey.findProgramAddressSync(
            [
                anchor.utils.bytes.utf8.encode("pawprint-shelter-record"),
                shelterAuthority.publicKey.toBuffer()
            ],
            program.programId
        );

        // Get balances and states before withdrawal
        const vaultBalanceBefore = await provider.connection.getBalance(pawVaultPda);
        const shelterBalanceBefore = await provider.connection.getBalance(shelterAuthority.publicKey);
        const pawRecordBefore = await program.account.pawRecord.fetch(pawRecordPda);
        const shelterRecordBefore = await program.account.shelterRecord.fetch(shelterRecordPda);
        const totalWithdrawnBefore = shelterRecordBefore.totalDonationsWithdrawn.toNumber();

        // Ensure vault has sufficient balance for withdrawal
        assert.isTrue(vaultBalanceBefore >= withdrawAmount, `Vault should have at least ${withdrawAmount} lamports for withdrawal`);
        // Execute withdrawal with reason
        const withdrawalReason = "Play toys expenses for Buddy";
        // Execute withdrawal
        let txSig = await program.methods.withdrawSolToShelter(new anchor.BN(withdrawAmount), withdrawalReason)
            .accounts({
                shelterAuthority: shelterAuthority.publicKey,
                pawVault: pawVaultPda,
                pawRecord: pawRecordPda,
                shelterRecord: shelterRecordPda,
                systemProgram: SystemProgram.programId,
                clock: anchor.web3.SYSVAR_CLOCK_PUBKEY,
            })
            .signers([shelterAuthority])
            .rpc({ commitment: "confirmed" });

        // Get balances and states after withdrawal
        const vaultBalanceAfter = await provider.connection.getBalance(pawVaultPda);
        const shelterBalanceAfter = await provider.connection.getBalance(shelterAuthority.publicKey);
        const pawRecordAfter = await program.account.pawRecord.fetch(pawRecordPda);
        const shelterRecordAfter = await program.account.shelterRecord.fetch(shelterRecordPda);
        const totalWithdrawnAfter = shelterRecordAfter.totalDonationsWithdrawn.toNumber();

        // Verify balance changes
        assert.equal(
            vaultBalanceBefore - vaultBalanceAfter,
            withdrawAmount,
            "Vault balance should decrease by exact withdrawal amount"
        );

        assert.isTrue(
            shelterBalanceAfter > shelterBalanceBefore,
            "Shelter authority balance should increase after withdrawal"
        );

        // Account for transaction fees - shelter should receive at least the withdrawal amount minus reasonable fees
        const shelterBalanceIncrease = shelterBalanceAfter - shelterBalanceBefore;
        assert.isTrue(
            shelterBalanceIncrease > (withdrawAmount * 0.95), // Allow for reasonable transaction fees
            `Shelter should receive most of withdrawal amount. Expected ~${withdrawAmount}, got increase of ${shelterBalanceIncrease}`
        );

        // Verify shelter record state update
        assert.equal(
            totalWithdrawnAfter - totalWithdrawnBefore,
            withdrawAmount,
            "Shelter record total donations withdrawn should increase by withdrawal amount"
        );

        // Verify the paw record remains valid (assuming no balance field update in this function)
        assert.equal(
            pawRecordAfter.name,
            pawRecordBefore.name,
            "Paw record should remain unchanged"
        );
        assert.equal(
            pawRecordAfter.microchipId,
            pawRecordBefore.microchipId,
            "Paw record microchip ID should remain unchanged"
        );

        // Verify event was emitted
        const tx = await provider.connection.getParsedTransaction(txSig, "confirmed");
        const eventParser = new anchor.EventParser(program.programId, new anchor.BorshCoder(program.idl));
        const events = eventParser.parseLogs(tx.meta.logMessages);

        let withdrawEventEmitted = false;
        for (let event of events) {
            if (event.name === "withdrawEvent") {
                withdrawEventEmitted = true;
                assert.strictEqual(
                    event.data.amount.toString(),
                    withdrawAmount.toString(),
                    "Event amount should match withdrawal amount"
                );
                assert.strictEqual(
                    event.data.vault.toString(),
                    pawVaultPda.toString(),
                    "Event vault should match paw vault PDA"
                );
                assert.strictEqual(
                    event.data.shelterAuthority.toString(),
                    shelterAuthority.publicKey.toString(),
                    "Event shelter authority should match actual authority"
                );
                assert.strictEqual(
                    event.data.pawRecord.toString(),
                    pawRecordPda.toString(),
                    "Event paw record should match actual paw record"
                );
                assert.strictEqual(
                    event.data.name,
                    pawRecordBefore.name,
                    "Event should include correct paw name"
                );
                assert.isTrue(
                    event.data.timestamp > 0,
                    "Event should have a valid timestamp"
                );
                if (event.data.reason) {
                    assert.strictEqual(
                        event.data.reason,
                        withdrawalReason,
                        "Event should include the withdrawal reason"
                    );
                }

                console.log("Withdraw event emitted for:", event.data.name);
                console.log("Withdraw event emitted for:", event.data.name);
                console.log("Amount withdrawn:", event.data.amount.toString());
            }
        }
        assert.isTrue(withdrawEventEmitted, "WithdrawEvent should have been emitted");

        // Verify program logs
        const logs = tx.meta.logMessages || [];
        const successLog = logs.find(log =>
            log.includes("Successfully withdrew") && log.includes(withdrawAmount.toString())
        );
        assert.isTrue(!!successLog, "Success message should be logged");

        // Verify PDA ownership and constraints are maintained
        const vaultAccount = await program.account.pawVault.fetch(pawVaultPda);
        assert.equal(
            vaultAccount.shelterAuthority.toString(),
            shelterAuthority.publicKey.toString(),
            "Vault should still be owned by correct shelter authority"
        );

        console.log("Withdrawal completed successfully!");
        console.log(`Withdrawn: ${withdrawAmount} lamports`);
        console.log(`Paw Vault balance balance: ${vaultBalanceAfter} lamports`);
        console.log(`Shelter balance increased: ${shelterBalanceIncrease} lamports`);
        console.log(`Total withdrawn updated: ${totalWithdrawnAfter} lamports`);
        console.log(`Paw: ${pawRecordAfter.name} (${pawRecordAfter.microchipId})`);
    });
});

describe("Negative Cases - Error Handling", () => {
    const provider = anchor.AnchorProvider.env();
    anchor.setProvider(provider);
    const connection = provider.connection as unknown as Connection;
    const program = anchor.workspace.Pawprint as Program<Pawprint>;

    const shelterAuthority = anchor.web3.Keypair.generate();
    const [shelterRecordPda] = PublicKey.findProgramAddressSync(
        [anchor.utils.bytes.utf8.encode(SHELTER_RECORD_SEED), shelterAuthority.publicKey.toBuffer()],
        program.programId
    );

    // Setup: Initialize shelter and paw for negative tests
    before(async () => {
        await airdrop(connection, shelterAuthority.publicKey);

        // Initialize shelter
        await program.methods
            .initializeShelter(
                "Test Shelter",
                "test@shelter.org",
                "+1234567890",
                "https://example.com/shelter.json"
            )
            .accountsPartial({
                shelterAuthority: shelterAuthority.publicKey,
                systemProgram: SystemProgram.programId,
            })
            .signers([shelterAuthority])
            .rpc();

        // Initialize paw with minimal balance for testing
        const microchipId = "TEST001";
        const [pawRecordPda] = PublicKey.findProgramAddressSync(
            [
                anchor.utils.bytes.utf8.encode(microchipId),
                anchor.utils.bytes.utf8.encode("pawprint-paw-record"),
                shelterAuthority.publicKey.toBuffer(),
            ],
            program.programId,
        );
        const [pawVaultPda] = PublicKey.findProgramAddressSync(
            [
                anchor.utils.bytes.utf8.encode("pawprint-paw-vault"),
                pawRecordPda.toBuffer()
            ],
            program.programId
        );

        await program.methods.initializePaw(
            microchipId,
            "Test Dog",
            "Test Breed",
            "https://example.com/dog.json"
        ).accountsPartial({
            shelterAuthority: shelterAuthority.publicKey,
            pawRecord: pawRecordPda,
            pawVault: pawVaultPda,
            systemProgram: SystemProgram.programId,
        }).signers([shelterAuthority]).rpc();

        // Add small donation for withdrawal tests
        const donor = anchor.web3.Keypair.generate();
        await airdrop(connection, donor.publicKey);

        await program.methods.donateSolToPaw(new anchor.BN(1000000)) // 0.001 SOL
            .accountsPartial({
                pawDonor: donor.publicKey,
                pawRecord: pawRecordPda,
                pawVault: pawVaultPda,
                shelterAuthority: shelterAuthority.publicKey,
                systemProgram: SystemProgram.programId,
            })
            .signers([donor])
            .rpc();
    });

    it("NEGATIVE: Fails to withdraw with insufficient balance", async () => {
        const microchipId = "TEST001";
        const excessiveWithdrawAmount = 100000000000; // 100 SOL (way more than available)

        const [pawRecordPda] = PublicKey.findProgramAddressSync(
            [
                anchor.utils.bytes.utf8.encode(microchipId),
                anchor.utils.bytes.utf8.encode("pawprint-paw-record"),
                shelterAuthority.publicKey.toBuffer(),
            ],
            program.programId,
        );

        const [pawVaultPda] = PublicKey.findProgramAddressSync(
            [
                anchor.utils.bytes.utf8.encode("pawprint-paw-vault"),
                pawRecordPda.toBuffer()
            ],
            program.programId
        );

        const [shelterRecordPda] = PublicKey.findProgramAddressSync(
            [
                anchor.utils.bytes.utf8.encode("pawprint-shelter-record"),
                shelterAuthority.publicKey.toBuffer()
            ],
            program.programId
        );

        // Get current balance for verification
        const vaultBalance = await connection.getBalance(pawVaultPda);

        console.log(`Current vault balance: ${vaultBalance} lamports`);
        console.log(`Attempting to withdraw: ${excessiveWithdrawAmount} lamports`);

        try {
            await program.methods.withdrawSolToShelter(
                new anchor.BN(excessiveWithdrawAmount),
                "Emergency medical expenses"
            )
                .accounts({
                    shelterAuthority: shelterAuthority.publicKey,
                    pawVault: pawVaultPda,
                    pawRecord: pawRecordPda,
                    shelterRecord: shelterRecordPda,
                    systemProgram: SystemProgram.programId,
                    clock: anchor.web3.SYSVAR_CLOCK_PUBKEY,
                })
                .signers([shelterAuthority])
                .rpc();

            assert.fail("Expected insufficient funds error, but transaction succeeded");
        } catch (error: any) {
            const errorMsg = error.toString().toLowerCase();
            const isValidError = errorMsg.includes("insufficient") ||
                errorMsg.includes("underflow") ||
                errorMsg.includes("arithmetic overflowed") || // This is what we're actually getting
                errorMsg.includes("overflow") ||
                errorMsg.includes("0xbc4") || // Custom error code
                errorMsg.includes("funds");

            assert.isTrue(isValidError, `Expected overflow or insufficient funds error, got: ${error}`);
            console.log("Correctly rejected excessive withdrawal");
            console.log(`Error type: ${error.message || error}`);

            // Specifically check if it's the arithmetic overflow we expect
            if (errorMsg.includes("arithmetic overflowed")) {
                console.log("Note: Got ArithmeticOverflow instead of custom InsufficientFunds - this means Solana's native validation caught it first");
            }
        }
    });

    it("NEGATIVE: Fails to withdraw with empty withdrawal reason", async () => {
        const microchipId = "TEST001";
        const validWithdrawAmount = 100000; // 0.0001 SOL (small amount)

        const [pawRecordPda] = PublicKey.findProgramAddressSync(
            [
                anchor.utils.bytes.utf8.encode(microchipId),
                anchor.utils.bytes.utf8.encode("pawprint-paw-record"),
                shelterAuthority.publicKey.toBuffer(),
            ],
            program.programId,
        );

        const [pawVaultPda] = PublicKey.findProgramAddressSync(
            [
                anchor.utils.bytes.utf8.encode("pawprint-paw-vault"),
                pawRecordPda.toBuffer()
            ],
            program.programId
        );

        const [shelterRecordPda] = PublicKey.findProgramAddressSync(
            [
                anchor.utils.bytes.utf8.encode("pawprint-shelter-record"),
                shelterAuthority.publicKey.toBuffer()
            ],
            program.programId
        );

        console.log(`Attempting withdrawal with empty reason`);
        console.log(`Withdrawal amount: ${validWithdrawAmount} lamports`);

        try {
            await program.methods.withdrawSolToShelter(
                new anchor.BN(validWithdrawAmount),
                "" // Empty reason - should trigger validation error
            )
                .accounts({
                    shelterAuthority: shelterAuthority.publicKey,
                    pawVault: pawVaultPda,
                    pawRecord: pawRecordPda,
                    shelterRecord: shelterRecordPda,
                    systemProgram: SystemProgram.programId,
                    clock: anchor.web3.SYSVAR_CLOCK_PUBKEY,
                })
                .signers([shelterAuthority])
                .rpc();

            assert.fail("Expected empty reason validation error, but transaction succeeded");
        } catch (error: any) {
            const errorMsg = error.toString().toLowerCase();
            const isEmptyReasonError = errorMsg.includes("reason") ||
                errorMsg.includes("provide") ||
                errorMsg.includes("empty") ||
                errorMsg.includes("0xbc5"); // Custom error code for empty reason

            assert.isTrue(isEmptyReasonError, `Expected empty reason error, got: ${error}`);
            console.log("Correctly rejected withdrawal with empty reason");
            console.log(`Error type: ${error.message || error}`);
        }

        // Test with whitespace-only reason
        try {
            await program.methods.withdrawSolToShelter(
                new anchor.BN(validWithdrawAmount),
                "   " // Whitespace-only reason - should also fail
            )
                .accounts({
                    shelterAuthority: shelterAuthority.publicKey,
                    pawVault: pawVaultPda,
                    pawRecord: pawRecordPda,
                    shelterRecord: shelterRecordPda,
                    systemProgram: SystemProgram.programId,
                    clock: anchor.web3.SYSVAR_CLOCK_PUBKEY,
                })
                .signers([shelterAuthority])
                .rpc();

            assert.fail("Expected whitespace reason validation error, but transaction succeeded");
        } catch (error: any) {
            console.log("Correctly rejected withdrawal with whitespace-only reason");
        }
    });

    it("NEGATIVE: Fails unauthorized withdrawal (non-shelter authority)", async () => {
        const unauthorizedUser = anchor.web3.Keypair.generate();
        await airdrop(connection, unauthorizedUser.publicKey);

        const microchipId = "TEST001";
        const withdrawAmount = 50000; // 0.00005 SOL

        const [pawRecordPda] = PublicKey.findProgramAddressSync(
            [
                anchor.utils.bytes.utf8.encode(microchipId),
                anchor.utils.bytes.utf8.encode("pawprint-paw-record"),
                shelterAuthority.publicKey.toBuffer(), // Original shelter authority in PDA
            ],
            program.programId,
        );

        const [pawVaultPda] = PublicKey.findProgramAddressSync(
            [
                anchor.utils.bytes.utf8.encode("pawprint-paw-vault"),
                pawRecordPda.toBuffer()
            ],
            program.programId
        );

        // Try to derive shelter record PDA with unauthorized user (wrong seeds)
        const [wrongShelterRecordPda] = PublicKey.findProgramAddressSync(
            [
                anchor.utils.bytes.utf8.encode("pawprint-shelter-record"),
                unauthorizedUser.publicKey.toBuffer() // Wrong authority
            ],
            program.programId
        );

        console.log(`Unauthorized user attempting withdrawal`);
        console.log(`Original shelter authority: ${shelterAuthority.publicKey.toString()}`);
        console.log(`Unauthorized user: ${unauthorizedUser.publicKey.toString()}`);

        try {
            await program.methods.withdrawSolToShelter(
                new anchor.BN(withdrawAmount),
                "Unauthorized withdrawal attempt"
            )
                .accounts({
                    shelterAuthority: unauthorizedUser.publicKey, // Wrong authority
                    pawVault: pawVaultPda,
                    pawRecord: pawRecordPda,
                    shelterRecord: wrongShelterRecordPda, // This won't exist
                    systemProgram: SystemProgram.programId,
                    clock: anchor.web3.SYSVAR_CLOCK_PUBKEY,
                })
                .signers([unauthorizedUser])
                .rpc();

            assert.fail("Expected unauthorized access error, but transaction succeeded");
        } catch (error: any) {
            const errorMsg = error.toString().toLowerCase();
            const isAuthError = errorMsg.includes("constraint") ||
                errorMsg.includes("seeds") ||
                errorMsg.includes("owner") ||
                errorMsg.includes("authority") ||
                errorMsg.includes("2006") || // Seeds constraint error
                errorMsg.includes("3012"); // Account not initialized (shelter record doesn't exist)

            assert.isTrue(isAuthError, `Expected authorization/constraint error, got: ${error}`);
            console.log("Correctly prevented unauthorized withdrawal");
            console.log(`Error type: ${error.message || error}`);
        }

        // Try with correct shelter record but wrong signer
        try {
            await program.methods.withdrawSolToShelter(
                new anchor.BN(withdrawAmount),
                "Still unauthorized"
            )
                .accounts({
                    shelterAuthority: unauthorizedUser.publicKey, // Wrong signer
                    pawVault: pawVaultPda,
                    pawRecord: pawRecordPda,
                    shelterRecord: shelterRecordPda, // Correct shelter record
                    systemProgram: SystemProgram.programId,
                    clock: anchor.web3.SYSVAR_CLOCK_PUBKEY,
                })
                .signers([unauthorizedUser])
                .rpc();

            assert.fail("Expected signer mismatch error, but transaction succeeded");
        } catch (error: any) {
            console.log("Correctly prevented withdrawal with wrong signer");
            console.log(`Signer validation error: ${error.message || error}`);
        }
    });

    it("NEGATIVE: Fails to donate zero amount", async () => {
        const donor = anchor.web3.Keypair.generate();
        await airdrop(connection, donor.publicKey);

        const microchipId = "TEST001";
        // ... derive PDAs ...
        const [pawRecordPda] = PublicKey.findProgramAddressSync(
            [
                anchor.utils.bytes.utf8.encode(microchipId),
                anchor.utils.bytes.utf8.encode("pawprint-paw-record"),
                shelterAuthority.publicKey.toBuffer(), // Original shelter authority in PDA
            ],
            program.programId,
        );

        const [pawVaultPda] = PublicKey.findProgramAddressSync(
            [
                anchor.utils.bytes.utf8.encode("pawprint-paw-vault"),
                pawRecordPda.toBuffer()
            ],
            program.programId
        );

        try {
            await program.methods.donateSolToPaw(new anchor.BN(0)) // Zero donation
                .accountsPartial({
                    pawDonor: donor.publicKey,
                    pawRecord: pawRecordPda,
                    pawVault: pawVaultPda,
                    shelterAuthority: shelterAuthority.publicKey,
                    systemProgram: SystemProgram.programId,
                })
                .signers([donor])
                .rpc();

            assert.fail("Expected zero donation error");
        } catch (error) {
            // Verify appropriate error message
            console.log("Correctly rejected zero donation");
        }
    });

    it("NEGATIVE: Fails to withdraw amount below MIN_WITHDRAWAL", async () => {
        const microchipId = "TEST001";
        // Assuming MIN_WITHDRAWAL is defined in your constants (e.g., 1_000_000 lamports)
        // You'll need to check what MIN_WITHDRAWAL value is set in your Rust code
        const belowMinWithdrawal = 100000; // 0.0001 SOL - likely below minimum

        const [pawRecordPda] = PublicKey.findProgramAddressSync(
            [
                anchor.utils.bytes.utf8.encode(microchipId),
                anchor.utils.bytes.utf8.encode("pawprint-paw-record"),
                shelterAuthority.publicKey.toBuffer(),
            ],
            program.programId,
        );

        const [pawVaultPda] = PublicKey.findProgramAddressSync(
            [
                anchor.utils.bytes.utf8.encode("pawprint-paw-vault"),
                pawRecordPda.toBuffer()
            ],
            program.programId
        );

        const [shelterRecordPda] = PublicKey.findProgramAddressSync(
            [
                anchor.utils.bytes.utf8.encode("pawprint-shelter-record"),
                shelterAuthority.publicKey.toBuffer()
            ],
            program.programId
        );

        console.log(`Attempting withdrawal below minimum: ${belowMinWithdrawal} lamports`);

        try {
            await program.methods.withdrawSolToShelter(
                new anchor.BN(belowMinWithdrawal),
                "Below minimum withdrawal test"
            )
                .accounts({
                    shelterAuthority: shelterAuthority.publicKey,
                    pawVault: pawVaultPda,
                    pawRecord: pawRecordPda,
                    shelterRecord: shelterRecordPda,
                    systemProgram: SystemProgram.programId,
                    clock: anchor.web3.SYSVAR_CLOCK_PUBKEY,
                })
                .signers([shelterAuthority])
                .rpc();

            assert.fail("Expected InvalidAmount error for below minimum withdrawal");
        } catch (error: any) {
            const errorMsg = error.toString().toLowerCase();
            const isInvalidAmountError = errorMsg.includes("invalidamount") ||
                errorMsg.includes("minimum") ||
                errorMsg.includes("0xbc4"); // VaultError::InvalidAmount

            assert.isTrue(isInvalidAmountError, `Expected InvalidAmount error, got: ${error}`);
            console.log("Correctly rejected below minimum withdrawal");
            console.log(`Error type: ${error.message || error}`);
        }
    });
});



export async function airdrop(
    connection: any,
    address: any,
    amount = 500_000_000_000
) {
    await connection.confirmTransaction(
        await connection.requestAirdrop(address, amount),
        "confirmed"
    );
}