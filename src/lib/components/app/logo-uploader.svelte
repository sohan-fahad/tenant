<script lang="ts">
	import { onDestroy } from 'svelte';
	import { Camera, ImagePlus, Loader2, Trash2, Upload } from '@lucide/svelte';
	import { toast } from 'svelte-sonner';
	import { uploadFile } from '$lib/client/upload';
	import { Button } from '$lib/components/ui/button';

	// Reused by the onboarding wizard and org settings. Uploads to the given R2
	// `folder` (default `org-logos`; settings scopes it per-org as
	// `org-logos/<orgId>`) and two-way binds the resulting public URL.
	//
	// The tile itself is the interaction surface: click, drag-and-drop, or paste
	// an image. We validate against the server's limits (2MB, image types) up
	// front for instant feedback, and show an optimistic local preview while the
	// real upload is in flight.
	let {
		value = $bindable(null),
		name = '',
		disabled = false,
		folder = 'org-logos'
	}: { value?: string | null; name?: string; disabled?: boolean; folder?: string } = $props();

	const ACCEPT = 'image/png,image/jpeg,image/webp,image/svg+xml,image/gif';
	const ALLOWED = ['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml', 'image/gif'];
	const MAX_BYTES = 2 * 1024 * 1024; // mirrors fileUpload.controller MAX_IMAGE_BYTES

	let uploading = $state(false);
	let dragDepth = $state(0);
	let error = $state<string | null>(null);
	let previewUrl = $state<string | null>(null);
	let input = $state<HTMLInputElement | null>(null);

	const dragging = $derived(dragDepth > 0);
	// The optimistic blob preview wins while uploading; otherwise the stored URL.
	const src = $derived(previewUrl ?? value);
	const hasImage = $derived(!!src);
	const interactive = $derived(!disabled && !uploading);

	const initials = $derived(
		(name || 'Org')
			.trim()
			.split(/\s+/)
			.slice(0, 2)
			.map((w) => w[0])
			.join('')
			.toUpperCase() || 'OR'
	);

	function validate(file: File): string | null {
		if (!ALLOWED.includes(file.type)) return 'Use a PNG, JPG, WebP, SVG or GIF image.';
		if (file.size > MAX_BYTES) return 'Image must be 2MB or smaller.';
		return null;
	}

	function clearPreview() {
		if (previewUrl) URL.revokeObjectURL(previewUrl);
		previewUrl = null;
	}

	async function handleFile(file: File | null | undefined) {
		if (!file || !interactive) return;

		const message = validate(file);
		if (message) {
			error = message;
			toast.error(message);
			return;
		}

		error = null;
		clearPreview();
		previewUrl = URL.createObjectURL(file);
		uploading = true;
		try {
			const { url } = await uploadFile(file, folder);
			value = url;
		} catch (err) {
			toast.error((err as Error).message);
		} finally {
			uploading = false;
			clearPreview(); // reveal the stored `value` (or revert on failure)
			if (input) input.value = '';
		}
	}

	function onPick(e: Event) {
		handleFile((e.target as HTMLInputElement).files?.[0]);
	}

	function onDrop(e: DragEvent) {
		e.preventDefault();
		dragDepth = 0;
		if (interactive) handleFile(e.dataTransfer?.files?.[0]);
	}

	function onDragEnter(e: DragEvent) {
		e.preventDefault();
		if (interactive) dragDepth += 1;
	}

	function onDragLeave() {
		if (dragDepth > 0) dragDepth -= 1;
	}

	function onPaste(e: ClipboardEvent) {
		const item = Array.from(e.clipboardData?.items ?? []).find((i) => i.type.startsWith('image/'));
		if (item && interactive) {
			e.preventDefault();
			handleFile(item.getAsFile());
		}
	}

	function remove() {
		if (!interactive) return;
		clearPreview();
		value = null;
		error = null;
	}

	// Don't leak the blob URL if we unmount mid-upload (e.g. wizard step change).
	onDestroy(clearPreview);

	const tileClass = $derived(
		[
			'group relative grid size-24 shrink-0 place-items-center overflow-hidden rounded-xl border text-muted-foreground transition-all outline-none',
			dragging
				? 'border-primary ring-2 ring-primary/40 bg-primary/5 scale-[1.02]'
				: hasImage
					? 'border-border'
					: 'border-dashed border-input',
			interactive
				? 'cursor-pointer hover:border-ring focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50'
				: 'cursor-not-allowed opacity-60'
		].join(' ')
	);
</script>

<div class="flex items-start gap-5">
	<input
		bind:this={input}
		type="file"
		accept={ACCEPT}
		class="hidden"
		{disabled}
		onchange={onPick}
	/>

	<button
		type="button"
		class={tileClass}
		disabled={!interactive}
		aria-label={hasImage ? 'Change logo' : 'Upload logo'}
		onclick={() => interactive && input?.click()}
		ondrop={onDrop}
		ondragenter={onDragEnter}
		ondragover={(e) => e.preventDefault()}
		ondragleave={onDragLeave}
		onpaste={onPaste}
	>
		{#if src}
			<img {src} alt={name} class="size-full object-cover" />
		{:else}
			<span class="text-xl font-semibold">{initials}</span>
		{/if}

		{#if uploading}
			<div class="absolute inset-0 grid place-items-center bg-background/70 backdrop-blur-[1px]">
				<Loader2 class="size-6 animate-spin text-foreground" />
			</div>
		{:else if dragging}
			<div class="absolute inset-0 grid place-items-center gap-1 bg-primary/10 text-primary">
				<ImagePlus class="size-6" />
				<span class="text-[0.7rem] font-medium">Drop image</span>
			</div>
		{:else if interactive}
			<!-- Resting affordance -->
			<span
				class="absolute right-1 bottom-1 grid size-6 place-items-center rounded-full bg-primary text-primary-foreground shadow-sm ring-2 ring-background transition-opacity group-hover:opacity-0"
			>
				<Camera class="size-3.5" />
			</span>
			<!-- Hover / focus overlay -->
			<div
				class="pointer-events-none absolute inset-0 grid place-items-center gap-1 bg-background/70 opacity-0 backdrop-blur-[1px] transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
			>
				<Camera class="size-5 text-foreground" />
				<span class="text-[0.7rem] font-medium text-foreground">
					{hasImage ? 'Change' : 'Upload'}
				</span>
			</div>
		{/if}
	</button>

	<div class="space-y-2 pt-0.5">
		<div class="flex flex-wrap gap-2">
			<Button
				type="button"
				size="sm"
				variant="outline"
				disabled={!interactive}
				onclick={() => input?.click()}
			>
				{#if uploading}
					<Loader2 class="mr-1.5 size-4 animate-spin" />
				{:else}
					<Upload class="mr-1.5 size-4" />
				{/if}
				{uploading ? 'Uploading…' : hasImage ? 'Change' : 'Upload'}
			</Button>
			{#if hasImage && !uploading}
				<Button
					type="button"
					size="sm"
					variant="ghost"
					class="text-muted-foreground hover:text-destructive"
					disabled={!interactive}
					onclick={remove}
				>
					<Trash2 class="mr-1 size-4" /> Remove
				</Button>
			{/if}
		</div>

		{#if error}
			<p class="field-error text-xs text-destructive">{error}</p>
		{:else}
			<p class="text-xs text-muted-foreground">
				Drag &amp; drop, paste, or click. PNG, JPG, SVG or WebP · up to 2MB.
			</p>
		{/if}
	</div>
</div>
