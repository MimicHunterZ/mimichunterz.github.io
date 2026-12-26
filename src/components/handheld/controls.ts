import * as T from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { buildDevice } from "./device.js";
import type { PostPreview } from "./index.ts";
import { drawLandscape, drawNightLCD } from "./landscape.js";

const names = [
	["shell", "外壳", "知识库", "/notes/"],
	["display", "屏幕", "全部文章", "/archive/"],
	["cpu", "处理器", "技术研究", "/tech/"],
	["board", "主板", "开源项目", "/projects/"],
	["battery", "电池", "生活记录", "/life/"],
	["back", "背板", "关于我", "/about/"],
] as const;

type Drag = {
	sx: number;
	sy: number;
	startX: number;
	startY: number;
	action: string;
	steps: number;
	moved: boolean;
};

function el<T extends Element = HTMLElement>(selector: string): T {
	const node = document.querySelector<T>(selector);
	if (!node) throw new Error(`缺少掌机控件 ${selector}`);
	return node;
}

export function mountHandheld(
	device: HTMLCanvasElement,
	context: WebGL2RenderingContext,
	daySky: HTMLCanvasElement,
	posts: PostPreview[],
) {
	const home = el("#home");
	const grip = el("#grip");
	const shade = el("#shade");
	const mobile = matchMedia("(max-width:800px)");
	const reduce = matchMedia("(prefers-reduced-motion:reduce)");
	const status = el(".assist");
	const markup = el("#markup");
	const leaders = el<SVGSVGElement>("#leaders");
	const splitButton = el("#disassemble");
	const intro = el(".intro");
	const recent = document.querySelectorAll("#posts .recent");
	const labels = names.map(([key, title, text, url], i) => {
		const b = document.createElement("button");
		b.type = "button";
		b.className = "part";
		b.onclick = () => location.assign(url);
		b.innerHTML = `<small><b>0${i + 1}</b> ${title}</small>${text}<svg class="icon" aria-hidden="true"><use href="#forward"/></svg>`;
		markup.append(b);
		const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
		const dot = document.createElementNS(
			"http://www.w3.org/2000/svg",
			"circle",
		);
		dot.setAttribute("r", "3.8");
		leaders.append(path, dot);
		return { key, b, path, dot };
	});
	let selected = -1;
	let opened = false;
	let daylight = Number(document.body.classList.contains("day"));
	function makeScreen() {
		const canvas = document.createElement("canvas"),
			land = document.createElement("canvas");
		land.width = 252;
		land.height = 176;
		canvas.width = 756;
		canvas.height = 528;
		const c = canvas.getContext("2d"),
			ctx = land.getContext("2d");
		const texture = new T.CanvasTexture(canvas);
		texture.colorSpace = T.SRGBColorSpace;
		texture.anisotropy = 4;
		if (!ctx || !c) throw new Error("无法绘制掌机屏幕");
		const draw = (frame: number) => {
			c.imageSmoothingEnabled = false;
			if (daylight < 1) {
				drawNightLCD(ctx, frame);
				c.drawImage(land, 0, 0, 756, 528);
			}
			if (daylight > 0) {
				drawLandscape(ctx, frame);
				c.globalAlpha = daylight;
				c.drawImage(land, 0, 0, 756, 528);
				c.globalAlpha = 1;
			}
			c.fillStyle = `rgb(${255 - 223 * daylight} ${244 - 182 * daylight} ${220 - 160 * daylight})`;
			c.font = "bold 25px Menlo,monospace";
			c.fillText("MH  /  01", 28, 40);
			for (let n = 0; n < 4; n++)
				c.fillRect(602 + 10 * n, 39 - 6 * (n + 1), 6, 6 * (n + 1));
			c.lineWidth = 4;
			c.strokeStyle = c.fillStyle;
			c.strokeRect(664, 18, 52, 22);
			c.fillRect(720, 24, 5, 11);
			c.fillRect(669, 23, 37, 12);
			if (selected >= 0) {
				const p = posts[selected];
				c.fillStyle = "rgba(252,248,225,.97)";
				c.fillRect(0, 0, 756, 435);
				c.fillStyle = "#9a3c23";
				c.font = "bold 29px Menlo,monospace";
				c.fillText(
					`${String(selected + 1).padStart(2, "0")} / ${posts.length}    ${p.tag}`,
					39,
					60,
					650 - c.measureText(p.date).width,
				);
				c.textAlign = "right";
				c.fillText(p.date, 716, 60);
				c.textAlign = "left";
				const textRows = (text: string, font: string) => {
					c.font = font;
					const rows: string[] = [];
					let row = "";
					for (const ch of text) {
						if (c.measureText(row + ch).width > 678) {
							rows.push(row);
							row = "";
						}
						row += ch;
					}
					if (row) rows.push(row);
					return rows;
				};
				const titleRows = textRows(
					p.title,
					'bold 51px -apple-system,"PingFang SC",sans-serif',
				);
				const briefRows = textRows(
					p.brief,
					'35px -apple-system,"PingFang SC",sans-serif',
				);
				const linesHeight = titleRows.length * 62 + briefRows.length * 46;
				const scale = Math.min(1, 334 / linesHeight);
				c.save();
				c.translate(39, 85);
				c.scale(scale, scale);
				c.fillStyle = "#233731";
				c.font = 'bold 51px -apple-system,"PingFang SC",sans-serif';
				titleRows.forEach((row, i) => {
					c.fillText(row, 0, 58 + i * 62);
				});
				c.fillStyle = "#40544d";
				c.font = '35px -apple-system,"PingFang SC",sans-serif';
				briefRows.forEach((row, i) => {
					c.fillText(row, 0, 59 + titleRows.length * 62 + i * 46);
				});
				c.restore();
				c.fillStyle = "#133930";
				c.fillRect(0, 430, 756, 98);
				c.fillStyle = "#fff5d9";
				c.font = "bold 32px -apple-system,sans-serif";
				c.fillText("点击屏幕阅读   ↗", 38, 492);
				c.textAlign = "right";
				c.fillText("OPEN", 706, 492);
				c.textAlign = "left";
			}
			c.fillStyle = "rgba(16,37,35,.036)";
			for (let y = 0; y < 528; y += 6) c.fillRect(0, y, 756, 1);
			texture.needsUpdate = true;
		};
		draw(0);
		return { texture, draw };
	}

	const renderer = new T.WebGLRenderer({
		canvas: device,
		context,
		alpha: true,
		antialias: true,
		powerPreference: "low-power",
	});
	const scene = new T.Scene(),
		camera = new T.OrthographicCamera(-1, 1, 1, -1, 1, 4000);
	camera.position.z = 2000;
	const pmrem = new T.PMREMGenerator(renderer),
		room = new RoomEnvironment();
	scene.environment = pmrem.fromScene(room, 0.04).texture;
	scene.environmentIntensity = 0.36;
	room.dispose();
	pmrem.dispose();
	scene.add(new T.HemisphereLight(0xfffdf8, 0xffe4ce, 1.46));
	const sun = new T.DirectionalLight(0xfffaf2, 2.08);
	sun.position.set(-4, 8, 6);
	scene.add(sun);
	const fill = new T.DirectionalLight(0xeaf2ff, 0.58);
	fill.position.set(5, 2, 3);
	scene.add(fill);
	const rim = new T.DirectionalLight(0xfff5df, 1.65);
	rim.position.set(2, 4, -5);
	scene.add(rim);
	const lcd = makeScreen();
	const { root, parts, screen, wheel, orange, split } = buildDevice(
		lcd.texture,
	);
	scene.add(root);
	const ray = new T.Raycaster(),
		point = new T.Vector2();
	for (const [obj, action] of [
		[orange, "random"],
		[wheel, "wheel"],
		[split, "split"],
		[screen, "read"],
	] as const)
		obj.userData.action = action;
	const init = { x: -0.23, y: -0.38, z: -0.145 };
	let w = 1,
		h = 1,
		p = 0,
		scroll = 0,
		rx = init.x,
		ry = init.y,
		rz = init.z;
	let x = rx,
		y = ry,
		z = rz;
	let animating = false,
		drag: Drag | null = null,
		holding: number | undefined,
		flipBack = false,
		pending = false;
	let count = 0,
		lastDraw = 0,
		lastTime = 0,
		raf = 0,
		dirty = true,
		pressTime = -1;
	const pi = Math.PI,
		clamp = T.MathUtils.clamp,
		lerp = T.MathUtils.lerp;
	const wrap = (a: number) => T.MathUtils.euclideanModulo(a + pi, pi * 2) - pi;
	function resize() {
		const rect = device.getBoundingClientRect();
		if (!rect.width || !rect.height) return;
		w = rect.width;
		h = rect.height;
		renderer.setPixelRatio(clamp(window.devicePixelRatio || 1, 1.4, 2));
		renderer.setSize(w, h, false);
		camera.left = -w / 2;
		camera.right = w / 2;
		camera.top = h / 2;
		camera.bottom = -h / 2;
		camera.updateProjectionMatrix();
		dirty = true;
		wake();
	}
	new ResizeObserver(resize).observe(device);
	function project(part: T.Object3D, dx: number, dy: number, dz: number) {
		const v = part.localToWorld(new T.Vector3(dx, dy, dz));
		return [v.x + w / 2, h / 2 - v.y];
	}
	function diagram() {
		const small = mobile.matches;
		const ends: [number, number, number][] = [
			small ? [0, 2.75, 0.54] : [-2.08, 1.5, 0.54],
			[0.12, 0.1, 0.45],
			[0, 0.58, 0.22],
			[-0.6, -2.2, 0.1],
			[0, 1.08, -0.09],
			[0, -2.43, -0.35],
		];
		labels.forEach(({ b, key, dot, path }, i) => {
			const even = i % 2 === 0;
			const [ax, ay] = project(parts[key], ...ends[i]);
			const bx = small ? (even ? 41 : w - 41) : w * (0.08 + i * 0.168);
			const by = small
				? h * [0.036, 0.195, 0.354, 0.532, 0.673, 0.857][i]
				: even
					? h * 0.068
					: h * 0.808;
			b.style.left = `${bx}px`;
			b.style.top = `${by}px`;
			dot.setAttribute("cx", String(ax));
			dot.setAttribute("cy", String(ay));
			const dx = small ? bx + (even ? 40 : -40) : bx,
				dy = small ? by : by + (even ? 28 : -28);
			const mx = small ? lerp(ax, dx, 0.6) : ax,
				my = small ? ay : lerp(ay, dy, 0.63);
			path.setAttribute("d", `M${ax},${ay} L${mx},${my} L${dx},${dy}`);
		});
	}
	function wake() {
		if (!raf && !home.hidden && !document.hidden)
			raf = requestAnimationFrame(tick);
	}
	document.addEventListener("visibilitychange", () => {
		if (!document.hidden) wake();
	});
	function tick(now: number) {
		raf = 0;
		if (home.hidden || document.hidden) return;
		const dt = Math.min(48, now - lastTime);
		lastTime = now;
		const small = mobile.matches;
		const ease = reduce.matches ? 1 : 1 - Math.exp(-dt / (drag ? 38 : 124));
		const approach = (a: number, b: number) =>
			Math.abs(a - b) < 0.0008 ? b : lerp(a, b, ease);
		const goal = opened ? 1 : 0;
		const changed =
			rx !== x ||
			ry !== y ||
			rz !== z ||
			p !== goal ||
			wheel.rotation.x !== scroll;
		rx = approach(rx, x);
		ry = approach(ry, y);
		rz = approach(rz, z);
		p = approach(p, goal);
		wheel.rotation.x = approach(wheel.rotation.x, scroll);
		const moving = pressTime > 0 && now - pressTime < 240;
		if (moving || pressTime > 0) {
			orange.position.z =
				0.55 - (moving ? 0.093 * Math.sin(((now - pressTime) / 240) * pi) : 0);
			if (!moving) pressTime = -1;
			dirty = true;
		}
		if (daylight !== lightTarget) {
			daylight = Number(getComputedStyle(daySky).opacity);
			light();
		}
		const live = !reduce.matches && !opened && selected < 0 && !flipBack;
		if (live && now - lastDraw >= 125) {
			lastDraw = now;
			lcd.draw(count++ % 48);
			dirty = true;
		}
		if (changed || dirty) {
			const size = small
				? Math.min(w / 6.28, h / 8.6)
				: Math.min(w / 13.95, h / 8.6, 91);
			const exploded = small
				? Math.min(w / 11.4, h / 20.98)
				: Math.min(w / 20.1, h / 13.63);
			const scale = lerp(size, exploded, p);
			const centerX = w * lerp(small ? 0.5 : 0.72, 0.5, p),
				centerY = h * lerp(0.414, 0.442, p);
			root.position.set(centerX - w / 2, h / 2 - centerY, 0);
			root.scale.setScalar(scale);
			root.rotation.set(
				lerp(rx, small ? -1.15 : -0.245, p),
				lerp(ry, small ? -0.45 : -0.94, p),
				lerp(rz, small ? -0.02 : -0.14, p),
				"YXZ",
			);
			labels.forEach(({ key }, i) => {
				parts[key].position.z =
					p *
					(small
						? [7.58, 3.6, 1.21, -1.45, -4.15, -7.35]
						: [8.68, 4.5, 1.48, -1.44, -4.74, -8.52])[i];
			});
			renderer.render(scene, camera);
			shade.style.cssText = `left:${centerX + size * 0.14}px;top:${centerY + size * 3.44}px;width:${size * 5.26}px;height:${size * 0.86}px;opacity:${1 - p}`;
			if (opened) {
				markup.style.opacity = String(clamp((p - 0.6) * 2.5, 0, 1));
				if (p > 0.58) diagram();
			}
			dirty = false;
		}
		if (changed || live || moving || daylight !== lightTarget) wake();
	}
	function front() {
		flipBack = false;
		ry = wrap(ry - init.y) + init.y;
		x = init.x;
		y = init.y;
		z = init.z;
		el("#flip span").textContent = "翻面";
		wake();
	}
	function select(i: number) {
		selected = i;
		remember();
		dirty = true;
		lcd.draw(count % 48);
		recent.forEach((item) => {
			item.classList.toggle("on", item.getAttribute("href") === posts[i]?.url);
		});
		status.textContent = i < 0 ? "湖畔风景" : `${posts[i].title}，点击屏幕阅读`;
		wake();
	}
	function turn(n: number) {
		if (opened || pending || !posts.length) return;
		front();
		if (!reduce.matches) {
			x = -0.09;
			y = -0.14;
			z = -0.044;
		}
		const len = posts.length + 1;
		select(T.MathUtils.euclideanModulo(selected + 1 + n, len) - 1);
		if (selected < 0) front();
		scroll += n * 0.7;
	}
	function toggle() {
		if (pending) return;
		opened = !opened;
		remember();
		if (opened) front();
		grip.style.cursor = opened ? "default" : "grab";
		grip.title = opened
			? "点击零件进入对应栏目"
			: "拖动旋转 · 滚轮翻阅 · 点击屏幕阅读";
		if (mobile.matches) window.scrollTo(0, 0);
		home.classList.toggle("open", opened);
		intro.inert = opened;
		markup.hidden = !opened;
		markup.style.opacity = "0";
		splitButton.setAttribute("aria-expanded", String(opened));
		el("#disassemble span").textContent = opened ? "重新组装" : "拆开看看";
		status.textContent = opened ? "掌机已拆开，选择零件进入栏目" : "掌机已组装";
		resize();
	}
	function reset() {
		if (opened) toggle();
		front();
		select(-1);
	}
	async function read() {
		if (opened || pending || !posts.length) return;
		if (selected < 0) {
			turn(1);
			return;
		}
		pending = true;
		const dest = posts[selected].url;
		if (!reduce.matches) {
			const [sx, sy] = project(screen, 0, 0, 0);
			const rect = device.getBoundingClientRect(),
				veil = el("#transition");
			device.style.transformOrigin = `${sx}px ${sy}px`;
			const zoom = device.animate(
				[
					{ transform: "scale(1)" },
					{
						transform: `translate(${window.innerWidth / 2 - rect.left - sx}px,${window.innerHeight / 2 - rect.top - sy}px) scale(4.1)`,
					},
				],
				{
					duration: 395,
					easing: "cubic-bezier(.55,0,.73,.41)",
					fill: "forwards",
				},
			);
			veil.style.transformOrigin = `${rect.left + sx}px ${rect.top + sy}px`;
			await veil
				.animate(
					[
						{ opacity: 0, offset: 0 },
						{ opacity: 0.06, offset: 0.38 },
						{ opacity: 1 },
					],
					{ duration: 395, fill: "forwards" },
				)
				.finished.then((a) => a.cancel());
			zoom.cancel();
		}
		location.assign(dest);
		pending = false;
	}
	function random() {
		if (pending || opened || animating || !posts.length) return;
		animating = true;
		const avoidRepeat = posts.length > 1 && selected >= 0;
		let i = Math.floor(Math.random() * (posts.length - Number(avoidRepeat)));
		if (avoidRepeat && i >= selected) i++;
		front();
		pressTime = performance.now();
		select(i);
		setTimeout(
			() => {
				animating = false;
				if (selected === i) void read();
			},
			reduce.matches ? 0 : 540,
		);
	}
	function flip() {
		if (flipBack) {
			front();
			return;
		}
		flipBack = true;
		ry = wrap(ry - init.y) + init.y;
		y = pi - 0.34;
		x = -0.17;
		z = 0.115;
		el("#flip span").textContent = "正面";
		wake();
	}
	el("#flip").onclick = flip;
	el<HTMLButtonElement>("#browse").disabled = !posts.length;
	el<HTMLButtonElement>("#shuffle").disabled = !posts.length;
	el("#browse").onclick = () => turn(1);
	el("#shuffle").onclick = random;
	splitButton.onclick = toggle;
	const objects: T.Object3D[] = Object.values(parts);
	function hit(event: PointerEvent): string {
		const r = device.getBoundingClientRect();
		point.set(
			((event.clientX - r.left) / w) * 2 - 1,
			1 - ((event.clientY - r.top) / h) * 2,
		);
		ray.setFromCamera(point, camera);
		const found = ray.intersectObjects(objects, true)[0];
		if (!found) return "";
		for (
			let o: T.Object3D | null = found.object;
			o && o !== root;
			o = o.parent
		) {
			if (opened && o.parent === root) return o.name;
			if (!opened && o.userData.action) return o.userData.action;
		}
		return "";
	}
	function release() {
		drag = null;
		clearTimeout(holding);
		split.position.z = 0.55;
		splitButton.style.removeProperty("--progress");
		dirty = true;
		wake();
	}
	function handle(action: string) {
		if (opened) {
			const entry = names.find((row) => row[0] === action);
			if (entry) location.assign(entry[3]);
			return;
		}
		if (action === "read") read();
		if (action === "random") random();
		if (action === "wheel" || action === "next") turn(1);
		if (action === "prev") turn(-1);
		if (action === "split") toggle();
	}
	grip.addEventListener("pointerdown", (e) => {
		if (!e.isPrimary || e.button !== 0 || pending) return;
		grip.setPointerCapture(e.pointerId);
		drag = {
			sx: e.clientX,
			sy: e.clientY,
			startX: x,
			startY: y,
			action: hit(e),
			steps: 0,
			moved: false,
		};
		if (drag.action === "split") {
			split.position.z = 0.49;
			dirty = true;
			wake();
			const start = performance.now();
			const progress = () => {
				if (drag?.action !== "split" || drag.moved) return;
				splitButton.style.setProperty(
					"--progress",
					String(Math.min((performance.now() - start) / 590, 1)),
				);
				requestAnimationFrame(progress);
			};
			progress();
			holding = window.setTimeout(() => {
				release();
				toggle();
			}, 590);
		}
	});
	grip.addEventListener("pointermove", (e) => {
		if (!drag) {
			const target = hit(e);
			grip.style.cursor = target ? "pointer" : opened ? "default" : "grab";
			labels.forEach(({ b, key }) => {
				b.classList.toggle("lit", opened && target === key);
			});
			return;
		}
		const dx = e.clientX - drag.sx,
			dy = e.clientY - drag.sy;
		if (!drag.moved && Math.hypot(dx, dy) < 5) return;
		drag.moved = true;
		clearTimeout(holding);
		if (opened) return;
		if (drag.action === "wheel") {
			const n = Math.trunc(dy / 22);
			if (n !== drag.steps) turn(n - drag.steps);
			drag.steps = n;
			return;
		}
		x = clamp(drag.startX + dy * 0.011, -1.35, 1.35);
		y = drag.startY + dx * 0.012;
		z = 0;
		flipBack = Math.cos(y) < 0;
		el("#flip span").textContent = flipBack ? "正面" : "翻面";
		wake();
	});
	grip.addEventListener("pointerup", (e) => {
		if (!drag || !e.isPrimary) return;
		const { moved, action } = drag;
		release();
		if (!moved) handle(action);
	});
	grip.addEventListener("pointercancel", release);
	grip.addEventListener("pointerleave", () =>
		labels.forEach(({ b }) => {
			b.classList.remove("lit");
		}),
	);
	let lastWheel = 0;
	grip.addEventListener(
		"wheel",
		(e) => {
			if (opened || e.ctrlKey || mobile.matches || Math.abs(e.deltaY) < 1)
				return;
			e.preventDefault();
			const now = performance.now();
			if (now - lastWheel > 230) {
				turn(Math.sign(e.deltaY));
				lastWheel = now;
			}
		},
		{ passive: false },
	);
	let lightTarget = daylight;
	const sunDay = sun.color.clone(),
		fillDay = fill.color.clone(),
		rimDay = rim.color.clone();
	function light() {
		sun.color.set(0xfff4ec).lerp(sunDay, daylight);
		sun.intensity = lerp(1.76, 2.08, daylight);
		fill.color.set(0xb2c6ff).lerp(fillDay, daylight);
		fill.intensity = lerp(0.98, 0.58, daylight);
		rim.color.set(0xffb987).lerp(rimDay, daylight);
		rim.intensity = lerp(2.45, 1.65, daylight);
		lcd.draw(count % 48);
		dirty = true;
	}
	el("#skymode").addEventListener("click", () => {
		lightTarget = Number(document.body.classList.contains("day"));
		remember();
		wake();
	});
	light();
	resize();

	const saved = history.state?.handheld;
	if (saved?.url) {
		const i = posts.findIndex((post) => post.url === saved.url);
		if (i >= 0) turn(i + 1);
	}
	if (saved?.opened) toggle();
	function remember() {
		history.replaceState(
			{
				...history.state,
				handheld: {
					url: posts[selected]?.url,
					day: document.body.classList.contains("day"),
					opened,
				},
			},
			"",
		);
	}
	document.addEventListener("keydown", (event) => {
		if (
			event.ctrlKey ||
			event.metaKey ||
			event.altKey ||
			event.isComposing ||
			!(event.target instanceof Element) ||
			event.target.closest("input,textarea,[contenteditable]")
		)
			return;
		if (event.key === "Escape") {
			reset();
			return;
		}
		if (opened) return;
		if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
			event.preventDefault();
			turn(event.key === "ArrowRight" ? 1 : -1);
		}
		if (
			event.key === "Enter" &&
			!event.target.closest("a,button") &&
			selected >= 0
		)
			void read();
	});
}
