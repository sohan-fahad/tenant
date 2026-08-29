<script lang="ts">
	import { ArrowLeft, ArrowRight, Check, Loader2, Plus, Trash2, X } from '@lucide/svelte';
	import { toast } from 'svelte-sonner';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import { Label } from '$lib/components/ui/label';
	import LogoUploader from '$lib/components/app/logo-uploader.svelte';
	import OrgProfileFields from '$lib/components/app/org-profile-fields.svelte';
	import { ROUTES } from '$lib/constants';
	import {
		InvitationsApiService,
		OrganizationApiService,
		RolesApiService
	} from '$lib/services/apis';
	import type { RoleEntity } from '$lib/models/entities';

	// Three-step first-run flow: 1 details → 2 profile (creates the org) →
	// 3 invite teammates. On finish/skip we land on the fresh workspace at
	// `/[slug]`.
	let step = $state<1 | 2 | 3>(1);

	// Step 1 — details
	let name = $state('');
	let slug = $state('');
	let slugTouched = $state(false);
	let slugStatus = $state<'idle' | 'invalid' | 'checking' | 'available' | 'taken'>('idle');
	let slugTimer: ReturnType<typeof setTimeout> | undefined;

	// Step 2 — profile
	let logo = $state<string | null>(null);
	let industry = $state('');
	let size = $state('');
	let website = $state('');
	let description = $state('');
	let creating = $state(false);

	// Step 3 — invites
	let createdSlug = $state('');
	let roles = $state<RoleEntity[]>([]);
	let invites = $state<{ email: string; roleId: string }[]>([]);
	let sending = $state(false);

	const assignableRoles = $derived(roles.filter((r) => !r.isOwner));
	const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

	function slugify(input: string): string {
		return input
			.toLowerCase()
			.trim()
			.replace(/[^a-z0-9]+/g, '-')
			.replace(/^-+|-+$/g, '')
			.slice(0, 40);
	}

	// Debounced availability check, driven by the input handlers (no `$effect`).
	function checkSlug(value: string) {
		clearTimeout(slugTimer);
		if (!value) {
			slugStatus = 'idle';
			return;
		}
		if (value.length < 3 || !SLUG_RE.test(value)) {
			slugStatus = 'invalid';
			return;
		}
		slugStatus = 'checking';
		slugTimer = setTimeout(async () => {
			try {
				const res = await OrganizationApiService.checkSlug(value);
				if (slug === value) slugStatus = res.success && res.data.available ? 'available' : 'taken';
			} catch {
				if (slug === value) slugStatus = 'idle';
			}
		}, 400);
	}

	function onNameInput() {
		if (!slugTouched) {
			slug = slugify(name);
			checkSlug(slug);
		}
	}

	function onSlugInput() {
		slugTouched = true;
		checkSlug(slug);
	}

	const canLeaveDetails = $derived(
		name.trim().length > 0 && (slug === '' || slugStatus === 'available')
	);

	async function create() {
		if (creating) return;
		creating = true;
		try {
			const res = await OrganizationApiService.create({
				name: name.trim(),
				...(slug ? { slug } : {}),
				...(logo ? { logo } : {}),
				...(industry ? { industry } : {}),
				...(size ? { size } : {}),
				...(website.trim() ? { website: website.trim() } : {}),
				...(description.trim() ? { description: description.trim() } : {})
			});
			if (!res.success) throw new Error(res.message ?? 'Failed to create organization');
			createdSlug = res.data.slug;
			toast.success(`Organization "${res.data.name}" created`);
			// The org is now active — load its roles for the invite step.
			const rolesRes = await RolesApiService.list().catch(() => null);
			roles = rolesRes?.success ? rolesRes.data : [];
			const defaultRole = roles.find((r) => !r.isOwner)?.id ?? '';
			invites = [{ email: '', roleId: defaultRole }];
			step = 3;
		} catch (err) {
			toast.error((err as Error).message);
		} finally {
			creating = false;
		}
	}

	function addInvite() {
		invites = [...invites, { email: '', roleId: assignableRoles[0]?.id ?? '' }];
	}

	function removeInvite(index: number) {
		invites = invites.filter((_, i) => i !== index);
	}

	async function finish() {
		const pending = invites.filter((i) => i.email.trim() && i.roleId);
		if (pending.length > 0) {
			sending = true;
			let sent = 0;
			for (const invite of pending) {
				try {
					const res = await InvitationsApiService.create({
						email: invite.email.trim(),
						roleId: invite.roleId
					});
					if (res.success) sent++;
				} catch {
					/* per-invite failure is reported in aggregate below */
				}
			}
			sending = false;
			if (sent > 0) toast.success(`${sent} invitation${sent > 1 ? 's' : ''} sent`);
			if (sent < pending.length)
				toast.error(`${pending.length - sent} invitation(s) could not be sent`);
		}
		await goto(ROUTES.APP.dashboard(createdSlug));
	}

	async function skip() {
		await goto(ROUTES.APP.dashboard(createdSlug));
	}

	const steps = [
		{ n: 1, label: 'Details' },
		{ n: 2, label: 'Profile' },
		{ n: 3, label: 'Invite' }
	] as const;
