<script lang="ts">
	import type { StepInfo } from '../../routes/+page.server';
	import type { Departure } from '$lib/types';
	import { computeTimelineEntries, type TimelineEntry } from '$lib/utils/timeline';

	interface Props {
		steps: StepInfo[];
		selectedDeparture: Departure | null;
		onExpand?: () => void;
	}

	let { steps, selectedDeparture, onExpand }: Props = $props();

	interface RibbonNode {
		entry: TimelineEntry;
		absorbedWalkMin: number;
	}

	const SHORT_WALK_MIN = 3;

	// Walks under SHORT_WALK_MIN minutes get absorbed into the next node's preceding
	// connector as a "+Nm walk" badge — keeps short transfers from cluttering the
	// ribbon while preserving longer walks as their own visible step.
	function buildNodes(entries: TimelineEntry[]): RibbonNode[] {
		const nodes: RibbonNode[] = [];
		let pendingWalkMin = 0;

		for (const entry of entries) {
			const isShortWalk = entry.type === 'walk' && (entry.durationMin ?? 0) < SHORT_WALK_MIN;
			if (isShortWalk) {
				pendingWalkMin += entry.durationMin ?? 0;
				continue;
			}
			nodes.push({ entry, absorbedWalkMin: pendingWalkMin });
			pendingWalkMin = 0;
		}

		if (pendingWalkMin > 0 && nodes.length > 0) {
			nodes[nodes.length - 1].absorbedWalkMin += pendingWalkMin;
		}

		return nodes;
	}

	let entries = $derived(computeTimelineEntries(steps, selectedDeparture));
	let nodes = $derived(buildNodes(entries));

	function connectorColor(prev: RibbonNode, next: RibbonNode): string | null {
		if (prev.entry.type === 'board' && next.entry.type === 'alight') {
			return prev.entry.routeColor ?? next.entry.routeColor ?? null;
		}
		return null;
	}

	function handleClick() {
		onExpand?.();
	}
</script>

{#if nodes.length > 0}
	<button type="button" class="ribbon" aria-label="View full journey" onclick={handleClick}>
		<div class="row">
			{#each nodes as node, i (i + ':' + node.entry.type + ':' + node.entry.stepIndex)}
			{@const isLast = i === nodes.length - 1}
			<div class="node">
				<div class="dot-row">
					{#if node.entry.type === 'leave'}
						<span class="icon" aria-hidden="true">🚶</span>
					{:else if node.entry.type === 'arrive'}
						<span class="icon" aria-hidden="true">🏁</span>
					{:else if node.entry.type === 'walk'}
						<span class="dot dot-walk"></span>
					{:else}
						<span class="dot dot-transit" style="background: #{node.entry.routeColor ?? '6c8cff'}"></span>
					{/if}
				</div>
				<span class="label">
					{#if node.entry.type === 'leave'}
						Leave
					{:else if node.entry.type === 'arrive'}
						Arrive
					{:else if node.entry.type === 'board'}
						{node.entry.stopCode ?? 'Board'}
					{:else if node.entry.type === 'alight'}
						{node.entry.stopCode ?? 'Alight'}
					{:else}
						Walk
					{/if}
				</span>
				<span class="time">{node.entry.time}</span>
			</div>
			{#if !isLast}
				{@const nextNode = nodes[i + 1]}
				{@const ridecolor = connectorColor(node, nextNode)}
				<div class="connector">
					<span
						class="line"
						style={ridecolor ? `background: #${ridecolor};` : ''}
						class:line-default={!ridecolor}
					></span>
					{#if nextNode.absorbedWalkMin > 0}
						<span class="badge">+{nextNode.absorbedWalkMin}m walk</span>
					{/if}
				</div>
			{/if}
		{/each}
		</div>
	</button>
{/if}

<style>
	.ribbon {
		display: block;
		width: 100%;
		background: var(--bg-card);
		border: 1px solid var(--border-default);
		border-radius: var(--radius-lg);
		padding: 0;
		overflow: hidden;
		cursor: pointer;
		color: inherit;
		text-align: left;
		transition: background var(--transition-fast);
	}

	.row {
		display: flex;
		align-items: center;
		padding: var(--space-md) var(--space-sm);
		padding-right: var(--space-lg);
		overflow-x: auto;
		overflow-y: hidden;
		scrollbar-width: none;
		-webkit-overflow-scrolling: touch;
		touch-action: pan-x;
		overscroll-behavior-x: contain;
	}

	.row::-webkit-scrollbar {
		display: none;
	}

	.ribbon:hover,
	.ribbon:focus-visible {
		background: var(--bg-elevated);
	}

	.ribbon:focus-visible {
		outline: 2px solid var(--accent);
		outline-offset: 2px;
	}

	.node {
		flex: 0 0 auto;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 2px;
		min-width: 0;
	}

	.dot-row {
		display: flex;
		align-items: center;
		justify-content: center;
		height: 16px;
	}

	.dot {
		width: 10px;
		height: 10px;
		border-radius: var(--radius-full);
		display: inline-block;
	}

	.dot-walk {
		background: var(--bg-primary);
		border: 2px solid var(--text-muted);
		width: 8px;
		height: 8px;
	}

	.dot-transit {
		border: none;
	}

	.icon {
		font-size: 14px;
		line-height: 1;
	}

	.label {
		font-size: var(--text-xs);
		color: var(--text-secondary);
		max-width: 64px;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.time {
		font-family: var(--font-mono);
		font-size: 10px;
		color: var(--text-muted);
	}

	.connector {
		flex: 1 1 auto;
		min-width: 8px;
		height: 16px;
		display: flex;
		align-items: center;
		justify-content: center;
		position: relative;
		padding: 0 var(--space-xs);
	}


	.line {
		display: block;
		width: 100%;
		height: 2px;
		border-radius: var(--radius-full);
	}

	.line-default {
		background: var(--border-default);
	}

	.badge {
		position: absolute;
		top: -8px;
		left: 50%;
		transform: translateX(-50%);
		font-size: 9px;
		font-family: var(--font-mono);
		color: var(--text-muted);
		background: var(--bg-card);
		padding: 1px var(--space-xs);
		border-radius: var(--radius-full);
		white-space: nowrap;
	}
</style>
