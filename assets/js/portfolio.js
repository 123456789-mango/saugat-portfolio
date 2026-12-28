import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.161.0/build/three.module.js';

const canvas = document.querySelector('#world-canvas');
const frame = canvas?.parentElement;
const errorPanel = document.querySelector('#map-error');
const year = document.querySelector('#year');

if (year) year.textContent = new Date().getFullYear();

const locations = {
	home: {
		number: '01 / 05',
		kicker: 'YOUR SPAWN POINT',
		title: "Hey, I'm Saugat.",
		description: 'Software developer in Kathmandu, Nepal. I like making useful things for the web, mobile, and desktop.',
		tags: ['.NET', 'React', 'React Native'],
		action: 'Connect on LinkedIn',
		href: 'https://www.linkedin.com/in/saugat-magar-573134236',
		position: [-4.2, 0, -2.2]
	},
	projects: {
		number: '02 / 05',
		kicker: 'THE WORKSHOP',
		title: 'Things I build.',
		description: 'I build web, mobile, and desktop applications, with a focus on thoughtful interfaces and reliable software.',
		tags: ['Web apps', 'Mobile apps', 'Desktop'],
		action: 'See my GitHub',
		href: 'https://github.com/SUGAT111',
		position: [4.3, 0, -3.7]
	},
	experience: {
		number: '03 / 05',
		kicker: 'THE DAY JOB',
		title: 'Building at Braindigit.',
		description: 'I work as a Software Developer at Braindigit, bringing over two years of experience to real-world products.',
		tags: ['Braindigit', '2+ years', 'Software'],
		action: 'Connect on LinkedIn',
		href: 'https://www.linkedin.com/in/saugat-magar-573134236',
		position: [-4.5, 0, 3.2]
	},
	about: {
		number: '04 / 05',
		kicker: 'A LITTLE CONTEXT',
		title: 'Curious by default.',
		description: 'My day-to-day toolkit spans .NET, React, and React Native with Expo. I enjoy working across the stack and learning how things fit together.',
		tags: ['.NET', 'React', 'Expo'],
		action: 'Back to the start',
		href: '#',
		position: [0, 0, 1]
	},
	contact: {
		number: '05 / 05',
		kicker: 'SEND A SIGNAL',
		title: "Let's make something.",
		description: 'Have an idea, a question, or just want to connect? Drop me a note and tell me what you are working on.',
		tags: [],
		action: 'Email Saugat',
		href: 'mailto:saugat.magar@gmail.com',
		position: [4.9, 0, 3.2]
	}
};

const destinationButtons = [...document.querySelectorAll('[data-location]')];
const detail = {
	kicker: document.querySelector('#detail-kicker'),
	number: document.querySelector('#detail-number'),
	title: document.querySelector('#detail-title'),
	description: document.querySelector('#detail-description'),
	tags: document.querySelector('#detail-tags'),
	action: document.querySelector('#detail-action')
};

let activeLocation = 'home';
let avatar = null;
let avatarTarget = null;
let moveStart = null;
let moveStartedAt = 0;
let moveDuration = 850;
let isDragging = false;
let dragX = 0;
let dragY = 0;
let lastPointerX = 0;
let lastPointerY = 0;
let pointerDownX = 0;
let pointerDownY = 0;
const worldScale = 1.3;

function selectLocation(id, shouldMove = true) {
	const selected = locations[id];
	if (!selected) return;
	activeLocation = id;
	destinationButtons.forEach((button) => {
		const isActive = button.dataset.location === id;
		button.classList.toggle('is-active', isActive);
		button.setAttribute('aria-pressed', String(isActive));
	});

	detail.kicker.textContent = selected.kicker;
	detail.number.textContent = selected.number;
	detail.title.textContent = selected.title;
	detail.description.textContent = selected.description;
	detail.tags.replaceChildren(...selected.tags.map((tag) => {
		const element = document.createElement('span');
		element.textContent = tag;
		return element;
	}));
	detail.action.textContent = selected.action;
	detail.action.href = selected.href;
	const arrow = document.createElement('span');
	arrow.setAttribute('aria-hidden', 'true');
	arrow.textContent = '↗';
	detail.action.append(arrow);

	if (shouldMove && avatar) {
		avatarTarget.set(selected.position[0] * worldScale, 0, selected.position[2] * worldScale);
		if (avatar.position.distanceTo(avatarTarget) > 0.1) {
			moveStart = avatar.position.clone();
			moveStartedAt = performance.now();
			const travelSpeed = id === 'home' ? 3.8 : 1.8;
			moveDuration = Math.max(1400, avatar.position.distanceTo(avatarTarget) / travelSpeed * 1000);
		} else {
			moveStart = null;
		}
	}
}

destinationButtons.forEach((button) => {
	button.addEventListener('click', () => selectLocation(button.dataset.location));
});

