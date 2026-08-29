<script lang="ts">
	import { Input } from '$lib/components/ui/input';
	import { ORG_INDUSTRY_OPTIONS, ORG_SIZE_OPTIONS } from '$lib/constants';

	// Shared, all-optional profile inputs (industry / size / website / description)
	// used by the onboarding wizard and the org settings form. Two-way bound.
	let {
		industry = $bindable(''),
		size = $bindable(''),
		website = $bindable(''),
		description = $bindable(''),
		disabled = false
	}: {
		industry?: string;
		size?: string;
		website?: string;
		description?: string;
		disabled?: boolean;
	} = $props();

	const selectClass =
		'flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-50';
</script>

<div class="grid gap-4 sm:grid-cols-2">
	<div class="space-y-1.5">
		<label for="org-industry" class="text-sm font-medium">Industry</label>
		<select id="org-industry" bind:value={industry} {disabled} class={selectClass}>
			<option value="">Select an industry…</option>
			{#each ORG_INDUSTRY_OPTIONS as option (option)}
				<option value={option}>{option}</option>
			{/each}
		</select>
	</div>

	<div class="space-y-1.5">
		<label for="org-size" class="text-sm font-medium">Company size</label>
		<select id="org-size" bind:value={size} {disabled} class={selectClass}>
			<option value="">Select a size…</option>
			{#each ORG_SIZE_OPTIONS as option (option)}
				<option value={option}>{option} employees</option>
			{/each}
		</select>
	</div>
</div>

<div class="space-y-1.5">
	<label for="org-website" class="text-sm font-medium">Website</label>
	<Input
		id="org-website"
		type="url"
		bind:value={website}
		{disabled}
		placeholder="https://acme.com"
	/>
</div>

<div class="space-y-1.5">
	<label for="org-description" class="text-sm font-medium">Description</label>
	<textarea
		id="org-description"
		bind:value={description}
		{disabled}
		rows="3"
		maxlength="500"
		placeholder="What does your organization do?"
		class="flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-50"
	></textarea>
</div>
