import { lowBattery, views } from './devices.js'

const deviceIcons = {
	phone: '<rect x="7.5" y="43.5" width="7" height="12" rx="1.5"/><path d="M10 53.5h2"/>',
	tablet: '<rect x="4" y="44.5" width="14" height="10" rx="1.5"/><path d="M16 49v1"/>',
	browser: '<circle cx="11" cy="49.5" r="6"/><ellipse cx="11" cy="49.5" rx="2.7" ry="6"/><path d="M5 49.5h12"/>',
	companion:
		'<rect x="5" y="44" width="4" height="4"/><rect x="13" y="44" width="4" height="4"/><rect x="5" y="51" width="4" height="4"/><rect x="13" y="51" width="4" height="4"/>',
}

function deviceIcon(row) {
	if (Object.hasOwn(deviceIcons, row.kind)) return deviceIcons[row.kind]
	if (row.state === 'Offline' || row.state === 'Conflict' || row.view === 'stalled')
		return '<path d="M11 43l7 12H4z M11 47v3 M11 52.5v.1"/>'
	return '<path d="M8 47a3 3 0 1 1 4 2.8q-1 .4-1 1.7 M11 54v.1"/>'
}

function header(row, slot, accent) {
	const external = row.power === 'external'
	const charge = row.battery == null ? '' : row.battery + '%'
	const size = slot >= 10 && row.battery === 100 ? 9 : 10
	const id = slot ? `<text x="4" y="11" font-size="${size}">#${slot}</text>` : ''
	if (!charge && !external) return id || '<text x="4" y="11">–</text>'
	// Keep a five-pixel gap after the ID, including two-digit slots.
	const x = slot ? 9 + Math.ceil((String(slot).length + 1) * size * 0.56) : 4
	if (external) return id + `<text x="${x}" y="11" font-size="${size}">${(charge + ' AC').trim()}</text>`
	const color = lowBattery(row) ? accent : 'white'
	const gauge = Math.ceil(((charge.length - 1) * 0.56 + 0.9) * size) + 3
	return `${id}<g transform="translate(${x} 0)" fill="${color}">
		<text x="0" y="11" font-size="${size}">${charge}</text>
		<g transform="translate(${gauge} 0)">
			<rect y="4" width="14" height="8" rx="1" fill="none" stroke="${color}"/>
			<path d="M15 6h2v4h-2z"/>
			<rect x="1.5" y="5.5" width="${(11 * row.battery) / 100}" height="5"/>
		</g>
	</g>`
}

// Approximate Arial advances in ems without bundling a font engine.
function advance(char) {
	if (/[ ilI.,'!:|]/.test(char)) return 0.28
	if (/[frt()]/.test(char)) return 0.35
	if (/[MWmw@]/.test(char)) return 0.94
	if (/[A-Z]/.test(char)) return 0.73
	return char.codePointAt(0) >= 0x2e80 ? 1 : 0.56
}

function nameGraphic(name) {
	const chars = Array.from(name.replace(/\s+/g, ' ').replace(/[\p{Cc}\ufffe\uffff]/gu, '')).slice(0, 64)
	const width = chars.reduce((sum, ch) => sum + advance(ch), 0)
	const line = (value, y, size) => {
		const safe = value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
		return `<text x="4" y="${y}" font-size="${size}" font-weight="normal" fill="white">${safe}</text>`
	}
	if (width * 12 <= 64) return line(chars.join(''), 32, 12)

	// Prefer whole words, then split long identifiers. Keep both lines the same size.
	for (const size of [11, 10, 9]) {
		let used = 0
		let split = 0
		let best = Infinity
		for (let i = 1; i < chars.length; i++) {
			used += advance(chars[i - 1])
			if (used * size > 64) break
			const rest = width - used - (chars[i] === ' ' ? advance(' ') : 0)
			if (rest * size > 64 || (size > 9 && chars[i] !== ' ')) continue
			const score = Math.abs(used - rest) + (chars[i] === ' ' ? 0 : 20)
			if (score < best) {
				best = score
				split = i
			}
		}
		if (split)
			return line(chars.slice(0, split).join('').trim(), 26, size) + line(chars.slice(split).join('').trim(), 38, size)
	}

	let first = ''
	let second = ''
	let used = 0
	for (const char of chars) {
		if (used + advance(char) > 64 / 9) break
		first += char
		used += advance(char)
	}
	used = 1 // reserve space for the ellipsis
	for (const char of chars.join('').slice(first.length).trimStart()) {
		if (used + advance(char) > 64 / 9) break
		second += char
		used += advance(char)
	}
	return line(first.trimEnd(), 26, 9) + line(second.trimEnd() + '…', 38, 9)
}

function modeLabel(row) {
	if (row.state === 'Conflict') return 'ID conflict'
	if (row.state !== 'Connected') return row.state
	if (row.view === 'stalled') return 'Stalled'
	if (row.view === 'inactive') return 'None'
	return views[row.view] || 'Unknown'
}

function accentColor(row) {
	if (row.state === 'Conflict' || row.state === 'Offline' || row.view === 'stalled' || lowBattery(row, 9))
		return '#ff797b'
	if (lowBattery(row)) return '#ffcc61'
	if (row.view === 'timer' || row.view === 'schedule') return '#52e4bd'
	return row.view === 'control' ? '#8abeff' : '#b4bdd0'
}

export function emptyDevicePanel(index, layer = 'full') {
	const style = { text: '', bgcolor: 0x131a23 }
	if (layer !== 'center' && layer !== 'full') return style

	const size = Math.min(10, 64 / (2.8 + String(index).length * 0.56))
	const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="288" height="232" viewBox="0 0 72 58">
		<text x="36" y="33" text-anchor="middle" font-family="Arial, sans-serif" font-size="${size}" fill="#8192a6">Index ${index}</text>
	</svg>`
	return { ...style, png64: 'data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64') }
}

export function devicePanel(row, selection, layer = 'full') {
	// Only a fixed slot selector follows a stored number, even if the current row is registered.
	const slot = /^slot([1-9]|1[0-6])$/.test(selection) ? Number(selection.slice(4)) : undefined
	const accent = accentColor(row)
	const label = modeLabel(row)
	const labelSize = Math.min(11, Math.floor(84 / label.length))
	const name = row.name?.trim() || row.deviceId?.slice(0, 8) || (slot ? 'Device ' + slot : 'Device')
	// Transparent layers share the original viewBox so they coincide with the
	// full panel when the top bar is present. Companion aligns each independently.
	const full = layer === 'full'
	const parts = []
	if (full || layer === 'top') parts.push(header(row.state === 'Connected' ? row : {}, slot, accent))
	if (full || layer === 'center') parts.push(nameGraphic(name))
	if (full || layer === 'bottom') {
		parts.push(`<rect y="41" width="72" height="17" fill="#101721"/>
		<g stroke="${accent}" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" fill="none">${deviceIcon(row)}</g>
		<text x="45" y="53" text-anchor="middle" font-size="${labelSize}">${label}</text>`)
	}
	const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="288" height="232" viewBox="0 0 72 58"
		font-family="Arial, sans-serif" font-weight="bold" font-size="10" fill="${accent}">${parts.join('')}</svg>`
	return {
		text: '',
		color: 0xffffff,
		bgcolor: 0x18212d,
		png64: 'data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64'),
	}
}
