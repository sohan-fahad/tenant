<script lang="ts">
	import { Check, Loader2, X } from '@lucide/svelte';
	import { toast } from 'svelte-sonner';
	import { defaults, superForm } from 'sveltekit-superforms';
	import { zod4, zod4Client } from 'sveltekit-superforms/adapters';
	import { goto, invalidateAll } from '$app/navigation';
	import { page } from '$app/state';
	import * as Dialog from '$lib/components/ui/dialog';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import * as Form from '$lib/components/ui/form';
	import { createOrgSchema } from '$lib/schemas';
	import { ROUTES } from '$lib/constants';
	import { OrganizationApiService } from '$lib/services/apis';

	// Compact "new organization" path for users who already have one active (the
	// full onboarding wizard runs on first-run). Creates + activates, then lands
	// the user on their fresh dashboard.
	let { open = $bindable(false), onCreated }: { open?: boolean; onCreated?: () => void } = $props();

	let slugTouched = $state(false);
	let slugStatus = $state<'idle' | 'invalid' | 'checking' | 'available' | 'taken'>('idle');
	let submitting = $state(false);

	const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

	function slugify(input: string): string {
		return input
			.toLowerCase()
			.trim()
			.replace(/[^a-z0-9]+/g, '-')
			.replace(/^-+|-+$/g, '')
			.slice(0, 40);
	}

	const form = superForm(defaults(zod4(createOrgSchema)), {
		SPA: true,
		validators: zod4Client(createOrgSchema),
		async onUpdate({ form: validated, cancel }) {
			cancel();
			const slug = validated.data.slug;
			// zod covers format; slugStatus covers live availability (taken/checking).
			if (!validated.valid || (slug !== '' && slugStatus !== 'available')) return;

			submitting = true;
			try {
				const res = await OrganizationApiService.create({
					name: validated.data.name.trim(),
					...(slug ? { slug } : {})
				});
				if (!res.success) throw new Error(res.message ?? 'Failed to create organization');
				toast.success(`Organization "${res.data.name}" created`);
				reset();
				open = false;
				onCreated?.();
				await invalidateAll();
				await goto(ROUTES.APP.dashboard(res.data.slug));
			} catch (err) {
				toast.error((err as Error).message);
			} finally {
				submitting = false;
			}
		}
	});
	const { form: formData, enhance } = form;

	let slugTimer: ReturnType<typeof setTimeout> | undefined;

	function reset() {
		clearTimeout(slugTimer);
		form.reset();
		slugTouched = false;
		slugStatus = 'idle';
	}

	// Debounced availability check, driven by the input handlers below (no
	// `$effect` — reading + writing `$formData` in one would loop).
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
				// Ignore a stale response if the field moved on in the meantime.
				if ($formData.slug === value) {
					slugStatus = res.success && res.data.available ? 'available' : 'taken';
				}
			} catch {
				if ($formData.slug === value) slugStatus = 'idle';
			}
		}, 400);
	}

	// Auto-derive the slug from the name until the user edits it by hand.
	function onNameInput() {
		if (!slugTouched) {
			$formData.slug = slugify($formData.name);
			checkSlug($formData.slug);
		}
	}

	function onSlugInput() {
		slugTouched = true;
		checkSlug($formData.slug);
	}

	const blocked = $derived($formData.slug !== '' && slugStatus !== 'available');
</script>

<Dialog.Root bind:open onOpenChangeComplete={reset}>
	<Dialog.Content>
		<Dialog.Header>
			<Dialog.Title>Create organization</Dialog.Title>
			<Dialog.Description>You'll become its owner and switch to it right away.</Dialog.Description>
		</Dialog.Header>
		<form use:enhance class="space-y-4">
			<Form.Field {form} name="name">
				<Form.Control>
					{#snippet children({ props })}
						<Form.Label>Name</Form.Label>
						<Input
							{...props}
							bind:value={$formData.name}
							oninput={onNameInput}
							placeholder="Acme Inc."
						/>
					{/snippet}
				</Form.Control>
				<Form.FieldErrors />
			</Form.Field>
			<div class="space-y-1.5">
				<label for="new-org-slug" class="text-sm font-medium">Workspace URL</label>
				<div
					class="flex items-center overflow-hidden rounded-md border border-input focus-within:ring-[3px] focus-within:ring-ring/50"
				>
					<span class="px-3 py-2 text-sm text-muted-foreground select-none">{page.url.host}/</span>
					<input
						id="new-org-slug"
						bind:value={$formData.slug}
						oninput={onSlugInput}
						placeholder="acme-inc"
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
					<p class="field-error text-xs text-destructive">That URL is already taken.</p>
				{/if}
			</div>
			<Dialog.Footer>
				<Button type="button" variant="outline" onclick={() => (open = false)}>Cancel</Button>
				<Button type="submit" disabled={submitting || blocked}>
					{#if submitting}<Loader2 class="mr-2 size-4 animate-spin" />{/if}
					Create
				</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>
