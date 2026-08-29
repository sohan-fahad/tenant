<script lang="ts">
	import { untrack } from 'svelte';
	import { Check, Loader2, X } from '@lucide/svelte';
	import { toast } from 'svelte-sonner';
	import { defaults, superForm } from 'sveltekit-superforms';
	import { zod4, zod4Client } from 'sveltekit-superforms/adapters';
	import { goto, invalidateAll } from '$app/navigation';
	import { page } from '$app/state';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import { Separator } from '$lib/components/ui/separator';
	import * as Card from '$lib/components/ui/card';
	import * as Form from '$lib/components/ui/form';
	import LogoUploader from '$lib/components/app/logo-uploader.svelte';
	import OrgProfileFields from '$lib/components/app/org-profile-fields.svelte';
	import { orgGeneralSchema } from '$lib/schemas/organization.schema';
	import { ROUTES } from '$lib/constants';
	import { OrganizationApiService } from '$lib/services/apis';
	import type { OrganizationEntity } from '$lib/models/entities';

	let {
		org,
		disabled = false,
		onSaved
	}: { org: OrganizationEntity; disabled?: boolean; onSaved?: () => void } = $props();

	let saving = $state(false);
	let slugStatus = $state<'idle' | 'invalid' | 'checking' | 'available' | 'taken'>('idle');

	const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

	// Seed the form from the current org. The parent re-keys this component on
	// `org.id`, so a fresh mount reloads the stored values.
	const form = superForm(
		untrack(() =>
			defaults(
				{
					name: org.name,
					slug: org.slug,
					logo: org.logo,
					industry: org.profile.industry ?? '',
					size: org.profile.size ?? '',
					website: org.profile.website ?? '',
					description: org.profile.description ?? ''
				},
				zod4(orgGeneralSchema)
			)
		),
		{
			SPA: true,
			validators: zod4Client(orgGeneralSchema),
			async onUpdate({ form: validated, cancel }) {
				cancel();
				if (
					!validated.valid ||
					slugStatus === 'invalid' ||
					slugStatus === 'taken' ||
					slugStatus === 'checking'
				)
					return;

				saving = true;
				try {
					const d = validated.data;
					const res = await OrganizationApiService.update({
						name: d.name.trim(),
						slug: d.slug,
						logo: d.logo ?? '',
						industry: d.industry,
						size: d.size,
						website: d.website.trim(),
						description: d.description.trim()
					});
					if (!res.success) throw new Error(res.message ?? 'Failed to save changes');
					toast.success('Organization updated');
					// The workspace URL is slug-scoped, so a changed slug means the current
					// path is now stale — move to the new one (still on the settings tab).
					if (d.slug !== org.slug) {
						await goto(ROUTES.APP.settings(d.slug), { invalidateAll: true });
					} else {
						await invalidateAll();
					}
					onSaved?.();
				} catch (err) {
					toast.error((err as Error).message);
				} finally {
					saving = false;
				}
			}
		}
	);
	const { form: formData, enhance } = form;

	// Only check availability when the slug is actually changed from the stored one.
	let slugTimer: ReturnType<typeof setTimeout> | undefined;

	// Debounced availability check, driven by the slug input's `oninput` (no
	// `$effect` — reading + writing `$formData` in one would loop). Only checks
	// when the slug actually changed from the stored one.
	function checkSlug(value: string) {
		clearTimeout(slugTimer);
		if (value === org.slug) {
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
				// Ignore a stale response if the field moved on in the meantime.
				if ($formData.slug === value) {
					slugStatus = res.success && res.data.available ? 'available' : 'taken';
				}
			} catch {
				if ($formData.slug === value) slugStatus = 'idle';
			}
		}, 400);
	}

	const slugBlocked = $derived(
		slugStatus === 'invalid' || slugStatus === 'taken' || slugStatus === 'checking'
	);
</script>

<Card.Root>
	<Card.Header>
		<Card.Title>General</Card.Title>
		<Card.Description>Your organization's identity, workspace URL and profile.</Card.Description>
	</Card.Header>
	<form use:enhance>
		<Card.Content class="mb-4 space-y-8">
			<!-- Identity -->
			<section class="space-y-4">
				<div>
					<h3 class="text-sm font-semibold">Identity</h3>
					<p class="text-xs text-muted-foreground">
						How your organization is represented across the app.
					</p>
				</div>

				<div class="space-y-1.5">
					<span class="text-sm font-medium">Logo</span>
					<LogoUploader
						bind:value={$formData.logo}
						name={$formData.name}
						folder={`org-logos/${org.id}`}
						{disabled}
					/>
				</div>

				<Form.Field {form} name="name">
					<Form.Control>
						{#snippet children({ props })}
							<Form.Label>Organization name</Form.Label>
							<Input {...props} bind:value={$formData.name} {disabled} />
						{/snippet}
					</Form.Control>
					<Form.FieldErrors />
				</Form.Field>

				<div class="space-y-1.5">
					<label for="settings-slug" class="text-sm font-medium">Workspace URL</label>
					<div
						class="flex items-center overflow-hidden rounded-md border border-input focus-within:ring-[3px] focus-within:ring-ring/50 {disabled
							? 'opacity-50'
							: ''}"
					>
						<span class="px-3 py-2 text-sm text-muted-foreground select-none">{page.url.host}/</span
						>
						<input
							id="settings-slug"
							bind:value={$formData.slug}
							oninput={() => checkSlug($formData.slug)}
							{disabled}
							class="h-9 flex-1 bg-transparent px-1 text-sm outline-none"
						/>
						<span class="px-3">
							{#if slugStatus === 'checking'}
								<Loader2 class="size-4 animate-spin text-muted-foreground" />
							{:else if slugStatus === 'available'}
								<Check class="size-4 text-emerald-600" />
							{:else if slugStatus === 'taken' || slugStatus === 'invalid'}
								<X class="size-4 text-destructive" />
							{/if}
						</span>
					</div>
					{#if slugStatus === 'taken'}
						<p class="text-xs text-destructive">That URL is already taken.</p>
					{:else if slugStatus === 'invalid'}
						<p class="text-xs text-destructive">
							Use at least 3 lowercase letters, numbers and hyphens.
						</p>
					{:else}
						<p class="text-xs text-muted-foreground">
							Changing this updates every link to your workspace.
						</p>
					{/if}
				</div>
			</section>

			<Separator />

			<!-- Profile -->
			<section class="space-y-4">
				<div>
					<h3 class="text-sm font-semibold">Profile</h3>
					<p class="text-xs text-muted-foreground">
						Optional details that help teammates recognise this workspace.
					</p>
				</div>

				<OrgProfileFields
					bind:industry={$formData.industry}
					bind:size={$formData.size}
					bind:website={$formData.website}
					bind:description={$formData.description}
					{disabled}
				/>
			</section>
		</Card.Content>
		{#if !disabled}
			<Card.Footer class="justify-end border-t pt-6">
				<Button type="submit" disabled={saving || slugBlocked}>
					{#if saving}<Loader2 class="mr-2 size-4 animate-spin" />{/if}
					Save changes
				</Button>
			</Card.Footer>
		{/if}
	</form>
</Card.Root>