try {
	if (!canvas || !frame || !window.WebGLRenderingContext) throw new Error('WebGL is unavailable');

	const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
	renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
	renderer.setClearColor(0x000000, 0);
	renderer.shadowMap.enabled = true;
	renderer.shadowMap.type = THREE.PCFSoftShadowMap;
	renderer.outputColorSpace = THREE.SRGBColorSpace;

	const scene = new THREE.Scene();
	const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 300);
	const cameraTarget = new THREE.Vector3(0, 0.1, 0);
	const cameraDistance = 37;
	const cameraSpherical = new THREE.Spherical(cameraDistance, 0.84, 0.12);
	const hemi = new THREE.HemisphereLight(0xe9f7ff, 0x70815a, 2.15);
	scene.add(hemi);
	const sun = new THREE.DirectionalLight(0xfff0d7, 3.2);
	sun.position.set(-7, 15, 8);
	sun.castShadow = true;
	sun.shadow.mapSize.set(1024, 1024);
	sun.shadow.camera.left = -22;
	sun.shadow.camera.right = 22;
	sun.shadow.camera.top = 22;
	sun.shadow.camera.bottom = -22;
	scene.add(sun);

	const mat = (color, roughness = 1) => new THREE.MeshStandardMaterial({ color, roughness });
	const grassMat = mat('#91b57d');
	const grassLightMat = mat('#a8c58d');
	const soilMat = mat('#bd966a');
	const waterMat = mat('#9fc9c3');
	const shoulderMat = mat('#bca981');
	const asphaltMat = mat('#697873');
	const laneMarkingMat = mat('#f3e5b9');

	function addMesh(geometry, material, parent, x, y, z, cast = true, receive = true) {
		const mesh = new THREE.Mesh(geometry, material);
		mesh.position.set(x, y, z);
		mesh.castShadow = cast;
		mesh.receiveShadow = receive;
		parent.add(mesh);
		return mesh;
	}

	const landscape = new THREE.Group();
	scene.add(landscape);
	function makeMountain(x, height, radius, color, snowy) {
		const z = -84;
		const mountain = new THREE.Group();
		mountain.position.set(x, 12, z);
		landscape.add(mountain);
		const body = addMesh(new THREE.ConeGeometry(radius * 0.82, height * 0.8, 7, 1), mat(color), mountain, 0, height * 0.4, 0, false, false);
		body.rotation.y = x * 0.03;
		if (snowy) {
			const cap = addMesh(new THREE.ConeGeometry(radius * 0.25, height * 0.2, 7, 1), mat('#f4f1e4'), mountain,
				0, height * 0.68, 0, false, false);
			cap.rotation.y = body.rotation.y;
		}
		const foothill = addMesh(new THREE.IcosahedronGeometry(1, 1), mat('#809c83'), landscape,
			x + radius * 0.7, 12.3, z, false, false);
		foothill.scale.set(radius * 0.95, height * 0.16, radius * 0.72);
	}

	const ridge = [-36, -27, -18, -9, 0, 9, 18, 27, 36];
	ridge.forEach((x, i) => {
		makeMountain(
			x,
			i % 3 === 0 ? 13 : 9 + (i % 3),
			i % 2 === 0 ? 7 : 5.5,
			i % 2 === 0 ? '#91aaa4' : '#829b96',
			i % 4 === 0
		);
	});

	const skyDecor = new THREE.Group();
	scene.add(skyDecor);
	const sunOrb = new THREE.Group();
	sunOrb.position.set(-12, 9.5, -50);
	skyDecor.add(sunOrb);
	const sunDisc = new THREE.Mesh(
		new THREE.SphereGeometry(1.45, 20, 16),
		new THREE.MeshBasicMaterial({ color: '#ffe2a0' })
	);
	sunOrb.add(sunDisc);
	const sunHalo = new THREE.Mesh(
		new THREE.TorusGeometry(1.95, 0.08, 6, 40),
		new THREE.MeshBasicMaterial({ color: '#fff0c1', transparent: true, opacity: 0.72 })
	);
	sunOrb.add(sunHalo);

	const moonOrb = new THREE.Group();
	moonOrb.position.set(12, 9.5, -50);
	skyDecor.add(moonOrb);
	const moonDisc = new THREE.Mesh(
		new THREE.SphereGeometry(1.3, 20, 16),
		new THREE.MeshBasicMaterial({ color: '#f4f3df' })
	);
	moonOrb.add(moonDisc);
	const moonShadow = new THREE.Mesh(
		new THREE.SphereGeometry(1.2, 20, 16),
		new THREE.MeshBasicMaterial({ color: '#9ab2b8' })
	);
	moonShadow.position.set(0.56, 0.12, 0.42);
	moonOrb.add(moonShadow);

	const clouds = [];
	function makeCloud(x, y, z, scale) {
		const cloud = new THREE.Group();
		cloud.position.set(x, y, z);
		cloud.scale.setScalar(scale);
		skyDecor.add(cloud);
		const cloudMaterial = new THREE.MeshBasicMaterial({ color: '#fffdf1', transparent: true, opacity: 0.76 });
		[
			[0, 0, 0, 1.1, 0.43, 0.55],
			[-0.65, -0.08, 0.02, 0.68, 0.34, 0.48],
			[0.62, -0.08, -0.02, 0.72, 0.37, 0.5],
			[0.08, 0.25, 0, 0.72, 0.46, 0.48]
		].forEach(([cx, cy, cz, sx, sy, sz]) => {
			const puff = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), cloudMaterial);
			puff.position.set(cx, cy, cz);
			puff.scale.set(sx, sy, sz);
			cloud.add(puff);
		});
		clouds.push({ group: cloud, homeX: x });
	}
	makeCloud(-19, 5, -52, 1.5);
	makeCloud(19, 4, -54, 1.35);

	const island = new THREE.Group();
	scene.add(island);
	island.scale.setScalar(worldScale);
	addMesh(new THREE.CylinderGeometry(11.25, 10.1, 1.25, 48, 1), soilMat, island, 0, -0.75, 0);
	addMesh(new THREE.CylinderGeometry(11.25, 11.25, 0.18, 48), grassMat, island, 0, -0.04, 0);
	addMesh(new THREE.CylinderGeometry(12.1, 12.1, 0.32, 48), waterMat, island, 0, -1.65, 0);
	const top = addMesh(new THREE.CylinderGeometry(10.55, 10.55, 0.18, 48), grassLightMat, island, 0, 0.02, 0);
	top.scale.set(1, 1, 1);
	// A second, slightly smaller turf disk gives the island a soft stepped edge.
	addMesh(new THREE.CylinderGeometry(10.25, 10.25, 0.12, 48), grassMat, island, 0, 0.14, 0);

	const road = new THREE.Mesh(
		new THREE.RingGeometry(8.15, 9.15, 96),
		mat('#788477')
	);
	road.rotation.x = -Math.PI / 2;
	road.position.y = 0.205;
	road.receiveShadow = true;
	island.add(road);
	const roadEdgeMaterial = mat('#d7d0ac');
	const centerLineMaterial = mat('#f2e3b6');
	for (let i = 0; i < 64; i++) {
		const angle = (i / 64) * Math.PI * 2;
		const edge = addMesh(new THREE.BoxGeometry(0.055, 0.022, 0.18), roadEdgeMaterial, island,
			Math.cos(angle) * 8.24, 0.225, Math.sin(angle) * 8.24, false, false);
		edge.rotation.y = -angle;
		const dash = addMesh(new THREE.BoxGeometry(0.045, 0.022, 0.36), centerLineMaterial, island,
			Math.cos(angle) * 8.65, 0.23, Math.sin(angle) * 8.65, false, false);
		dash.rotation.y = -angle;
	}

	function makeRoad(points, width = 0.82) {
		const curve = new THREE.CatmullRomCurve3(points.map(([x, z]) => new THREE.Vector3(x, 0, z)));
		const segments = Math.max(24, Math.ceil(curve.getLength() * 5));

		function addRibbon(ribbonWidth, y, material) {
			const positions = [];
			const indices = [];
			for (let i = 0; i <= segments; i++) {
				const t = i / segments;
				const point = curve.getPointAt(t);
				const tangent = curve.getTangentAt(t).setY(0).normalize();
				const side = new THREE.Vector3(-tangent.z, 0, tangent.x).multiplyScalar(ribbonWidth / 2);
				positions.push(point.x + side.x, y, point.z + side.z);
				positions.push(point.x - side.x, y, point.z - side.z);
				if (i < segments) {
					const current = i * 2;
					indices.push(current, current + 1, current + 2, current + 1, current + 3, current + 2);
				}
			}
			const geometry = new THREE.BufferGeometry();
			geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
			geometry.setIndex(indices);
			geometry.computeVertexNormals();
			const surface = new THREE.Mesh(geometry, material);
			surface.material.side = THREE.DoubleSide;
			surface.receiveShadow = true;
			island.add(surface);
		}

		addRibbon(width + 0.18, 0.224, shoulderMat);
		addRibbon(width, 0.245, asphaltMat);

		const dashCount = Math.max(5, Math.floor(curve.getLength() / 0.85));
		for (let i = 0; i < dashCount; i++) {
			const t = (i + 0.5) / dashCount;
			const point = curve.getPointAt(t);
			const tangent = curve.getTangentAt(t);
			const dash = addMesh(new THREE.BoxGeometry(0.045, 0.018, 0.3), laneMarkingMat, island,
				point.x, 0.263, point.z, false, false);
			dash.rotation.y = Math.atan2(tangent.x, tangent.z);
		}
	}

	makeRoad([
		[-7.3, -4.4], [-4.3, -2.1], [-1.5, -2.6], [1.6, -1.8], [4.3, -3.1], [6.7, -4.8]
	]);
	makeRoad([[-1.5, -2.4], [-2.2, 0], [-4.4, 2.6], [-6, 4.1]]);
	makeRoad([[-1.5, -2.4], [1.3, -0.7], [4, 1.8], [6.3, 4]]);
	makeRoad([[-0.8, -1], [0.2, 1.2], [1.1, 3.2], [0.4, 4.4]], 0.7);

	function makeHouse(x, z, scale = 1, colors = {}) {
		const group = new THREE.Group();
		group.position.set(x, 0.22, z);
		group.scale.setScalar(scale);
		island.add(group);
		const base = addMesh(new THREE.BoxGeometry(2.15, 1.5, 1.8), mat(colors.wall || '#f0d9b8'), group, 0, 0.8, 0);
		base.castShadow = true;
		const roof = addMesh(new THREE.ConeGeometry(1.68, 1.15, 4), mat(colors.roof || '#c77a59'), group, 0, 2.06, 0);
		roof.rotation.y = Math.PI / 4;
		addMesh(new THREE.BoxGeometry(0.52, 0.82, 0.08), mat('#9a7051'), group, 0, 0.48, 0.94);
		addMesh(new THREE.BoxGeometry(0.42, 0.4, 0.08), mat('#a8d1c5'), group, -0.64, 0.99, 0.94);
		addMesh(new THREE.BoxGeometry(0.42, 0.4, 0.08), mat('#a8d1c5'), group, 0.64, 0.99, 0.94);
		return group;
	}

	makeHouse(-6.3, -5.3, 0.9);

	function makeWorkshop() {
		const group = new THREE.Group();
		group.position.set(5.7, 0.2, -5.2);
		island.add(group);
		addMesh(new THREE.BoxGeometry(2.8, 1.9, 2.2), mat('#d7e3d5'), group, 0, 0.97, 0);
		addMesh(new THREE.BoxGeometry(3.05, 0.28, 2.42), mat('#546d5e'), group, 0, 2.06, 0);
		addMesh(new THREE.BoxGeometry(0.78, 1.05, 0.12), mat('#617e76'), group, -0.65, 0.69, 1.13);
		addMesh(new THREE.BoxGeometry(0.78, 1.05, 0.12), mat('#88b5a6'), group, 0.65, 0.69, 1.13);
		addMesh(new THREE.BoxGeometry(1.1, 0.11, 0.12), mat('#64776b'), group, 0, 1.4, 1.13);
		addMesh(new THREE.BoxGeometry(0.27, 0.52, 0.08), mat('#d89964'), group, 0, 1.77, 1.16);
	}
	makeWorkshop();

	function makeOffice() {
		const group = new THREE.Group();
		group.position.set(-6.2, 0.2, 4.4);
		island.add(group);
		addMesh(new THREE.BoxGeometry(2.65, 1.65, 2.15), mat('#e9e6d7'), group, 0, 0.82, 0);
		addMesh(new THREE.BoxGeometry(2.9, 0.22, 2.4), mat('#7e8f76'), group, 0, 1.76, 0);
		addMesh(new THREE.BoxGeometry(1.3, 0.64, 0.12), mat('#91b9ae'), group, 0, 0.99, 1.11);
		addMesh(new THREE.BoxGeometry(0.45, 0.84, 0.12), mat('#a27853'), group, -0.8, 0.52, 1.11);
	}
	makeOffice();

	function makePlayground(x, z) {
		const park = new THREE.Group();
		park.position.set(x, 0, z);
		island.add(park);
		addMesh(new THREE.CircleGeometry(2.35, 40), mat('#aac487'), park, 0, 0.205, 0, false, true).rotation.x = -Math.PI / 2;
		const border = new THREE.Mesh(new THREE.TorusGeometry(2.32, 0.075, 7, 40), mat('#e0c995'));
		border.rotation.x = -Math.PI / 2;
		border.position.y = 0.22;
		park.add(border);

		const steel = mat('#637f79');
		const red = mat('#d98262');
		const yellow = mat('#e8c66f');
		const blue = mat('#78a8b2');
		const slide = new THREE.Group();
		slide.position.set(-0.95, 0.22, -0.2);
		park.add(slide);
		addMesh(new THREE.BoxGeometry(0.82, 0.13, 0.72), yellow, slide, 0, 1.06, 0);
		for (const xOffset of [-0.31, 0.31]) {
			addRod(slide, [xOffset, 0, -0.25], [xOffset, 1.08, -0.25], 0.055, steel);
			addRod(slide, [xOffset, 0, 0.25], [xOffset, 1.08, 0.25], 0.055, steel);
		}
		const slideSurface = addMesh(new THREE.BoxGeometry(0.72, 0.1, 1.45), blue, slide, 0, 0.52, 0.78);
		slideSurface.rotation.x = 0.55;
		for (const xOffset of [-0.39, 0.39]) {
			const rail = addMesh(new THREE.BoxGeometry(0.08, 0.14, 1.45), red, slide, xOffset, 0.67, 0.78);
			rail.rotation.x = 0.55;
		}

		const swing = new THREE.Group();
		swing.position.set(0.95, 0.22, -0.2);
		park.add(swing);
		for (const xOffset of [-0.9, 0.9]) {
			addRod(swing, [xOffset, 0, 0], [xOffset * 0.72, 1.9, 0], 0.06, steel);
			addRod(swing, [xOffset, 0, -0.85], [xOffset * 0.72, 1.9, -0.85], 0.06, steel);
		}
		addMesh(new THREE.BoxGeometry(1.48, 0.1, 0.1), yellow, swing, 0, 1.9, -0.42);
		for (const xOffset of [-0.35, 0.35]) {
			for (const zOffset of [-0.66, -0.18]) {
				addRod(swing, [xOffset, 0.65, zOffset], [xOffset * 0.72, 1.85, -0.42], 0.025, steel);
			}
			addMesh(new THREE.BoxGeometry(0.45, 0.11, 0.3), red, swing, xOffset, 0.62, -0.42);
		}

		const seesaw = new THREE.Group();
		seesaw.position.set(0, 0.22, 1.55);
		park.add(seesaw);
		addMesh(new THREE.CylinderGeometry(0.28, 0.28, 0.5, 8), steel, seesaw, 0, 0.28, 0);
		const board = addMesh(new THREE.BoxGeometry(0.14, 0.12, 1.65), red, seesaw, 0, 0.56, 0);
		board.rotation.x = -0.12;
		for (const zOffset of [-0.68, 0.68]) {
			addMesh(new THREE.BoxGeometry(0.45, 0.1, 0.12), yellow, seesaw, 0, 0.68, zOffset);
			addMesh(new THREE.BoxGeometry(0.08, 0.34, 0.08), steel, seesaw, 0, 0.78, zOffset);
		}
	}
	makePlayground(0.2, 5.2);

	// Trees and shrubs give the map a little life and help it read like a small place.
	function makeTree(x, z, scale = 1, leafColor = '#598b60') {
		const group = new THREE.Group();
		group.position.set(x, 0.18, z);
		group.scale.setScalar(scale);
		island.add(group);
		addMesh(new THREE.CylinderGeometry(0.13, 0.19, 0.85, 6), mat('#9b7752'), group, 0, 0.42, 0);
		addMesh(new THREE.IcosahedronGeometry(0.68, 1), mat(leafColor), group, 0, 1.16, 0);
		addMesh(new THREE.IcosahedronGeometry(0.46, 1), mat(leafColor), group, 0.22, 1.51, 0.08);
	}
	[
		[-8.2, -2.3, 0.9], [-8.2, -6.5, 0.75], [-3.8, -7.5, 0.8],
		[8.1, -6.2, 0.9], [7.6, -2.3, 0.75], [8, 2.6, 0.95],
		[7.7, 6.3, 0.75], [3.2, 7.5, 0.9], [-2.7, 7.5, 0.8],
		[-8.4, 6.4, 0.8], [-8.6, 1, 0.7], [2.4, -7.8, 0.72]
	].forEach((tree, index) => makeTree(tree[0] * 1.13, tree[1] * 1.13, tree[2], index % 3 === 0 ? '#6d9a65' : '#58885f'));

	function makeMailbox(x, z) {
		const group = new THREE.Group();
		group.position.set(x, 0.18, z);
		island.add(group);
		addMesh(new THREE.CylinderGeometry(0.08, 0.1, 0.85, 6), mat('#8d795f'), group, 0, 0.42, 0);
		addMesh(new THREE.BoxGeometry(0.68, 0.52, 0.45), mat('#d48b68'), group, 0, 0.96, 0);
		addMesh(new THREE.BoxGeometry(0.38, 0.07, 0.05), mat('#f3dfb9'), group, 0, 1, 0.24);
	}
	makeMailbox(6.4, 4.25);

	const vehicles = [];
	function makeCar(color, radius, angle, direction, speed) {
		const vehicle = new THREE.Group();
		island.add(vehicle);
		addMesh(new THREE.BoxGeometry(0.7, 0.32, 1.25), mat(color), vehicle, 0, 0.38, 0);
		addMesh(new THREE.BoxGeometry(0.54, 0.31, 0.62), mat('#b8d2cf'), vehicle, 0, 0.67, -0.02);
		addMesh(new THREE.BoxGeometry(0.73, 0.09, 0.19), mat('#f3e4bd'), vehicle, 0, 0.3, 0.64);
		addMesh(new THREE.BoxGeometry(0.73, 0.09, 0.19), mat('#dd927c'), vehicle, 0, 0.3, -0.64);
		const wheels = [];
		for (const x of [-0.39, 0.39]) {
			for (const z of [-0.39, 0.39]) {
				const wheel = addMesh(new THREE.CylinderGeometry(0.17, 0.17, 0.11, 10), mat('#424a46'), vehicle, x, 0.27, z);
				wheel.rotation.z = Math.PI / 2;
				wheels.push(wheel);
			}
		}
		vehicles.push({ group: vehicle, wheels, radius, angle, direction, speed, bike: false });
	}

	function addRod(parent, start, end, radius, material) {
		const from = new THREE.Vector3(...start);
		const to = new THREE.Vector3(...end);
		const delta = to.clone().sub(from);
		const rod = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, delta.length(), 7), material);
		rod.position.copy(from.add(to).multiplyScalar(0.5));
		rod.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.normalize());
		parent.add(rod);
		return rod;
	}

	function makeBike(radius, angle, direction, speed) {
		const bike = new THREE.Group();
		island.add(bike);
		const frameMaterial = mat('#535c55');
		const metal = mat('#a8aaa0');
		const tankMaterial = mat('#596c62');
		const tireMaterial = mat('#323936');
		const wheelDetails = [];
		for (const z of [-0.68, 0.68]) {
			const wheel = addMesh(new THREE.TorusGeometry(0.3, 0.075, 8, 18), tireMaterial, bike, 0, 0.32, z, true, false);
			wheel.rotation.y = Math.PI / 2;
			wheelDetails.push(wheel);
			const hub = addMesh(new THREE.CylinderGeometry(0.13, 0.13, 0.16, 12), metal, bike, 0, 0.32, z);
			hub.rotation.z = Math.PI / 2;
		}
		addRod(bike, [0, 0.32, -0.68], [0, 0.82, -0.2], 0.055, frameMaterial);
		addRod(bike, [0, 0.32, 0.68], [0, 0.82, -0.2], 0.055, frameMaterial);
		addRod(bike, [0, 0.82, -0.2], [0, 0.64, 0.52], 0.055, frameMaterial);
		addRod(bike, [0, 0.64, 0.52], [0, 0.32, 0.68], 0.045, metal);
		addRod(bike, [0, 0.64, 0.52], [0, 1.28, 0.53], 0.055, metal);
		addRod(bike, [0, 0.32, -0.68], [0, 0.92, -0.48], 0.045, metal);
		addMesh(new THREE.BoxGeometry(0.5, 0.42, 0.45), mat('#8b9187'), bike, 0, 0.62, 0.02);
		addMesh(new THREE.SphereGeometry(1, 14, 10), tankMaterial, bike, 0, 0.99, 0.04).scale.set(0.43, 0.31, 0.52);
		addMesh(new THREE.BoxGeometry(0.49, 0.13, 0.63), mat('#353d39'), bike, 0, 1.02, -0.48);
		addMesh(new THREE.BoxGeometry(0.56, 0.16, 0.3), tankMaterial, bike, 0, 1.18, -0.89);
		addRod(bike, [0.34, 0.48, 0.15], [0.38, 0.48, -0.55], 0.075, metal);

		const headlampRing = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.055, 8, 18), mat('#4c5550'));
		headlampRing.position.set(0, 1.22, 0.65);
		bike.add(headlampRing);
		const headlamp = new THREE.Mesh(
			new THREE.SphereGeometry(0.17, 12, 10),
			new THREE.MeshStandardMaterial({ color: '#f5e4ad', emissive: '#6f5c2e', emissiveIntensity: 0.35 })
		);
		headlamp.position.set(0, 1.22, 0.68);
		bike.add(headlamp);
		addMesh(new THREE.BoxGeometry(0.8, 0.055, 0.08), mat('#353d39'), bike, 0, 1.4, 0.48);
		for (const x of [-0.48, 0.48]) {
			addRod(bike, [x * 0.55, 1.4, 0.48], [x, 1.8, 0.45], 0.025, metal);
			const mirror = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), mat('#454d48'));
			mirror.scale.set(1, 0.8, 0.35);
			mirror.position.set(x, 1.82, 0.45);
			bike.add(mirror);
		}

		const badgeCanvas = document.createElement('canvas');
		badgeCanvas.width = 256;
		badgeCanvas.height = 64;
		const badgeContext = badgeCanvas.getContext('2d');
		if (!badgeContext) throw new Error('Unable to create motorcycle badge texture');
		badgeContext.fillStyle = '#38433d';
		badgeContext.fillRect(0, 0, badgeCanvas.width, badgeCanvas.height);
		badgeContext.fillStyle = '#f2d394';
		badgeContext.font = 'bold 29px Arial';
		badgeContext.textAlign = 'center';
		badgeContext.textBaseline = 'middle';
		badgeContext.fillText('TVS RONIN', badgeCanvas.width / 2, badgeCanvas.height / 2);
		const badgeTexture = new THREE.CanvasTexture(badgeCanvas);
		badgeTexture.colorSpace = THREE.SRGBColorSpace;
		const badgeMaterial = new THREE.MeshBasicMaterial({ map: badgeTexture });
		for (const side of [-1, 1]) {
			const badge = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.11), badgeMaterial);
			badge.position.set(side * 0.426, 0.99, 0.05);
			badge.rotation.y = side * Math.PI / 2;
			bike.add(badge);
		}

		const rider = new THREE.Group();
		bike.add(rider);
		addMesh(new THREE.BoxGeometry(0.32, 0.42, 0.26), mat('#3f6170'), rider, 0, 1.42, -0.03);
		addMesh(new THREE.SphereGeometry(0.17, 10, 8), mat('#dba879'), rider, 0, 1.72, 0.02);
		addMesh(new THREE.SphereGeometry(0.19, 10, 8), mat('#414b47'), rider, 0, 1.82, 0.02);
		addRod(rider, [-0.11, 1.28, 0], [-0.33, 1.38, 0.45], 0.06, mat('#3f6170'));
		addRod(rider, [0.11, 1.28, 0], [0.33, 1.38, 0.45], 0.06, mat('#3f6170'));
		vehicles.push({ group: bike, wheels: wheelDetails, radius, angle, direction, speed });
	}

	makeCar('#d78963', 8.82, 0.2, 1, 0.22);
	makeCar('#668da0', 8.38, 3.1, -1, 0.18);
	makeBike(8.82, 3.8, 1, 0.28);

	// A simple block-built avatar with a friendly, game-like silhouette.
	avatar = new THREE.Group();
	avatarTarget = new THREE.Vector3(locations.home.position[0] * worldScale, 0, locations.home.position[2] * worldScale);
	avatar.position.set(locations.home.position[0] * worldScale, 0, locations.home.position[2] * worldScale);
	avatar.scale.setScalar(1.2);
	scene.add(avatar);
	const skin = mat('#dba879');
	const shirt = mat('#3f7b60');
	const pants = mat('#394d5b');
	const hair = mat('#3e3b35');
	const face = mat('#f1d0aa');
	const limbPivots = [];
	const torso = addMesh(new THREE.BoxGeometry(0.78, 0.86, 0.42), shirt, avatar, 0, 1.14, 0);
	torso.castShadow = true;
	const head = addMesh(new THREE.BoxGeometry(0.62, 0.6, 0.58), skin, avatar, 0, 1.91, 0);
	head.castShadow = true;
	addMesh(new THREE.BoxGeometry(0.66, 0.2, 0.62), hair, avatar, 0, 2.2, -0.015);
	addMesh(new THREE.BoxGeometry(0.38, 0.08, 0.035), hair, avatar, 0, 2.09, 0.3);
	addMesh(new THREE.BoxGeometry(0.055, 0.07, 0.03), face, avatar, -0.13, 1.93, 0.3, false, false);
	addMesh(new THREE.BoxGeometry(0.055, 0.07, 0.03), face, avatar, 0.13, 1.93, 0.3, false, false);
	addMesh(new THREE.BoxGeometry(0.17, 0.035, 0.03), mat('#865846'), avatar, 0, 1.78, 0.3, false, false);

	function makeLimb(x, y, color, length) {
		const pivot = new THREE.Group();
		pivot.position.set(x, y, 0);
		avatar.add(pivot);
		addMesh(new THREE.BoxGeometry(0.25, length, 0.29), color, pivot, 0, -length / 2, 0);
		limbPivots.push(pivot);
		return pivot;
	}
	makeLimb(-0.49, 1.5, shirt, 0.73);
	makeLimb(0.49, 1.5, shirt, 0.73);
	makeLimb(-0.22, 0.78, pants, 0.68);
	makeLimb(0.22, 0.78, pants, 0.68);

	function makeDog(color, x, z) {
		const dog = new THREE.Group();
		dog.position.set(x * worldScale, 0.2, z * worldScale);
		dog.scale.setScalar(1.3);
		scene.add(dog);
		const coat = mat(color);
		const darkCoat = mat('#725a44');
		const body = addMesh(new THREE.BoxGeometry(0.62, 0.38, 0.92), coat, dog, 0, 0.47, 0);
		body.castShadow = true;
		addMesh(new THREE.BoxGeometry(0.45, 0.43, 0.43), coat, dog, 0, 0.62, 0.53);
		addMesh(new THREE.BoxGeometry(0.3, 0.2, 0.22), darkCoat, dog, 0, 0.47, 0.82);
		for (const xOffset of [-0.15, 0.15]) {
			addMesh(new THREE.BoxGeometry(0.12, 0.23, 0.1), darkCoat, dog, xOffset, 0.79, 0.4);
		}
		const legs = [];
		for (const xOffset of [-0.2, 0.2]) {
			for (const zOffset of [-0.29, 0.3]) {
				const leg = new THREE.Group();
				leg.position.set(xOffset, 0.35, zOffset);
				dog.add(leg);
				addMesh(new THREE.BoxGeometry(0.13, 0.34, 0.14), coat, leg, 0, -0.14, 0);
				legs.push(leg);
			}
		}
		const tail = new THREE.Group();
		tail.position.set(0, 0.58, -0.44);
		dog.add(tail);
		const tailMesh = addMesh(new THREE.BoxGeometry(0.14, 0.14, 0.46), coat, tail, 0, 0.13, -0.2);
		tailMesh.rotation.x = -0.45;
		return { group: dog, legs, tail, home: dog.position.clone() };
	}
	const dogs = [
		makeDog('#d29a63', -7.8, -5.4),
		makeDog('#f0e2c7', -4.2, -6.5)
	];

	// Little grass tufts around the edge add depth without making the map busy.
	for (let i = 0; i < 32; i++) {
		const angle = (i / 32) * Math.PI * 2;
		const radius = 9.5 + Math.sin(i * 3.2) * 0.55;
		const tuft = addMesh(new THREE.ConeGeometry(0.13, 0.42, 4), mat(i % 2 ? '#7da46f' : '#a9c783'), island,
			Math.cos(angle) * radius, 0.42, Math.sin(angle) * radius, false, false);
		tuft.rotation.z = Math.cos(angle) * -0.24;
		tuft.rotation.x = Math.sin(angle) * 0.24;
	}

	const hotspots = [];
	const markerMaterial = mat('#e5a56e');
	const markerInnerMaterial = mat('#f9efce');
	Object.entries(locations).forEach(([id, location], index) => {
		const marker = new THREE.Group();
		marker.position.set(location.position[0], 0.22, location.position[2]);
		island.add(marker);
		const halo = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.055, 7, 30), markerMaterial);
		halo.rotation.x = -Math.PI / 2;
		marker.add(halo);
		const bead = addMesh(new THREE.SphereGeometry(0.19, 12, 10), markerInnerMaterial, marker, 0, 0.65, 0, false, false);
		const stem = addMesh(new THREE.CylinderGeometry(0.035, 0.035, 0.35, 7), markerMaterial, marker, 0, 0.39, 0, false, false);
		const hitArea = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 1.6, 12), new THREE.MeshBasicMaterial({ visible: false }));
		hitArea.position.y = 0.6;
		marker.add(hitArea);
		hotspots.push({ id, marker, halo, bead, stem, hitArea, phase: index * 0.7 });
	});

	const raycaster = new THREE.Raycaster();
	const pointer = new THREE.Vector2();
	function pickLocation(event) {
		const rect = canvas.getBoundingClientRect();
		pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
		pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
		raycaster.setFromCamera(pointer, camera);
		const hits = raycaster.intersectObjects(hotspots.map((spot) => spot.hitArea), false);
		if (hits.length) {
			const target = hotspots.find((spot) => spot.hitArea === hits[0].object);
			if (target) selectLocation(target.id);
		}
	}

	canvas.addEventListener('pointerdown', (event) => {
		isDragging = true;
		lastPointerX = event.clientX;
		lastPointerY = event.clientY;
		pointerDownX = event.clientX;
		pointerDownY = event.clientY;
		canvas.setPointerCapture(event.pointerId);
	});
	canvas.addEventListener('pointermove', (event) => {
		if (!isDragging) return;
		dragX += (event.clientX - lastPointerX) * 0.006;
		dragY += (event.clientY - lastPointerY) * 0.004;
		lastPointerX = event.clientX;
		lastPointerY = event.clientY;
	});
	canvas.addEventListener('pointerup', (event) => {
		if (!isDragging) return;
		const moved = Math.abs(event.clientX - pointerDownX) + Math.abs(event.clientY - pointerDownY);
		isDragging = false;
		if (moved < 5) pickLocation(event);
	});
	canvas.addEventListener('pointercancel', () => { isDragging = false; });
	canvas.addEventListener('wheel', (event) => {
		event.preventDefault();
		cameraSpherical.radius = THREE.MathUtils.clamp(cameraSpherical.radius + event.deltaY * 0.012, 28, 70);
	}, { passive: false });

	function resize() {
		const width = frame.clientWidth;
		const height = frame.clientHeight;
		if (!width || !height) return;
		renderer.setSize(width, height, false);
		camera.aspect = width / height;
		camera.fov = width < height ? 58 : 36;
		cameraSpherical.radius = width < height
			? Math.max(31, 33 / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect))
			: cameraDistance;
		camera.updateProjectionMatrix();
	}
	const resizeObserver = new ResizeObserver(resize);
	resizeObserver.observe(frame);
	resize();

	const clock = new THREE.Clock();
	function render() {
		requestAnimationFrame(render);
		const delta = Math.min(clock.getDelta(), 0.05);
		const elapsed = clock.elapsedTime;
		sunHalo.rotation.z += delta * 0.12;
		sunOrb.position.y = 9.5 + Math.sin(elapsed * 0.18) * 0.35;
		moonOrb.position.y = 9.5 + Math.sin(elapsed * 0.16 + 1.4) * 0.25;
		clouds.forEach((cloud, index) => {
			cloud.group.position.x = cloud.homeX + Math.sin(elapsed * 0.08 + index) * 0.65;
		});
		cameraSpherical.theta += (dragX - cameraSpherical.theta) * 0.06;
		cameraSpherical.phi = THREE.MathUtils.clamp(cameraSpherical.phi + (dragY + 0.84 - cameraSpherical.phi) * 0.06, 0.62, 1.2);
		camera.position.setFromSpherical(cameraSpherical).add(cameraTarget);
		camera.lookAt(cameraTarget);
		camera.updateMatrixWorld(true);
		skyDecor.position.copy(camera.position);
		skyDecor.quaternion.copy(camera.quaternion);
		landscape.position.copy(camera.position);
		landscape.quaternion.copy(camera.quaternion);

		vehicles.forEach((vehicle) => {
			vehicle.angle += vehicle.direction * vehicle.speed * delta;
			vehicle.group.position.set(
				Math.cos(vehicle.angle) * vehicle.radius,
				0.2,
				Math.sin(vehicle.angle) * vehicle.radius
			);
			vehicle.group.rotation.y = -vehicle.angle + (vehicle.direction < 0 ? Math.PI : 0);
			vehicle.wheels.forEach((wheel) => {
				wheel.rotation.x += vehicle.direction * delta * 4;
			});
		});

		const isWalking = avatar.position.distanceTo(avatarTarget) > 0.04;
		const isComingHome = activeLocation === 'home' && isWalking;
		if (isWalking && moveStart) {
			const progress = Math.min((performance.now() - moveStartedAt) / moveDuration, 1);
			const eased = progress * progress * (3 - 2 * progress);
			avatar.position.lerpVectors(moveStart, avatarTarget, eased);
			const dx = avatarTarget.x - moveStart.x;
			const dz = avatarTarget.z - moveStart.z;
			avatar.rotation.y = Math.atan2(dx, dz);
			if (progress >= 1) moveStart = null;
		}
		const walkingNow = avatar.position.distanceTo(avatarTarget) > 0.04;
		const isRunning = isComingHome && walkingNow;
		avatar.position.y = walkingNow ? 0.17 + Math.abs(Math.sin(elapsed * (isRunning ? 10 : 6))) * (isRunning ? 0.085 : 0.045) : 0.17;
		limbPivots.forEach((pivot, index) => {
			const stride = isRunning ? 10 : 6;
			const strideSize = isRunning ? 0.72 : 0.38;
			pivot.rotation.x = walkingNow ? Math.sin(elapsed * stride + (index < 2 ? 0 : Math.PI)) * strideSize : 0;
		});
		const homeDistance = avatar.position.distanceTo(avatarTarget);
		const greetingChase = isRunning && homeDistance < 5;
		const walkDirection = avatarTarget.clone().sub(moveStart || avatar.position).setY(0).normalize();
		const homeSide = new THREE.Vector3(-walkDirection.z, 0, walkDirection.x);
		dogs.forEach((dog, index) => {
			const side = index === 0 ? 1 : -1;
			const desiredPosition = greetingChase
				? avatarTarget.clone().addScaledVector(homeSide, side * 2.1)
				: dog.home;
			const distance = dog.group.position.distanceTo(desiredPosition);
			const speed = greetingChase ? 3.2 : 1.4;
			dog.group.position.lerp(desiredPosition, Math.min(1, speed * delta / Math.max(distance, 0.001)));
			dog.group.position.y = 0.2 + (greetingChase ? Math.abs(Math.sin(elapsed * 11 + index)) * 0.045 : 0);
			if (greetingChase) {
				const towardAvatar = avatar.position.clone().sub(dog.group.position);
				dog.group.rotation.y = Math.atan2(towardAvatar.x, towardAvatar.z);
			} else {
				dog.group.rotation.y = 0;
			}
			dog.tail.rotation.x = Math.sin(elapsed * (greetingChase ? 9 : 4) + index) * (greetingChase ? 0.45 : 0.28);
			dog.legs.forEach((leg, legIndex) => {
				leg.rotation.x = greetingChase ? Math.sin(elapsed * 11 + legIndex * Math.PI) * 0.45 : 0;
			});
		});
		hotspots.forEach((spot) => {
			const pulse = Math.sin(elapsed * 2.3 + spot.phase);
			spot.bead.position.y = 0.65 + pulse * 0.1;
			spot.halo.scale.setScalar(1 + pulse * 0.055);
			spot.marker.scale.setScalar(spot.id === activeLocation ? 1.12 : 1);
		});
		renderer.render(scene, camera);
	}
	render();
	selectLocation('home', false);
} catch (error) {
	console.error('Unable to initialize the portfolio map:', error);
	if (errorPanel) errorPanel.hidden = false;
}
