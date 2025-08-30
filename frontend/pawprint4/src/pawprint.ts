/**
 * Program IDL in camelCase format in order to be used in JS/TS.
 *
 * Note that this is only a type helper and is not the actual IDL. The original
 * IDL can be found at `target/idl/pawprint.json`.
 */
export type Pawprint = {
  "version": "0.1.0",
  "name": "pawprint",
  "address": "6F6AFhptoFZ9qcMVcRLzEe1M6eb5H3ae8ezUZeXtcjhh",
  "metadata": {
    "name": "pawprint",
    "version": "0.1.0",
    "spec": "0.1.0",
    "description": "Created with Anchor"
  },
  "instructions": [
    {
      "name": "donateSolToPaw",
      "discriminator": [
        68,
        15,
        25,
        88,
        56,
        170,
        168,
        98
      ],
      "accounts": [
        {
          "name": "pawDonor",
          "writable": true,
          "signer": true
        },
        {
          "name": "pawRecord",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "account",
                "path": "paw_record.microchip_id",
                "account": "pawRecord"
              },
              {
                "kind": "const",
                "value": [
                  112,
                  97,
                  119,
                  112,
                  114,
                  105,
                  110,
                  116,
                  45,
                  112,
                  97,
                  119,
                  45,
                  114,
                  101,
                  99,
                  111,
                  114,
                  100
                ]
              },
              {
                "kind": "account",
                "path": "shelterAuthority"
              }
            ]
          }
        },
        {
          "name": "pawVault",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  97,
                  119,
                  112,
                  114,
                  105,
                  110,
                  116,
                  45,
                  112,
                  97,
                  119,
                  45,
                  118,
                  97,
                  117,
                  108,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "pawRecord"
              }
            ]
          }
        },
        {
          "name": "shelterAuthority"
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        },
        {
          "name": "clock",
          "address": "SysvarC1ock11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "donationAmount",
          "type": "u64"
        }
      ]
    },
    {
      "name": "initializePaw",
      "discriminator": [
        107,
        45,
        22,
        94,
        162,
        88,
        68,
        99
      ],
      "accounts": [
        {
          "name": "shelterAuthority",
          "writable": true,
          "signer": true
        },
        {
          "name": "pawRecord",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "arg",
                "path": "microchipId"
              },
              {
                "kind": "const",
                "value": [
                  112,
                  97,
                  119,
                  112,
                  114,
                  105,
                  110,
                  116,
                  45,
                  112,
                  97,
                  119,
                  45,
                  114,
                  101,
                  99,
                  111,
                  114,
                  100
                ]
              },
              {
                "kind": "account",
                "path": "shelterAuthority"
              }
            ]
          }
        },
        {
          "name": "pawVault",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  97,
                  119,
                  112,
                  114,
                  105,
                  110,
                  116,
                  45,
                  112,
                  97,
                  119,
                  45,
                  118,
                  97,
                  117,
                  108,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "pawRecord"
              }
            ]
          }
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "microchipId",
          "type": "string"
        },
        {
          "name": "pawName",
          "type": "string"
        },
        {
          "name": "breed",
          "type": "string"
        },
        {
          "name": "metadataUri",
          "type": "string"
        }
      ]
    },
    {
      "name": "initializeShelter",
      "discriminator": [
        61,
        126,
        11,
        15,
        1,
        85,
        89,
        173
      ],
      "accounts": [
        {
          "name": "shelterAuthority",
          "writable": true,
          "signer": true
        },
        {
          "name": "shelterRecord",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  97,
                  119,
                  112,
                  114,
                  105,
                  110,
                  116,
                  45,
                  115,
                  104,
                  101,
                  108,
                  116,
                  101,
                  114,
                  45,
                  114,
                  101,
                  99,
                  111,
                  114,
                  100
                ]
              },
              {
                "kind": "account",
                "path": "shelterAuthority"
              }
            ]
          }
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "shelterName",
          "type": "string"
        },
        {
          "name": "shelterEmail",
          "type": "string"
        },
        {
          "name": "phone",
          "type": "string"
        },
        {
          "name": "shelterUri",
          "type": "string"
        }
      ]
    },
    {
      "name": "withdrawSolToShelter",
      "discriminator": [
        203,
        37,
        201,
        52,
        149,
        92,
        157,
        112
      ],
      "accounts": [
        {
          "name": "shelterAuthority",
          "writable": true,
          "signer": true,
          "relations": [
            "pawVault",
            "pawRecord",
            "shelterRecord"
          ]
        },
        {
          "name": "pawVault",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  97,
                  119,
                  112,
                  114,
                  105,
                  110,
                  116,
                  45,
                  112,
                  97,
                  119,
                  45,
                  118,
                  97,
                  117,
                  108,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "pawRecord"
              }
            ]
          }
        },
        {
          "name": "pawRecord",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "account",
                "path": "paw_record.microchip_id",
                "account": "pawRecord"
              },
              {
                "kind": "const",
                "value": [
                  112,
                  97,
                  119,
                  112,
                  114,
                  105,
                  110,
                  116,
                  45,
                  112,
                  97,
                  119,
                  45,
                  114,
                  101,
                  99,
                  111,
                  114,
                  100
                ]
              },
              {
                "kind": "account",
                "path": "shelterAuthority"
              }
            ]
          }
        },
        {
          "name": "shelterRecord",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  97,
                  119,
                  112,
                  114,
                  105,
                  110,
                  116,
                  45,
                  115,
                  104,
                  101,
                  108,
                  116,
                  101,
                  114,
                  45,
                  114,
                  101,
                  99,
                  111,
                  114,
                  100
                ]
              },
              {
                "kind": "account",
                "path": "shelterAuthority"
              }
            ]
          }
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        },
        {
          "name": "clock",
          "address": "SysvarC1ock11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "donationAmount",
          "type": "u64"
        },
        {
          "name": "reason",
          "type": "string"
        }
      ]
    }
  ],
  "accounts": [
    {
      "name": "pawRecord",
      "discriminator": [
        51,
        85,
        221,
        170,
        17,
        89,
        98,
        122
      ]
    },
    {
      "name": "pawVault",
      "discriminator": [
        220,
        180,
        107,
        29,
        179,
        134,
        175,
        221
      ]
    },
    {
      "name": "shelterRecord",
      "discriminator": [
        175,
        93,
        120,
        104,
        28,
        246,
        41,
        84
      ]
    }
  ],
  "events": [
    {
      "name": "customPawEvent",
      "discriminator": [
        127,
        177,
        69,
        177,
        45,
        16,
        167,
        58
      ]
    },
    {
      "name": "donationEvent",
      "discriminator": [
        43,
        125,
        2,
        48,
        193,
        140,
        25,
        191
      ]
    },
    {
      "name": "initializeShelterEvent",
      "discriminator": [
        204,
        37,
        114,
        25,
        86,
        169,
        254,
        172
      ]
    },
    {
      "name": "withdrawEvent",
      "discriminator": [
        22,
        9,
        133,
        26,
        160,
        44,
        71,
        192
      ]
    }
  ],
  "errors": [
    {
      "code": 6000,
      "name": "invalidName",
      "msg": "Invalid shelter name"
    },
    {
      "code": 6001,
      "name": "invalidLocation",
      "msg": "Invalid location"
    },
    {
      "code": 6002,
      "name": "invalidPhone",
      "msg": "Invalid phone"
    },
    {
      "code": 6003,
      "name": "invalidEmail",
      "msg": "Invalid email"
    },
    {
      "code": 6004,
      "name": "invalidUri",
      "msg": "Invalid URI"
    }
  ],
  "types": [
    {
      "name": "customPawEvent",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "message",
            "type": "string"
          }
        ]
      }
    },
    {
      "name": "donationEvent",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "donor",
            "type": "pubkey"
          },
          {
            "name": "pawVault",
            "type": "pubkey"
          },
          {
            "name": "amount",
            "type": "u64"
          },
          {
            "name": "shelterAuthority",
            "type": "pubkey"
          },
          {
            "name": "timestamp",
            "type": "i64"
          },
          {
            "name": "message",
            "type": "string"
          }
        ]
      }
    },
    {
      "name": "initializeShelterEvent",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "vault",
            "type": "pubkey"
          },
          {
            "name": "vaultAuthority",
            "type": "pubkey"
          },
          {
            "name": "nftCollection",
            "type": "pubkey"
          },
          {
            "name": "message",
            "type": "string"
          }
        ]
      }
    },
    {
      "name": "pawRecord",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "shelterAuthority",
            "type": "pubkey"
          },
          {
            "name": "pawVault",
            "type": "pubkey"
          },
          {
            "name": "name",
            "type": "string"
          },
          {
            "name": "microchipId",
            "type": "string"
          },
          {
            "name": "metadataUri",
            "type": "string"
          },
          {
            "name": "balance",
            "type": "u64"
          },
          {
            "name": "bump",
            "type": "u8"
          }
        ]
      }
    },
    {
      "name": "pawVault",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "shelterAuthority",
            "type": "pubkey"
          },
          {
            "name": "dogRecord",
            "type": "pubkey"
          },
          {
            "name": "balance",
            "type": "u64"
          },
          {
            "name": "bump",
            "type": "u8"
          }
        ]
      }
    },
    {
      "name": "shelterRecord",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "shelterAuthority",
            "type": "pubkey"
          },
          {
            "name": "name",
            "type": "string"
          },
          {
            "name": "phone",
            "type": "string"
          },
          {
            "name": "email",
            "type": "string"
          },
          {
            "name": "uri",
            "type": "string"
          },
          {
            "name": "locked",
            "type": "bool"
          },
          {
            "name": "verifiedStatus",
            "type": "bool"
          },
          {
            "name": "shelterNftCollection",
            "type": "pubkey"
          },
          {
            "name": "payer",
            "type": "bool"
          },
          {
            "name": "totalDonationsReceived",
            "type": "u64"
          },
          {
            "name": "totalPaws",
            "type": "u64"
          },
          {
            "name": "totalDonationsWithdrawn",
            "type": "u64"
          },
          {
            "name": "createdAt",
            "type": "i64"
          },
          {
            "name": "bump",
            "type": "u8"
          }
        ]
      }
    },
    {
      "name": "withdrawEvent",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "amount",
            "type": "u64"
          },
          {
            "name": "vault",
            "type": "pubkey"
          },
          {
            "name": "shelterAuthority",
            "type": "pubkey"
          },
          {
            "name": "pawRecord",
            "type": "pubkey"
          },
          {
            "name": "name",
            "type": "string"
          },
          {
            "name": "reason",
            "type": "string"
          },
          {
            "name": "timestamp",
            "type": "i64"
          }
        ]
      }
    }
  ]
};
