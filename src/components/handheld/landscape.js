const w = 252;
const h = 176;
const round = Math.round;
const tau = Math.PI * 2;

function paint(ctx) {
	function box(color, x, y, width = 1, height = 1) {
		ctx.fillStyle = color;
		ctx.fillRect(round(x), round(y), round(width), round(height));
	}

	function poly(color, points) {
		const ys = points.filter((_, i) => i % 2 === 1);
		const bottom = Math.max(...ys);
		for (let y = Math.min(...ys); y < bottom; y++) {
			const row = [];
			for (let i = 0; i < points.length; i += 2) {
				const j = (i + 2) % points.length;
				const a = points[i + 1];
				const b = points[j + 1];
				if (a <= y === b <= y) continue;
				const t = (y - a) / (b - a);
				row.push(round(points[i] * (1 - t) + points[j] * t));
			}
			row.sort((a, b) => a - b);
			for (let i = 0; i < row.length; i += 2) {
				box(color, row[i], y, row[i + 1] - row[i]);
			}
		}
	}

	function disk(color, x, y, radius) {
		for (let i = -radius; i <= radius; i++) {
			const r = round(Math.sqrt(radius ** 2 - i ** 2));
			box(color, x - r, y + i, r * 2 + 1);
		}
	}
	return { box, poly, disk };
}

