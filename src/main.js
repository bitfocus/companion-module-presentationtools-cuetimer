import { deviceRows, deviceValues, deviceChoices, predefinedSlots, variableSlots, slotValues } from './devices.js'
import { deviceFeedbackIds } from './device-feedbacks.js'
import { InstanceBase, InstanceStatus } from '@companion-module/base'
import { getActionDefinitions } from './actions.js'
import { DEFAULT_CLOUD_URL, cloudUrl, getConfigFields } from './config.js'
import { CueTimerConnection } from './connection.js'
import { buildEngineCommand, isPlaceholderList } from './engine-commands.js'
import { getFeedbackDefinitions } from './feedbacks.js'
import { devicePresetKey, getPresets } from './presets.js'
import { getTimerPresetCatalog } from './timer-presets.js'
import { capabilitiesForConfig, capabilitiesForMode, emptyState, mapState } from './state.js'
import { resolveAppTarget } from './target.js'
import { UpgradeScripts } from './upgrades.js'
import { getVariableDefinitions, timerVariableMap } from './variables.js'

export { UpgradeScripts }

/** Every variable without live data, as after a config change or a disconnect */
function blankVariableValues() {
	return {
		hours: '',
		minutes: '',
		seconds: '',
		name: '',
		speed: '',
		state: '',
		endTime: '',
		nextTimerName: '',
		nextTimerDuration: '',
		scheduleOffset: '00:00:00',
		scheduleOffsetStatus: '',
		listName: '',
		listNumber: '',
		listGUID: '',
		listDisplayLink: '',
		listControlLink: '',
	}
}

const STATUS = {
	ok: InstanceStatus.Ok,
	connecting: InstanceStatus.Connecting,
	disconnected: InstanceStatus.Disconnected,
	connection_failure: InstanceStatus.ConnectionFailure,
	unknown_error: InstanceStatus.UnknownError,
}

export default class CueTimerInstance extends InstanceBase {
	constructor(internal) {
		super(internal)
		this.capabilities = []
		this.connection = null
		Object.assign(this, emptyState())
	}

	async init(config) {
		await this.configUpdated(config)
	}

	async configUpdated(config) {
		this.log('debug', 'configUpdated')
		const previousTarget = this.config?.mode !== 'cloud' ? resolveAppTarget(this.config).base : undefined
		this.config = config
		clearTimeout(this.deviceTimer)
		this.devices = null
		this.registeredSlots = []
		this.virtualSlots = []
		this.registryUnknown = false
		this.updateDeviceSlots(predefinedSlots)
		this.deviceChoices = []
		const nextTarget = config.mode !== 'cloud' ? resolveAppTarget(config).base : undefined
		if (!nextTarget || nextTarget !== previousTarget) this.updateConfigLists([])

		// Reset state before the definitions are built, so they do not reflect the previous config.
		// The app's actions and presets exist before the handshake, so buttons stay valid while it is closed.
		Object.assign(this, emptyState())
		this.capabilities = capabilitiesForConfig(config)
		this.lastStatus = null
		this.lastTimerCollisionKey = undefined
		this.lastSnapshotError = undefined

		this.actions()
		this.feedbacks()
		this.presets()
		this.variables()
		this.setVariableValues({ ...blankVariableValues(), ...deviceValues(this) })
		this.checkFeedbacks(...deviceFeedbackIds)

		this.connect()
	}

	/** The engine base URL and handshake for the current config, or null with the reason */
	connectionTarget() {
		const config = this.config
		const name = config.name || 'Companion'
		if (config.mode === 'cloud') {
			const listId = String(config.listId ?? '').trim()
			if (!listId) return { error: 'A cue list ID is required for CueTimer Cloud' }
			// The Cloud endpoint is fixed; CUETIMER_CLOUD_URL (environment or .env file) overrides it for development.
			const base = cloudUrl()
			// The cue list ID is all it takes to control the list: keep it out of the log
			return { base, query: { scheduleKey: listId, name }, redact: ['scheduleKey'] }
		}
		const app = resolveAppTarget(config)
		if (app.error) return { error: app.error }
		const query = { name }
		// A GUID pins the connection to that list; '' or a placeholder number follows the active list
		if (config.list && !isPlaceholderList(config.list)) query.scheduleKey = config.list
		else query.followActiveList = '1'
		return { base: app.base, query }
	}

