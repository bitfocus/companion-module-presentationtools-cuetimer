import test from 'node:test'
import assert from 'node:assert/strict'
import { getPresets } from '../src/presets.js'
import CueTimerInstance from '../src/main.js'
import { deviceRows, deviceValues, selectDevice, deviceChoices } from '../src/devices.js'
import { getFeedbackDefinitions } from '../src/feedbacks.js'
import { emptyState } from '../src/state.js'
import { getConfigFields } from '../src/config.js'

const left = {
	id: 'b',
	slot: 1,
	deviceId: '11111111-2222-4333-8444-555555555555',
	kind: 'tablet',
	name: 'Left',
	battery: 9,
	power: 'battery',
	ageMs: 0,
	disconnected: false,
	status: 'timer',
}
const right = {
	...left,
	slot: 2,
	id: 'a',
	deviceId: 'AAAAAAAA-BBBB-4CCC-8DDD-EEEEEEEEEEEE',
	name: 'Right',
	battery: 85,
}
const config = {
	device1: left.deviceId,
	device2: right.deviceId.toLowerCase(),
	device3: 'auto',
	device3Type: 'tablet',
	device3View: 'timer',
	device3Index: 1,
}
function context(...rows) {
	const devices = deviceRows({ rows })
	return { config, devices, deviceChoices: deviceChoices(devices) }
}
function feedback(ctx, key, options = {}) {
	const definition = getFeedbackDefinitions(ctx)[key]
	const defaults = Object.fromEntries(definition.options.map((o) => [o.id, o.default]))
	return definition.callback({ options: { ...defaults, ...options } })
}

function graphic(panel) {
	assert.ok(panel.png64.startsWith('data:image/svg+xml;base64,'))
	return Buffer.from(panel.png64.split(',')[1], 'base64').toString()
}

