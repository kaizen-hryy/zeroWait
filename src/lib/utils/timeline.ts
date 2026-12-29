import type { Departure } from '$lib/types';
import type { StepInfo } from '../../routes/+page.server';

export type TimelineEntryType = 'leave' | 'walk' | 'board' | 'alight' | 'arrive';

export interface TimelineEntry {
	timeSec: number;
	time: string;
	type: TimelineEntryType;
	step: StepInfo | null;
	stepIndex: number;
	label: string;
	stopCode?: string;
	stopName?: string;
	routeColor?: string;
	routeLabel?: string;
	durationMin?: number;
}

export function timeStrToSec(time: string): number {
	const [h, m, s] = time.split(':').map(Number);
	return h * 3600 + m * 60 + (s || 0);
}

export function fmtSec(sec: number): string {
	const h = Math.floor(sec / 3600) % 24;
	const m = Math.floor((sec % 3600) / 60);
	const ampm = h >= 12 ? 'PM' : 'AM';
	const h12 = h === 0 ? 12 : h > 12 ? h - 12 : h;
	return `${h12}:${String(m).padStart(2, '0')} ${ampm}`;
}

export function computeTimelineEntries(
	steps: StepInfo[],
	departure: Departure | null
): TimelineEntry[] {
	if (!departure?.leaveByTime) return [];

	const entries: TimelineEntry[] = [];
	let currentSec = timeStrToSec(departure.leaveByTime);
	const effectiveDepTime = departure.estimatedTime ?? departure.departureTime;
	let isFirstTransit = true;

	entries.push({
		timeSec: currentSec,
		time: fmtSec(currentSec),
		type: 'leave',
		step: null,
		stepIndex: -1,
		label: 'Leave'
	});

	for (let si = 0; si < steps.length; si++) {
		const step = steps[si];
		if (step.type === 'walk') {
			const min = step.minutes ?? 0;
			currentSec += min * 60;
			entries.push({
				timeSec: currentSec,
				time: fmtSec(currentSec),
				type: 'walk',
				step,
				stepIndex: si,
				label: step.description ?? 'Walk',
				durationMin: min
			});
		} else {
			if (step.maxWaitMinutes) currentSec += step.maxWaitMinutes * 60;

			if (isFirstTransit) {
				const depSec = timeStrToSec(effectiveDepTime);
				if (depSec > currentSec) currentSec = depSec;
				isFirstTransit = false;
			} else if (step.departures && step.departures.length > 0) {
				const next = step.departures.find((d) => timeStrToSec(d.departureTime) >= currentSec);
				if (next) {
					const depSec = timeStrToSec(next.estimatedTime ?? next.departureTime);
					if (depSec > currentSec) currentSec = depSec;
				}
			}

			entries.push({
				timeSec: currentSec,
				time: fmtSec(currentSec),
				type: 'board',
				step,
				stepIndex: si,
				label: `Board at ${step.stopName ?? 'stop'}`,
				stopCode: step.stopCode,
				stopName: step.stopName,
				routeColor: step.routeColor,
				routeLabel: step.routeLabel
			});

			if (step.rideMinutes) {
				currentSec += step.rideMinutes * 60;
				entries.push({
					timeSec: currentSec,
					time: fmtSec(currentSec),
					type: 'alight',
					step,
					stepIndex: si,
					label: `Alight at ${step.toStopName ?? 'destination'}`,
					stopCode: step.toStopCode,
					stopName: step.toStopName,
					routeColor: step.routeColor,
					durationMin: step.rideMinutes
				});
			}
		}
	}

	entries.push({
		timeSec: currentSec,
		time: fmtSec(currentSec),
		type: 'arrive',
		step: null,
		stepIndex: -1,
		label: 'Arrive'
	});

	return entries;
}