function day(ctx) {
	const { box, disk, poly } = paint(ctx);
	box("#ffe9b7", 0, 0, w, 104);
	box("#fff1c9", 0, 0, w, 29);
	box("#ffdc9f", 0, 51, w, 53);
	box("#ffc08d", 0, 68, w, 36);
	disk("#ffeaad", 163, 52, 22);
	disk("#fff7c9", 163, 52, 20);
	disk("#ff8644", 163, 52, 18);
	for (const [x, y, len] of [
		[150, 60, 27],
		[153, 64, 21],
		[156, 67, 14],
	]) {
		box("#ff9d51", x, y, len, 2);
	}
	for (const [x, y, len] of [
		[0, 34, 49],
		[85, 26, 24],
		[122, 46, 19],
		[194, 33, 77],
		[17, 19, 14],
		[172, 51, 72],
		[106, 60, 53],
		[0, 50, 32],
		[211, 58, 39],
	]) {
		const d = Math.ceil(len * 0.11);
		poly("#fff9da", [
			x,
			y,
			x + len * 0.21,
			y - 2,
			x + len * 0.35,
			y - d + 1,
			x + len * 0.47,
			y - d + 1,
			x + len * 0.56,
			y - d - 2,
			x + len * 0.63,
			y - d - 2,
			x + len * 0.75,
			y - 3,
			x + len,
			y,
		]);
		box("#fff9da", x - 6, y, len + 5, 1);
		box("#fff9da", x + len + 2, y, 6, 1);
		box("#ffb67d", x + len * 0.2, y + 2, len * 0.54, 1);
	}

	poly(
		"#b8b2b1",
		[
			0, 85, 31, 74, 55, 66, 67, 62, 72, 64, 81, 60, 100, 72, 109, 70, 117, 75,
			135, 67, 144, 72, 147, 72, 155, 78, 165, 76, 171, 70, 173, 70, 191, 59,
			197, 63, 212, 56, 239, 72, 252, 68, 252, 108, 0, 108,
		],
	);
	poly("#ffd4a5", [172, 71, 191, 59, 197, 63, 191, 62, 185, 66, 187, 63]);
	poly(
		"#7e92a9",
		[
			0, 71, 14, 68, 33, 58, 48, 48, 58, 40, 70, 40, 80, 49, 91, 56, 108, 65,
			129, 72, 157, 86, 0, 93,
		],
	);
	poly(
		"#9baab8",
		[
			60, 41, 71, 41, 80, 49, 91, 56, 108, 65, 129, 72, 132, 75, 107, 70, 83,
			60, 89, 65, 71, 54, 75, 62, 63, 49, 53, 57,
		],
	);
	poly(
		"#fff7cf",
		[
			30, 60, 48, 48, 58, 40, 70, 40, 80, 49, 97, 59, 75, 51, 77, 54, 69, 49,
			73, 55, 65, 47, 66, 52, 61, 47, 51, 56, 55, 49, 46, 55, 49, 51,
		],
	);
	poly(
		"#ffbf8b",
		[64, 41, 70, 40, 80, 49, 97, 59, 80, 51, 71, 47, 75, 51, 66, 45],
	);
	poly("#b7c6c9", [48, 48, 58, 41, 61, 42, 55, 49, 46, 55, 49, 51, 30, 60]);
	poly(
		"#8b9fb1",
		[
			0, 63, 23, 71, 53, 66, 80, 80, 114, 74, 153, 84, 169, 82, 184, 75, 200,
			73, 217, 62, 239, 66, 252, 59, 252, 104, 0, 104,
		],
	);
	box("#fcdda7", 131, 82, 40);
	box("#fcdda7", 140, 84, 54);
	poly(
		"#668899",
		[
			0, 63, 17, 60, 25, 62, 45, 73, 62, 70, 75, 73, 92, 82, 108, 81, 141, 89,
			163, 93, 176, 90, 192, 83, 206, 81, 221, 74, 252, 66, 252, 107, 0, 107,
		],
	);
	poly(
		"#48808a",
		[
			0, 73, 10, 69, 43, 82, 70, 79, 86, 84, 113, 88, 126, 94, 145, 97, 185, 97,
			199, 87, 216, 86, 234, 74, 252, 76, 252, 105, 0, 105,
		],
	);
	box("#fce1a7", 128, 98, 77);
	box("#a9c6be", 118, 99, 96, 5);
	box("#ffe9ac", 0, 104, w, 72);
	box("#a4d1c3", 0, 106, w, 5);
	box("#84bfbb", 0, 111, w, 7);
	box("#61aaaf", 0, 118, w, 10);
	box("#448da0", 0, 128, w, 16);
	box("#347688", 0, 144, w, 14);
	box("#205364", 0, 158, w, 18);

	let seed = 51;
	function rand(max) {
		seed = (seed * 16807) % 2147483647;
		return Math.floor((seed / 2147483647) * max);
	}
	for (let i = 0; i < 98; i++) {
		const y = 106 + rand(52);
		box(i % 4 ? "#a1d3c9" : "#fff0c3", rand(w), y, 1 + rand(11));
	}

	function pine(x, y, size, dark, sun, side) {
		const width = 1 + Math.floor(size / 23);
		box(dark, x - width / 2, y - size, width, size);
		for (let k = 0; k < size * 0.87; k++) {
			const branch = Math.min(1, (((k * 6) / size) % 1) + 0.34);
			const r = Math.ceil((k * 0.19 + 0.45) * branch);
			const offset = rand(3) - 1;
			box(dark, x - r + offset, y - size + k, r * 2 + 1);
			if (k % 4 !== 0)
				box(sun, x + side * r + offset, y - size + k, 1 + rand(2));
			if (r > 3 && k % 3 === 0) box(dark, x - side * r, y - size + k, 2, 2);
		}
	}

	function bank(color, edge, a, b, side) {
		poly(color, [...edge, edge[edge.length - 2], b, edge[0], b]);
		for (let i = 2; i < edge.length; i += 2) {
			const x0 = edge[i - 2];
			const y0 = edge[i - 1];
			const dx = edge[i] - x0;
			const dy = edge[i + 1] - y0;
			for (let j = 0; j < dx; j += 2) {
				const y = round(y0 + (j / dx) * dy);
				const size = 2 + rand(2 + Math.max(0, Math.floor((b - y) / 4)));
				pine(x0 + j, y + 1, size, color, a, side);
			}
		}
	}
	bank(
		"#2d6271",
		[0, 68, 27, 79, 59, 89, 80, 91, 102, 99, 124, 103, 148, 105],
		"#49828a",
		106,
		1,
	);
	bank(
		"#2d6271",
		[176, 105, 199, 98, 217, 95, 237, 88, 252, 76],
		"#598b8c",
		106,
		-1,
	);
	box("#ffe4a0", 108, 106, 40);
	box("#ffdf95", 183, 106, 43);
	bank(
		"#214e55",
		[0, 81, 19, 82, 58, 97, 84, 104, 103, 112],
		"#397066",
		113,
		1,
	);
	box("#2a5f68", 0, 113, 112);
	bank(
		"#16454f",
		[169, 136, 195, 131, 217, 117, 239, 103, 252, 100],
		"#32706d",
		137,
		-1,
	);
	poly("#2e6672", [167, 137, 252, 137, 252, 155, 218, 142, 196, 140]);
	box("#a1c2ae", 175, 138, 26);

	for (const [x, y, size] of [
		[2, 138, 103],
		[26, 134, 67],
		[38, 138, 36],
		[250, 143, 77],
		[233, 147, 52],
		[209, 149, 21],
		[216, 159, 37],
		[14, 137, 51],
	]) {
		pine(x, y, size, "#153a40", "#2f6156", x < 125 ? 1 : -1);
	}
	poly(
		"#18343e",
		[
			0, 119, 17, 130, 53, 137, 76, 136, 98, 141, 105, 147, 112, 149, 110, 159,
			106, 160, 109, 168, 142, 176, 0, 176,
		],
	);
	poly(
		"#365f56",
		[
			0, 124, 39, 134, 79, 136, 99, 143, 107, 151, 99, 150, 95, 163, 88, 157,
			77, 160, 64, 153, 54, 153, 38, 147, 29, 152, 0, 147,
		],
	);
	poly(
		"#809242",
		[
			0, 120, 20, 130, 50, 134, 78, 135, 96, 140, 105, 146, 86, 144, 76, 147,
			66, 144, 50, 143, 30, 139, 0, 137,
		],
	);
	poly(
		"#f0b84b",
		[
			0, 120, 20, 130, 50, 133, 78, 134, 96, 139, 105, 145, 78, 139, 65, 142,
			50, 138, 30, 134, 0, 133,
		],
	);
	poly("#18343e", [154, 176, 171, 164, 200, 158, 227, 143, 252, 135, 252, 176]);
	for (let i = 0; i < 180; i++) {
		const x = rand(101);
		const y = 123 + round(x * 0.17) + rand(17);
		const stem = 1 + rand(5);
		const leaf = ["#193f40", "#487043", "#98a441", "#e6bd4d"][rand(4)];
		box(leaf, x, y - stem, 1, stem);
		if (i % 7 === 0) box(i % 3 ? "#ff9947" : "#fff0ba", x - 1, y - stem, 2, 2);
	}
	for (const x of [4, 28, 45, 9, 20, 31, 248, 230, 215, 209, 206, 181, 194]) {
		pine(x, 183, rand(24) + 17, "#112f38", "#285358", x < 125 ? 1 : -1);
	}
}

