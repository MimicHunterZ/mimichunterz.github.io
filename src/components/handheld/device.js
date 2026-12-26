import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const pi = Math.PI;
const resin = (color, roughness = 0.53, metalness = 0, options = {}) =>
	new T.MeshStandardMaterial({ color, roughness, metalness, ...options });
function place(parent, object, x, y, z) {
	parent.add(object);
	object.position.set(x, y, z);
	return object;
}
const group = (p, x, y, z) => place(p, new T.Group(), x, y, z);
const mesh = (p, geo, m, x, y, z) => place(p, new T.Mesh(geo, m), x, y, z);
function box(p, m, x, y, z, w, h, d, r = 0) {
	return mesh(
		p,
		r ? new RoundedBoxGeometry(w, h, d, 2, r) : new T.BoxGeometry(w, h, d),
		m,
		x,
		y,
		z,
	);
}
function round(p, m, x, y, z, r, d, bevel = 0) {
	if (!bevel) {
		const v = mesh(
			p,
			new T.CylinderGeometry(r, r, d, r > 0.2 ? 64 : 24),
			m,
			x,
			y,
			z,
		);
		v.rotation.x = pi / 2;
		return v;
	}
	const outline = new T.Shape();
	outline.absarc(0, 0, r - bevel, 0, 2 * pi, false);
	return extrude(p, m, outline, x, y, z, d, bevel);
}
function border(shape, w, h, r, x = 0, y = 0) {
	const l = x - w / 2,
		b = y - h / 2,
		t = y + h / 2,
		a = x + w / 2;
	shape.moveTo(l + r, b);
	shape.lineTo(a - r, b);
	shape.absarc(a - r, b + r, r, -pi / 2, 0);
	shape.lineTo(a, t - r);
	shape.absarc(a - r, t - r, r, 0, pi / 2);
	shape.lineTo(l + r, t);
	shape.absarc(l + r, t - r, r, pi / 2, pi);
	shape.lineTo(l, b + r);
	shape.absarc(l + r, b + r, r, pi, (3 * pi) / 2);
	return shape;
}
function extrude(p, m, shape, x, y, z, d, b) {
	const geo = new T.ExtrudeGeometry(shape, {
		depth: d - 2 * b,
		bevelEnabled: b > 0,
		bevelThickness: b,
		bevelSize: b,
		bevelSegments: 5,
		curveSegments: 10,
	});
	geo.translate(0, 0, b - d / 2);
	return mesh(p, geo, m, x, y, z);
}
function slab(p, m, x, y, z, w, h, d, r, b, hole) {
	const shape = border(new T.Shape(), w - b * 2, h - b * 2, r - b);
	if (hole)
		shape.holes.push(
			border(
				new T.Path(),
				hole[0] + 2 * b,
				hole[1] + 2 * b,
				hole[2] + b,
				0,
				hole[3] - y,
			),
		);
	return extrude(p, m, shape, x, y, z, d, b);
}
function mark(p, x, y, z, w, h, draw, opaque = false) {
	const c = document.createElement("canvas");
	c.width = Math.round(w * 256);
	c.height = Math.round(h * 256);
	const g = c.getContext("2d");
	g.translate(c.width / 2, c.height / 2);
	g.scale(c.width / w, c.height / h);
	const print = (
		str,
		tx,
		ty,
		size,
		color,
		weight = 600,
		align = "center",
		font = "Arial, sans-serif",
	) => {
		g.fillStyle = color;
		g.font = `${weight} ${size * 100}px ${font}`;
		g.textAlign = align;
		g.textBaseline = "middle";
		g.save();
		g.translate(tx, ty);
		g.scale(0.01, 0.01);
		g.fillText(str, 0, 0);
		g.restore();
	};
	draw(g, print);
	const map = new T.CanvasTexture(c);
	map.colorSpace = T.SRGBColorSpace;
	map.anisotropy = 8;
	const material = new T.MeshBasicMaterial({
		map,
		transparent: !opaque,
		depthWrite: opaque,
		toneMapped: false,
	});
	const plane = mesh(p, new T.PlaneGeometry(w, h), material, x, y, z);
	plane.raycast = () => {};
	if (!opaque) plane.renderOrder = 3;
	return plane;
}
function flatten(p) {
	const batches = new Map();
	for (const obj of [...p.children]) {
		if (!obj.isMesh || obj.material.map || obj.userData.action) continue;
		if (!batches.has(obj.material)) batches.set(obj.material, []);
		batches.get(obj.material).push(obj);
	}
	for (const [material, list] of batches) {
		if (list.length < 2) continue;
		const geometry = mergeGeometries(
			list.map((obj) => {
				obj.updateMatrix();
				p.remove(obj);
				const geo = obj.geometry.index
					? obj.geometry.toNonIndexed()
					: obj.geometry;
				return geo.applyMatrix4(obj.matrix);
			}),
		);
		mesh(p, geometry, material, 0, 0, 0);
	}
}
function mountain(g, x, y, s, color) {
	g.save();
	g.translate(x, y);
	g.scale(s, s);
	g.fillStyle = color;
	g.beginPath();
	g.moveTo(-0.58, 0.32);
	g.lineTo(-0.18, -0.37);
	g.lineTo(0.05, 0.04);
	g.lineTo(0.23, -0.22);
	g.lineTo(0.58, 0.32);
	g.lineTo(0.32, 0.32);
	g.lineTo(0.23, 0.17);
	g.lineTo(0.12, 0.32);
	g.lineTo(-0.09, 0.32);
	g.lineTo(-0.18, 0.06);
	g.lineTo(-0.34, 0.32);
	g.fill();
	g.restore();
}

