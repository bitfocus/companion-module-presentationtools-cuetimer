import { TIME_ZONE_DEVICE } from './time.js'

export const UpgradeScripts = [
	function list_new_config_field(context, props) {
		const result = {
			updatedConfig: null,
			updatedActions: [],
			updatedFeedbacks: [],
		}

		// write your script in here

		if (props.config !== null && props.config.list === undefined) {
			props.config.list = '1'
			result.updatedConfig = props.config
		}

		return result
	},

	// 3.0: Socket.IO on the LAN port replaces the TCP protocol; Cloud mode and a connection name were added
	function tcp_to_socket_io(context, props) {
		const result = {
			updatedConfig: null,
			updatedActions: [],
			updatedFeedbacks: [],
		}

		if (props.config !== null && props.config.mode === undefined) {
			props.config.mode = 'app'
			props.config.host = props.config.host || '127.0.0.1'
			// The LAN port, never the old Companion TCP port: CueTimer refuses the two being equal
			props.config.port = '31609'
			props.config.list = props.config.list ?? ''
			props.config.listId = ''
			props.config.name = 'Companion'
			result.updatedConfig = props.config
		}

		return result
	},

	// Times of day arrive as UTC; a connection saved before the "Time zone" setting gets its default
	function time_zone_config_field(context, props) {
		const result = {
			updatedConfig: null,
			updatedActions: [],
			updatedFeedbacks: [],
		}

		if (props.config !== null && props.config.timeZone === undefined) {
			props.config.timeZone = TIME_ZONE_DEVICE
			result.updatedConfig = props.config
		}

		return result
	},

	// The State option of Fullscreen was added in 2.1.0 without a script. A Fullscreen action saved
	// by 2.0.x has no value for it, and Companion refuses an action with a missing dropdown value.
	function fullscreen_state_option(context, props) {
		const result = {
			updatedConfig: null,
			updatedActions: [],
			updatedFeedbacks: [],
		}

		for (const action of props.actions) {
			if (action.actionId !== 'Fullscreen') continue
			action.options ??= {}
			if (action.options.Key !== undefined) continue
			// 2.0.x toggled the output
			action.options.Key = { isExpression: false, value: 'toggle' }
			result.updatedActions.push(action)
		}

		return result
	},
]