function cat(ctx, t, isDay) {
	const { box, poly } = paint(ctx);
	const white = "#fff9d8";
	const shade = isDay ? "#c7d5cd" : "#98a5da";
	const red = isDay ? "#db4529" : "#ff3829";
	box(isDay ? "#203c43" : "#0d1131", 53, 139, 27, 2);
	for (let i = 0; i < 23; i++) {
		const x = 66 - i;
		const y =
			138 + Math.sin(i * 0.2) * 3 + i * 0.23 + (Math.sin(t + i * 0.07) * i) / 5;
		box(shade, x, y, 2, 5);
		box(i > 16 ? "#ffab52" : white, x, y, 2, 3);
	}
	const breath = round(Math.sin(t * 2) * 0.52);
	poly(
		shade,
		[66, 119, 75, 118, 78, 127, 80, 136, 78, 139, 59, 139, 58, 135, 59, 128],
	);
	poly(white, [70, 119, 76, 120, 80, 134, 78, 137, 63, 137, 63, 131]);
	box(white, 77, 136, 5, 3);
	box(shade, 73, 128, 2, 10);
	ctx.save();
	ctx.translate(0, breath);
	poly(
		shade,
		[60, 101, 67, 107, 76, 107, 81, 101, 81, 116, 78, 120, 64, 121, 59, 117],
	);
	poly(
		white,
		[61, 101, 68, 106, 75, 106, 81, 100, 82, 115, 78, 119, 66, 119, 62, 115],
	);
	poly("#ffb56b", [62, 104, 66, 108, 62, 109]);
	poly("#ffb56b", [77, 107, 80, 103, 80, 108]);
	box("#fff0bd", 81, 112, 3, 4);
	box("#283d42", 79, 111, 2, 3);
	box("#f29a65", 78, 115, 3);
	box(red, 62, 118, 16, 4);
	box("#ff773c", 73, 119, 5, 2);
	for (let j = 0; j < 16; j++) {
		box(red, 63 - j, 119 + j / 4 + (Math.sin(t * 2 - j / 3) * j) / 8, 1, 3);
	}
	ctx.restore();
}