test('device panels keep name, stored number, mode and power separate', () => {
	const panel = (overrides) => feedback(context({ ...right, ...overrides }), 'devicePanelByIndex', { index: 1 })
	const control = panel({ status: 'control' })
	assert.equal(control.text, '')
	assert.match(graphic(control), />–<.*>Right<.*>Control</s)
	assert.doesNotMatch(graphic(control), /85%|>#2</)
	assert.match(graphic(panel({ power: 'external', battery: 0 })), />0% AC</)
	assert.match(graphic(panel({ battery: 0 })), />0%</)
	assert.doesNotMatch(graphic(panel({ slot: undefined })), />#2</)
	for (const [status, label] of Object.entries({
		inactive: 'None',
		waiting: 'Waiting',
		schedule: 'Schedule',
		stalled: 'Stalled',
		blackout: 'Blackout',
		other: 'Unknown',
	})) {
		assert.ok(graphic(panel({ status })).includes('>' + label + '<'))
	}
	const solo = graphic(panel({ slot: undefined, name: 'Mortens phone', power: 'external', battery: 95 }))
	assert.match(solo, /x="4" y="11"[^>]*>95% AC</)
	assert.match(solo, /x="4" y="26"[^>]*>Mortens<.*x="4" y="38"[^>]*>phone</)
	assert.match(graphic(panel({ slot: undefined, status: 'control' })), />–</)
	assert.match(
		graphic(feedback(context({ ...right, slot: 16, battery: 100 }), 'devicePanelById', { id: 16 })),
		/>#16<.*>100%</s,
	)
	assert.match(graphic(panel({ name: '<A&B>' })), /&lt;A&amp;B&gt;/)
	assert.match(graphic(panel({ name: 'W'.repeat(50) })), /…</)
})

test('device icons follow the reported kind independently of the view', () => {
	for (const [kind, shape] of [
		['phone', /width="7" height="12"/],
		['tablet', /width="14" height="10"/],
		['browser', /<ellipse/],
	]) {
		for (const [status, label] of [
			['timer', 'Display'],
			['control', 'Control'],
		]) {
			const svg = graphic(feedback(context({ ...right, kind, status }), 'devicePanelByIndex', { index: 1 }))
			assert.match(svg, shape)
			assert.ok(svg.includes('>' + label + '<'))
			assert.doesNotMatch(svg, />#2</)
		}
	}
})

test('only stored slot selectors show the registered number', () => {
	const ctx = context(right)
	for (const device of ['auto', right.deviceId]) {
		const svg = graphic(feedback(ctx, 'devicePanel', { device }))
		assert.match(svg, />85%<.*>Right</s)
		assert.doesNotMatch(svg, />#2</)
	}
	assert.match(graphic(feedback(ctx, 'devicePanel', { device: 'slot2' })), />#2<.*>85%</s)
})

test('CueTimer owns the 16 predefined slots, ignoring old connection assignments and row order', () => {
	const third = { ...left, slot: 3, registeredName: 'Stage' }
	const last = { ...right, slot: 16 }
	const first = deviceValues(context(last, third))
	assert.deepEqual(first, deviceValues(context(third, last)))
	assert.equal(first.device_1_status, 'Offline')
	assert.equal(first.device_2_name, '')
	assert.equal(first.device_3_name, 'Left')
	assert.equal(deviceValues(context({ ...third, name: 'Podium' })).device_3_name, 'Podium')
	assert.equal(first.device_16_battery, 85)
	assert.equal(first.connected_displays, 2)
	assert.equal(first.lowest_battery_device, 'Left')
	const panel = feedback(context(last), 'devicePanel', { device: 'slot16' })
	assert.match(graphic(panel), />Right</)
	assert.match(graphic(panel), />#16<.*>85%<.*>Display</s)
	assert.equal(feedback(context(last), 'deviceConnected', { device: right.deviceId }), true)
	assert.equal(
		getConfigFields(context()).some((o) => /^device/.test(o.id)),
		false,
	)
	const replacement = context({ ...right, slot: 3 })
	assert.equal(deviceValues(replacement).device_3_id, right.deviceId)
	assert.equal(deviceValues(replacement).device_3_name, 'Right')
	assert.equal(deviceValues(context({ ...left, slot: undefined })).device_1_name, '')
	assert.equal(deviceValues(context(third, { ...right, slot: 3 })).device_3_status, 'Conflict')
	for (const change of [{ disconnected: true }, { ageMs: 5000 }, { kind: 'browser' }]) {
		const values = deviceValues(context({ ...third, ...change }))
		assert.equal(values.device_3_status, 'Offline')
		for (const field of ['name', 'type', 'id', 'view', 'power', 'battery'])
			assert.equal(values['device_3_' + field], '')
	}
})

test('dynamic filters use live rows in ID order and never infer type from the name', () => {
	const browser = {
		...left,
		id: '0',
		deviceId: undefined,
		name: 'iPad',
		kind: 'browser',
		battery: null,
		power: 'unknown',
	}
	const phone = { ...browser, id: '1', kind: 'phone', status: 'control' }
	const ctx = context(browser, phone, right, left)
	assert.equal(selectDevice(ctx, { device: 'auto', deviceType: 'tablet', deviceIndex: 2 }).name, 'Right')
	assert.equal(selectDevice(ctx, { device: 'auto', deviceType: 'mobile', deviceView: 'control' }).id, '1')
	assert.equal(selectDevice(ctx, { device: 'auto', deviceType: 'browser' }).id, '0')
	assert.equal(ctx.deviceChoices.length, 2)
	assert.equal(feedback(ctx, 'deviceCount', { kind: 'displays', threshold: 3, comparison: '=' }), true)
	assert.equal(deviceValues(ctx).connected_phones, 1)
	assert.equal(feedback(ctx, 'deviceView', { device: 'slot1', view: 'timer' }), true)
})

test('a slot and a direct UUID go offline together while automatic selection waits for the engine', () => {
	for (const [ageMs, fixed, automatic] of [
		[4999, 'Connected', 'Connected'],
		[5000, 'Offline', 'Unconfirmed'],
		[9999, 'Offline', 'Unconfirmed'],
		[10000, 'Offline', 'Offline'],
	]) {
		const ctx = context({ ...left, ageMs })
		for (const device of ['slot1', left.deviceId]) {
			assert.equal(feedback(ctx, 'deviceStatus', { device, state: fixed }), true)
			assert.equal(feedback(ctx, 'deviceBattery', { device }), ageMs < 5000)
		}
		assert.equal(selectDevice(ctx, { device: 'auto' }).state, automatic)
		assert.equal(ctx.deviceChoices.length, ageMs < 5000 ? 1 : 0)
		assert.equal(feedback(ctx, 'anyDisconnected'), ageMs >= 10000)
	}
	const refreshed = context({ ...left, id: 'old', ageMs: 5000 }, left)
	assert.equal(selectDevice(refreshed, { device: left.deviceId }).state, 'Connected')
	assert.equal(deviceValues(refreshed).connected_devices, 1)
})

test('mobile recognition and battery sharing are independent in Display and Control', () => {
	for (const remember of [true, false]) {
		for (const share of [true, false]) {
			for (const status of ['timer', 'schedule', 'control']) {
				const ctx = context({
					...left,
					status,
					deviceId: remember ? left.deviceId : undefined,
					power: share ? 'battery' : 'unknown',
					battery: share ? 9 : null,
				})
				const reading = share && status !== 'control'
				assert.equal(feedback(ctx, 'deviceConnected'), true)
				assert.equal(feedback(ctx, 'deviceConnected', { device: 'slot1' }), remember)
				assert.equal(ctx.deviceChoices.length, remember ? 1 : 0)
				assert.equal(feedback(ctx, 'anyLowBattery'), reading)
				assert.equal(deviceValues(ctx).device_1_battery, remember && reading ? 9 : '')
			}
		}
	}
})

test('no live power or warnings in Control, while stale, or on conflicting IDs', () => {
	for (const [change, state] of [
		[{ status: 'control' }, 'Connected'],
		[{ ageMs: 5000 }, 'Offline'],
		[{ ageMs: 10000 }, 'Offline'],
		[{ disconnected: true }, 'Offline'],
	]) {
		const ctx = context({ ...left, ...change })
		assert.equal(deviceValues(ctx).device_1_status, state)
		assert.equal(deviceValues(ctx).device_1_power, '')
		assert.equal(deviceValues(ctx).device_1_battery, '')
		assert.equal(feedback(ctx, 'anyLowBattery'), false)
		assert.equal(feedback(ctx, 'deviceBattery', { device: 'slot1', onBattery: false }), false)
	}
	const duplicate = context(left, { ...left, id: 'other', name: 'Other iPad' })
	assert.equal(deviceValues(duplicate).device_1_status, 'Conflict')
	assert.equal(deviceValues(duplicate).device_1_name, '')
	assert.equal(feedback(duplicate, 'deviceConnected', { device: 'slot1' }), false)
	assert.equal(feedback(duplicate, 'anyLowBattery'), false)
	const resolved = context({ ...left, id: 'other', disconnected: true }, left)
	assert.equal(deviceValues(resolved).device_1_status, 'Connected')
	assert.equal(feedback(resolved, 'anyDisconnected'), false)
	for (const flags of [{ backgrounded: true }, { backToLists: true }, {}]) {
		assert.equal(
			feedback(context({ ...left, disconnected: true, ...flags }), 'anyDisconnected'),
			!Object.keys(flags).length,
		)
	}
})

test('battery boundaries, power suppression and independent render health', () => {
	const color = (battery, power = 'battery') =>
		graphic(feedback(context({ ...left, battery, power }), 'devicePanel')).match(/fill="(#[0-9a-f]+)"/)[1]
	assert.equal(color(9), color(0))
	assert.notEqual(color(9), color(10))
	assert.equal(color(10), color(20))
	assert.notEqual(color(20), color(21))
	assert.equal(color(null), color(21))
	assert.equal(color(9, 'external'), color(21))
	const ctx = context({ ...left, battery: 0, status: 'stalled' })
	assert.equal(deviceValues(ctx).lowest_battery, 0)
	assert.equal(feedback(ctx, 'deviceBattery', { comparison: '<', threshold: 1 }), true)
	assert.equal(feedback(ctx, 'devicePower', { power: 'battery' }), true)
	assert.equal(feedback(ctx, 'deviceRender'), true)
	assert.equal(feedback(ctx, 'anyRenderError'), true)
	assert.equal(feedback(context({ ...left, status: 'schedule' }), 'deviceView', { view: 'schedule' }), true)
})

test('list changes, late snapshots, silent feeds and disconnects clear readings without false warnings', (t) => {
	t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: 1000 })
	const updates = {}
	const inst = Object.assign(Object.create(CueTimerInstance.prototype), emptyState(), {
		config,
		log() {},
		saveConfig() {},
		checkFeedbacks() {},
		feedbacks() {},
		presets() {},
		variables() {},
		setVariableValues(data) {
			Object.assign(updates, data)
		},
	})
	inst.config = { list: 'pinned' }
	inst.applyState({ list: { id: 'fallback' } })
	inst.applyDevices({ listId: 'fallback', rows: [left] })
	assert.equal(inst.devices == null, true)
	inst.config = config
	inst.applyState({ list: { id: 'A' } })
	inst.applyDevices({ listId: 'A', rows: [{ ...left, listId: 'B' }] })
	assert.equal(inst.devices == null, true)
	inst.applyDevices({ listId: 'A', rows: [{ ...left, ageMs: 4000 }], registeredSlots: [1] })
	assert.equal(updates.device_1_battery, 9)
	t.mock.timers.tick(1000)
	assert.equal(updates.device_1_status, 'Offline')
	assert.equal(feedback(inst, 'deviceStatus', { device: left.deviceId, state: 'Offline' }), true)
	t.mock.timers.tick(4000)
	assert.equal(updates.device_1_status, 'Unknown')
	assert.equal(feedback(inst, 'deviceStatus', { device: left.deviceId, state: 'Unknown' }), true)
	assert.equal(updates.connected_devices, '')
	assert.equal(feedback(inst, 'deviceCount'), false)
	inst.applyDevices({ listId: 'A', rows: [left] })
	inst.applyState({ list: { id: 'B' } })
	inst.applyDevices({ listId: 'A', rows: [left] })
	assert.equal(updates.device_monitoring_available, 0)
	assert.equal(updates.device_1_battery, '')
	inst.applyDevices({ listId: 'B', rows: [], registeredSlots: [1] })
	assert.equal(updates.device_1_status, 'Offline')
	assert.equal(updates.connected_devices, 0)
	inst.applyDevices({ listId: 'B', rows: [right] })
	inst.resetLiveState()
	assert.equal(updates.device_2_status, 'Unknown')
	assert.equal(feedback(inst, 'anyDisconnected'), false)
})

test('manual device ID follows a future registration without selecting an unrelated device', () => {
	const monitor = (ctx, id) => feedback(ctx, 'devicePanelById', { id })
	assert.equal(monitor(context(left), '').text, 'Set device ID')
	for (const id of [0, 100, '1.5', 'auto', left.deviceId]) assert.equal(monitor(context(left), id).text, 'Use ID 1–99')
	assert.match(graphic(monitor({}, '16')), />#16<.*>Unknown</s)
	assert.match(graphic(monitor(context(left), 16)), />#16<.*>Offline</s)
	const stored = monitor(context({ ...right, slot: 16 }), ' 16 ')
	assert.match(graphic(stored), />Right</)
	assert.match(graphic(stored), />85%</)
	assert.match(graphic(monitor(context(left, { ...right, slot: 1 }), 1)), /ID conflict/)
})

test('device picker groups unique live registrations and ignores battery and name changes', () => {
	const catalogs = []
	const inst = Object.assign(Object.create(CueTimerInstance.prototype), {
		feedbacks() {},
		checkFeedbacks() {},
		setVariableValues() {},
		setPresetDefinitions(structure, presets) {
			catalogs.push({ groups: structure.find((s) => s.id === 'devices').definitions, presets })
		},
	})
	Object.defineProperty(inst, 'label', { value: 'cuetimer' })
	inst.presets()
	const { groups, presets } = catalogs[0]
	assert.deepEqual(
		groups.map((g) => g.id),
		['available-devices', 'device-manual-id'],
	)
	const manual = presets[groups[1].presetId]
	assert.equal(groups[1].templateVariableName, 'device_id')
	assert.equal(manual.localVariables[0].variableName, 'device_id')
	assert.deepEqual(manual.feedbacks[0].options.id, { isExpression: true, value: '$(local:device_id)' })
	assert.deepEqual(manual.steps[0].down, [])
	const publish = (...rows) => inst.publishDevices(context(...rows).devices)
	const last = { ...left, slot: 16 }
	publish(last, right)
	assert.deepEqual(
		catalogs.at(-1).groups[1].templateValues.map((v) => v.value),
		['', '2', '16'],
	)
	publish(right, { ...last, name: 'New name', battery: 50 })
	assert.equal(catalogs.length, 2)
	publish(last, { ...right, ageMs: 5000 })
	assert.deepEqual(
		catalogs.at(-1).groups[1].templateValues.map((v) => v.value),
		['', '16'],
	)
	publish(last, { ...right, slot: 16 })
	assert.deepEqual(catalogs.at(-1).groups[1], groups[1])
	publish({ ...left, slot: undefined }, { ...right, disconnected: true })
	assert.equal(catalogs.length, 5)
	assert.deepEqual(
		catalogs.at(-1).groups[0].templateValues.map((v) => v.value),
		['1'],
	)
	publish(left)
	inst.clearDevices()
	assert.deepEqual(catalogs.at(-1).groups, groups)
})

test('available positions compact independently of stored numbers and include browsers', () => {
	const browser = { ...left, id: 'zz', kind: 'browser', deviceId: undefined, slot: undefined, name: 'Browser' }
	const first = { ...left, slot: undefined }
	const before = context(browser, right, first)
	const after = context(browser, right, { ...first, disconnected: true })
	const at = (ctx, index) => feedback(ctx, 'devicePanelByIndex', { index })
	assert.match(graphic(at(before, '1')), />Left</)
	assert.deepEqual(at(before, 2), at(after, 1))
	assert.match(graphic(at(after, 2)), />Browser</)
	const empty = at(after, 3)
	assert.equal(empty.text, '')
	assert.equal(empty.bgcolor, 0x131a23)
	assert.match(graphic(empty), /text-anchor="middle".*fill="#8192a6">Index 3</)
	assert.doesNotMatch(graphic(empty), /Empty/)
	assert.equal(at({}, 3).text, 'Index 3\nUnknown')
	assert.equal(at(before, '').text, 'Set index')
	assert.doesNotMatch(graphic(at(after, 1)), />#2</)
	assert.match(graphic(feedback(after, 'devicePanelById', { id: 2 })), />#2<.*>Right</s)
	assert.match(graphic(at(before, 1)), /#ff797b/)
})

test('layered device presets use one selection for all three graphics and clear stale layers', () => {
	const { presets } = getPresets('cuetimer')
	for (const [id, option] of [
		['DeviceById', 'id'],
		['DeviceByIndex', 'index'],
	]) {
		const preset = presets[id]
		assert.equal(preset.type, 'layered')
		assert.equal(preset.canvas?.decoration ?? 'default', 'default')
		const images = preset.elements.filter((e) => e.type === 'image')
		assert.deepEqual(
			images.map((e) => e.valign),
			['top', 'center', 'bottom'],
		)
		const ctx = context(left)
		const fragments = preset.feedbacks.map(({ feedbackId, options, styleOverrides }, i) => {
			assert.deepEqual(options[option], { isExpression: true, value: '$(local:device_' + option + ')' })
			assert.equal(options.layer, images[i].valign)
			assert.equal(images[i].fillMode, 'fit')
			assert.deepEqual(styleOverrides[0], {
				elementId: images[i].id,
				elementProperty: 'base64Image',
				override: 'png64',
			})
			const resolved = { ...options, [option]: 1 }
			const empty = feedback(context(), feedbackId, resolved)
			if (option === 'index') {
				assert.equal(empty.text, '')
				if (options.layer === 'center') assert.match(graphic(empty), />Index 1</)
				else assert.equal(empty.png64, undefined)
			} else if (i === 2) assert.match(graphic(empty), />Offline</)
			return graphic(feedback(ctx, feedbackId, resolved))
		})
		assert.match(fragments[0], />9%</)
		assert.match(fragments[1], />Left</)
		assert.match(fragments[2], />Display</)
		const body = (svg) => svg.slice(svg.indexOf('>') + 1, svg.lastIndexOf('</svg>'))
		const full = graphic(feedback(ctx, preset.feedbacks[0].feedbackId, { [option]: 1 }))
		assert.equal(fragments.map(body).join(''), body(full))
	}
})

test('high slot variables follow the registry even without live rows and clear on removal', () => {
	const values = {}
	const catalogs = []
	const inst = Object.assign(Object.create(CueTimerInstance.prototype), emptyState(), {
		config: { list: 'A' },
		snapshot: { list: { id: 'A' } },
		presets() {},
		feedbacks() {},
		checkFeedbacks() {},
		setVariableDefinitions(defs) {
			catalogs.push(defs)
		},
		setVariableValues(update) {
			Object.assign(values, update)
		},
	})
	const send = (registeredSlots, rows = []) => inst.applyDevices({ listId: 'A', rows, registeredSlots })
	inst.variables()
	const initial = catalogs[0]
	assert.ok(initial.device_16_status)
	assert.equal(initial.device_17_status, undefined)
	send([99, 1, 17])
	assert.equal(Object.keys(catalogs.at(-1)).length, Object.keys(initial).length + 18)
	assert.ok(catalogs.at(-1).device_17_name)
	assert.ok(catalogs.at(-1).device_99_battery)
	assert.equal(catalogs.at(-1).device_18_name, undefined)
	assert.equal(values.device_99_status, 'Offline')
	send([17, 99], [{ ...right, slot: 99 }])
	assert.equal(values.device_99_name, 'Right')
	assert.equal(values.device_99_battery, 85)
	assert.match(graphic(feedback(inst, 'devicePanelById', { id: 99 })), />#99<.*>Right</s)
	assert.deepEqual(
		getPresets('cuetimer', [], [], inst.devices)
			.structure.find((s) => s.id === 'devices')
			.definitions[1].templateValues.map((v) => v.value),
		['', '99'],
	)
	send([17, 99], [{ ...left, slot: 99 }])
	assert.equal(values.device_99_name, 'Left')
	inst.clearDevices()
	assert.equal(values.device_99_status, 'Unknown')
	assert.equal(values.device_99_name, '')
	send(undefined)
	send([100])
	inst.applyDevices({ listId: 'B', rows: [], registeredSlots: [35] })
	assert.equal(catalogs.length, 2)
	// An invalid or missing registry says nothing about a number without a match.
	assert.equal(values.device_99_status, 'Unknown')
	assert.equal(values.device_99_connected, '')
	send([35])
	assert.equal(values.device_99_status, '')
	assert.equal(catalogs.at(-1).device_99_name, undefined)
	assert.equal(values.device_35_status, 'Offline')
	send([])
	assert.deepEqual(catalogs.at(-1), initial)
	inst.clearDevices()
})

test('offline and virtual presets follow the reserved number through first assignment', () => {
	const catalogs = []
	const inst = Object.assign(Object.create(CueTimerInstance.prototype), {
		feedbacks() {},
		checkFeedbacks() {},
		setVariableValues() {},
		setPresetDefinitions(structure) {
			catalogs.push(structure.find((s) => s.id === 'devices').definitions[1].templateValues)
		},
	})
	Object.defineProperty(inst, 'label', { value: 'cuetimer' })
	inst.publishDevices([], [3, 1], [{ slot: 3, name: 'Stage' }])
	assert.deepEqual(
		catalogs.at(-1).map((v) => v.value),
		['', '1', '3'],
	)
	assert.match(graphic(feedback(inst, 'devicePanelById', { id: 3 })), />Stage<.*>Virtual</s)
	assert.equal(deviceValues(inst).device_3_connected, 0)
	assert.equal(deviceValues(inst).device_1_status, 'Offline')
	assert.equal(deviceValues(inst).connected_devices, 0)
	inst.publishDevices(context({ ...left, slot: 3 }).devices, [1, 3], [])
	assert.match(graphic(feedback(inst, 'devicePanelById', { id: 3 })), />Left</)
	inst.publishDevices([], [1, 3], [])
	assert.equal(deviceValues(inst).device_3_status, 'Offline')
	inst.publishDevices([], [1])
	assert.deepEqual(
		catalogs.at(-1).map((v) => v.value),
		['', '1'],
	)
})

test('a missing registry reads Unknown and keeps the presets, while live devices still count', () => {
	const catalogs = []
	const inst = Object.assign(Object.create(CueTimerInstance.prototype), {
		feedbacks() {},
		checkFeedbacks() {},
		setVariableValues() {},
		setPresetDefinitions(structure) {
			catalogs.push(structure.find((s) => s.id === 'devices').definitions[1].templateValues)
		},
	})
	Object.defineProperty(inst, 'label', { value: 'cuetimer' })
	inst.publishDevices(context(left).devices, [1, 5], [{ slot: 5, name: 'Stage' }])
	const before = catalogs.at(-1)
	// The engine also leaves out the slot of a live device when its registry expires.
	inst.publishDevices(context({ ...left, slot: undefined }).devices)
	assert.deepEqual(catalogs.at(-1), before)
	for (const slot of [1, 5, 9]) {
		assert.equal(deviceValues(inst)['device_' + slot + '_status'], 'Unknown')
		assert.equal(deviceValues(inst)['device_' + slot + '_connected'], '')
	}
	assert.equal(deviceValues(inst).connected_tablets, 1)
	inst.publishDevices(context(left).devices, [1], [])
	assert.equal(deviceValues(inst).device_1_status, 'Connected')
	assert.equal(deviceValues(inst).device_5_status, 'Offline')
	inst.publishDevices(null)
	assert.deepEqual(
		catalogs.at(-1).map((v) => v.value),
		[''],
	)
})