	connect() {
		this.connection?.destroy()
		this.connection = null
		const target = this.connectionTarget()
		if (target.error) {
			this.reportStatus(InstanceStatus.BadConfig, target.error)
			return
		}
		const connection = new CueTimerConnection({ log: (level, message) => this.log(level, message) })
		this.connection = connection
		connection.on('status', (status, message) => {
			if (connection !== this.connection) return
			this.lastStatus = status
			if (status === 'ok') this.refreshStatus()
			else this.reportStatus(STATUS[status] ?? InstanceStatus.UnknownError, message)
			if (status !== 'ok') this.resetLiveState()
		})
		connection.on('connectResponse', (data) => {
			if (connection !== this.connection) return
			this.applyConnectResponse(data)
		})
		connection.on('devices', (data) => {
			if (connection === this.connection) this.applyDevices(data)
		})
		connection.on('state', (snapshot) => {
			if (connection !== this.connection) return
			try {
				this.applyState(snapshot)
				this.lastSnapshotError = undefined
			} catch (e) {
				// Every snapshot would fail the same way: warn once per distinct message
				if (e.message === this.lastSnapshotError) return
				this.lastSnapshotError = e.message
				this.log('warn', `CueTimer sent data this module version cannot read: ${e.message}`)
			}
		})
		if (this.config.mode === 'cloud' && target.base !== DEFAULT_CLOUD_URL) {
			this.log('info', `CUETIMER_CLOUD_URL is set: connecting to ${target.base} instead of CueTimer Cloud`)
		}
		connection.connect(target.base, target.query, { redact: target.redact })
	}

	/** After a disconnect the feedbacks and variables must not keep showing the last live data */
	resetLiveState() {
		this.clearDevices()
		if (!this.snapshot) return
		const values = blankVariableValues()
		for (let i = 0; i < this.lists.length; i++) {
			values[`list_${i + 1}_name`] = ''
			values[`list_${i + 1}_display_link`] = ''
			values[`list_${i + 1}_control_link`] = ''
		}
		for (const [, base] of timerVariableMap(Object.keys(this.timers)).bases) {
			values[`timer_${base}_name`] = ''
			values[`timer_${base}_duration`] = ''
		}
		Object.assign(this, emptyState())
		this.setVariableValues(values)
		this.presets()
		this.checkFeedbacks(
			'activeList',
			'colors',
			'status',
			'timerState',
			'timerName',
			'timerDuration',
			'timerBackground',
			'timerNameValue',
			'timerDurationValue',
		)
	}

	applyConnectResponse(data) {
		if (typeof data?.mode !== 'string') return
		const capabilities = capabilitiesForMode(data.mode)
		if (JSON.stringify(capabilities) !== JSON.stringify(this.capabilities)) {
			this.capabilities = capabilities
			this.log('info', `Connected to CueTimer in ${data.mode} mode`)
			this.actions()
			this.presets()
			this.feedbacks()
		}
	}

	/** Companion logs every status update, so an unchanged status is not reported again */
	reportStatus(status, message = null) {
		const last = this.reportedStatus
		if (last && last.status === status && last.message === message) return
		this.reportedStatus = { status, message }
		this.updateStatus(status, message)
	}

	/** Ok, or the warning that applies to the current snapshot; only while the connection is ready */
	refreshStatus() {
		if (this.lastStatus !== 'ok') return
		if (this.syncError) {
			this.reportStatus(
				InstanceStatus.UnknownWarning,
				`Cloud sync needs attention in the CueTimer control page: ${this.syncError}`,
			)
			return
		}
		const configured = this.config.mode !== 'cloud' ? this.config.list : ''
		if (configured && !isPlaceholderList(configured) && this.snapshot && this.snapshot.list?.id !== configured) {
			this.reportStatus(InstanceStatus.UnknownWarning, 'Selected list not found, active list will be used')
			return
		}
		// A placeholder number beyond the catalog never resolves: the connection follows the active list
		if (
			configured &&
			isPlaceholderList(configured) &&
			this.lists.length > 0 &&
			parseInt(configured, 10) > this.lists.length
		) {
			this.reportStatus(InstanceStatus.UnknownWarning, 'Selected list not found, active list will be used')
			return
		}
		this.reportStatus(InstanceStatus.Ok)
	}

	// Device snapshots are separate from timer ticks. Never use a late
	// packet on another list or treat a silent stream as zero devices.
	applyDevices(data) {
		const pinned = this.config.mode === 'cloud' ? this.config.listId?.trim() : this.config.list
		if (pinned && !isPlaceholderList(pinned) && data?.listId !== pinned) return
		if (!data?.listId || data.listId !== this.snapshot?.list?.id) return
		clearTimeout(this.deviceTimer)
		const received = Date.now()
		const refresh = () => {
			const elapsed = Math.max(0, Date.now() - received)
			const rows = elapsed < 5000 ? deviceRows(data, elapsed) : null
			this.publishDevices(rows, data.registeredSlots, data.virtualSlots)
			if (!rows) return
			let next = 5000 - elapsed
			for (const row of data.rows) {
				if (row.disconnected) continue
				const age = row.ageMs + elapsed
				if (age < 10000) next = Math.min(next, (age < 5000 ? 5000 : 10000) - age)
			}
			this.deviceTimer = setTimeout(refresh, Math.max(1, next))
			this.deviceTimer.unref()
		}
		refresh()
	}