function night(ctx) {
	const { box, disk, poly } = paint(ctx);

	let seed = 162;
	function rand(max) {
		seed = (seed * 16807) % 2147483647;
		return Math.floor((seed / 2147483647) * max);
	}
	const gradient = ctx.createLinearGradient(0, 0, 0, 86);
	for (const [y, color] of [
		[0, "#0b1239"],
		[0.22, "#18245c"],
		[0.41, "#3b469c"],
		[0.57, "#8053aa"],
		[0.74, "#db7696"],
		[0.89, "#ffa362"],
		[1, "#fff083"],
	])
		gradient.addColorStop(y, color);
	box(gradient, 0, 0, w, 106);
	for (let i = 0; i < 122; i++) {
		const x = rand(w),
			y = rand(61);
		if (y < 16 && (x < 58 || x > 192)) continue;
		box(["#9dacf0", "#fff1ba", "#6772bc", "#fde1e5"][i % 4], x, y);
	}
	for (let j = 0; j < 270; j++) {
		const x = rand(156) + 67;
		const y = 25 + (128 - x) * 0.51 + rand(24) - rand(24);
		box(j % 4 === 0 ? "#c6d0ff94" : "#baa6ff36", x, y);
	}
	disk("#ffb6b113", 162, 44, 38);
	disk("#ffc59423", 162, 44, 29);
	disk("#ffd69933", 162, 44, 23);
	disk("#ffd99455", 162, 44, 19);
	disk("#fff1bf", 162, 44, 17);
	disk("#fff6d8", 161, 42, 15);
	disk("#ffebbd", 155, 36, 3);
	disk("#ffecba", 151, 41, 1);
	disk("#ffeaba", 171, 49, 4);
	disk("#ffe9b4", 167, 54, 2);
	for (const [x, y, n] of [
		[4, 44, 41],
		[88, 56, 53],
		[115, 62, 32],
		[173, 54, 51],
		[181, 51, 29],
		[199, 46, 66],
		[115, 70, 81],
	]) {
		poly("#cc7cab", [
			x,
			y,
			x + n * 0.19,
			y - 2,
			x + n * 0.39,
			y - 3,
			x + n * 0.53,
			y - 4,
			x + n * 0.74,
			y - 1,
			x + n,
			y,
		]);
		box("#f3a0a7", x - 6, y, n + 9);
		box("#ffbea5", x + 4, y + 2, n * 0.54);
	}
	poly(
		"#915c8b",
		[
			0, 85, 31, 74, 55, 66, 67, 62, 72, 64, 81, 60, 100, 72, 109, 70, 117, 75,
			135, 67, 144, 72, 147, 72, 155, 78, 165, 76, 171, 70, 173, 70, 191, 59,
			197, 63, 212, 56, 239, 72, 252, 68, 252, 108, 0, 108,
		],
	);
	poly("#ffb17f", [172, 71, 191, 59, 197, 63, 191, 62, 185, 66, 187, 63]);
	poly(
		"#333675",
		[
			0, 71, 14, 68, 33, 58, 48, 48, 58, 40, 70, 40, 80, 49, 91, 56, 108, 65,
			129, 72, 157, 86, 0, 93,
		],
	);
	poly(
		"#595298",
		[
			60, 41, 71, 41, 80, 49, 91, 56, 108, 65, 129, 72, 132, 75, 107, 70, 83,
			60, 89, 65, 71, 54, 75, 62, 63, 49, 53, 57,
		],
	);
	poly(
		"#bbc0ff",
		[
			30, 60, 48, 48, 58, 40, 70, 40, 80, 49, 97, 59, 75, 51, 77, 54, 69, 49,
			73, 55, 65, 47, 66, 52, 61, 47, 51, 56, 55, 49, 46, 55, 49, 51,
		],
	);
	poly(
		"#ffaeb2",
		[64, 41, 70, 40, 80, 49, 97, 59, 80, 51, 71, 47, 75, 51, 66, 45],
	);
	poly("#807bcb", [48, 48, 58, 41, 61, 42, 55, 49, 46, 55, 49, 51, 30, 60]);
	poly(
		"#634981",
		[
			0, 63, 23, 71, 53, 66, 80, 80, 114, 74, 153, 84, 169, 82, 184, 75, 200,
			73, 217, 62, 239, 66, 252, 59, 252, 104, 0, 104,
		],
	);
	box("#f9918e", 131, 82, 40);
	box("#f9918e", 140, 84, 54);
	poly(
		"#3f3572",
		[
			0, 63, 17, 60, 25, 62, 45, 73, 62, 70, 75, 73, 92, 82, 108, 81, 141, 89,
			163, 93, 176, 90, 192, 83, 206, 81, 221, 74, 252, 66, 252, 107, 0, 107,
		],
	);
	poly(
		"#2d2c61",
		[
			0, 73, 10, 69, 43, 82, 70, 79, 86, 84, 113, 88, 126, 94, 145, 97, 185, 97,
			199, 87, 216, 86, 234, 74, 252, 76, 252, 105, 0, 105,
		],
	);
	box("#f49780", 128, 98, 77);
	box("#855084", 118, 99, 96, 5);
	box("#e2898c", 0, 104, w, 72);
	box("#a15c91", 0, 106, w, 5);
	box("#6f529f", 0, 111, w, 7);
	box("#4e4ba3", 0, 118, w, 10);
	box("#34428b", 0, 128, w, 16);
	box("#25326b", 0, 144, w, 14);
	box("#1d2454", 0, 158, w, 18);

	for (let i = 0; i < 98; i++) {
		const y = 106 + rand(52);
		box(i % 4 ? "#8280d1" : "#f8bd9d", rand(w), y, 1 + rand(11));
	}

	function pine(x, y, size, dark, sun, side) {
		const width = 1 + Math.floor(size / 23);
		box(dark, x - width / 2, y - size, width, size);
		for (let k = 0; k < size * 0.87; k++) {
			const branch = Math.min(1, (((k * 6) / size) % 1) + 0.34);
			const r = Math.ceil((k * 0.19 + 0.45) * branch);
			const offset = rand(3) - 1;
			box(dark, x - r + offset, y - size + k, r * 2 + 1);
			if (k % 4 !== 0)
				box(sun, x + side * r + offset, y - size + k, 1 + rand(2));
			if (r > 3 && k % 3 === 0) box(dark, x - side * r, y - size + k, 2, 2);
		}
	}

	function bank(color, edge, a, b, side) {
		poly(color, [...edge, edge[edge.length - 2], b, edge[0], b]);
		for (let i = 2; i < edge.length; i += 2) {
			const x0 = edge[i - 2];
			const y0 = edge[i - 1];
			const dx = edge[i] - x0;
			const dy = edge[i + 1] - y0;
			for (let j = 0; j < dx; j += 2) {
				const y = round(y0 + (j / dx) * dy);
				const size = 2 + rand(2 + Math.max(0, Math.floor((b - y) / 4)));
				pine(x0 + j, y + 1, size, color, a, side);
			}
		}
	}
	bank(
		"#22234b",
		[0, 68, 27, 79, 59, 89, 80, 91, 102, 99, 124, 103, 148, 105],
		"#514485",
		106,
		1,
	);
	bank(
		"#22234b",
		[176, 105, 199, 98, 217, 95, 237, 88, 252, 76],
		"#4f4381",
		106,
		-1,
	);
	box("#cc7297", 108, 106, 40);
	box("#ef8d88", 183, 106, 43);
	bank(
		"#161b3f",
		[0, 81, 19, 82, 58, 97, 84, 104, 103, 112],
		"#2c3862",
		113,
		1,
	);
	box("#293268", 0, 113, 112);
	bank(
		"#121636",
		[169, 136, 195, 131, 217, 117, 239, 103, 252, 100],
		"#353464",
		137,
		-1,
	);
	poly("#2e3171", [167, 137, 252, 137, 252, 155, 218, 142, 196, 140]);
	box("#7586c4", 175, 138, 26);

	for (const [x, y, size] of [
		[2, 138, 103],
		[26, 134, 67],
		[38, 138, 36],
		[250, 143, 77],
		[233, 147, 52],
		[209, 149, 21],
		[216, 159, 37],
		[14, 137, 51],
	]) {
		pine(x, y, size, "#0c102c", "#273060", x < 125 ? 1 : -1);
	}
	poly(
		"#0a102a",
		[
			0, 119, 17, 130, 53, 137, 76, 136, 98, 141, 105, 147, 112, 149, 110, 159,
			106, 160, 109, 168, 142, 176, 0, 176,
		],
	);
	poly(
		"#19204d",
		[
			0, 124, 39, 134, 79, 136, 99, 143, 107, 151, 99, 150, 95, 163, 88, 157,
			77, 160, 64, 153, 54, 153, 38, 147, 29, 152, 0, 147,
		],
	);
	poly(
		"#384476",
		[
			0, 120, 20, 130, 50, 134, 78, 135, 96, 140, 105, 146, 86, 144, 76, 147,
			66, 144, 50, 143, 30, 139, 0, 137,
		],
	);
	poly(
		"#ba78a8",
		[
			0, 120, 20, 130, 50, 133, 78, 134, 96, 139, 105, 145, 78, 139, 65, 142,
			50, 138, 30, 134, 0, 133,
		],
	);
	poly("#0a102a", [154, 176, 171, 164, 200, 158, 227, 143, 252, 135, 252, 176]);
	for (let i = 0; i < 180; i++) {
		const x = rand(101);
		const y = 123 + round(x * 0.17) + rand(17);
		const stem = 1 + rand(5);
		const leaf = ["#0b132e", "#20305b", "#455897", "#8474b1"][rand(4)];
		box(leaf, x, y - stem, 1, stem);
		if (i % 7 === 0) box(i % 3 ? "#fd9a54" : "#ffdd88", x - 1, y - stem, 2, 2);
	}
	for (const x of [4, 28, 45, 9, 20, 31, 248, 230, 215, 209, 206, 181, 194]) {
		pine(x, 183, rand(24) + 17, "#080c22", "#1e2451", x < 125 ? 1 : -1);
	}
	for (const [x, y, s] of [
		[84, 109, 2],
		[96, 110, 1],
		[112, 104, 1],
		[195, 103, 1],
		[207, 101, 2],
		[184, 104, 1],
	]) {
		const roof = "#101939";
		box(roof, x, y - 3 * s, 6 * s, 3 * s);
		poly(roof, [
			x - s,
			y - 3 * s,
			x + 2 * s,
			y - 6 * s,
			x + 4 * s,
			y - 6 * s,
			x + 7 * s,
			y - 3 * s,
		]);
		box("#ffc469", x + s, y - 2 * s, s, s);
		box("#ff9b45", x + 4 * s, y - 2 * s, s, s);
		disk("#ff913128", x + 3 * s, y - 2 * s, 4 * s);
	}
}

