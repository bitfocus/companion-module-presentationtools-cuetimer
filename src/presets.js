import { availableDevices, slots, predefinedSlots, selectDevice } from './devices.js'
import icons from './icons.js'
import { ALL_CAPABILITIES } from './state.js'
import { getTimerPresets } from './timer-presets.js'

/**
 * @param instanceLabel the connection label, for variable references in preset text
 * @param capabilities what the connected CueTimer offers; presets needing more are left out
 * @param timers timers from the current snapshot, in cue-list order
 * @param devices normalized rows for the selected cue list
 */
export function getPresets(
	instanceLabel,
	capabilities = ALL_CAPABILITIES,
	timers = [],
	devices = null,
	registeredSlots = [],
	virtualSlots = [],
) {
	// API 2.x: presets are declared per section; a section's preset ids are the keys of its presets object
	const sections = [
		{
			id: 'commands',
			name: 'Commands',
			presets: {
				FireNext: {
					type: 'simple',
					name: 'Start',
					style: {
						bgcolor: 0,

						png64: icons.FireNext,
						pngalignment: 'center:top',

						text: 'Start',
						alignment: 'center:bottom',
						size: '14',
						color: 16777215,
					},
					steps: [
						{
							down: [{ actionId: 'FireNext', options: {} }],
							up: [],
						},
					],
					feedbacks: [],
				},
				CueNext: {
					type: 'simple',
					name: 'Stop',
					style: {
						bgcolor: 0,

						png64: icons.CueNext,
						pngalignment: 'center:top',

						text: 'Stop',
						alignment: 'center:bottom',
						size: '14',
						color: 16777215,
					},
					steps: [
						{
							down: [{ actionId: 'CueNext', options: {} }],
							up: [],
						},
					],
					feedbacks: [],
				},
				Pause: {
					type: 'simple',
					name: 'Pause',
					style: {
						bgcolor: 0,

						png64: icons.Pause,
						pngalignment: 'center:top',

						text: 'Pause',
						alignment: 'center:bottom',
						size: '14',
						color: 16777215,
					},
					steps: [
						{
							down: [{ actionId: 'Pause', options: {} }],
							up: [],
						},
					],
					feedbacks: [
						{
							feedbackId: 'status',
							options: {
								Key: 'Pause',
							},
							style: {
								color: 16777215,
								bgcolor: 16753920,
							},
						},
					],
				},
				Restart: {
					type: 'simple',
					name: 'Restart',
					style: {
						bgcolor: 0,

						png64: icons.Restart,
						pngalignment: 'center:top',

						text: 'Restart',
						alignment: 'center:bottom',
						size: '14',
						color: 16777215,
					},
					steps: [
						{
							down: [{ actionId: 'Restart', options: {} }],
							up: [],
						},
					],
					feedbacks: [],
				},
				Undo: {
					type: 'simple',
					name: 'Undo',
					style: {
						bgcolor: 0,

						png64: icons.Undo,
						pngalignment: 'center:top',

						text: 'Undo',
						alignment: 'center:bottom',
						size: '14',
						color: 16777215,
					},
					steps: [
						{
							down: [{ actionId: 'Undo', options: {} }],
							up: [],
						},
					],
					feedbacks: [],
				},
				AddSpeed: {
					type: 'simple',
					name: 'Increase speed by 5%',
					style: {
						bgcolor: 0,

						png64: icons.AddSpeed,
						pngalignment: 'center:top',

						text: 'Speed',
						alignment: 'center:bottom',
						size: '14',
						color: 16777215,
					},
					steps: [
						{
							down: [{ actionId: 'AddSpeed', options: {} }],
							up: [],
						},
					],
					feedbacks: [],
				},
				SubSpeed: {
					type: 'simple',
					name: 'Decrease speed by 5%',
					style: {
						bgcolor: 0,

						png64: icons.SubSpeed,
						pngalignment: 'center:top',

						text: 'Speed',
						alignment: 'center:bottom',
						size: '14',
						color: 16777215,
					},
					steps: [
						{
							down: [{ actionId: 'SubSpeed', options: {} }],
							up: [],
						},
					],
					feedbacks: [],
				},
				AddMinute: {
					type: 'simple',
					name: 'Add 1 Minute',
					style: {
						bgcolor: 0,

						png64: icons.AddMinute,
						pngalignment: 'center:top',

						text: 'Minute',
						alignment: 'center:bottom',
						size: '14',
						color: 16777215,
					},
					steps: [
						{
							down: [{ actionId: 'AddMinute', options: {} }],
							up: [],
						},
					],
					feedbacks: [],
				},
				SubMinute: {
					type: 'simple',
					name: 'Subtract 1 Minute',
					style: {
						bgcolor: 0,

						png64: icons.SubMinute,
						pngalignment: 'center:top',

						text: 'Minute',
						alignment: 'center:bottom',
						size: '14',
						color: 16777215,
					},
					steps: [
						{
							down: [{ actionId: 'SubMinute', options: {} }],
							up: [],
						},
					],
					feedbacks: [],
				},
				Blackout: {
					type: 'simple',
					name: 'Blackout',
					style: {
						bgcolor: 0,

						png64: icons.Blackout,
						pngalignment: 'center:top',

						text: 'Blackout',
						alignment: 'center:bottom',
						size: '14',
						color: 16777215,
					},
					steps: [
						{
							down: [{ actionId: 'Blackout', options: {} }],
							up: [],
						},
					],
					feedbacks: [
						{
							feedbackId: 'status',
							options: {
								Key: 'Blackout',
							},
							style: {
								color: 16777215,
								bgcolor: 16753920,
							},
						},
					],
				},
				Clock: {
					type: 'simple',
					name: 'Clock',
					style: {
						bgcolor: 0,

						png64: icons.Clock,
						pngalignment: 'center:top',

						text: 'Clock',
						alignment: 'center:bottom',
						size: '14',
						color: 16777215,
					},
					steps: [
						{
							down: [{ actionId: 'Clock', options: {} }],
							up: [],
						},
					],
					feedbacks: [
						{
							feedbackId: 'status',
							options: {
								Key: 'Clock',
							},
							style: {
								color: 16777215,
								bgcolor: 16753920,
							},
						},
					],
				},
				Message: {
					type: 'simple',
					name: 'Message',
					style: {
						bgcolor: 0,

						png64: icons.Message,
						pngalignment: 'center:top',

						text: 'Message',
						alignment: 'center:bottom',
						size: '14',
						color: 16777215,
					},
					steps: [
						{
							down: [{ actionId: 'Message', options: {} }],
							up: [],
						},
					],
					feedbacks: [
						{
							feedbackId: 'status',
							options: {
								Key: 'Message',
							},
							style: {
								color: 16777215,
								bgcolor: 16753920,
							},
						},
					],
				},
				Fullscreen: {
					type: 'simple',
					requires: 'outputs',
					name: 'Full Screen',
					style: {
						bgcolor: 0,
						text: 'FullScreen',
						alignment: 'center:bottom',
						png64: icons.Fullscreen,
						pngalignment: 'center:center',
						size: '14',
						color: 16777215,
					},
					steps: [
						{
							down: [{ actionId: 'Fullscreen', options: { Key: 'toggle' } }],
							up: [],
						},
					],
					feedbacks: [
						{
							feedbackId: 'status',
							options: {
								Key: 'Fullscreen',
							},
							style: {
								color: 16777215,
								bgcolor: 16753920,
							},
						},
					],
				},
				Preview: {
					type: 'simple',
					requires: 'outputs',
					name: 'Preview',
					style: {
						bgcolor: 0,
						text: 'Preview window',
						alignment: 'center:bottom',
						png64: icons.Preview,
						pngalignment: 'center:center',
						size: '14',
						color: 16777215,
					},
					steps: [
						{
							down: [{ actionId: 'Preview', options: { Key: 'toggle' } }],
							up: [],
						},
					],
					feedbacks: [
						{
							feedbackId: 'status',
							options: {
								Key: 'Preview',
							},
							style: {
								color: 16777215,
								bgcolor: 16753920,
							},
						},
					],
				},
				Presenter: {
					type: 'simple',
					requires: 'outputs',
					name: 'Presenter',
					style: {
						bgcolor: 0,
						text: 'Presenter window',
						alignment: 'center:bottom',
						png64: icons.Presenter,
						pngalignment: 'center:center',
						size: '14',
						color: 16777215,
					},
					steps: [
						{
							down: [{ actionId: 'Presenter', options: { Key: 'toggle' } }],
							up: [],
						},
					],
					feedbacks: [
						{
							feedbackId: 'status',
							options: {
								Key: 'Presenter',
							},
							style: {
								color: 16777215,
								bgcolor: 16753920,
							},
						},
					],
				},
				MultitimerPreview: {
					type: 'simple',
					requires: 'outputs',
					name: 'Multitimer Preview',
					style: {
						bgcolor: 0,
						text: 'Multitimer Preview',
						alignment: 'center:bottom',
						png64: icons.Multitimer,
						pngalignment: 'center:center',
						size: '14',
						color: 16777215,
					},
					steps: [
						{
							down: [{ actionId: 'MultitimerPreview', options: { Key: 'toggle' } }],
							up: [],
						},
					],
					feedbacks: [
						{
							feedbackId: 'status',
							options: {
								Key: 'MultitimerPreview',
							},
							style: {
								color: 16777215,
								bgcolor: 16753920,
							},
						},
					],
				},
				MultitimerFullscreen: {
					type: 'simple',
					requires: 'outputs',
					name: 'Multitimer Fullscreen',
					style: {
						bgcolor: 0,
						text: 'Multitimer Fullscreen',
						alignment: 'center:bottom',
						png64: icons.Multitimer,
						pngalignment: 'center:center',
						size: '14',
						color: 16777215,
					},
					steps: [
						{
							down: [{ actionId: 'MultitimerFullscreen', options: { Key: 'toggle' } }],
							up: [],
						},
					],
					feedbacks: [
						{
							feedbackId: 'status',
							options: {
								Key: 'MultitimerFullscreen',
							},
							style: {
								color: 16777215,
								bgcolor: 16753920,
							},
						},
					],
				},
				MultitimerNDI: {
					type: 'simple',
					requires: 'outputs',
					name: 'Multitimer NDI',
					style: {
						bgcolor: 0,
						text: 'Multitimer NDI',
						alignment: 'center:bottom',
						png64: icons.Multitimer,
						pngalignment: 'center:center',
						size: '14',
						color: 16777215,
					},
					steps: [
						{
							down: [{ actionId: 'MultitimerNDI', options: {} }],
							up: [],
						},
					],
					feedbacks: [
						{
							feedbackId: 'status',
							options: {
								Key: 'MultitimerNDI',
							},
							style: {
								color: 16777215,
								bgcolor: 16753920,
							},
						},
					],
				},
				NDI: {
					type: 'simple',
					requires: 'outputs',
					name: 'NDI',
					style: {
						bgcolor: 0,
						text: 'NDI',
						alignment: 'center:center',
						size: '30',
						color: 16777215,
					},
					steps: [
						{
							down: [{ actionId: 'NDI', options: {} }],
							up: [],
						},
					],
					feedbacks: [
						{
							feedbackId: 'status',
							options: {
								Key: 'NDI',
							},
							style: {
								color: 16777215,
								bgcolor: 16753920,
							},
						},
					],
				},
				STM: {
					type: 'simple',
					name: 'Single Mode',
					style: {
						bgcolor: 0,
						text: 'Single Mode',
						alignment: 'center:center',
						size: '18',
						color: 16777215,
					},
					steps: [
						{
							down: [{ actionId: 'STM', options: {} }],
							up: [],
						},
					],
					feedbacks: [
						{
							feedbackId: 'status',
							options: {
								Key: 'STM',
							},
							style: {
								color: 16777215,
								bgcolor: 16753920,
							},
						},
					],
				},
				MoveNextUp: {
					type: 'simple',
					name: 'Move Next Up',
					style: {
						bgcolor: 0,

						png64: icons.Up,
						pngalignment: 'center:center',
						text: '',
						size: 14,
						color: 16777215,
					},
					steps: [
						{
							down: [{ actionId: 'MoveNextUp', options: {} }],
							up: [],
						},
					],
					feedbacks: [],
				},
				MoveNextDown: {
					type: 'simple',
					name: 'Move Next Down',
					style: {
						bgcolor: 0,

						png64: icons.Down,
						pngalignment: 'center:center',
						text: '',
						size: 14,
						color: 16777215,
					},
					steps: [
						{
							down: [{ actionId: 'MoveNextDown', options: {} }],
							up: [],
						},
					],
					feedbacks: [],
				},
				CueCurrent: {
					type: 'simple',
					name: 'Stop and go back',
					style: {
						bgcolor: 0,

						png64: icons.CueCurrent,
						pngalignment: 'center:top',

						text: 'Stop and go back',
						alignment: 'center:bottom',
						size: 7,
						color: 16777215,
					},
					steps: [
						{
							down: [{ actionId: 'CueCurrent', options: {} }],
							up: [],
						},
					],
					feedbacks: [],
				},
				SetDuration: {
					type: 'simple',
					name: 'Set Duration',
					notes: 'Set the duration option as hh:mm:ss. Applies to the running timer, or the next one when idle.',
					style: {
						bgcolor: 0,
						text: 'Set Duration',
						alignment: 'center:center',
						size: '14',
						color: 16777215,
					},
					steps: [
						{
							down: [
								{
									actionId: 'SetDuration',
									options: {
										Key: '00:10:00',
									},
								},
							],
							up: [],
						},
					],
					feedbacks: [],
				},
				AddXMinutes: {
					type: 'simple',
					name: 'Add X Minutes',
					style: {
						bgcolor: 0,
						text: 'Add X Minutes',
						alignment: 'center:center',
						size: '14',
						color: 16777215,
					},
					steps: [
						{
							down: [
								{
									actionId: 'AddXMinutes',
									options: {
										Key: '1',
									},
								},
							],
							up: [],
						},
					],
					feedbacks: [],
				},
				SubXMinutes: {
					type: 'simple',
					name: 'Subtract X Minutes',
					style: {
						bgcolor: 0,
						text: 'Subtract X Minutes',
						alignment: 'center:center',
						size: '14',
						color: 16777215,
					},
					steps: [
						{
							down: [
								{
									actionId: 'SubXMinutes',
									options: {
										Key: '1',
									},
								},
							],
							up: [],
						},
					],
					feedbacks: [],
				},
				InitList: {
					type: 'simple',
					name: 'Initialize List',
					style: {
						bgcolor: 0,
						text: 'Initialize List',
						alignment: 'center:center',
						size: '14',
						color: 16777215,
					},
					steps: [
						{
							down: [{ actionId: 'InitList', options: {} }],
							up: [],
						},
					],
					feedbacks: [],
				},
			},
		},
		{
			id: 'set-duration',
			name: 'Set duration',
			presets: durationPresets(),
		},
		{
			id: 'list-control',
			name: 'List control',
			presets: {
				PrevList: {
					type: 'simple',
					requires: 'lists',
					name: 'Selects previous list',
					style: {
						bgcolor: 0,
						text: 'Prev list',
						alignment: 'center:center',
						size: '14',
						color: 16777215,
					},
					steps: [
						{
							down: [{ actionId: 'ActivatePreviousList', options: {} }],
							up: [],
						},
					],
					feedbacks: [],
				},
				NextList: {
					type: 'simple',
					requires: 'lists',
					name: 'Selects next list',
					style: {
						bgcolor: 0,
						text: 'Next list',
						alignment: 'center:center',
						size: '14',
						color: 16777215,
					},
					steps: [
						{
							down: [{ actionId: 'ActivateNextList', options: {} }],
							up: [],
						},
					],
					feedbacks: [],
				},
				...listPresets(instanceLabel),
			},
		},
		{
			id: 'feedbacks',
			name: 'Feedbacks',
			presets: {
				Hours: {
					type: 'simple',
					name: 'Hours',
					style: {
						bgcolor: 0,
						text: `$(${instanceLabel}:hours)`,
						alignment: 'center:center',
						size: 'auto',
						color: 16777215,
					},
					steps: [
						{
							down: [],
							up: [],
						},
					],
					feedbacks: [
						{
							feedbackId: 'colors',
							options: {},
						},
					],
				},
				Minutes: {
					type: 'simple',
					name: 'Minutes',
					style: {
						bgcolor: 0,
						text: `$(${instanceLabel}:minutes)`,
						alignment: 'center:center',
						size: 'auto',
						color: 16777215,
					},
					steps: [
						{
							down: [],
							up: [],
						},
					],
					feedbacks: [
						{
							feedbackId: 'colors',
							options: {},
						},
					],
				},
				Seconds: {
					type: 'simple',
					name: 'Seconds',
					style: {
						bgcolor: 0,
						text: `$(${instanceLabel}:seconds)`,
						alignment: 'center:center',
						size: 'auto',
						color: 16777215,
					},
					steps: [
						{
							down: [],
							up: [],
						},
					],
					feedbacks: [
						{
							feedbackId: 'colors',
							options: {},
						},
					],
				},

				Name: {
					type: 'simple',
					name: 'Name',
					style: {
						bgcolor: 0,
						text: `$(${instanceLabel}:name)`,
						alignment: 'center:center',
						size: 'auto',
						color: 16777215,
					},
					steps: [
						{
							down: [],
							up: [],
						},
					],
					feedbacks: [
						{
							feedbackId: 'colors',
							options: {},
						},
					],
				},
				Speed: {
					type: 'simple',
					name: 'Speed',
					style: {
						bgcolor: 0,
						text: `Speed\\n\\n$(${instanceLabel}:speed)%`,
						alignment: 'center:center',
						size: '14',
						color: 16777215,
					},
					steps: [
						{
							down: [],
							up: [],
						},
					],
					feedbacks: [],
				},
				EndTime: {
					type: 'simple',
					name: 'End Time',
					style: {
						bgcolor: 0,
						text: `End Time\\n\\n$(${instanceLabel}:endTime)`,
						alignment: 'center:center',
						size: '14',
						color: 16777215,
					},
					steps: [
						{
							down: [],
							up: [],
						},
					],
					feedbacks: [],
				},
				NextName: {
					type: 'simple',
					name: 'Next name',
					style: {
						bgcolor: 0,
						text: `Next:\\n$(${instanceLabel}:nextTimerName)`,
						alignment: 'center:center',
						size: '14',
						color: 16777215,
					},
					steps: [
						{
							down: [],
							up: [],
						},
					],
					feedbacks: [],
				},
				NextDuration: {
					type: 'simple',
					name: 'Next duration',
					style: {
						bgcolor: 0,
						text: `Next:\\n\\n$(${instanceLabel}:nextTimerDuration)`,
						alignment: 'center:center',
						size: '14',
						color: 16777215,
					},
					steps: [
						{
							down: [],
							up: [],
						},
					],
					feedbacks: [],
				},
				ScheduleOffset: {
					type: 'simple',
					name: 'Schedule Offset',
					style: {
						bgcolor: 0,
						text: `$(${instanceLabel}:scheduleOffset)`,
						alignment: 'center:center',
						size: '14',
						color: 16777215,
					},
					steps: [
						{
							down: [],
							up: [],
						},
					],
					feedbacks: [],
				},
				scheduleOffsetStatus: {
					type: 'simple',
					name: 'Schedule Offset Status',
					style: {
						bgcolor: 0,
						text: `$(${instanceLabel}:scheduleOffsetStatus)`,
						alignment: 'center:center',
						size: '18',
						color: 16777215,
					},
					steps: [
						{
							down: [],
							up: [],
						},
					],
					feedbacks: [],
				},
				timerState: {
					type: 'simple',
					name: 'Timer State',
					style: {
						bgcolor: 0,
						text: `$(${instanceLabel}:state)`,
						alignment: 'center:center',
						// "overtime" breaks over two lines at 18
						size: '16',
						color: 16777215,
					},
					steps: [
						{
							down: [],
							up: [],
						},
					],
					feedbacks: [
						{
							feedbackId: 'timerState',
							options: {
								Key: 'overtime',
							},
							style: {
								color: 16777215,
								bgcolor: 16711680,
							},
						},
					],
				},
			},
		},
	]

	// A preset marked `requires` only appears when the connected CueTimer has that capability
	const available = sections
		.map(({ id, name, presets }) => ({
			id,
			name,
			presets: Object.fromEntries(
				Object.entries(presets)
					.filter(([, preset]) => !preset.requires || capabilities.includes(preset.requires))
					.map(([key, { requires: _requires, ...preset }]) => [key, preset]),
			),
		}))
		.filter((section) => Object.keys(section.presets).length > 0)

	const structure = available.map(({ id, name, presets }) => ({ id, name, definitions: Object.keys(presets) }))
	const timerPresets = ['start', 'cue'].map((mode) => getTimerPresets(timers, mode))
	structure.splice(1, 0, ...timerPresets.map(({ section }) => section))
	const monitors = devicePresets(instanceLabel)
	structure.push(deviceSection(devices, registeredSlots, virtualSlots))
	return {
		structure,
		presets: Object.assign(
			{},
			...available.map((section) => section.presets),
			...timerPresets.map(({ presets }) => presets),
			monitors,
		),
	}
}

