import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";

import MicrosoftEntraID from "next-auth/providers/microsoft-entra-id";

export const providers = [
    CredentialsProvider({
        name: "Credentials",
        credentials: {
            email: { label: "Email", type: "text" },
            password: { label: "Password", type: "password" },
        },

    }),
    MicrosoftEntraID({
        id: "azure-ad",
        name: "Azure Active Directory",

        clientId: process.env.AZURE_AD_CLIENT_ID!,
        clientSecret: process.env.AZURE_AD_CLIENT_SECRET!,

        issuer: `https://login.microsoftonline.com/${process.env.AZURE_AD_TENANT_ID}/v2.0`,
    }),
];