export function buildDevice(screenTexture) {
	const root = new T.Group();
	const parts = {
		shell: group(root, 0, 0, 0),
		display: group(root, 0, 0, 0),
		cpu: group(root, 0, 0, 0),
		board: group(root, 0, 0, 0),
		battery: group(root, 0, 0, 0),
		back: group(root, 0, 0, 0),
	};
	for (const [key, part] of Object.entries(parts)) part.name = key;
	const { shell, display, cpu, board, battery, back } = parts;
	const ink = resin(0x222629, 0.44),
		rubber = resin(0x36393a, 0.59),
		voids = resin(0x0f1314, 0.76),
		steel = resin(0xb6b7af, 0.34, 0.44),
		chrome = resin(0x686e6c, 0.26, 0.48);
	const gold = resin(0xdab477, 0.38, 0.49),
		brass = resin(0xa26228, 0.53, 0.22);
	const white = resin(0xdddace, 0.47),
		glass = resin(0xebe9de, 0.45, 0.03, {
			transparent: true,
			opacity: 0.825,
		});
	const frame = resin(0xbab9ae, 0.36, 0.13),
		smoke = resin(0x999e99, 0.38, 0.07);
	const flame = resin(0xff570e, 0.36, 0.03, {
		emissive: 0x802000,
		emissiveIntensity: 0.38,
	});
	const screw = (p, x, y, z, a) => {
		round(p, chrome, x, y, z, 0.086, 0.014);
		round(p, steel, x, y, z + 0.006, 0.065, 0.025, 0.009);
		for (const offset of [0, pi / 2])
			box(p, ink, x, y, z + 0.019, 0.08, 0.015, 0.003).rotation.z = a + offset;
	};

	slab(
		shell,
		glass,
		0,
		0,
		0.377,
		4.5,
		6.05,
		0.346,
		0.412,
		0.082,
		[3.982, 2.84, 0.155, 1.13],
	);
	slab(
		shell,
		frame,
		0,
		0,
		0.187,
		4.45,
		6,
		0.043,
		0.39,
		0.011,
		[4.19, 5.74, 0.26, 0],
	);
	slab(
		shell,
		white,
		0,
		0,
		0.103,
		4.47,
		6.02,
		0.138,
		0.398,
		0.05,
		[4.21, 5.76, 0.27, 0],
	);
	slab(
		shell,
		smoke,
		0,
		0,
		0.03,
		4.432,
		5.984,
		0.04,
		0.388,
		0.01,
		[4.22, 5.76, 0.26, 0],
	);
	slab(display, ink, 0, 1.13, 0.359, 4.137, 3.02, 0.098, 0.166, 0.018);
	slab(
		display,
		rubber,
		0,
		1.13,
		0.457,
		3.973,
		2.833,
		0.108,
		0.15,
		0.021,
		[3.762, 2.621, 0.064, 1.13],
	);
	slab(
		display,
		voids,
		0,
		1.13,
		0.513,
		3.915,
		2.78,
		0.034,
		0.116,
		0.011,
		[3.748, 2.606, 0.059, 1.13],
	);
	const screen = mesh(
		display,
		new T.PlaneGeometry(3.78, 2.64),
		new T.MeshBasicMaterial({ map: screenTexture, toneMapped: false }),
		0,
		1.13,
		0.42,
	);
	for (const x of [-1.38, 1.38]) {
		box(display, brass, x, -0.395, 0.363, 0.41, 0.12, 0.045);
		for (let i = 0; i < 8; i++)
			box(
				display,
				gold,
				x - 0.165 + i * 0.047,
				-0.396,
				0.391,
				0.013,
				0.115,
				0.005,
			);
	}
	for (const x of [-1.918, 1.918]) {
		screw(shell, x, 2.733, 0.552, 0.3 + x);
		screw(shell, x, -2.7, 0.552, 0.78 - x);
		for (const y of [-2.7, 2.733])
			round(shell, smoke, x, y, 0.376, 0.132, 0.33);
	}
	round(shell, chrome, 1.527, 2.733, 0.55, 0.075, 0.016);
	round(
		shell,
		new T.MeshBasicMaterial({ color: 0xff590e }),
		1.527,
		2.733,
		0.567,
		0.051,
		0.022,
		0.008,
	);
	for (let i = 0; i < 6; i++) {
		const x = 1.03 + i * 0.127;
		slab(
			shell,
			frame,
			x,
			-2.452,
			0.553,
			0.084,
			0.354,
			0.012,
			0.042,
			0.003,
		).rotation.z = -0.24;
		slab(
			shell,
			ink,
			x,
			-2.452,
			0.558,
			0.052,
			0.307,
			0.011,
			0.026,
			0.003,
		).rotation.z = -0.24;
	}
	for (let i = 0; i < 5; i++) {
		box(
			shell,
			smoke,
			-2.245,
			-1.24 + i * 0.153,
			0.37,
			0.027,
			0.051,
			0.156,
			0.012,
		);
	}
	box(shell, chrome, 0.23, 3.014, 0.303, 0.645, 0.06, 0.18, 0.03);
	box(shell, voids, 0.23, 3.042, 0.303, 0.5, 0.033, 0.127, 0.016);
	box(shell, steel, 0.23, 3.058, 0.303, 0.39, 0.013, 0.034);
	for (let i = 0; i < 2; i++)
		box(
			shell,
			chrome,
			2.247,
			0.79 - i * 0.915,
			0.297,
			0.111,
			0.782,
			0.187,
			0.054,
		);

	mark(shell, 0, 0, 0.555, 4.255, 5.84, (g, t) => {
		const dark = "#292b29",
			gray = "#595b54";
		mountain(g, -1.49, -2.735, 0.258, "#ee5417");
		t("M I M I C", -1.235, -2.728, 0.147, dark, 800, "left");
		t("MH–01", 1.24, -2.727, 0.143, dark, 700, "right", "Menlo,monospace");
		for (const [x, y, r] of [
			[-1.237, 1.43, 0.78],
			[1.26, 1.43, 0.591],
			[0, 1.43, 0.5],
			[0, 2.42, 0.425],
		]) {
			const grad = g.createRadialGradient(
				x,
				y + 0.048,
				r * 0.52,
				x,
				y + 0.048,
				r * 1.13,
			);
			grad.addColorStop(0, "rgba(35,38,32,.42)");
			grad.addColorStop(0.68, "rgba(53,47,38,.14)");
			grad.addColorStop(1, "rgba(68,56,35,0)");
			g.fillStyle = grad;
			g.fillRect(x - 1.17 * r, y - 1.17 * r, 2.34 * r, 2.47 * r);
		}
		t("RANDOM", 1.261, 2.094, 0.126, dark, 700);
		t("SCROLL", 0, 0.903, 0.117, gray, 700);
		t("拆 解", 0, 2.808, 0.118, dark, 700);
		t("FIELD NOTES", -1.779, 2.404, 0.129, dark, 800, "left");
		t(
			"MIMICHUNTERZ",
			-1.779,
			2.565,
			0.106,
			gray,
			500,
			"left",
			"Menlo,monospace",
		);
		for (const i of [-1, 1])
			for (let n = 0; n < 3; n++) {
				const xx = i * 0.435,
					yy = 1.304 + n * 0.126;
				g.fillStyle = gray;
				g.fillRect(xx - 0.022, yy - 0.014, 0.044, 0.028);
			}
		for (const x of [-1, 1]) {
			g.strokeStyle = "#807e77";
			g.lineWidth = 0.012;
			g.beginPath();
			g.moveTo(x * 0.566, 0.532);
			g.lineTo(x * 1.925, 0.532);
			g.stroke();
		}
		t("S Y S T E M", 0, 0.539, 0.118, gray, 700);
	});
	const dx = -1.237,
		dy = -1.43;
	round(shell, frame, dx, dy, 0.548, 0.775, 0.043, 0.019);
	round(shell, smoke, dx, dy, 0.559, 0.731, 0.036, 0.012);
	round(shell, ink, dx, dy, 0.57, 0.687, 0.03, 0.008);
	for (const [i, j] of [
		[1, 0],
		[0, 1],
		[-1, 0],
		[0, -1],
	]) {
		const cap = box(
			shell,
			rubber,
			dx + i * 0.427,
			dy + j * 0.427,
			0.657,
			i ? 0.457 : 0.446,
			i ? 0.446 : 0.457,
			0.189,
			0.052,
		);
		cap.userData.action = i < 0 || j > 0 ? "prev" : "next";
		const arrow = new T.Shape();
		arrow.moveTo(0.046, 0);
		arrow.lineTo(-0.039, 0.063);
		arrow.lineTo(-0.039, -0.063);
		arrow.closePath();
		const chevron = extrude(
			shell,
			steel,
			arrow,
			dx + i * 0.494,
			dy + j * 0.494,
			0.753,
			0.004,
			0,
		);
		chevron.rotation.z = Math.atan2(j, i);
		chevron.userData.action = cap.userData.action;
	}
	box(shell, rubber, dx, dy, 0.658, 0.459, 0.459, 0.186, 0.04).userData.action =
		"read";
	round(shell, ink, dx, dy, 0.749, 0.13, 0.01).userData.action = "read";
	round(shell, rubber, dx, dy, 0.754, 0.099, 0.008).userData.action = "read";
	const wheel = group(shell, 0, -1.43, 0.55);
	box(shell, ink, 0, -1.43, 0.558, 0.78, 0.64, 0.081, 0.04);
	const spindle = (m, x, r, d) => {
		const o = mesh(wheel, new T.CylinderGeometry(r, r, d, 48), m, x, 0, 0);
		o.rotation.z = pi / 2;
	};
	spindle(chrome, 0, 0.263, 0.713);
	spindle(steel, 0, 0.257, 0.585);
	for (const x of [-0.322, 0.322]) spindle(steel, x, 0.268, 0.043);
	for (let i = 0; i < 34; i++) {
		const a = (i * 2 * pi) / 34;
		box(
			wheel,
			chrome,
			0,
			0.254 * Math.sin(a),
			0.254 * Math.cos(a),
			0.58,
			0.021,
			0.02,
		).rotation.x = -a;
	}
	const orange = group(shell, 1.26, -1.43, 0.55);
	round(shell, frame, 1.26, -1.43, 0.558, 0.554, 0.044, 0.019);
	round(shell, voids, 1.26, -1.43, 0.583, 0.505, 0.059, 0.02);
	round(orange, resin(0xc1360b, 0.42), 0, 0, 0.079, 0.456, 0.112, 0.035);
	round(orange, flame, 0, 0, 0.147, 0.449, 0.144, 0.064);
	mark(orange, 0, 0, 0.222, 0.6, 0.6, (g) => {
		g.rotate(-0.272);
		g.strokeStyle = "#ffebce";
		g.lineWidth = 0.026;
		g.beginPath();
		g.roundRect(-0.195, -0.195, 0.39, 0.39, 0.07);
		g.stroke();
		g.fillStyle = "#fff1d7";
		for (const [x, y] of [
			[0, 0],
			[-1, -1],
			[1, -1],
			[1, 1],
			[-1, 1],
		]) {
			g.beginPath();
			g.arc(x * 0.097, y * 0.097, 0.026, 0, pi * 2);
			g.fill();
		}
	});
	const split = group(shell, 0, -2.42, 0.55);
	slab(shell, chrome, 0, -2.42, 0.563, 0.973, 0.427, 0.052, 0.197, 0.017);
	slab(split, ink, 0, 0, 0.065, 0.908, 0.36, 0.128, 0.17, 0.044);
	mark(split, 0, 0, 0.133, 0.82, 0.3, (g) => {
		g.strokeStyle = "#f2f1e6";
		g.lineWidth = 0.022;
		for (const y of [-0.055, 0, 0.055]) {
			g.beginPath();
			g.moveTo(-0.135, y);
			g.lineTo(0, y + 0.052);
			g.lineTo(0.135, y);
			if (y < 0) {
				g.lineTo(0, y - 0.052);
				g.closePath();
			}
			g.stroke();
		}
	});

	const enamel = resin(0x214f49, 0.63);
	slab(board, enamel, 0, 0, 0.016, 4.115, 5.654, 0.091, 0.235, 0.015);
	mark(board, 0, 0, 0.063, 4.065, 5.6, (g, t) => {
		g.lineWidth = 0.012;
		g.strokeStyle = "#c0b87d";
		g.beginPath();
		g.roundRect(-1.98, -2.745, 3.96, 5.49, 0.16);
		g.stroke();
		for (const direction of [1, -1]) {
			g.save();
			g.scale(direction, 1);
			for (let i = 0; i < 26; i++) {
				const side = i % 2 ? 1 : -1,
					xx = 0.52 + i * 0.045,
					yy = -0.36 + side * (0.4 + i * 0.035);
				g.strokeStyle = i % 3 ? "#598471" : "#9e995d";
				g.lineWidth = 0.013;
				g.beginPath();
				g.moveTo(0.47, yy);
				g.lineTo(xx, yy);
				g.lineTo(xx + 0.21, yy + 0.21 * side);
				g.lineTo(xx + 0.21, yy + side * 0.69);
				g.stroke();
				g.fillStyle = "#dcba71";
				g.beginPath();
				g.arc(xx + 0.21, yy + side * 0.69, 0.024, 0, 2 * pi);
				g.fill();
			}
			g.restore();
		}
		t(
			"MH-01    /    CONTROL BOARD   REV. A",
			0,
			-2.53,
			0.125,
			"#d7e8d3",
			600,
			"center",
			"monospace",
		);
		t(
			"ASSEMBLY    ·    01",
			0,
			2.58,
			0.094,
			"#d7e8d3",
			600,
			"center",
			"monospace",
		);
		for (let i = 0; i < 15; i++) {
			g.beginPath();
			g.arc(-1.72 + i * 0.246, 2.35, 0.057, 0, pi * 2);
			g.fillStyle = "#d2b971";
			g.fill();
			g.beginPath();
			g.arc(-1.72 + i * 0.246, 2.35, 0.031, 0, pi * 2);
			g.fillStyle = "#212925";
			g.fill();
		}
	});
	const chip = (x, y, w, h, n) => {
		box(board, ink, x, y, 0.126, w, h, 0.097, 0.021);
		round(
			board,
			steel,
			x - w / 2 + 0.075,
			y + h / 2 - 0.073,
			0.175,
			0.027,
			0.003,
		);
		for (const side of [-1, 1])
			for (let i = 0; i < n; i++) {
				box(
					board,
					steel,
					x + side * (w / 2 + 0.034),
					y + h * ((i + 0.5) / n - 0.5),
					0.094,
					0.099,
					0.033,
					0.063,
				);
			}
	};
	for (const side of [-1, 1]) {
		chip(side * 1.457, 0.63, 0.42, 0.87, 10);
		chip(side * 1.455, -0.478, 0.34, 0.58, 6);
		chip(side * 1.486, 1.94, 0.427, 0.56, 6);
		round(board, gold, side * 1.235, -1.437, 0.078, 0.398, 0.031);
		round(board, ink, side * 1.235, -1.437, 0.094, 0.372, 0.021);
		round(board, steel, side * 1.235, -1.437, 0.12, 0.268, 0.056);
		round(board, rubber, side * 1.235, -1.437, 0.166, 0.21, 0.063);
		for (let i = 0; i < 21; i++) {
			const x = side * (0.125 + Math.floor(i / 3) * 0.11),
				y = -0.764 - (i % 3) * 0.224;
			box(board, steel, x, y, 0.085, 0.059, 0.149, 0.052);
			box(board, i % 4 ? ink : gold, x, y, 0.094, 0.061, 0.091, 0.055);
		}
		for (const y of [-2.588, 2.588]) {
			round(board, gold, side * 1.81, y, 0.068, 0.116, 0.019);
			round(board, ink, side * 1.81, y, 0.08, 0.079, 0.02);
		}
		for (let i = 0; i < 8; i++) {
			box(
				board,
				i % 2 ? gold : steel,
				side * 1.84,
				1.14 - i * 0.227,
				0.094,
				0.13,
				0.095,
				0.064,
			);
		}
	}
	chip(0, 2.031, 0.811, 0.48, 5);
	chip(0, -1.908, 0.71, 0.54, 6);
	for (let i = 0; i < 16; i++) {
		box(board, gold, -0.74 + i * 0.099, 2.742, 0.084, 0.06, 0.14, 0.042);
	}
	for (const side of [-1, 1])
		for (let i = 0; i < 16; i++) {
			for (const horizontal of [true, false]) {
				const u = (i - 7.5) * 0.096;
				box(
					cpu,
					gold,
					horizontal ? u : side * 0.92,
					0.54 + (horizontal ? side * 0.92 : u),
					0.137,
					horizontal ? 0.05 : 0.196,
					horizontal ? 0.196 : 0.05,
					0.045,
				);
			}
		}
	slab(cpu, ink, 0, 0.54, 0.183, 1.78, 1.78, 0.144, 0.091, 0.031);
	slab(cpu, chrome, 0, 0.54, 0.259, 1.59, 1.59, 0.052, 0.088, 0.021);
	slab(cpu, rubber, 0, 0.54, 0.288, 1.501, 1.501, 0.02, 0.072, 0.009);
	mark(cpu, 0, 0.54, 0.3, 1.46, 1.46, (g, t) => {
		mountain(g, 0, -0.185, 0.63, "#ebede3");
		t("MH 01", 0, 0.257, 0.214, "#ffeedb", 700);
		t("MIMIC  •  ARM", 0, 0.498, 0.113, "#b8bfba", 400, "center", "monospace");
		g.fillStyle = "#edb877";
		g.beginPath();
		g.arc(-0.59, -0.59, 0.045, 0, 2 * pi);
		g.fill();
	});
	const wrap = resin(0x383b3d, 0.44, 0.28);
	slab(battery, wrap, 0, -0.22, -0.172, 3.596, 3.99, 0.244, 0.197, 0.081);
	for (const side of [-1, 1]) {
		box(battery, steel, side * 1.756, -0.22, -0.16, 0.062, 3.576, 0.178, 0.029);
	}
	box(battery, brass, -0.872, 1.966, -0.149, 0.63, 0.62, 0.084);
	for (let i = 0; i < 11; i++)
		box(battery, gold, -1.132 + i * 0.052, 2.028, -0.103, 0.021, 0.483, 0.015);
	box(battery, ink, -0.872, 2.194, -0.128, 0.69, 0.119, 0.101, 0.015);
	mark(battery, 0, -0.22, -0.048, 3.39, 3.72, (g, t) => {
		t("MIMIC", -1.396, -1.459, 0.202, "#ededda", 800, "left");
		t("充电式锂离子电池", -1.395, -1.101, 0.147, "#cccfc4", 400, "left");
		t("Li-ion", -1.435, -0.421, 0.546, "#f1f2df", 700, "left");
		t(
			"3.8 V     1200 mAh      4.56 Wh",
			-1.393,
			0.025,
			0.145,
			"#c0c4c3",
			600,
			"left",
			"monospace",
		);
		t("+    –", 1.395, -1.471, 0.264, "#f7f3de", 700, "right", "monospace");
		g.fillStyle = "#b0b1ad";
		for (let i = 0; i < 7; i++)
			g.fillRect(-1.37, 0.43 + i * 0.086, i === 6 ? 1.39 : 2.747, 0.03);
		for (let i = 0; i < 68; i++)
			g.fillRect(-1.37 + i * 0.04, 1.265, 0.006 + (i % 4) * 0.006, 0.254);
	});
	slab(
		back,
		frame,
		0,
		0,
		-0.192,
		4.453,
		5.986,
		0.4,
		0.406,
		0.077,
		[4.13, 5.67, 0.261, 0],
	);
	slab(back, white, 0, 0, -0.438, 4.467, 6, 0.25, 0.404, 0.103);
	const rear = group(back, 0, 0, -0.563);
	rear.rotation.y = pi;
	for (const x of [-1.858, 1.858]) {
		for (const y of [-2.617, 2.617]) screw(rear, x, y, 0.003, x + y);
		for (let i = 0; i < 6; i++) {
			box(rear, frame, x, 1.71 - i * 0.26, 0.009, 0.293, 0.048, 0.04, 0.02);
		}
	}
	slab(rear, smoke, 0, -1.522, 0.006, 3.651, 2.034, 0.054, 0.216, 0.022);
	slab(rear, white, 0, -1.522, 0.041, 3.605, 1.995, 0.072, 0.186, 0.025);
	slab(rear, ink, 0, -1.53, 0.082, 2.97, 1.36, 0.026, 0.145, 0.009);
	mark(rear, 0, -1.53, 0.099, 2.886, 1.241, (g, t) => {
		const cream = "#e7ebdd";
		mountain(g, -1.139, -0.395, 0.3, "#ff6314");
		t("MIMIC", -0.88, -0.392, 0.17, cream, 800, "left");
		t("MH–01", 1.276, -0.39, 0.18, cream, 600, "right", "monospace");
		t(
			"POCKET JOURNAL     5 V ⎓ 1 A",
			-1.306,
			-0.096,
			0.127,
			cream,
			500,
			"left",
			"monospace",
		);
		t(
			"S/N  2026-1226-001",
			-1.306,
			0.154,
			0.131,
			cream,
			500,
			"left",
			"monospace",
		);
		t("MIMICHUNTERZ", -1.306, 0.397, 0.137, cream, 700, "left", "monospace");
		g.fillStyle = cream;
		for (let i = 0; i < 29; i++)
			g.fillRect(0.213 + i * 0.037, 0.038, 0.009 + (i % 3) * 0.008, 0.396);
	});
	const sticker = group(rear, -0.263, 1.089, 0.026);
	sticker.rotation.z = 0.198;
	round(sticker, frame, 0, 0, 0, 1.161, 0.039, 0.013);
	mark(sticker, 0, 0, 0.023, 2.4, 2.4, (g, t) => {
		g.beginPath();
		g.arc(0, 0, 1.162, 0, 2 * pi);
		g.fillStyle = "#fff5dc";
		g.fill();
		g.beginPath();
		g.arc(0, 0, 1.07, 0, 2 * pi);
		g.fillStyle = "#f4651a";
		g.fill();
		g.clip();
		g.fillStyle = "#fff5d7";
		g.beginPath();
		g.arc(0.315, -0.284, 0.206, 0, 2 * pi);
		g.fill();
		mountain(g, 0, -0.086, 1.72, "#203329");
		g.fillStyle = "#203329";
		g.fillRect(-1.16, 0.445, 2.32, 0.902);
		t("M I M I C", 0, 0.31, 0.218, "#fff9df", 800);
		t(
			"POCKET  JOURNAL",
			0,
			0.621,
			0.139,
			"#fff9df",
			700,
			"center",
			"monospace",
		);
	});
	for (const p of [
		wheel,
		split,
		orange,
		rear,
		sticker,
		...Object.values(parts),
	])
		flatten(p);
	return { root, parts, screen, wheel, orange, split };
}
