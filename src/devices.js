// Fixed positions are assigned by CueTimer, independently of observation order.
export const slots = Array.from({ length: 99 }, (_, i) => i + 1)
export const predefinedSlots = slots.slice(0, 16)

export function variableSlots(registeredSlots) {
	if (
		!Array.isArray(registeredSlots) ||
		registeredSlots.length > slots.length ||
		!registeredSlots.every((n) => slots.includes(n))
	)
		return undefined
	return slots.filter((n) => n <= predefinedSlots.length || registeredSlots.includes(n))
}

const uuid = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i
const kinds = { tablet: 'Tablet', phone: 'Phone', browser: 'Browser', companion: 'Companion' }
export const views = {
	timer: 'Display',
	schedule: 'Schedule',
	control: 'Control',
	companion: 'Companion',
	blackout: 'Blackout',
	covered: 'Covered',
	inactive: 'Inactive',
	stalled: 'Render stalled',
	waiting: 'Waiting',
	unknown: 'Unknown',
}
export const typeChoices = Object.entries({ any: 'Any', mobile: 'Tablet or phone', ...kinds }).map(([id, label]) => ({
	id,
	label,
}))
export const viewChoices = ['timer', 'schedule', 'control'].map((id) => ({ id, label: views[id] }))

export function dropdown(id, label, choices, defaults = {}) {
	return { type: 'dropdown', id, label, choices, default: choices[0].id, ...defaults }
}

export function selectorFields(ctx) {
	const key = 'device'
	const choices = [
		{ id: 'auto', label: 'By type, view and number' },
		...slots.map((n) => ({ id: 'slot' + n, label: 'Device slot ' + n })),
	]
	const visible = { isVisibleExpression: "$(options:device) === 'auto'" }
	return [
		dropdown(key, 'Device', choices.concat(ctx.deviceChoices ?? []), {
			width: 12,
			allowCustom: true,
			description:
				'Register slots in CueTimer. Automatic selection can change when devices join or leave. A UUID follows one installation.',
		}),
		dropdown(key + 'Type', 'Device type', typeChoices, { width: 5, default: 'mobile', ...visible }),
		dropdown(key + 'View', 'Currently showing', [{ id: 'any', label: 'Any' }, ...viewChoices], {
			width: 4,
			...visible,
		}),
		{ type: 'number', id: key + 'Index', label: 'Number', width: 3, min: 1, max: 999, step: 1, default: 1, ...visible },
	]
}

export function deviceChoices(rows) {
	const choices = new Map()
	for (const row of rows ?? []) {
		if (!row.deviceId || row.state === 'Offline') continue
		const id = row.deviceId
		const label = [row.name, row.type, id.slice(0, 8), row.state === 'Connected' ? '' : row.state]
			.filter(Boolean)
			.join(' · ')
		if (!choices.has(id) || row.state !== 'Offline') choices.set(id, { id, label })
	}
	return [...choices.values()]
}

export function deviceRows(snapshot, elapsed = 0) {
	if (!Array.isArray(snapshot?.rows)) return null
	const result = []
	const byId = new Map()
	for (const raw of snapshot.rows) {
		if (
			!raw ||
			(raw.listId != null && raw.listId !== snapshot.listId) ||
			typeof raw.id !== 'string' ||
			typeof raw.disconnected !== 'boolean' ||
			!Number.isFinite(raw.ageMs) ||
			raw.ageMs < 0
		)
			return null
		const age = raw.ageMs + elapsed
		const state = raw.disconnected || age >= 10000 ? 'Offline' : age >= 5000 ? 'Unconfirmed' : 'Connected'
		const current = state === 'Connected'
		const kind = Object.hasOwn(kinds, raw.kind) ? raw.kind : 'unknown'
		const deviceId =
			['tablet', 'phone'].includes(kind) && typeof raw.deviceId === 'string' && uuid.test(raw.deviceId)
				? raw.deviceId.toUpperCase()
				: ''
		const display = raw.status !== 'control' && raw.status !== 'companion'
		const power = current && display && ['battery', 'external'].includes(raw.power) ? raw.power : ''
		const battery =
			current && display && Number.isInteger(raw.battery) && raw.battery >= 0 && raw.battery <= 100 ? raw.battery : null
		const slot = deviceId && current && slots.includes(raw.slot) ? raw.slot : undefined
		const row = {
			slot,
			id: raw.id,
			deviceId,
			kind,
			type: kinds[kind] ?? 'Unknown',
			name: typeof raw.name === 'string' ? raw.name : '',
			state,
			display,
			view: current && Object.hasOwn(views, raw.status) ? raw.status : '',
			power,
			battery,
			unexpected: state === 'Offline' && !raw.backgrounded && !raw.backToLists,
		}
		result.push(row)
		if (deviceId && current) {
			const previous = byId.get(deviceId)
			if (previous) {
				for (const conflict of [previous, row])
					Object.assign(conflict, { state: 'Conflict', battery: null, power: '', view: '' })
			}
			byId.set(deviceId, row)
		}
	}
	// Match the engine between snapshots. Only fresh rows can identify an installation.
	// Drop a stale duplicate before clearing its ID so it cannot keep an alarm active.
	const rows = result.filter((row) => {
		if (row.state !== 'Offline' && row.state !== 'Unconfirmed') return true
		if (byId.has(row.deviceId)) return false
		row.deviceId = ''
		row.name = ''
		return true
	})
	return rows.sort((a, b) => {
		const left = a.deviceId || a.id
		const right = b.deviceId || b.id
		return left < right ? -1 : left > right ? 1 : 0
	})
}