function durationPresets() {
	const minutes = [
		...Array.from({ length: 20 }, (_, i) => i + 1),
		...Array.from({ length: 14 }, (_, i) => 25 + i * 5),
		120,
		150,
		180,
		210,
		240,
		270,
		300,
	]
	const durations = [15, 30, ...minutes.map((value) => value * 60)]
	return Object.fromEntries(
		durations.map((totalSeconds) => {
			const totalMinutes = Math.floor(totalSeconds / 60)
			const hours = Math.floor(totalMinutes / 60)
			const remainder = totalMinutes % 60
			const label =
				totalSeconds < 60
					? `${totalSeconds} sec`
					: totalMinutes < 60
						? `${totalMinutes} min`
						: `${hours}h${remainder ? ` ${remainder}m` : ''}`
			const duration = [hours, remainder, totalSeconds % 60].map((value) => String(value).padStart(2, '0')).join(':')
			// Preserve existing minute preset IDs so linked buttons keep their source.
			const id = totalSeconds < 60 ? `SetDuration${totalSeconds}Seconds` : `SetDuration${totalMinutes}Minutes`
			return [
				id,
				{
					type: 'layered',
					name: `Set duration: ${label}`,
					notes: `Set the duration to ${label}. Applies to the running timer, or the next one when idle.`,
					elements: [
						{ type: 'box', id: 'background', x: 0, y: 0, width: 100, height: 100, color: 0x153e60 },
						{
							type: 'text',
							id: 'heading',
							text: 'Set\nduration',
							x: 4,
							y: 4,
							width: 92,
							height: 32,
							fontsize: 40,
							fontsizeAllowShrink: true,
							color: 0xb8cddd,
							halign: 'center',
							valign: 'center',
						},
						{
							type: 'text',
							id: 'duration',
							text: label,
							x: 4,
							y: 38,
							width: 92,
							height: 56,
							fontsize: 63,
							fontsizeAllowShrink: true,
							weight: 'bold',
							color: 0xffffff,
							halign: 'center',
							valign: 'center',
						},
					],
					steps: [{ down: [{ actionId: 'SetDuration', options: { Key: duration } }], up: [] }],
					feedbacks: [],
				},
			]
		}),
	)
}

