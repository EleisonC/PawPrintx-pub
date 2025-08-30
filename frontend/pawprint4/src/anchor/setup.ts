import { Program, utils } from "@coral-xyz/anchor";
import * as anchor from "@coral-xyz/anchor";
import { Connection, PublicKey } from "@solana/web3.js";
import idlJson from "../pawprint.json";
import type { Pawprint } from "../pawprint";

// const connection = new Connection("http://127.0.0.1:8899", "finalized");
const SHELTER_RECORD_SEED = "pawprint-shelter-record";
// const idl_string = JSON.stringify(idlJson)
// const idl_object = JSON.parse(idl_string)
// const programID = new PublicKey(idlJson.address);
// const commitment: Commitment = "finalized";

// const opts = {
//   preflightCommitment: commitment,
// };

// export const getProvider = (wallet: any) => {
//     if (!wallet) return null;
//     const connection = new Connection("http://127.0.0.1:8899", "finalized");
//     return new AnchorProvider(connection, wallet, opts.preflightCommitment);
// };

// // Use the JSON IDL directly - Anchor will handle the typing
// export const program = new Program<Pawprint>(idl_object as unknown, programID, {
//   connection,
// });

export const createShelterRecordPDAPubKey = (shelterAuth: PublicKey, anchProvider: anchor.Provider) => {
    const program = new Program<Pawprint>(idlJson, anchProvider)
    try {
        const [shelterRecordPda] = PublicKey.findProgramAddressSync(
            [utils.bytes.utf8.encode(SHELTER_RECORD_SEED), shelterAuth.toBuffer()],
            program.programId
        );
        
        return { success: true, pda: shelterRecordPda };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

// export const createPawRecordPDA = (pawId: string, shelterAuth: PublicKey) => {
//     try {
//         const [pawRecordPda] = PublicKey.findProgramAddressSync(
//             [
//                 utils.bytes.utf8.encode(pawId),
//                 utils.bytes.utf8.encode("pawprint-paw-record"),
//                 shelterAuth.toBuffer(),
//             ],
//             program.programId
//         );
        
//         return { success: true, pda: pawRecordPda };
//     } catch (error: any) {
//         return { success: false, error: error.message };
//     }
// };

// export const createPawVaultPDA = (pawRecordPda: PublicKey) => {
//     try {
//         const [pawVaultPda] = PublicKey.findProgramAddressSync(
//             [
//                 utils.bytes.utf8.encode("pawprint-paw-vault"),
//                 pawRecordPda.toBuffer()
//             ],
//             program.programId
//         );
        
//         return { success: true, pda: pawVaultPda };
//     } catch (error: any) {
//         return { success: false, error: error.message };
//     }
// };