// Preserve the same deterministic order as automatic selection, without reserving
// a position for a stale connection or requiring a stored number.
export function availableDevices(devices) {
	return (devices ?? []).filter((row) => row.state === 'Connected' || row.state === 'Conflict')
}

export function matchesType(row, type) {
	return type === 'any' || (type === 'mobile' ? ['phone', 'tablet'].includes(row.kind) : row.kind === type)
}

export function selectDevice(ctx, options) {
	const key = 'device'
	const selection = String(options?.device ?? 'auto').trim()
	if (/^slot[1-9][0-9]?$/.test(selection)) {
		if (!ctx.devices) return { state: 'Unknown' }
		const matches = ctx.devices.filter((row) => row.slot === Number(selection.slice(4)))
		if (matches.length > 1 || matches[0]?.state === 'Conflict') return { state: 'Conflict' }
		if (matches[0]) return matches[0]
		// Without the registry, a missing match does not mean that the device is offline.
		if (ctx.registryUnknown) return { state: 'Unknown' }
		const pending = ctx.virtualSlots?.find((r) => r.slot === Number(selection.slice(4)))
		return pending ? { state: 'Virtual', name: pending.name } : { state: 'Offline' }
	}
	const deviceId = uuid.test(selection) ? selection.toUpperCase() : ''
	if (!ctx.devices || (!deviceId && selection !== 'auto')) return { state: 'Unknown', deviceId }
	if (deviceId) return ctx.devices.find((row) => row.deviceId === deviceId) ?? { state: 'Offline', deviceId }
	const type = options?.[key + 'Type'] ?? 'mobile'
	const view = options?.[key + 'View'] ?? 'any'
	const matches = ctx.devices.filter(
		(row) => row.state !== 'Offline' && matchesType(row, type) && (view === 'any' || view === row.view),
	)
	return matches[Number(options?.[key + 'Index'] ?? 1) - 1] ?? { state: 'Offline' }
}

export function lowBattery(row, limit = 20) {
	return row.power === 'battery' && row.battery != null && row.battery <= limit
}

export function deviceValues(ctx) {
	const rows = ctx.devices
	const live = rows?.filter((r) => r.state !== 'Offline')
	const lowest = live
		?.filter((r) => r.power === 'battery' && r.battery != null)
		.sort((a, b) => a.battery - b.battery)[0]
	const values = {
		device_monitoring_available: rows ? 1 : 0,
		connected_devices: live?.length ?? '',
		connected_displays: live?.filter((r) => r.display).length ?? '',
		connected_tablets: live?.filter((r) => r.kind === 'tablet').length ?? '',
		connected_phones: live?.filter((r) => r.kind === 'phone').length ?? '',
		disconnected_devices: rows?.filter((r) => r.state === 'Offline').length ?? '',
		low_battery_devices: live?.filter((r) => lowBattery(r)).length ?? '',
		lowest_battery: lowest?.battery ?? '',
		lowest_battery_device: lowest?.name ?? '',
		device_render_errors: live?.filter((r) => r.view === 'stalled').length ?? '',
	}
	return { ...values, ...slotValues(ctx, ctx.deviceSlots ?? predefinedSlots) }
}

export function slotValues(ctx, numbers) {
	const values = {}
	for (const n of numbers) {
		const r = selectDevice(ctx, { device: 'slot' + n })
		const key = 'device_' + n + '_'
		values[key + 'id'] = r.deviceId ?? ''
		values[key + 'name'] = r.state === 'Conflict' ? '' : (r.name ?? '')
		values[key + 'type'] = r.state === 'Conflict' ? '' : (r.type ?? '')
		values[key + 'connected'] = r.state === 'Connected' ? 1 : r.state === 'Offline' || r.state === 'Virtual' ? 0 : ''
		values[key + 'status'] = r.state
		values[key + 'view'] = views[r.view] ?? ''
		values[key + 'battery'] = r.battery ?? ''
		values[key + 'power'] = r.power === 'external' ? 'External' : r.power === 'battery' ? 'Battery' : ''
		values[key + 'render_status'] = r.view === 'stalled' ? 'Stalled' : r.view === 'timer' ? 'Healthy' : ''
	}
	return values
}

export function deviceDefinitions(deviceSlots) {
	return Object.fromEntries(
		Object.keys(deviceValues({ deviceSlots })).map((id) => [
			id,
			{ name: id.replaceAll('_', ' ').replace(/^./, (s) => s.toUpperCase()) },
		]),
	)
}
