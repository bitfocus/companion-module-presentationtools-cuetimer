import assert from 'node:assert/strict'
import { test } from 'node:test'
import { UpgradeScripts } from '../src/upgrades.js'

const [listNewConfigField, tcpToSocketIo, timeZoneConfigField, fullscreenStateOption] = UpgradeScripts
const context = { currentConfig: {} }
const props = (config) => ({ config, secrets: null, actions: [], feedbacks: [] })

test('the upgrade script list has the four scripts in order', () => {
	assert.equal(UpgradeScripts.length, 4)
	assert.equal(typeof fullscreenStateOption, 'function')
	assert.equal(typeof listNewConfigField, 'function')
	assert.equal(typeof tcpToSocketIo, 'function')
	assert.equal(typeof timeZoneConfigField, 'function')
})

test('a null config is left alone by all', () => {
	for (const script of UpgradeScripts) {
		assert.deepEqual(script(context, props(null)), { updatedConfig: null, updatedActions: [], updatedFeedbacks: [] })
	}
})

test('a config without a list gets list 1', () => {
	const config = { host: '127.0.0.1', port: '31601' }
	const result = listNewConfigField(context, props(config))
	assert.equal(result.updatedConfig.list, '1')
	assert.equal(result.updatedConfig.host, '127.0.0.1')
})

test('a config with an existing list is unchanged by the first script', () => {
	const config = { host: '127.0.0.1', port: '31601', list: 'some-guid' }
	assert.equal(listNewConfigField(context, props(config)).updatedConfig, null)
	assert.equal(config.list, 'some-guid')
})

test('a 2.x TCP config becomes an app connection on the LAN port, keeping host and list', () => {
	const config = { host: '192.168.1.20', port: '31601', list: 'some-guid' }
	const result = tcpToSocketIo(context, props(config))
	assert.deepEqual(result.updatedConfig, {
		host: '192.168.1.20',
		port: '31609',
		list: 'some-guid',
		mode: 'app',
		listId: '',
		name: 'Companion',
	})
	assert.deepEqual(result.updatedActions, [])
	assert.deepEqual(result.updatedFeedbacks, [])
})

test('a changed TCP port is still replaced by the LAN port, and a missing host or list gets a default', () => {
	const result = tcpToSocketIo(context, props({ port: '31700' }))
	assert.equal(result.updatedConfig.port, '31609')
	assert.equal(result.updatedConfig.host, '127.0.0.1')
	assert.equal(result.updatedConfig.list, '')
})

test('a config that already has a mode is untouched', () => {
	const config = { mode: 'cloud', listId: 'abc', name: 'Desk' }
	assert.equal(tcpToSocketIo(context, props(config)).updatedConfig, null)
	assert.equal(config.listId, 'abc')
})

test('a connection saved before the Time zone setting gets the device zone; a chosen one is kept', () => {
	const config = { mode: 'cloud', listId: 'abc', name: 'Desk' }
	const result = timeZoneConfigField(context, props(config))
	assert.deepEqual(result.updatedConfig, { mode: 'cloud', listId: 'abc', name: 'Desk', timeZone: 'device' })
	const chosen = { mode: 'app', timeZone: 'schedule' }
	assert.equal(timeZoneConfigField(context, props(chosen)).updatedConfig, null)
	assert.equal(chosen.timeZone, 'schedule')
})

test('a Fullscreen action saved by 2.0.x, without the State option, gets Toggle', () => {
	const bare = { id: 'a1', controlId: 'c1', actionId: 'Fullscreen', options: {} }
	const noOptions = { id: 'a2', controlId: 'c1', actionId: 'Fullscreen' }
	const result = fullscreenStateOption(context, {
		config: null,
		secrets: null,
		actions: [bare, noOptions],
		feedbacks: [],
	})
	assert.deepEqual(result.updatedActions, [bare, noOptions])
	assert.deepEqual(bare.options.Key, { isExpression: false, value: 'toggle' })
	assert.deepEqual(noOptions.options.Key, { isExpression: false, value: 'toggle' })
	assert.equal(result.updatedConfig, null)
	assert.deepEqual(result.updatedFeedbacks, [])
})

test('a Fullscreen action with a State, and every other action, is left alone', () => {
	const chosen = { id: 'a1', actionId: 'Fullscreen', options: { Key: { isExpression: false, value: 'off' } } }
	const expression = { id: 'a2', actionId: 'Fullscreen', options: { Key: { isExpression: true, value: "'on'" } } }
	const other = { id: 'a3', actionId: 'FireNext', options: {} }
	const result = fullscreenStateOption(context, {
		config: null,
		secrets: null,
		actions: [chosen, expression, other],
		feedbacks: [],
	})
	assert.deepEqual(result.updatedActions, [])
	assert.deepEqual(chosen.options.Key, { isExpression: false, value: 'off' })
	assert.deepEqual(expression.options.Key, { isExpression: true, value: "'on'" })
	assert.deepEqual(other.options, {})
})
