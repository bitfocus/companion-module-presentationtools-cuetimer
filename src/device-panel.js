import { lowBattery, views } from './devices.js'

const icons = {
	display: 'M4 46h13v8H4z M10.5 54v2 M7 56h7',
	control: 'M5 45v10 M10 45v10 M15 45v10 M3.5 48h3 M8.5 52h3 M13.5 48h3',
	none: 'M16 50a5.5 5.5 0 1 1-11 0a5.5 5.5 0 1 1 11 0 M7 54l7-8',
	warning: 'M10 44l7 12H3z M10 48v3 M10 53.5v.1',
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

const modeColors = { display: '#52e4bd', control: '#8abeff', none: '#b4bdd0' }

function modeIcon(row) {
	if (row.state === 'Conflict' || row.state === 'Offline' || row.view === 'stalled') return 'warning'
	if (row.view === 'timer' || row.view === 'schedule') return 'display'
	return row.view === 'control' ? 'control' : 'none'
}

function modeLabel(row) {
	if (row.state === 'Conflict') return 'ID conflict'
	if (row.state !== 'Connected') return row.state
	if (row.view === 'stalled') return 'Stalled'
	if (row.view === 'inactive') return 'None'
	return views[row.view] || 'Unknown'
}

function accentColor(row, icon) {
	if (icon === 'warning' || lowBattery(row, 9)) return '#ff797b'
	if (lowBattery(row)) return '#ffcc61'
	return modeColors[icon]
}

export function devicePanel(row, selection) {
	const slot = row.slot ?? (selection?.startsWith('slot') ? Number(selection.slice(4)) : undefined)
	const icon = modeIcon(row)
	const accent = accentColor(row, icon)
	const label = modeLabel(row)
	const labelSize = Math.min(11, Math.floor(84 / label.length))
	const name = row.name?.trim() || row.deviceId?.slice(0, 8) || (slot ? 'Device ' + slot : 'Device')
	const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="288" height="232" viewBox="0 0 72 58"
		font-family="Arial, sans-serif" font-weight="bold" font-size="10" fill="${accent}">
		${header(row.state === 'Connected' ? row : {}, slot, accent)}
		${nameGraphic(name)}
		<rect y="41" width="72" height="17" fill="#101721"/>
		<path d="${icons[icon]}" stroke="${accent}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
		<text x="45" y="53" text-anchor="middle" font-size="${labelSize}">${label}</text>
	</svg>`
	return {
		text: '',
		color: 0xffffff,
		bgcolor: 0x18212d,
		png64: 'data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64'),
	}
}
