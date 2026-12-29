<script lang="ts">
	import type { StepInfo } from '../../routes/+page.server';
	import type { Departure } from '$lib/types';
	import type { Attachment } from 'svelte/attachments';
	import JourneyTimeline from './JourneyTimeline.svelte';

	interface Props {
		open: boolean;
		steps: StepInfo[];
		selectedDeparture: Departure | null;
		onClose?: () => void;
	}

	let { open, steps, selectedDeparture, onClose }: Props = $props();

	const syncOpenState: Attachment<HTMLDialogElement> = (dialog) => {
		$effect(() => {
			if (open && !dialog.open) {
				dialog.showModal();
			} else if (!open && dialog.open) {
				dialog.close();
			}
		});
	};

	function handleNativeClose() {
		if (open) onClose?.();
	}

	function handleDialogClick(event: MouseEvent) {
		if (event.target instanceof HTMLDialogElement) onClose?.();
	}

	function handleCloseClick() {
		onClose?.();
	}
</script>

<dialog
	{@attach syncOpenState}
	class="sheet"
	onclose={handleNativeClose}
	onclick={handleDialogClick}
>
	<div class="content" role="document">
		<div class="handle" aria-hidden="true"></div>
		<div class="header">
			<h2 class="title">Journey</h2>
			<button type="button" class="close" aria-label="Close journey" onclick={handleCloseClick}>
				×
			</button>
		</div>
		<div class="body">
			<JourneyTimeline {steps} {selectedDeparture} />
		</div>
	</div>
</dialog>

<style>
	.sheet {
		position: fixed;
		bottom: 0;
		left: 0;
		right: 0;
		margin: 0 auto;
		max-width: 420px;
		width: 100%;
		max-height: 80vh;
		padding: 0;
		border: none;
		background: transparent;
		overflow: visible;
	}

	.sheet::backdrop {
		background: rgba(0, 0, 0, 0.5);
	}

	.sheet[open] .content {
		transform: translateY(0);
	}

	.content {
		background: var(--bg-card);
		border-top-left-radius: var(--radius-xl);
		border-top-right-radius: var(--radius-xl);
		padding: var(--space-lg);
		max-height: 80vh;
		overflow-y: auto;
		transform: translateY(100%);
		transition: transform 0.25s cubic-bezier(0.2, 0, 0, 1);
		display: flex;
		flex-direction: column;
		gap: var(--space-md);
	}

	.handle {
		width: 40px;
		height: 4px;
		border-radius: var(--radius-full);
		background: var(--border-default);
		margin: 0 auto var(--space-sm);
	}

	.header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--space-md);
	}

	.title {
		font-size: var(--text-lg);
		font-weight: var(--weight-semibold);
		color: var(--text-primary);
		margin: 0;
	}

	.close {
		font-size: var(--text-2xl);
		line-height: 1;
		color: var(--text-secondary);
		padding: var(--space-xs) var(--space-sm);
		border-radius: var(--radius-md);
		transition: background var(--transition-fast), color var(--transition-fast);
	}

	.close:hover,
	.close:focus-visible {
		background: var(--bg-elevated);
		color: var(--text-primary);
	}

	.body {
		max-height: 60vh;
		overflow-y: auto;
	}
</style>
