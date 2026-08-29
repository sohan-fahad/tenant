import { createAuthClient } from 'better-auth/svelte';
import { organizationClient } from 'better-auth/client/plugins';

export const authClient = createAuthClient({
	baseURL: typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5173',
	// The organization plugin surfaces `activeOrganizationId` on the session and
	// organization helpers on the client. Org/member/invitation writes go through
	// our own API services (which layer RBAC), so we mainly rely on the session field.
	plugins: [organizationClient()]
});

export const { signIn, signOut, signUp, useSession } = authClient;
export const organization = authClient.organization;
