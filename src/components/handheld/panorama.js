export function createPanorama() {
	const sky = document.querySelector("#sky"),
		nightSky = sky.querySelector("#panorama"),
		daySky = document.createElement("canvas"),
		stars = sky.querySelector("#twinkle");
	daySky.id = "daylight";
	nightSky.after(daySky);
	const button = document.querySelector("#skymode");
	const { sin, cos, abs, floor, round, min, max, sqrt, PI } = Math;
	const lerp = (a, b, t) => a + (b - a) * t;
	const clip = (t) => min(1, max(0, t));
	const ease = (x) => x * x * (3 - 2 * x);
	const noiseGrid = new Float32Array(256 * 256);
	let seed = 113;
	const rand = () => {
		seed = (seed * 16807) % 2147483647;
		return seed / 2147483647;
	};
	for (let i = 0; i < noiseGrid.length; i++) noiseGrid[i] = rand() - 0.5;
	function noise(x, y) {
		const a = floor(x),
			b = floor(y),
			t = ease(x - a),
			v = ease(y - b),
			left = a & 255,
			right = (a + 1) & 255,
			lo = (b & 255) << 8,
			hi = ((b + 1) & 255) << 8;
		return lerp(
			lerp(noiseGrid[left + lo], noiseGrid[right + lo], t),
			lerp(noiseGrid[left + hi], noiseGrid[right + hi], t),
			v,
		);
	}
	function draw(canvas, day) {
		const width = sky.offsetWidth,
			height = sky.offsetHeight;
		if (!width || !height) return;
		const step = max(1.7, min(width / 550, height / 335));
		const w = round(width / step),
			h = round(height / step);
		const phone = width <= 800;
		seed = 758;
		canvas.width = w;
		canvas.height = h;
		const g = canvas.getContext("2d");
		function rect(c, x, y, s = 1, d = 1) {
			g.fillStyle = c;
			g.fillRect(round(x), round(y), round(s), round(d));
		}
		function glow(x, y, r, c, ys = 1) {
			const grad = g.createRadialGradient(0, 0, 0, 0, 0, r);
			grad.addColorStop(0, c);
			grad.addColorStop(1, `${c.slice(0, 7)}00`);
			g.save();
			g.translate(x, y);
			g.scale(1, ys);
			g.fillStyle = grad;
			g.fillRect(-r, -r, 2 * r, 2 * r);
			g.restore();
		}
		function ramp(stops) {
			const grad = g.createLinearGradient(0, 0, 0, h);
			for (const [p, c] of stops) grad.addColorStop(p, c);
			g.fillStyle = grad;
			g.fillRect(0, 0, w, h);
		}
		ramp(
			day
				? [
						[0, "#63bceb"],
						[0.42, "#99dbfb"],
						[0.66, "#f9ebc9"],
						[0.9, "#ffcd8d"],
						[1, "#f8bc7b"],
					]
				: [
						[0, "#080f2c"],
						[0.28, "#142158"],
						[0.54, "#404795"],
						[0.705, "#9364b2"],
						[0.799, "#e9879a"],
						[0.884, "#ffc282"],
						[1, "#ffd99a"],
					],
		);
		const v = min(h, w * 0.91);
		glow(w * 0.65, h * 0.46, v * 0.72, day ? "#fff9ea65" : "#3769ed75");
		glow(w * 0.87, h * 0.74, v * 0.625, day ? "#ffedc480" : "#ff5f8f61", 0.65);
		glow(w * 0.517, h * 0.89, v * 0.36, day ? "#fffacdd0" : "#ffcd76e9", 0.28);
		if (!day) {
			const img = g.getImageData(0, 0, w, h),
				pixels = img.data;
			for (let j = 0; j < h * 0.8; j++)
				for (let i = 0; i < w; i++) {
					const s = (i + j * w) * 4,
						x = i / v,
						y = j / v;
					const streak = abs(
						(i - w * 0.44 + j * 0.69) / v + noise(x * 4, y * 3) * 0.18,
					);
					const p = max(0, 0.9 - (1.3 * j) / h) * clip(1 - streak * 3.4);
					const f =
						noise(4 * x, 4 * y) * 0.42 +
						noise(10 * x, 9 * y) * 0.36 +
						noise(22 * x, 22 * y) * 0.22 +
						noise(52 * x, 52 * y) * 0.16 +
						rand() * 0.085;
					const a = max(0, (f + 0.13) * p * 1.8);
					pixels[s] += a * 51 + f * 10;
					pixels[s + 1] += a * 49 + f * 11;
					pixels[s + 2] += a * 101 + f * 17;
				}
			g.putImageData(img, 0, 0);
			for (let i = 0; i < (w * h) / 90; i++) {
				const y = rand() * h * 0.76,
					x =
						i % 2 === 1
							? rand() * w
							: w * 0.44 - 0.69 * y + (rand() + rand() - 1) * v * 0.23;
				if (x < 1 || x >= w) continue;
				const opacity = rand() ** 3 * clip(1 - (y / h) * 1.12);
				g.globalAlpha = opacity * 0.86;
				rect(i % 5 === 1 ? "#ffd4bc" : "#cfedff", x, y);
			}
			g.globalAlpha = 1;
		}
		const mx = round(
				w *
					(phone ? 0.888 : min(0.93, 0.892 + 0.05 * clip((h / w - 0.47) * 2))),
			),
			my = round(h * (phone ? 0.278 : 0.249)),
			r = round(phone ? v * 0.05 : min(w * 0.036, v * 0.046));
		glow(mx, my, r * 5, day ? "#fff6c6a8" : "#ffbdac3c");
		glow(mx, my, r * 2.2, day ? "#ffefaef5" : "#fff0a94c");
		for (let j = -r; j <= r; j++)
			for (let i = -r; i <= r; i++) {
				const d = sqrt(i * i + j * j);
				if (d > r + 0.26) continue;
				if (!day && (i - r * 0.44) ** 2 + (j + r * 0.4) ** 2 < (r * 0.94) ** 2)
					continue;
				rect(
					day
						? d > r - 1
							? "#ffeb9d"
							: "#fffde1"
						: d > r - 1
							? "#ffba80"
							: j > r * 0.75
								? "#ffdb94"
								: "#fff4c5",
					mx + i,
					my + j,
				);
			}
		const billows = day
			? [
					["#fffce5", "#fff7df", "#ffe8d3", "#eacdd1", "#d6c1ce", "#bbaabd"],
					["#fffdf2", "#fff6dc", "#ffe5c5", "#e6d6ce", "#c1cfdf", "#99c1dc"],
					["#fffdf1", "#fff2d5", "#ffe6ce", "#e0d7d3", "#b4d3e7", "#94c3e3"],
				]
			: [
					["#ffdda4", "#ffaf87", "#e77e94", "#ae638e", "#875b9c", "#6b5897"],
					["#ffc69c", "#f7959f", "#c174a6", "#895fa2", "#58518c", "#3d447f"],
					["#ffb796", "#d482a4", "#9769ad", "#61539a", "#3b437e", "#232f65"],
				];
		function cloud(cx, cy, r, l, sy, light) {
			const cl = billows[l],
				puffs = [];
			function puff(x, y, a) {
				puffs.push([x, y, a]);
				for (let k = 0; k < 8; k++) {
					const theta = ((k + rand()) * PI) / 8;
					const b = (0.17 + rand() * 0.25) * a;
					puffs.push([x + cos(theta) * a * 0.81, y - sin(theta) * a * 0.8, b]);
				}
			}
			puff(-0.13, 0.18, 0.88);
			puff(0.43, 0.15, 0.66);
			puff(0.98, 0.32, 0.42);
			puff(-0.86, 0.36, 0.53);
			puff(-1.39, 0.51, 0.26);
			puff(1.45, 0.54, 0.18);
			const stagger = rand() * 130;
			const startX = max(0, floor(cx - 1.8 * r)),
				endX = min(w, cx + 1.8 * r);
			for (
				let y = max(0, floor(cy - 1.13 * r * sy));
				y < min(h, cy + 0.82 * r * sy);
				y++
			) {
				for (let x = startX; x < endX; x++) {
					let u = (x - cx) / r,
						b = (y - cy) / sy / r;
					const detail =
						noise(x * 0.21, y * 0.34) * 0.048 +
						noise(stagger + u * 9, b * 7) * 0.1;
					b += detail + noise(x * 0.061, y * 0.087) * 0.11;
					u += noise(x * 0.107, y * 0.113) * 0.08;
					if (b > 0.66 + noise(x * 0.033, y * 0.08) * 0.12) continue;
					let highest = -3,
						k = 0;
					for (const [px, py, rad] of puffs) {
						const dx = u - px,
							dy = b - py;
						if (abs(dx) > rad || abs(dy) > rad) continue;
						const ds = rad * rad - dx * dx - dy * dy;
						if (ds < 0) continue;
						const ht = sqrt(ds);
						if (ht + 0.18 * py > highest) {
							highest = ht + 0.18 * py;
							k = (-dy * 0.83 + light * dx * 0.53 - 0.38 * ht) / rad;
						}
					}
					if (highest < -2) continue;
					const lit = k * 0.61 - 0.51 * b + light * 0.17 * u + detail;
					const idx =
						lit > 0.81
							? 0
							: lit > 0.63
								? 1
								: lit > 0.42
									? 2
									: lit > 0.12
										? 3
										: lit > -0.19
											? 4
											: 5;
					rect(cl[idx], x, y);
				}
			}
			for (let i = 0; i < 20; i++) {
				const q = rand() * 3.55 - 1.76;
				rect(
					cl[i % 4 === 0 ? 1 : 4],
					cx + r * q - r * 0.19,
					cy + r * sy * (0.47 + rand() * 0.22),
					rand() * r * 0.48 + 1,
					1,
				);
			}
		}
		function wisp(x, y, len, c) {
			x *= w;
			y *= h;
			len *= v;
			for (let i = 0; i < 21; i++) {
				const shift = rand() - 0.5;
				rect(
					c,
					x + len * shift * 0.87,
					y + len * rand() * 0.04 + shift * len * 0.045,
					len * rand() * 0.22 + 1,
				);
			}
		}
		wisp(0.88, 0.34, 0.33, day ? "#fffdecc8" : "#dea8e589");
		wisp(0.535, 0.502, 0.2, day ? "#fffcf4b7" : "#f0a6ce6b");
		wisp(0.94, 0.395, 0.25, day ? "#fffdf2c7" : "#f9afd16c");
		wisp(0.52, 0.764, 0.28, day ? "#fff7e3" : "#ffb299c4");
		cloud(0.95 * w, 0.462 * h, 0.136 * v, 1, 0.37, -1);
		cloud(0.548 * w, 0.601 * h, 0.086 * v, 1, 0.31, 1);
		cloud(0.44 * w, 0.809 * h, 0.116 * v, 0, 0.31, 1);
		cloud(0.67 * w, 0.779 * h, 0.147 * v, 0, 0.42, -1);
		cloud(0.842 * w, 0.673 * h, 0.188 * v, 0, 0.71, -1);
		cloud(1.036 * w, 0.655 * h, 0.231 * v, 1, 0.8, -1);
		cloud(0.904 * w, 0.777 * h, 0.18 * v, 1, 0.69, -1);
		cloud(0.764 * w, 0.812 * h, 0.117 * v, 1, 0.57, -1);
		cloud(1.034 * w, 0.835 * h, 0.156 * v, 2, 0.86, -1);
		cloud(0.115 * w, (phone ? 0.758 : 0.813) * h, 0.2 * v, 0, 0.34, 1);
		cloud(
			(phone ? -0.051 : -0.085) * w,
			(phone ? 0.671 : 0.764) * h,
			0.196 * v,
			1,
			0.72,
			1,
		);
		cloud(0.126 * w, 0.834 * h, 0.177 * v, 1, 0.4, 1);
		cloud(0.291 * w, 0.845 * h, 0.133 * v, 1, 0.336, 1);
		cloud(0.012 * w, 0.844 * h, 0.196 * v, 2, 0.44, 1);
		const horizon = round(0.9 * h);
		const ridge = day
			? ["#bf9894", "#a28588", "#736b79", "#3e5062", "#253e51", "#1b3141"]
			: ["#b06288", "#714a7c", "#40356d", "#202650", "#121936", "#090f25"];
		const peak = (x, c, a, b) => clip(1 - abs(x - c) / a) * b;
		const lake = day
			? ["#fbdd9b", "#f7b28b", "#9994a4", "#5a8499", "#296889"]
			: ["#fa9980", "#c96891", "#81538c", "#4d4680", "#313667"];
		for (let j = horizon; j < h; j++) {
			const q = (j - horizon) / (h - horizon);
			rect(lake[floor(q * 5)], 0, j, w, 1);
			for (let k = 0; k < w / 20; k++) {
				const x = rand() * w;
				const r = abs(x / w - 0.518);
				rect(
					r < 0.024 + rand() * 0.058
						? "#ffe094"
						: lake[min(4, max(0, floor(q * 5) + (k % 2 ? 1 : -1)))],
					x,
					j,
					rand() * 9 + 2,
				);
			}
		}
		function pine(x, y, height, c) {
			rect(c, x, y - height, 1, height);
			for (let k = 2; k < height; k++) {
				const span = floor((k / 5 + 0.5) * (0.46 + rand() * 0.68));
				rect(c, x - span, y - height + k, 1 + span * 2);
			}
		}
		const land = [];
		for (let layer = 0; layer <= 5; layer++) {
			const freq = layer * 8 + 8;
			for (let i = 0; i < w; i++) {
				const x = i / w;
				const side = clip(abs(x - 0.52) * 2.15);
				let b = 0;
				const fine =
					noise(x * freq, layer * 3) * 0.022 +
					noise(x * freq * 3, layer) * 0.012 +
					noise(x * freq * 8, layer) * 0.006;
				if (layer === 0)
					b =
						0.896 -
						peak(x, 0.414, 0.12, 0.042) -
						peak(x, 0.663, 0.181, 0.072) -
						peak(x, 0.268, 0.104, 0.082) -
						side * 0.053;
				if (layer === 1)
					b =
						0.903 -
						peak(x, 0.355, 0.161, 0.062) -
						peak(x, 0.621, 0.087, 0.025) -
						peak(x, 0.884, 0.213, 0.082) -
						side * 0.094;
				if (layer === 2)
					b =
						0.921 -
						side * 0.089 -
						peak(x, 0.165, 0.36, 0.062) -
						peak(x, 0.877, 0.337, 0.048);
				if (layer === 3)
					b = 0.959 - side * 0.159 - peak(x, 0.323, 0.151, 0.021);
				if (layer === 4) b = 1.036 - side * 0.183;
				if (layer === 5) b = 1.075 - side * 0.156;
				let top = round(h * (b + fine));
				const bottom =
					layer < 3 ? horizon + layer * 2 : layer === 3 ? round(0.937 * h) : h;
				if (top >= bottom) continue;
				if (layer === 3) land[i] = top;
				if (layer >= 4 && rand() < 0.6)
					pine(
						i,
						top + 2,
						round((0.017 + rand() * 0.065) * v * side),
						ridge[layer],
					);
				if (layer === 3) top -= floor(rand() * 3);
				rect(ridge[layer], i, top, 1, bottom - top + 1);
			}
		}
		for (let i = 0; i < w * 0.38; i++) {
			const x = floor(rand() * w),
				y = land[x];
			if (!y || abs(x / w - 0.52) > 0.35 || day) continue;
			const py = y + rand() * (h * 0.935 - y);
			if (py >= h * 0.934 || py >= h * (1 - abs(x / w - 0.52) * 0.32)) continue;
			rect(rand() > 0.35 ? "#ffa869" : "#fff4b0", x, py, 1 + floor(rand() * 2));
			if (rand() > 0.74) glow(x, py, 3, "#ffa6517a");
		}
		if (!phone) {
			const fade = g.createLinearGradient(0, 0, w * 0.625, 0);
			const colors = day
				? ["#ceeffcb3", "#d2edffc7", "#d9f2ffb0", "#d2efff00"]
				: ["#0a11384a", "#0f1b50bf", "#142058b5", "#20236200"];
			[0, 0.24, 0.643, 1].forEach((p, i) => {
				fade.addColorStop(p, colors[i]);
			});
			const cover = document.createElement("canvas");
			cover.width = w;
			cover.height = h;
			const m = cover.getContext("2d");
			m.fillStyle = fade;
			m.fillRect(0, 0, w, h);
			m.globalCompositeOperation = "destination-in";
			const f = m.createLinearGradient(0, 0, 0, h);
			for (const [p, c] of [
				[0, "#fff1"],
				[0.4, "#fffd"],
				[0.63, "#fff"],
				[0.747, "#fff"],
				[0.91, "#fff0"],
			])
				f.addColorStop(p, c);
			m.fillStyle = f;
			m.fillRect(0, 0, w, h);
			g.drawImage(cover, 0, 0);
		}
		if (day) return;
		stars.replaceChildren();
		const lights = [
			[0.039, 0.325],
			[0.178, 0.148],
			[0.323, 0.184],
			[0.488, 0.373],
			[0.495, 0.59],
			[0.577, 0.196],
			[0.838, 0.128],
			[0.957, 0.311],
			[0.952, 0.575],
			[0.516, 0.723],
			[0.602, 0.798],
			[0.031, 0.647],
			[0.372, 0.085],
			[0.744, 0.055],
			[0.72, 0.654],
		];
		for (const [i, [x, y]] of lights.entries()) {
			if (phone && x > 0.11 && x < 0.85 && y < 0.46) continue;
			const a = document.createElement("i");
			a.style.cssText = `left:${x * 100}%;top:${y * 100}%;animation-delay:-${rand() * 4}s;--s:${i % 3 === 0 ? 12 : i % 3 === 1 ? 8 : 5}px`;
			stars.append(a);
		}
	}
	new ResizeObserver(() => {
		draw(nightSky, false);
		draw(daySky, true);
	}).observe(sky);

	function updateTheme(day) {
		document.body.classList.toggle("day", day);
		button.title = day ? "切换到夜晚" : "切换到白天";
		button.setAttribute("aria-label", button.title);
		document.querySelector('meta[name="theme-color"]').content = day
			? "#63bceb"
			: "#101637";
	}
	updateTheme(history.state?.handheld?.day === true);
	button.addEventListener("click", () => {
		updateTheme(!document.body.classList.contains("day"));
	});
	return daySky;
}