// Presets "Selects List 1" … "Selects List 10", generated from one template
function listPresets(instanceLabel) {
	const presets = {}
	for (let i = 1; i <= 10; i++) {
		presets[`List${i}`] = {
			type: 'simple',
			requires: 'lists',
			name: `Selects List ${i}`,
			style: {
				bgcolor: 0,
				text: `$(${instanceLabel}:list_${i}_name)`,
				alignment: 'center:center',
				size: '14',
				color: 16777215,
			},
			steps: [
				{
					down: [{ actionId: 'ActivateListByNumber', options: { Key: String(i) } }],
					up: [],
				},
			],
			feedbacks: [
				{
					feedbackId: 'activeList',
					options: {
						Key: String(i),
					},
					style: {
						color: 16777215,
						bgcolor: '#9A9A00',
					},
				},
			],
		}
	}

	return presets
}

// Older engines only provide live matches. Keep the preset value stable through assignment.
function storedDevices(devices, registeredSlots = [], virtualSlots = []) {
	return slots
		.filter(
			(n) => registeredSlots.includes(n) || selectDevice({ devices }, { device: 'slot' + n }).state === 'Connected',
		)
		.map((n) => {
			const pending = virtualSlots.find((r) => r.slot === n)
			return { name: pending ? (pending.name || 'Device ' + n) + ' · Virtual #' + n : 'Device ' + n, value: String(n) }
		})
}

