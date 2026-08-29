import { z } from 'zod';

export const CreateInvitationDto = z.object({
	email: z.string().email('A valid email is required'),
	roleId: z.string().min(1, 'roleId is required')
});

export type CreateInvitationDtoType = z.infer<typeof CreateInvitationDto>;

export const AcceptInvitationDto = z.object({
	token: z.string().min(1, 'Invitation token is required')
});

export type AcceptInvitationDtoType = z.infer<typeof AcceptInvitationDto>;
