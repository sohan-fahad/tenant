import { z } from 'zod/v4';

// Client mirror of `CreateInvitationDto`
// (`server/api/modules/app/invitations/invitations.dto.ts`).
export const inviteMemberSchema = z.object({
	email: z.email('A valid email is required'),
	roleId: z.string().min(1, 'Please select a role')
});
export type InviteMemberSchema = z.infer<typeof inviteMemberSchema>;
