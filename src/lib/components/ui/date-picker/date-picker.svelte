<script lang="ts">
	import { Calendar as CalendarIcon } from '@lucide/svelte';
	import { Button } from '$lib/components/ui/button';
	import { Calendar } from '$lib/components/ui/calendar';
	import { Popover, PopoverContent, PopoverTrigger } from '$lib/components/ui/popover';
	import { cn } from '$lib/utils.js';
	import {
		DateFormatter,
		getLocalTimeZone,
		parseDate,
		type DateValue
	} from '@internationalized/date';

	let {
		value = $bindable(),
		placeholder = 'Pick a date',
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

	const df = new DateFormatter('en-US', { dateStyle: 'medium' });
	const tz = getLocalTimeZone();

	let open = $state(false);

	const calendarValue = $derived.by<DateValue | undefined>(() => {
		if (!value) return undefined;
		try {
			return parseDate(value);
		} catch {
			return undefined;
		}
	});

	function onValueChange(v: DateValue | undefined) {
		value = v ? v.toString() : '';
		open = false;
		onchange?.();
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
					!calendarValue && 'text-muted-foreground',
					className
				)}
			>
				<CalendarIcon class="size-4 shrink-0 text-muted-foreground" />
				{calendarValue ? df.format(calendarValue.toDate(tz)) : placeholder}
			</Button>
		{/snippet}
	</PopoverTrigger>
	<PopoverContent class="w-auto p-0" align="start">
		<Calendar type="single" value={calendarValue} {onValueChange} captionLayout="dropdown" />
	</PopoverContent>
</Popover>
{#if name}
	<input type="hidden" {name} {value} />
{/if}