	clearDevices() {
		clearTimeout(this.deviceTimer)
		if (this.devices) this.publishDevices(null)
	}

	updateDeviceSlots(nextSlots) {
		const previousSlots = this.deviceSlots ?? predefinedSlots
		if (previousSlots.join() === nextSlots.join()) return false
		// Clear values before withdrawing definitions, including on a target change.
		const removed = previousSlots.filter((n) => !nextSlots.includes(n))
		if (removed.length) {
			const cleared = slotValues({}, removed)
			for (const key of Object.keys(cleared)) cleared[key] = ''
			this.setVariableValues(cleared)
		}
		this.deviceSlots = nextSlots
		return true
	}

	publishDevices(rows, registeredSlots, virtualSlots) {
		// A missing registry (legacy engine or temporary loss) is not a removal.
		const nextSlots = rows && variableSlots(registeredSlots)
		const registryUnknown = !!rows && !nextSlots
		// Keep the last known numbers in the presets while only the registry is missing.
		const numbers = nextSlots ? registeredSlots : registryUnknown ? (this.registeredSlots ?? []) : []
		const virtual = registryUnknown
			? (this.virtualSlots ?? [])
			: Array.isArray(virtualSlots) && virtualSlots.length <= 99
				? virtualSlots
						.filter((r) => numbers.includes(r?.slot))
						.map(({ slot, name }) => ({ slot, name: typeof name === 'string' ? name.slice(0, 120) : '' }))
				: []
		if (nextSlots && this.updateDeviceSlots(nextSlots)) this.variables()
		else if (
			JSON.stringify([this.devices, this.registeredSlots, this.virtualSlots, !!this.registryUnknown]) ===
			JSON.stringify([rows, numbers, virtual, registryUnknown])
		)
			return
		const previousDeviceKey = devicePresetKey(this.devices, this.registeredSlots, this.virtualSlots)
		this.devices = rows
		this.registeredSlots = numbers
		this.virtualSlots = virtual
		this.registryUnknown = registryUnknown
		if (previousDeviceKey !== devicePresetKey(rows, numbers, virtual)) this.presets()
		const choices = deviceChoices(rows)
		if (JSON.stringify(choices) !== JSON.stringify(this.deviceChoices ?? [])) {
			this.deviceChoices = choices
			this.feedbacks()
		}
		this.setVariableValues(deviceValues(this))
		this.checkFeedbacks(...deviceFeedbackIds)
	}

	applyState(snapshot) {
		const mapped = mapState(snapshot, { timeZone: this.config?.timeZone })
		const listsChanged = JSON.stringify(mapped.lists) !== JSON.stringify(this.lists)
		const timersChanged = !this.compareKeys(mapped.timers, this.timers)
		const timerPresetsChanged =
			this.snapshot?.list?.id !== snapshot.list?.id ||
			JSON.stringify(getTimerPresetCatalog(this.snapshot?.timers)) !==
				JSON.stringify(getTimerPresetCatalog(snapshot.timers))
		if (this.snapshot?.list?.id !== snapshot.list?.id) this.clearDevices()
		this.snapshot = snapshot
		this.lists = mapped.lists
		this.timers = mapped.timers
		this.buttonStates = mapped.buttonStates
		this.timerState = mapped.timerState
		this.fgColor = mapped.fgColor
		this.bgColor = mapped.bgColor
		this.syncError = mapped.syncError
		this.updateConfigLists(mapped.lists)

		if (listsChanged) {
			this.log('debug', `Lists changed: ${JSON.stringify(mapped.lists.map((l) => l.title))}`)
			if (this.resolvePlaceholderList()) return
			this.variables()
			this.actions()
			this.feedbacks()
			this.checkFeedbacks('activeList')
		}
		if (timersChanged && !listsChanged) this.variables()

		const { bases, collisions } = timerVariableMap(Object.keys(this.timers))
		this.reportTimerCollisions(collisions)
		const timerValues = {}
		for (const [visibleId, base] of bases) {
			timerValues[`timer_${base}_name`] = this.timers[visibleId].name
			timerValues[`timer_${base}_duration`] = this.timers[visibleId].duration
		}
		this.setVariableValues({ ...mapped.variables, ...this.listVariableValues(mapped), ...timerValues })
		if (timerPresetsChanged) this.presets()

		this.refreshStatus()
		this.checkFeedbacks(
			'colors',
			'status',
			'timerState',
			'timerName',
			'timerDuration',
			'timerBackground',
			'timerNameValue',
			'timerDurationValue',
		)
	}