export function devicePresetKey(devices, registeredSlots, virtualSlots) {
	return JSON.stringify([availableDevices(devices).length, storedDevices(devices, registeredSlots, virtualSlots)])
}

function deviceSection(devices, registeredSlots, virtualSlots) {
	const positions = availableDevices(devices).map((_, i) => ({
		name: 'Available device ' + (i + 1),
		value: String(i + 1),
	}))
	const definitions = [
		{
			id: 'available-devices',
			type: 'template',
			name: 'Available devices',
			description:
				'Buttons follow positions on this cue list. When a device leaves, the following devices move up. Edit device_index under Preset variables to prepare more buttons.',
			presetId: 'DeviceByIndex',
			templateVariableName: 'device_index',
			templateValues: positions.length ? positions : [{ name: 'Set index', value: '' }],
		},
		{
			id: 'device-manual-id',
			type: 'template',
			name: 'Registered devices',
			description:
				'These buttons follow fixed Companion numbers. Set device_id under Preset variables to monitor any number from 1 to 99, even before registration.',
			presetId: 'DeviceById',
			templateVariableName: 'device_id',
			templateValues: [{ name: 'Set device ID', value: '' }, ...storedDevices(devices, registeredSlots, virtualSlots)],
		},
	]
	return { id: 'devices', name: 'Devices', definitions }
}

