import { deviceFeedbacks } from './device-feedbacks.js'
import { combineRgb } from '@companion-module/base'
import { getListNumberedChoices } from './choices.js'
import { BUTTON_STATES, TIMER_STATES, hexToRgb } from './utils.js'

/**
 * The timer with this visible ID: as typed, else trimmed as the ID actions trim it.
 * Own keys only, so "constructor" is no timer.
 */
function timerById(ctx, rawId) {
	const typed = String(rawId ?? '')
	for (const id of [typed, typed.trim()]) {
		if (id && Object.hasOwn(ctx.timers, id)) return ctx.timers[id]
	}
	return undefined
}

/** Display text for the ID presets; keep legacy variables and text feedbacks unchanged. */
function timerDisplayValue(ctx, rawId, field) {
	const id = String(rawId ?? '').trim()
	if (!id) return 'Set timer ID'
	const timer = timerById(ctx, rawId)
	if (timer) {
		const value = timer[field] ?? ''
		return field === 'name' && !value.trim() ? 'Unnamed timer' : value
	}
	return `ID: ${id}\n${ctx.snapshot === null ? 'Offline' : 'Not found'}`
}

/** @param ctx the instance, or a plain stub with the same fields (tests) */
export function getFeedbackDefinitions(ctx) {
	const idOption = {
		type: 'textinput',
		label: 'ID',
		id: 'Key',
		default: '',
	}

	return {
		...deviceFeedbacks(ctx),
		timerNameValue: {
			type: 'value',
			name: 'ID timer Name value',
			description: 'Timer name, or an ID/status message when unavailable, for a local variable.',
			options: [idOption],
			callback: (feedback) => timerDisplayValue(ctx, feedback.options.Key, 'name'),
		},
		timerDurationValue: {
			type: 'value',
			name: 'ID timer Duration value',
			description: 'Timer duration, or an ID/status message when unavailable, for a local variable.',
			options: [idOption],
			callback: (feedback) => timerDisplayValue(ctx, feedback.options.Key, 'duration'),
		},
		colors: {
			type: 'advanced',
			name: 'Main counter Colors from timer',
			description: 'Foreground and background colors of the timer',
			options: [],
			affectedProperties: ['color', 'bgcolor'],
			callback: () => ({ color: ctx.fgColor, bgcolor: ctx.bgColor }),
		},
		status: {
			type: 'boolean',
			name: 'Main counter Background Color',
			description: 'Background color of button, based on its status',
			options: [
				{
					type: 'dropdown',
					label: 'Source',
					id: 'Key',
					default: 'Fullscreen',
					choices: BUTTON_STATES,
				},
			],
			defaultStyle: {
				color: combineRgb(255, 255, 255),
				bgcolor: combineRgb(255, 165, 0),
			},
			callback: (feedback) => !!ctx.buttonStates[feedback.options.Key],
		},
		timerState: {
			type: 'boolean',
			name: 'Timer state',
			description: 'Change the style while the timer is in the chosen state',
			options: [
				{
					type: 'dropdown',
					label: 'State',
					id: 'Key',
					default: 'overtime',
					choices: TIMER_STATES,
				},
			],
			defaultStyle: {
				color: combineRgb(255, 255, 255),
				bgcolor: combineRgb(255, 0, 0),
			},
			// Empty with an older CueTimer or without a connection: no state matches
			callback: (feedback) => !!ctx.timerState && ctx.timerState === feedback.options.Key,
		},
		timerName: {
			type: 'advanced',
			name: 'ID timer Name',
			description: 'Timer Name with ID',
			options: [idOption],
			affectedProperties: ['text'],
			callback: (feedback) => {
				const timer = timerById(ctx, feedback.options.Key)
				return timer ? { text: timer.name } : {}
			},
		},
		timerDuration: {
			type: 'advanced',
			name: 'ID timer Duration',
			description: 'Timer Duration with ID',
			options: [idOption],
			affectedProperties: ['text'],
			callback: (feedback) => {
				const timer = timerById(ctx, feedback.options.Key)
				return timer ? { text: timer.duration } : {}
			},
		},
		timerBackground: {
			type: 'advanced',
			name: 'ID timer Background',
			description: 'Timer Background with ID',
			options: [idOption],
			affectedProperties: ['bgcolor'],
			callback: (feedback) => {
				const timer = timerById(ctx, feedback.options.Key)
				const rgb = timer ? hexToRgb(String(timer.bg).substr(1)) : null
				return { bgcolor: rgb ? combineRgb(rgb.r, rgb.g, rgb.b) : combineRgb(0, 0, 0) }
			},
		},
		activeList: {
			type: 'boolean',
			name: 'Active List',
			description: 'If list is active, change the style',
			options: [
				{
					type: 'dropdown',
					label: 'List Number',
					id: 'Key',
					default: '1',
					choices: getListNumberedChoices(ctx),
				},
			],
			defaultStyle: {
				color: combineRgb(255, 255, 255),
				bgcolor: '#9A9A00',
			},
			callback: (feedback) => {
				const targetIndex = parseInt(feedback.options.Key, 10)
				return !!ctx.lists?.[targetIndex - 1]?.isActive
			},
		},
	}
}
