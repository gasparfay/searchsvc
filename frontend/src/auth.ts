import NextAuth from "next-auth";
import Auth0 from "next-auth/providers/auth0";

declare module "next-auth" {
  interface Session {
    /** Access token for the Search Service API (audience AUTH0_AUDIENCE). Sent as a bearer token. */
    accessToken?: string;
    /** Auth0 subject identifier (e.g. auth0|... or google-oauth2|...) */
    auth0Id?: string;
  }
}

// Auth.js reads AUTH_AUTH0_ID, AUTH_AUTH0_SECRET and AUTH_AUTH0_ISSUER from the environment.
export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  providers: [
    Auth0({
      // With `audience`, Auth0 issues a JWT access token verifiable by the backend via JWKS.
      authorization: {
        params: {
          audience: process.env.AUTH0_AUDIENCE,
          scope: "openid profile email",
        },
      },
    }),
  ],
  callbacks: {
    jwt({ token, account }) {
      if (account?.access_token) token.accessToken = account.access_token;
      if (account?.providerAccountId) token.auth0Id = account.providerAccountId;
      return token;
    },
    session({ session, token }) {
      session.accessToken = token.accessToken as string | undefined;
      session.auth0Id = token.auth0Id as string | undefined;
      return session;
    },
  },
});