function layeredDevicePreset(name, feedbackId, option, variable) {
	const layers = ['top', 'center', 'bottom']
	const bounds = { x: 0, y: 0, width: 100, height: 100 }
	return {
		type: 'layered',
		name,
		steps: [{ down: [], up: [] }],
		elements: [
			{ type: 'box', id: 'background', ...bounds, color: 0x283848 },
			...layers.map((layer) => ({
				type: 'image',
				id: layer,
				...bounds,
				base64Image: null,
				fillMode: 'fit',
				halign: 'center',
				valign: layer,
			})),
			{
				type: 'text',
				id: 'placeholder',
				...bounds,
				text: name,
				color: 0xffffff,
				fontsize: 45,
				fontsizeAllowShrink: true,
				halign: 'center',
				valign: 'center',
			},
		],
		feedbacks: layers.map((layer) => ({
			feedbackId,
			options: { [option]: { isExpression: true, value: '$(local:' + variable + ')' }, layer },
			styleOverrides: [
				{ elementId: layer, elementProperty: 'base64Image', override: 'png64' },
				// Only one feedback owns the empty, unknown and setup messages.
				...(layer === 'center'
					? [
							{ elementId: 'placeholder', elementProperty: 'text', override: 'text' },
							{ elementId: 'background', elementProperty: 'color', override: 'bgcolor' },
						]
					: []),
			],
		})),
	}
}