	/**
	 * A list chosen before CueTimer was reachable is stored as its number; once the catalog
	 * is known the number becomes that list's id and the connection is pinned to it.
	 * @returns true when the connection is being re-established
	 */
	resolvePlaceholderList() {
		if (this.config.mode === 'cloud' || !isPlaceholderList(this.config.list)) return false
		const index = parseInt(this.config.list, 10) - 1
		if (index < 0 || index >= this.lists.length) return false
		this.config.list = this.lists[index].id
		this.log('debug', `List ${index + 1} is ${this.config.list}; pinning the connection to it`)
		this.saveConfig(this.config)
		// Define the catalog's variables first: reconnecting blanks them in resetLiveState
		this.variables()
		this.connect()
		return true
	}

	/** The list variables for this snapshot: the shown list and the catalog */
	listVariableValues(mapped) {
		const values = {
			listNumber: mapped.listNumber,
			listName: mapped.listTitle,
			listGUID: mapped.listId,
		}
		const current = this.lists.find((l) => l.id === mapped.listId)
		values.listDisplayLink = current?.displayLink ?? ''
		values.listControlLink = current?.controlLink ?? ''
		for (let i = 0; i < this.lists.length; i++) {
			values[`list_${i + 1}_name`] = `${i + 1} - ${this.lists[i].title}`
			values[`list_${i + 1}_display_link`] = this.lists[i].displayLink
			values[`list_${i + 1}_control_link`] = this.lists[i].controlLink
		}
		return values
	}

	reportTimerCollisions(collisions) {
		// Warn once per distinct set of collisions, not on every snapshot
		const key = JSON.stringify(collisions)
		if (key === this.lastTimerCollisionKey) return
		this.lastTimerCollisionKey = key
		for (const { base, ids } of collisions) {
			this.log(
				'warn',
				`Timer IDs ${ids.map((id) => `"${id}"`).join(', ')} map to the same variable id "${base}"; their variables are not published. Rename one of them in CueTimer.`,
			)
		}
	}

	compareKeys(a, b) {
		return JSON.stringify(Object.keys(a).sort()) === JSON.stringify(Object.keys(b).sort())
	}

	/** Keep names through a reconnect to the same computer, and publish them as soon as they arrive. */
	updateConfigLists(lists) {
		const catalog = lists.map(({ id, title }) => ({ id, title }))
		if (JSON.stringify(catalog) === JSON.stringify(this.configLists ?? [])) return
		this.configLists = catalog
		// Refresh the open config editor without replacing settings or reconnecting.
		// Only ids, names and ordering affect this menu, not active-list or link updates.
		this.saveConfig(undefined)
	}

	getConfigFields() {
		return getConfigFields(this)
	}

	actions() {
		this.setActionDefinitions(getActionDefinitions(this))
	}

	async actionCallback(action) {
		const command = buildEngineCommand(action, {
			config: this.config,
			snapshot: this.snapshot,
			lists: this.lists,
			capabilities: this.capabilities,
			log: (level, message) => this.log(level, message),
		})
		if (!command) return
		this.log('debug', `Sending ${command.command} ${JSON.stringify(command.data)}`)
		// No connection exists while the settings are incomplete
		const result = this.connection
			? await this.connection.sendCommand(command)
			: { success: false, error: 'NOT_CONNECTED', message: 'Not connected to CueTimer' }
		if (!result.success) {
			this.log(
				'warn',
				`${command.command} failed: ${result.error ?? 'unknown'}${result.message ? ` (${result.message})` : ''}`,
			)
		}
	}

	variables() {
		this.setVariableDefinitions(getVariableDefinitions(this))
	}

	feedbacks() {
		this.setFeedbackDefinitions(getFeedbackDefinitions(this))
	}

	presets() {
		const { structure, presets } = getPresets(
			this.label,
			this.capabilities,
			this.snapshot?.timers,
			this.devices,
			this.registeredSlots,
			this.virtualSlots,
		)
		this.setPresetDefinitions(structure, presets)
	}

	async destroy() {
		clearTimeout(this.deviceTimer)
		this.connection?.destroy()
		this.connection = null
		this.log('debug', `destroy ${this.id}`)
	}
}
