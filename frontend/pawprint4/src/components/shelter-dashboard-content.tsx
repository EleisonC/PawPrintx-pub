"use client"

import { Input } from "@/components/ui/input"

import { Label } from "@/components/ui/label"

import { Button } from "@/components/ui/button"
;<div className="bg-white/80 backdrop-blur-sm border border-slate-200/60 rounded-2xl p-8 mb-8 shadow-lg shadow-slate-900/5">
  <div className="text-center mb-8">
    <div className="relative mb-8">
      <div className="absolute inset-0 flex items-center justify-center opacity-5">
        <svg width="160" height="160" viewBox="0 0 24 24" fill="currentColor" className="text-cyan-600">
          <path d="M12 2C13.1 2 14 2.9 14 4C14 5.1 13.1 6 12 6C10.9 6 10 5.1 10 4C10 2.9 10.9 2 12 2ZM21 9V7L15 7C14.4 7 14 7.4 14 8S14.4 9 15 9H21ZM9 7C9.6 7 10 7.4 10 8S9.6 9 9 9H3V7H9ZM11 10C11 10.6 11.4 11 12 11S13 10.6 13 11V22H11V10Z" />
        </svg>
      </div>
      <h1 className="text-6xl font-bold text-slate-900 tracking-tight mb-4 relative text-crisp font-sans">
        🐾 PAWPRiNT
      </h1>
      <p className="text-2xl text-slate-600 max-w-2xl mx-auto leading-relaxed font-medium">
        Shelter Dashboard - Manage your shelter and create donation vaults
      </p>
    </div>

    <div className="flex flex-wrap justify-center gap-4 mb-8">
      {!hasActiveShelter && (
        <Button
          onClick={() => {
            setShowRegisterForm(!showRegisterForm)
            setShowPawForm(false)
          }}
          className="px-8 h-14 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-700 hover:to-blue-700 text-white font-bold rounded-2xl shadow-premium-lg hover:shadow-premium-xl transition-all duration-300 text-lg"
        >
          {!showRegisterForm ? "Register Shelter Account" : "Hide Registration Form"}
        </Button>
      )}

      {hasActiveShelter && (
        <>
          <Button
            onClick={() => {
              setShowPawForm(!showPawForm)
              setShowRegisterForm(false)
            }}
            className="px-8 h-14 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-700 hover:to-blue-700 text-white font-bold rounded-2xl shadow-premium-lg hover:shadow-premium-xl transition-all duration-300 text-lg"
          >
            {!showPawForm ? "Create A Paw Vault" : "Hide Paw Form"}
          </Button>

          {shelterPaws.length > 0 && (
            <Button
              variant="outline"
              onClick={refreshData}
              className="px-8 h-14 border-slate-300/60 text-slate-700 hover:bg-slate-50/80 font-semibold rounded-2xl bg-white/80 backdrop-blur-sm shadow-premium hover:shadow-premium-lg transition-all duration-300 text-lg border"
            >
              Refresh Data
            </Button>
          )}
        </>
      )}
    </div>
  </div>

  <ShowMyShelter />

  {/* Content Area */}
  <div className="space-y-6">
    {showRegisterForm && (
      <div className="bg-white/80 backdrop-blur-sm border border-slate-200/60 rounded-2xl p-8 w-full shadow-lg shadow-slate-900/5 mb-8">
        <div className="space-y-6">
          <Label htmlFor="shelterName">Shelter Name</Label>
          <Input
            id="shelterName"
            type="text"
            placeholder="Enter shelter name"
            value={shelterName}
            onChange={(e) => setShelterName(e.target.value)}
            className="border-slate-300 focus:border-cyan-500 focus:ring-cyan-500"
            error={errors.shelterName}
          />

          <Label htmlFor="shelterEmail">Contact Email</Label>
          <Input
            id="shelterEmail"
            type="email"
            placeholder="Enter email address"
            value={shelterEmail}
            onChange={(e) => setShelterEmail(e.target.value)}
            className="border-slate-300 focus:border-cyan-500 focus:ring-cyan-500"
            error={errors.shelterEmail}
          />

          <Label htmlFor="phone">Phone Number</Label>
          <Input
            id="phone"
            type="tel"
            placeholder="Enter phone number"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="border-slate-300 focus:border-cyan-500 focus:ring-cyan-500"
            error={errors.phone}
          />

          <Label htmlFor="shelterUri">Shelter URI</Label>
          <Input
            id="shelterUri"
            type="text"
            placeholder="Enter shelter URI"
            value={shelterUri}
            onChange={(e) => setShelterUri(e.target.value)}
            className="border-slate-300 focus:border-cyan-500 focus:ring-cyan-500"
            error={errors.shelterUri}
          />

          <Button
            onClick={handleSubmit}
            disabled={isSubmitting}
            className="w-full px-6 h-12 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-700 hover:to-blue-700 text-white font-bold rounded-2xl shadow-premium-lg hover:shadow-premium-xl transition-all duration-300"
          >
            {isSubmitting ? "Registering..." : "Register Shelter"}
          </Button>
        </div>
      </div>
    )}
    {showPawForm && (
      <div className="bg-white/80 backdrop-blur-sm border border-slate-200/60 rounded-2xl p-8 w-full shadow-lg shadow-slate-900/5 mb-8">
        <div className="space-y-6">
          <Label htmlFor="microchipId">Microchip ID</Label>
          <Input
            id="microchipId"
            type="text"
            placeholder="Enter microchip ID"
            value={microchipId}
            onChange={(e) => setMicrochipId(e.target.value)}
            className="border-slate-300 focus:border-cyan-500 focus:ring-cyan-500"
            error={errors.microchipId}
          />

          <Label htmlFor="pawName">Paw Name</Label>
          <Input
            id="pawName"
            type="text"
            placeholder="Enter paw name"
            value={pawName}
            onChange={(e) => setPawName(e.target.value)}
            className="border-slate-300 focus:border-cyan-500 focus:ring-cyan-500"
            error={errors.pawName}
          />

          <Label htmlFor="breed">Breed</Label>
          <Input
            id="breed"
            type="text"
            placeholder="Enter breed"
            value={breed}
            onChange={(e) => setBreed(e.target.value)}
            className="border-slate-300 focus:border-cyan-500 focus:ring-cyan-500"
            error={errors.breed}
          />

          <Label htmlFor="metadataUri">Metadata URI</Label>
          <Input
            id="metadataUri"
            type="text"
            placeholder="Enter metadata URI"
            value={metadataUri}
            onChange={(e) => setMetadataUri(e.target.value)}
            className="border-slate-300 focus:border-cyan-500 focus:ring-cyan-500"
            error={errors.metadataUri}
          />

          <Button
            onClick={handleCreatePawVault}
            disabled={isSubmitting}
            className="w-full px-6 h-12 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-700 hover:to-blue-700 text-white font-bold rounded-2xl shadow-premium-lg hover:shadow-premium-xl transition-all duration-300"
          >
            {isSubmitting ? "Creating..." : "Create Paw Vault"}
          </Button>
        </div>
      </div>
    )}

    {/* Paw Records - show when no forms active and has paws */}
    {!showRegisterForm && !showPawForm && hasActiveShelter && shelterPaws.length > 0 && (
      <div>
        <h2 className="text-3xl font-bold text-slate-900 tracking-tight mb-6 text-center px-4">
          Your Paw Vaults ({shelterPaws.length})
        </h2>
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-6">
          {shelterPaws.map((paw, index) => (
            <PawCard key={`${paw.pubkey}-${index}`} paw={paw} onRefresh={refreshData} />
          ))}
        </div>
      </div>
    )}

    {!showRegisterForm && !showPawForm && hasActiveShelter && shelterPaws.length === 0 && !isLoading && (
      <div className="text-center py-12">
        <div className="bg-amber-50/80 backdrop-blur-sm border border-amber-200/60 rounded-2xl p-10 max-w-xl mx-auto shadow-lg shadow-amber-900/5">
          <div className="text-5xl mb-4">🐾</div>
          <h3 className="text-2xl font-bold text-amber-900 mb-3">Ready to Help Animals</h3>
          <p className="text-base text-amber-700 mb-6 leading-relaxed">
            Create your first paw vault to start accepting donations for animals in your care.
          </p>
          <Button
            onClick={() => setShowPawForm(true)}
            className="px-6 h-11 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-700 hover:to-blue-700 text-white font-semibold rounded-xl shadow-lg shadow-cyan-500/25 hover:shadow-xl hover:shadow-cyan-500/30 transition-all duration-300"
          >
            Create Your First Paw Vault
          </Button>
        </div>
      </div>
    )}

    {/* Loading state */}
    {isLoading && (
      <div className="text-center py-12">
        <div className="bg-white/80 backdrop-blur-sm border border-slate-200/60 rounded-2xl p-8 max-w-md mx-auto shadow-lg shadow-slate-900/5">
          <div className="flex items-center justify-center mb-3">
            <svg className="animate-spin h-6 w-6 text-cyan-600" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              ></path>
            </svg>
          </div>
          <span className="text-base text-slate-600 font-medium">Loading shelter data...</span>
        </div>
      </div>
    )}

    {/* No wallet connected state */}
    {!myWallet && (
      <div className="text-center py-12">
        <div className="bg-amber-50/80 backdrop-blur-sm border border-amber-200/60 rounded-2xl p-10 max-w-xl mx-auto shadow-lg shadow-amber-900/5">
          <div className="text-5xl mb-4">🔐</div>
          <h3 className="text-2xl font-bold text-amber-900 mb-3">Connect Your Wallet</h3>
          <p className="text-base text-amber-700 leading-relaxed">
            Connect your Solana wallet to access the shelter dashboard and manage your paw vaults.
          </p>
        </div>
      </div>
    )}
  </div>
</div>