function makeLandscape(background, animate) {
	let backdrop;
	return (ctx, frame) => {
		if (!backdrop) {
			backdrop = document.createElement("canvas");
			backdrop.width = w;
			backdrop.height = h;
			background(backdrop.getContext("2d"));
		}
		ctx.drawImage(backdrop, 0, 0);
		const t = (frame * tau) / 48;
		animate(ctx, frame, t);
		cat(ctx, t, background === day);
	};
}
export const drawLandscape = makeLandscape(day, (ctx, _frame, t) => {
	const { box, poly } = paint(ctx);
	for (let i = 0; i < 33; i++) {
		const y = 105 + i;
		const x = 162 + Math.sin(t + i * 7.2) * (3 + i / 5);
		const span = 10 + Math.cos(t * 2 + i * 3.54) * 6;
		if (i % 3 === 0 || (i > 19 && i % 2 === 0)) continue;
		box(i % 3 === 1 ? "#fffac8" : "#ffc575", x - span * 0.5, y, span);
	}
	for (const [x, y] of [
		[110, 45],
		[119, 39],
		[131, 41],
	]) {
		const height = round(Math.sin(t * 3 + x));
		box("#43515a", x, y, 2);
		for (const dir of [-1, 1]) {
			box("#43515a", x - 0.5 + dir * 2, y - 1, 2);
			box("#43515a", x - 0.5 + dir * 4, y - 1 + height, 2);
		}
	}
	const dy = round(0.54 * Math.sin(t * 2));
	poly("#fff8d5", [128, 109 + dy, 128, 120 + dy, 121, 120 + dy]);
	poly("#ffbc76", [129, 113 + dy, 134, 120 + dy, 129, 120 + dy]);
	box("#1d454a", 120, 121 + dy, 15, 1);
	box("#1d454a", 122, 122 + dy, 11, 1);
	box("#ffe299", 123 + Math.sin(t) * 2, 124, 9);
});
export const drawNightLCD = makeLandscape(night, (ctx, frame, t) => {
	const { box, poly } = paint(ctx);

	for (const [x, y] of [
		[20, 27],
		[77, 19],
		[110, 44],
		[131, 16],
		[187, 29],
		[218, 36],
		[48, 34],
		[194, 45],
	]) {
		const blink = Math.sin(t * 2 + x);
		const span = blink > 0.3 ? 2 : 1;
		ctx.globalAlpha = 0.7 + 0.25 * blink;
		box("#fff7cd", x - span, y, span * 2 + 1);
		box("#fff7cd", x, y - span - 1, 1, span * 2 + 3);
	}
	if (frame < 14) {
		const x = 73 + frame * 5,
			y = 14 + frame * 3;
		for (let n = 0; n < 31; n++) {
			ctx.globalAlpha =
				Math.max(0, Math.min(1, frame / 3, (14 - frame) / 3)) * (1 - n / 31);
			box("#ffedbc", x - n, y - n * 0.6);
		}
		ctx.globalAlpha = Math.min(1, frame / 3, (14 - frame) / 3);
		box("#fffbe4", x - 1, y, 3, 2);
	}
	ctx.globalAlpha = 1;
	for (let i = 0; i < 50; i++) {
		if (i % 3 === 0 || (i > 24 && i % 2 === 0)) continue;
		const x = 162 + Math.sin(t + i * 7.2) * (3 + i / 4);
		const span = 10 + Math.cos(t * 2 + i * 3.54) * 7;
		box(
			["#ffbf74", "#fff3c5", "#ffaa76", "#ffcea3"][i % 4],
			x - span / 2,
			105 + i,
			span * (1 - i / 76),
		);
		box("#b1bafa", x + Math.cos(i) * 18, 105 + i, 2);
	}
	for (const x of [93, 100, 114, 188, 200, 211]) {
		for (let j = 0; j < 3; j++)
			box(
				j ? "#ed8d80" : "#ffcc75",
				x + Math.sin(t + j + x) * 2,
				114 + 2 * j - (x > 100 ? 6 : 0),
				4 - j,
			);
	}
	for (let i = 0; i < 12; i++) {
		const x = 21 + i * 7 + Math.cos(t + i) * 3,
			y = 124 + Math.sin(i * 7) * 11 + Math.sin(i + t) * 3;
		if (x > 50 && x < 86) continue;
		ctx.globalAlpha = 0.6 + 0.4 * Math.sin(2 * t + i);
		box("#ffc03140", x - 1, y - 1, 4, 4);
		box("#fff89a", x, y, 2, 2);
	}
	ctx.globalAlpha = 1;
	const dy = round(0.54 * Math.sin(t * 2));
	poly("#dbe2ff", [128, 109 + dy, 128, 120 + dy, 121, 120 + dy]);
	poly("#e69497", [129, 113 + dy, 134, 120 + dy, 129, 120 + dy]);
	box("#0c1530", 120, 121 + dy, 15, 1);
	box("#0c1530", 122, 122 + dy, 11, 1);
	box("#ffb369", 123 + Math.sin(t) * 2, 124, 9);
});