function devicePresets(label) {
	const preset = (name, text, feedbacks) => ({
		type: 'simple',
		name,
		style: { text, color: 0xffffff, bgcolor: 0x283848, size: 'auto', alignment: 'center:center' },
		steps: [{ down: [], up: [] }],
		feedbacks,
	})
	const panel = (name, device) =>
		preset(name, name, [
			{ feedbackId: 'devicePanel', options: { device, deviceType: 'mobile', deviceView: 'any', deviceIndex: 1 } },
		])
	const warning = (feedbackId, options = {}, bgcolor = 0xb62832) => ({
		feedbackId,
		options,
		style: { bgcolor, color: 0xffffff },
	})
	const variable = (id) => '$(' + label + ':' + id + ')'
	return {
		DeviceByIndex: {
			...layeredDevicePreset('Set index', 'devicePanelByIndex', 'index', 'device_index'),
			notes:
				'Set device_index under Preset variables to follow a position in the current list of connected devices, starting at 1.',
			localVariables: [
				{ variableType: 'simple', variableName: 'device_index', headline: 'Device index', startupValue: '' },
			],
		},
		DeviceById: {
			...layeredDevicePreset('Set device ID', 'devicePanelById', 'id', 'device_id'),
			notes:
				'Set device_id under Preset variables to monitor a Companion number (1–99). This does not register a device.',
			localVariables: [
				{ variableType: 'simple', variableName: 'device_id', headline: 'Device ID (1–99)', startupValue: '' },
			],
		},
		// Keep the sources of existing linked buttons even when hidden from the picker.
		...Object.fromEntries(predefinedSlots.map((n) => ['Device' + n, panel('Device ' + n, 'slot' + n)])),
		FirstMobile: panel('First mobile device', 'auto'),
		DisplayCount: preset('Connected displays', 'Displays\n' + variable('connected_displays'), [
			warning('deviceCount', { kind: 'displays', comparison: '=', threshold: 0 }),
		]),
		LowestBattery: preset(
			'Lowest charge on battery',
			'Lowest %\n' + variable('lowest_battery') + '\n' + variable('lowest_battery_device'),
			[warning('anyLowBattery', { threshold: 20 }, 0x975600), warning('anyLowBattery', { threshold: 9 })],
		),
		DeviceWarnings: preset(
			'Device warnings',
			'Offline ' +
				variable('disconnected_devices') +
				'\nStalled ' +
				variable('device_render_errors') +
				'\nLow ' +
				variable('low_battery_devices'),
			[warning('anyLowBattery', { threshold: 20 }, 0x975600), warning('anyDisconnected'), warning('anyRenderError')],
		),
	}
}
