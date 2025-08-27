import { useMemo, useState } from "react";
import {
  ConnectionProvider,
  WalletProvider,
} from "@solana/wallet-adapter-react";
import { WalletAdapterNetwork } from "@solana/wallet-adapter-base";
import {
  WalletModalProvider,
  WalletMultiButton,
} from "@solana/wallet-adapter-react-ui";
import { clusterApiUrl } from "@solana/web3.js";
import "./App.css";

// Default styles that can be overridden by your app
import "@solana/wallet-adapter-react-ui/styles.css";
import RegisterShelter from "./components/registerNewShelter";
import { Buffer } from 'buffer'
import PawPrintDonate from "./components/pawPrintDonor";

if (typeof window !== "undefined") {
  window.Buffer = Buffer;
}

// // Placeholder component for PawPrint Donate
// const PawPrintDonate = () => {
//   return (
//     <div className="max-w-6xl mx-auto p-6 bg-gray-50">
//       <div className="text-center mb-8">
//         <h2 className="text-3xl font-bold text-black mb-4">PawPrint Donate</h2>
//         <p className="text-gray-600 mb-6">Browse and donate to animals in need</p>
//       </div>
      
//       <div className="bg-white border border-gray-300 rounded-lg p-8 text-center">
//         <h3 className="text-xl font-semibold text-gray-700 mb-4">Coming Soon</h3>
//         <p className="text-gray-600">
//           This section will display all available animals for donation across different shelters.
//         </p>
//       </div>
//     </div>
//   );
// };

function App() {
  // The network can be set to 'devnet', 'testnet', or 'mainnet-beta'.
  const network = WalletAdapterNetwork.Devnet;
  // You can also provide a custom RPC endpoint.
  const endpoint = useMemo(() => clusterApiUrl(network), [network]);

  const wallets = useMemo(
    () => [
      // if desired, manually define specific/custom wallets here (normally not required)
      // otherwise, the wallet-adapter will auto detect the wallets a user's browser has available
    ],
    [network],
  );

  // Tab state management
  const [activeTab, setActiveTab] = useState('donate'); // 'donate' or 'shelter'

  return (
    <ConnectionProvider endpoint={endpoint}>
      <WalletProvider wallets={wallets} autoConnect>
        <WalletModalProvider>
          {/* Header with wallet button */}
          <div className="bg-white shadow-sm">
            <div className="max-w-6xl mx-auto px-6 py-4">
              <div className="flex justify-between items-center flex-col w-full space-y-4">
                <h1 className="font text-black font-mono">PAWPRiNT 🐾</h1>
                <WalletMultiButton />
              </div>
            </div>
          </div>

          {/* Tab Navigation */}
          <div className="bg-white  ">
            <div className="max-w-6xl mx-auto px-6">
              <div className="flex space-x-8">
                <button
                  onClick={() => setActiveTab('donate')}
                  style={activeTab === 'donate' ? {backgroundColor: '#ffffff', borderBlockColor: "black"} : {backgroundColor: '#ffffff'}}
                  className={`py-4 px-1 border-black-1 bg-white font-medium text-sm transition-colors duration-200 flex-1 ${
                    activeTab === 'donate'
                      ? 'border-blue-500 text-blue-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                🐾  PAWPRiNT Donate
                </button>
                <button
                  onClick={() => setActiveTab('shelter')}
                  style={activeTab === 'shelter' ? {backgroundColor: '#ffffff', borderBlockColor: "black"} : {backgroundColor: '#ffffff'}}
                  className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors duration-200 flex-1 ${
                    activeTab === 'shelter'
                      ? 'border-blue-500 text-blue-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  PAWPRiNT Shelter 🐾
                </button>
              </div>
            </div>
          </div>

          {/* Tab Content */}
          <div className="min-h-screen bg-gray-50">
            {activeTab === 'donate' && <PawPrintDonate />}
            {activeTab === 'shelter' && <RegisterShelter />}
          </div>
        </WalletModalProvider>
      </WalletProvider>
    </ConnectionProvider>
  );
}

export default App;