</script>

<!-- Stepper -->
<ol class="flex items-center gap-3 text-xs font-medium">
	{#each steps as s (s.n)}
		<li class="flex items-center gap-3">
			<span class="flex items-center gap-2 {step >= s.n ? '' : 'text-muted-foreground'}">
				<span
					class="flex size-6 items-center justify-center rounded-full border text-[0.7rem] transition-colors {step >
					s.n
						? 'border-primary bg-primary text-primary-foreground'
						: step === s.n
							? 'border-primary text-primary'
							: 'border-border text-muted-foreground'}"
				>
					{#if step > s.n}<Check class="size-3.5" />{:else}{s.n}{/if}
				</span>
				{s.label}
			</span>
			{#if s.n < steps.length}<span class="h-px w-8 bg-border"></span>{/if}
		</li>
	{/each}
</ol>

<div class="mt-8 space-y-5">
	{#if step === 1}
		<div class="space-y-2">
			<Label for="wizard-name">Organization name</Label>
			<Input id="wizard-name" bind:value={name} oninput={onNameInput} placeholder="Acme Inc." />
		</div>
		<div class="space-y-2">
			<Label for="wizard-slug">Workspace URL</Label>
			<div
				class="flex items-center overflow-hidden rounded-sm border border-input focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50"
			>
				<span class="py-2 pl-3 text-sm text-muted-foreground select-none">{page.url.host}/</span>
				<input
					id="wizard-slug"
					bind:value={slug}
					oninput={onSlugInput}
					placeholder="acme-inc"
					class="h-9 flex-1 bg-transparent px-1 text-sm outline-none"
				/>
				<span class="px-3">
					{#if slugStatus === 'checking'}
						<Loader2 class="size-4 animate-spin text-muted-foreground" />
					{:else if slugStatus === 'available'}
						<Check class="size-4 text-emerald-500" />
					{:else if slugStatus === 'taken' || slugStatus === 'invalid'}
						<X class="size-4 text-destructive" />
					{/if}
				</span>
			</div>
			{#if slugStatus === 'taken'}
				<p class="field-error text-[0.8rem] text-destructive">That URL is already taken.</p>
			{:else if slugStatus === 'invalid'}
				<p class="field-error text-[0.8rem] text-destructive">
					Use at least 3 lowercase letters, numbers and hyphens.
				</p>
			{:else}
				<p class="text-[0.8rem] text-muted-foreground">Leave blank to generate it from the name.</p>
			{/if}
		</div>
	{:else if step === 2}
		<div class="space-y-2">
			<Label>Logo</Label>
			<LogoUploader bind:value={logo} {name} />
		</div>
		<OrgProfileFields bind:industry bind:size bind:website bind:description />
		<p class="text-[0.8rem] text-muted-foreground">
			Everything here is optional — you can fill it in later from settings.
		</p>
	{:else}
		<p class="text-sm text-muted-foreground">
			<span class="text-foreground">Your workspace is ready.</span> Invite a few teammates to get going,
			or skip and do it later.
		</p>
		{#if assignableRoles.length === 0}
			<p class="text-sm text-muted-foreground">No roles available to invite into yet.</p>
		{:else}
			<div class="space-y-2">
				{#each invites as invite, i (i)}
					<div class="flex items-center gap-2">
						<Input
							type="email"
							bind:value={invite.email}
							placeholder="teammate@example.com"
							class="flex-1"
						/>
						<select
							bind:value={invite.roleId}
							class="h-9 rounded-sm border border-input bg-transparent px-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
						>
							{#each assignableRoles as r (r.id)}
								<option value={r.id}>{r.name}</option>
							{/each}
						</select>
						<Button
							type="button"
							size="icon"
							variant="ghost"
							class="text-muted-foreground"
							onclick={() => removeInvite(i)}
							disabled={invites.length === 1}
						>
							<Trash2 class="size-4" />
						</Button>
					</div>
				{/each}
			</div>
			<Button type="button" variant="ghost" size="sm" onclick={addInvite}>
				<Plus class="mr-1.5 size-4" /> Add another
			</Button>
		{/if}
	{/if}
</div>

<div class="mt-8 flex items-center justify-between border-t pt-5">
	{#if step === 1}
		<span></span>
		<Button onclick={() => (step = 2)} disabled={!canLeaveDetails}>
			Continue <ArrowRight class="ml-1.5 size-4" />
		</Button>
	{:else if step === 2}
		<Button variant="ghost" onclick={() => (step = 1)}>
			<ArrowLeft class="mr-1.5 size-4" /> Back
		</Button>
		<Button onclick={create} disabled={creating}>
			{#if creating}<Loader2 class="mr-2 size-4 animate-spin" />{/if}
			Create workspace
		</Button>
	{:else}
		<Button variant="ghost" onclick={skip} disabled={sending}>Skip for now</Button>
		<Button onclick={finish} disabled={sending}>
			{#if sending}<Loader2 class="mr-2 size-4 animate-spin" />{/if}
			Finish
		</Button>
	{/if}
</div>
