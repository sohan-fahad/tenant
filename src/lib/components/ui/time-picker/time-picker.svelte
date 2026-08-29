<script lang="ts">
	import { Clock as ClockIcon } from '@lucide/svelte';
	import { Button } from '$lib/components/ui/button';
	import { ScrollArea } from '$lib/components/ui/scroll-area';
	import { Popover, PopoverContent, PopoverTrigger } from '$lib/components/ui/popover';
	import { cn } from '$lib/utils.js';

	let {
		value = $bindable(''),
		placeholder = 'Select time',
		disabled = false,
		name,
		onchange,
		class: className,
		...restProps
	}: {
		value?: string;
		placeholder?: string;
		disabled?: boolean;
		name?: string;
		onchange?: () => void;
		class?: string;
		[key: string]: unknown;
	} = $props();

	const hours = Array.from({ length: 12 }, (_, i) => i + 1);
	const minutes = Array.from({ length: 12 }, (_, i) => i * 5);

	let open = $state(false);

	const parsed = $derived.by(() => {
		if (!value) return null;
		const [h, m] = value.split(':').map(Number);
		if (Number.isNaN(h) || Number.isNaN(m)) return null;
		const period = h >= 12 ? 'PM' : 'AM';
		const hour12 = h % 12 === 0 ? 12 : h % 12;
		return { hour24: h, hour12, minute: m, period };
	});

	const label = $derived.by(() => {
		if (!parsed) return placeholder;
		return `${String(parsed.hour12).padStart(2, '0')}:${String(parsed.minute).padStart(2, '0')} ${parsed.period}`;
	});

	function commit(hour12: number, minute: number, period: 'AM' | 'PM') {
		let hour24 = hour12 % 12;
		if (period === 'PM') hour24 += 12;
		value = `${String(hour24).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
		onchange?.();
	}

	function selectHour(hour12: number) {
		commit(hour12, parsed?.minute ?? 0, (parsed?.period ?? 'AM') as 'AM' | 'PM');
	}

	function selectMinute(minute: number) {
		commit(parsed?.hour12 ?? 12, minute, (parsed?.period ?? 'AM') as 'AM' | 'PM');
	}

	function selectPeriod(period: 'AM' | 'PM') {
		commit(parsed?.hour12 ?? 12, parsed?.minute ?? 0, period);
	}
</script>

<Popover bind:open>
	<PopoverTrigger>
		{#snippet child({ props })}
			<Button
				{...props}
				{...restProps}
				{disabled}
				type="button"
				variant="outline"
				class={cn(
					'w-full justify-start gap-2 font-normal',
					!parsed && 'text-muted-foreground',
					className
				)}
			>
				<ClockIcon class="size-4 shrink-0 text-muted-foreground" />
				{label}
			</Button>
		{/snippet}
	</PopoverTrigger>
	<PopoverContent class="w-auto p-0" align="start">
		<div class="flex divide-x">
			<ScrollArea class="h-56 w-16">
				<div class="flex flex-col p-1">
					{#each hours as h}
						<Button
							type="button"
							variant={parsed?.hour12 === h ? 'default' : 'ghost'}
							size="sm"
							class="h-8 shrink-0 justify-center"
							onclick={() => selectHour(h)}
						>
							{String(h).padStart(2, '0')}
						</Button>
					{/each}
				</div>
			</ScrollArea>
			<ScrollArea class="h-56 w-16">
				<div class="flex flex-col p-1">
					{#each minutes as m}
						<Button
							type="button"
							variant={parsed?.minute === m ? 'default' : 'ghost'}
							size="sm"
							class="h-8 shrink-0 justify-center"
							onclick={() => selectMinute(m)}
						>
							{String(m).padStart(2, '0')}
						</Button>
					{/each}
				</div>
			</ScrollArea>
			<div class="flex w-16 flex-col gap-1 p-1">
				{#each ['AM', 'PM'] as const as p}
					<Button
						type="button"
						variant={parsed?.period === p ? 'default' : 'ghost'}
						size="sm"
						class="h-8 justify-center"
						onclick={() => selectPeriod(p)}
					>
						{p}
					</Button>
				{/each}
			</div>
		</div>
	</PopoverContent>
</Popover>
{#if name}
	<input type="hidden" {name} {value} />
{/if}
