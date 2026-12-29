<script lang="ts">
	import type { StepInfo } from '../../routes/+page.server';
	import type { Departure } from '$lib/types';
	import { computeTimelineEntries } from '$lib/utils/timeline';

	interface Props {
		steps: StepInfo[];
		selectedDeparture: Departure | null;
	}

	let { steps, selectedDeparture }: Props = $props();

	let entries = $derived(computeTimelineEntries(steps, selectedDeparture));
</script>

{#if entries.length > 0}
	<div class="timeline">
		{#each entries as entry, i (i + ':' + entry.type + ':' + entry.stepIndex)}
			{@const isLast = i === entries.length - 1}
			{@const isTransit = entry.type === 'board' || entry.type === 'alight'}
			{@const color = entry.step?.routeColor}
			<!-- Step header: time + dot + content, vertically centered -->
			<div class="step-header">
				<span class="time" class:time-bold={isTransit || entry.type === 'leave' || entry.type === 'arrive'}>{entry.time}</span>
				<div class="dot-wrap">
					{#if entry.type === 'leave' || entry.type === 'arrive'}
						<div class="dot dot-marker"></div>
					{:else if entry.type === 'walk'}
						<div class="dot dot-walk"></div>
					{:else}
						<div class="dot dot-transit" style="background: #{color}"></div>
					{/if}
				</div>
				<div class="content">
					{#if entry.type === 'leave'}
						<span class="marker-text">Leave</span>
					{:else if entry.type === 'arrive'}
						<span class="marker-text">Arrive</span>
					{:else if entry.type === 'walk'}
						<span class="walk-text">{entry.step?.description ?? 'Walk'}</span>
					{:else if entry.type === 'board' && entry.step}
						<div class="stop-line">
							<span class="stop-code" style="color: #{color}">{entry.step.stopCode}</span>
							<span class="stop-name">{entry.step.stopName}</span>
						</div>
					{:else if entry.type === 'alight' && entry.step}
						<div class="stop-line">
							<span class="stop-code" style="color: #{color}">{entry.step.toStopCode}</span>
							<span class="stop-name">{entry.step.toStopName}</span>
						</div>
					{/if}
				</div>
			</div>
			<!-- Connector line to next step -->
			{#if !isLast}
				<div class="connector">
					<div class="connector-spacer"></div>
					<div class="connector-line-wrap">
						{#if entry.type === 'board'}
							<div class="line" style="background: #{color}"></div>
						{:else}
							<div class="line line-dashed"></div>
						{/if}
					</div>
				</div>
			{/if}
		{/each}
	</div>
{/if}

<style>
	.timeline {
		display: flex;
		flex-direction: column;
	}

	/* Header: time + dot + content on one horizontal line, centered */
	.step-header {
		display: flex;
		align-items: center;
		gap: 0;
	}

	.time {
		width: 72px;
		flex-shrink: 0;
		font-family: var(--font-mono);
		font-size: var(--text-xs);
		color: var(--text-muted);
	}

	.time-bold {
		color: var(--text-primary);
		font-weight: var(--weight-semibold);
	}

	.dot-wrap {
		width: 20px;
		flex-shrink: 0;
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.dot {
		width: 10px;
		height: 10px;
		border-radius: var(--radius-full);
		flex-shrink: 0;
	}

	.dot-marker { background: var(--text-muted); }
	.dot-walk { background: var(--bg-primary); border: 2px solid var(--text-muted); }
	.dot-transit { border: none; }

	.content {
		flex: 1;
		min-width: 0;
		padding-left: var(--space-sm);
	}

	/* Connector line between steps */
	.connector {
		display: flex;
	}

	.connector-spacer {
		width: 72px;
		flex-shrink: 0;
	}

	.connector-line-wrap {
		width: 20px;
		flex-shrink: 0;
		display: flex;
		justify-content: center;
	}

	.line {
		width: 2px;
		height: var(--space-lg);
	}

	.line-dashed {
		background: none;
		border-left: 2px dashed var(--border-default);
		width: 0;
		height: var(--space-lg);
	}

	.marker-text {
		font-size: var(--text-sm);
		font-weight: var(--weight-semibold);
		color: var(--text-primary);
	}

	.walk-text {
		font-size: var(--text-sm);
		color: var(--text-muted);
	}

	.stop-line {
		display: flex;
		align-items: center;
		gap: var(--space-sm);
		min-width: 0;
	}

	.stop-code {
		font-family: var(--font-mono);
		font-size: var(--text-sm);
		font-weight: var(--weight-bold);
		flex-shrink: 0;
	}

	.stop-name {
		font-size: var(--text-sm);
		color: var(--text-secondary);
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}


</style>
