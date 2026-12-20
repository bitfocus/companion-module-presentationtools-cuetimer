import { devicePanel as panel, emptyDevicePanel } from './device-panel.js'
import {
	availableDevices,
	dropdown,
	lowBattery,
	matchesType,
	selectDevice,
	selectorFields,
	typeChoices,
	viewChoices,
} from './devices.js'

const red = 0xb62832
const amber = 0x975600
const green = 0x096445
const neutral = 0x283848

const panelLayer = dropdown('layer', 'Button layer', [
	{ id: 'full', label: 'Full button' },
	{ id: 'top', label: 'Number and power' },
	{ id: 'center', label: 'Device name' },
	{ id: 'bottom', label: 'Device type and view' },
])

const comparison = dropdown(
	'comparison',
	'Comparison',
	['<', '<=', '=', '>=', '>'].map((id) => ({ id, label: id })),
	{ default: '<=' },
)

function compare(actual, { comparison: op, threshold }) {
	if (actual == null) return false
	switch (op) {
		case '<':
			return actual < threshold
		case '<=':
			return actual <= threshold
		case '=':
			return actual === Number(threshold)
		case '>=':
			return actual >= threshold
		case '>':
			return actual > threshold
		default:
			return false
	}
}

const battery = { type: 'number', id: 'threshold', label: 'Battery percentage', min: 0, max: 100, step: 1, default: 20 }

function condition(name, options, color, test) {
	return {
		type: 'boolean',
		name,
		options,
		defaultStyle: { color: 0xffffff, bgcolor: color },
		callback: ({ options }) => test(options),
	}
}

export function deviceFeedbacks(ctx) {
	const selector = selectorFields(ctx)
	const selected = (options) => selectDevice(ctx, options)
	const any = (test) => ctx.devices?.some(test) ?? false
	return {
		deviceConnected: condition('Device connected', selector, green, (o) => selected(o).state === 'Connected'),
		deviceStatus: condition(
			'Device connection status',
			[
				...selector,
				dropdown(
					'state',
					'Status',
					['Offline', 'Virtual', 'Connected', 'Unknown', 'Unconfirmed', 'Conflict'].map((id) => ({ id, label: id })),
				),
			],
			red,
			(o) => selected(o).state === o.state,
		),
		deviceBattery: condition(
			'Device battery level',
			[
				...selector,
				comparison,
				battery,
				{ type: 'checkbox', id: 'onBattery', label: 'Only while on battery', default: true },
			],
			amber,
			(o) => {
				const r = selected(o)
				return (!o.onBattery || r.power === 'battery') && compare(r.battery, o)
			},
		),
		devicePower: condition(
			'Device power source',
			[
				...selector,
				dropdown('power', 'Source', [
					{ id: 'external', label: 'External power' },
					{ id: 'battery', label: 'Battery' },
				]),
			],
			green,
			(o) => selected(o).power === o.power,
		),
		deviceView: condition(
			'Device currently showing',
			[...selector, dropdown('view', 'View', viewChoices)],
			green,
			(o) => selected(o).view === o.view,
		),
		deviceRender: condition('Device rendering problem', selector, red, (o) => selected(o).view === 'stalled'),
		deviceCount: condition(
			'Connected device count',
			[
				dropdown('kind', 'Device type', [...typeChoices, { id: 'displays', label: 'All displays' }]),
				comparison,
				{ type: 'number', id: 'threshold', label: 'Count', min: 0, max: 999, step: 1, default: 0 },
			],
			red,
			(o) =>
				compare(
					ctx.devices?.filter(
						(r) => r.state !== 'Offline' && (o.kind === 'displays' ? r.display : matchesType(r, o.kind)),
					).length,
					o,
				),
		),
		anyLowBattery: condition('Any device low on battery', [battery], amber, (o) =>
			any((r) => lowBattery(r, o.threshold)),
		),
		anyDisconnected: condition('Any unexpected disconnection', [], red, () => any((r) => r.unexpected)),
		anyRenderError: condition('Any device rendering problem', [], red, () => any((r) => r.view === 'stalled')),
		devicePanelByIndex: {
			type: 'advanced',
			name: 'Available device by index',
			options: [{ type: 'textinput', id: 'index', label: 'Device index (starting at 1)', default: '1' }, panelLayer],
			affectedProperties: ['text', 'bgcolor', 'color', 'png64'],
			callback: ({ options }) => {
				const index = Number(options.index)
				if (!Number.isSafeInteger(index) || index < 1) return { text: 'Set index', bgcolor: neutral, color: 0xffffff }
				if (!ctx.devices) return { text: 'Index ' + index + '\nUnknown', bgcolor: neutral, color: 0xffffff }
				const row = availableDevices(ctx.devices)[index - 1]
				if (!row) return emptyDevicePanel(index, options.layer)
				return panel(row, undefined, options.layer)
			},
		},
		devicePanelById: {
			type: 'advanced',
			name: 'Device monitor by ID',
			options: [{ type: 'textinput', id: 'id', label: 'Companion number (1–99)', default: '' }, panelLayer],
			affectedProperties: ['text', 'bgcolor', 'color', 'png64'],
			callback: ({ options }) => {
				const id = String(options.id ?? '').trim()
				if (!/^[1-9][0-9]?$/.test(id))
					return { text: id ? 'Use ID 1–99' : 'Set device ID', bgcolor: neutral, color: 0xffffff }
				const device = 'slot' + id
				return panel(selected({ device }), device, options.layer)
			},
		},
		devicePanel: {
			type: 'advanced',
			name: 'Device monitor button',
			options: selector,
			affectedProperties: ['text', 'bgcolor', 'color', 'png64'],
			callback: ({ options }) => panel(selected(options), options.device),
		},
	}
}
export const deviceFeedbackIds = Object.keys(deviceFeedbacks({}))
