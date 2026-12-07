import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
    CSS2DObject,
    CSS2DRenderer,
} from 'three/addons/renderers/CSS2DRenderer.js';

export type SceneItem = {
    id: number;
    group: string;
    label: string;
    /** 0..1 — tinggi gedung relatif. */
    height: number;
    color: string;
};

type Props = {
    items: SceneItem[];
    dark: boolean;
    selectedId: number | null;
    onHover: (id: number | null, x: number, y: number) => void;
    onSelect: (id: number | null) => void;
};

const FOOTPRINT = 1.6;
const GAP = 0.7;
const DISTRICT_GAP = 3;
const PER_ROW = 3;
const MIN_HEIGHT = 0.5;
const MAX_HEIGHT = 7;

type Layout = { x: number; z: number; group: string };

/** Jurusan berjajar di sumbu X; kelas-kelasnya membentuk blok 3 kolom. */
function layout(items: SceneItem[]): {
    positions: Map<number, Layout>;
    districts: { group: string; x: number; z: number; w: number; d: number }[];
} {
    const groups = [...new Set(items.map((item) => item.group))];
    const positions = new Map<number, Layout>();
    const districts: {
        group: string;
        x: number;
        z: number;
        w: number;
        d: number;
    }[] = [];
    const step = FOOTPRINT + GAP;
    let cursor = 0;

    for (const group of groups) {
        const members = items.filter((item) => item.group === group);
        const cols = Math.min(PER_ROW, members.length);
        const rows = Math.ceil(members.length / PER_ROW);
        members.forEach((item, index) => {
            positions.set(item.id, {
                x: cursor + (index % PER_ROW) * step,
                z: Math.floor(index / PER_ROW) * step,
                group,
            });
        });
        const w = cols * step - GAP;
        const d = rows * step - GAP;
        districts.push({
            group,
            x: cursor + w / 2 - FOOTPRINT / 2,
            z: d / 2 - FOOTPRINT / 2,
            w,
            d,
        });
        cursor += w + DISTRICT_GAP;
    }

    // Pusatkan kota di titik asal.
    const width = Math.max(cursor - DISTRICT_GAP, 0);
    const depth = Math.max(0, ...districts.map((district) => district.d));
    for (const position of positions.values()) {
        position.x -= width / 2 - FOOTPRINT / 2;
        position.z -= depth / 2 - FOOTPRINT / 2;
    }
    for (const district of districts) {
        district.x -= width / 2 - FOOTPRINT / 2;
        district.z -= depth / 2 - FOOTPRINT / 2;
    }

    return { positions, districts };
}

export default function CampusScene({
    items,
    dark,
    selectedId,
    onHover,
    onSelect,
}: Props) {
    const containerRef = useRef<HTMLDivElement>(null);
    const [failed, setFailed] = useState(false);
    const hoverRef = useRef(onHover);
    const selectRef = useRef(onSelect);
    const meshesRef = useRef<THREE.Mesh[]>([]);
    const renderRef = useRef<() => void>(() => {});
    const viewRef = useRef<{
        position: THREE.Vector3;
        target: THREE.Vector3;
    } | null>(null);
    const selectedRef = useRef(selectedId);
    hoverRef.current = onHover;
    selectRef.current = onSelect;
    selectedRef.current = selectedId;

    useEffect(() => {
        const container = containerRef.current;
        if (!container) {
            return;
        }

        let renderer: THREE.WebGLRenderer;
        try {
            renderer = new THREE.WebGLRenderer({ antialias: true });
        } catch {
            setFailed(true);

            return;
        }

        const background = dark ? '#0b0b0c' : '#f4f4f5';
        const ground = dark ? '#18181b' : '#e4e4e7';
        const district = dark ? '#27272a' : '#d4d4d8';

        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        container.appendChild(renderer.domElement);
        renderer.domElement.style.display = 'block';

        const labels = new CSS2DRenderer();
        labels.domElement.style.position = 'absolute';
        labels.domElement.style.inset = '0';
        labels.domElement.style.pointerEvents = 'none';
        container.appendChild(labels.domElement);

        const scene = new THREE.Scene();
        scene.background = new THREE.Color(background);
        scene.fog = new THREE.Fog(background, 80, 220);

        const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 400);
        const controls = new OrbitControls(camera, renderer.domElement);
        controls.maxPolarAngle = Math.PI / 2.15;
        controls.minDistance = 6;
        controls.maxDistance = 120;
        controls.enablePan = true;

        scene.add(
            new THREE.HemisphereLight('#ffffff', ground, dark ? 1.1 : 1.6),
        );
        const sun = new THREE.DirectionalLight('#ffffff', dark ? 1.4 : 2);
        sun.position.set(15, 25, 12);
        sun.castShadow = true;
        sun.shadow.mapSize.set(1024, 1024);
        sun.shadow.camera.left = -40;
        sun.shadow.camera.right = 40;
        sun.shadow.camera.top = 40;
        sun.shadow.camera.bottom = -40;
        scene.add(sun);

        const disposables: { dispose: () => void }[] = [];
        const meshes: THREE.Mesh[] = [];
        const { positions, districts } = layout(items);

        const groundMesh = new THREE.Mesh(
            new THREE.PlaneGeometry(200, 200),
            new THREE.MeshStandardMaterial({ color: ground }),
        );
        groundMesh.rotation.x = -Math.PI / 2;
        groundMesh.receiveShadow = true;
        scene.add(groundMesh);
        disposables.push(
            groundMesh.geometry,
            groundMesh.material as THREE.Material,
        );

        const districtMaterial = new THREE.MeshStandardMaterial({
            color: district,
        });
        disposables.push(districtMaterial);
        for (const block of districts) {
            const geometry = new THREE.BoxGeometry(
                block.w + 1,
                0.08,
                block.d + 1,
            );
            disposables.push(geometry);
            const plate = new THREE.Mesh(geometry, districtMaterial);
            plate.position.set(block.x, 0.04, block.z);
            plate.receiveShadow = true;
            scene.add(plate);

            const tag = document.createElement('div');
            tag.textContent = block.group;
            tag.className =
                'rounded bg-background/85 px-1.5 py-0.5 text-[11px] font-semibold text-foreground shadow-sm';
            const label = new CSS2DObject(tag);
            label.position.set(block.x, 0.1, block.z + block.d / 2 + 1.2);
            scene.add(label);
        }

        for (const item of items) {
            const position = positions.get(item.id);
            if (!position) {
                continue;
            }
            const height = MIN_HEIGHT + item.height * (MAX_HEIGHT - MIN_HEIGHT);
            const geometry = new THREE.BoxGeometry(
                FOOTPRINT,
                height,
                FOOTPRINT,
            );
            const material = new THREE.MeshStandardMaterial({
                color: item.color,
                roughness: 0.6,
                emissive: '#ffffff',
                emissiveIntensity: item.id === selectedRef.current ? 0.25 : 0,
            });
            disposables.push(geometry, material);
            const mesh = new THREE.Mesh(geometry, material);
            mesh.position.set(position.x, height / 2 + 0.08, position.z);
            mesh.castShadow = true;
            mesh.userData.id = item.id;
            scene.add(mesh);
            meshes.push(mesh);
        }

        const render = () => {
            renderer.render(scene, camera);
            labels.render(scene, camera);
        };

        const halfWidth = Math.max(
            6,
            ...districts.map((block) => Math.abs(block.x) + block.w / 2 + 1),
        );
        // Bingkai seluruh kota sesuai lebar layar, sampai pengguna memutar/zoom sendiri.
        let userMoved = viewRef.current !== null;
        const fit = () => {
            const halfFov = THREE.MathUtils.degToRad(camera.fov / 2);
            const horizontal = Math.atan(Math.tan(halfFov) * camera.aspect);
            const distance = Math.min(
                controls.maxDistance,
                (halfWidth / Math.tan(horizontal)) * 1.15 + 4,
            );
            const direction = new THREE.Vector3(0.35, 0.75, 1).normalize();
            camera.position.copy(direction.multiplyScalar(distance));
            controls.target.set(0, 1.5, 0);
            controls.update();
        };
        controls.addEventListener('start', () => {
            userMoved = true;
        });
        // Pertahankan sudut pandang saat metrik diganti.
        if (viewRef.current) {
            camera.position.copy(viewRef.current.position);
            controls.target.copy(viewRef.current.target);
            controls.update();
        }
        controls.addEventListener('change', render);
        meshesRef.current = meshes;
        renderRef.current = render;

        const resize = () => {
            const { clientWidth, clientHeight } = container;
            renderer.setSize(clientWidth, clientHeight);
            labels.setSize(clientWidth, clientHeight);
            camera.aspect = clientWidth / Math.max(clientHeight, 1);
            camera.updateProjectionMatrix();
            if (!userMoved) {
                fit();
            }
            render();
        };
        const observer = new ResizeObserver(resize);
        observer.observe(container);
        resize();

        const raycaster = new THREE.Raycaster();
        const pointer = new THREE.Vector2();
        const pick = (event: PointerEvent): number | null => {
            const rect = renderer.domElement.getBoundingClientRect();
            pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
            pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
            raycaster.setFromCamera(pointer, camera);
            const hit = raycaster.intersectObjects(meshes, false)[0];

            return hit ? (hit.object.userData.id as number) : null;
        };

        let downAt = { x: 0, y: 0 };
        const onMove = (event: PointerEvent) => {
            const id = pick(event);
            const rect = container.getBoundingClientRect();
            renderer.domElement.style.cursor = id === null ? 'grab' : 'pointer';
            hoverRef.current(
                id,
                event.clientX - rect.left,
                event.clientY - rect.top,
            );
        };
        const onDown = (event: PointerEvent) => {
            downAt = { x: event.clientX, y: event.clientY };
        };
        const onUp = (event: PointerEvent) => {
            // Abaikan klik bila pengguna sedang memutar kamera.
            if (
                Math.hypot(event.clientX - downAt.x, event.clientY - downAt.y) >
                5
            ) {
                return;
            }
            selectRef.current(pick(event));
        };
        const onLeave = () => hoverRef.current(null, 0, 0);

        renderer.domElement.addEventListener('pointermove', onMove);
        renderer.domElement.addEventListener('pointerdown', onDown);
        renderer.domElement.addEventListener('pointerup', onUp);
        renderer.domElement.addEventListener('pointerleave', onLeave);

        return () => {
            viewRef.current = {
                position: camera.position.clone(),
                target: controls.target.clone(),
            };
            meshesRef.current = [];
            renderRef.current = () => {};
            observer.disconnect();
            controls.removeEventListener('change', render);
            controls.dispose();
            renderer.domElement.removeEventListener('pointermove', onMove);
            renderer.domElement.removeEventListener('pointerdown', onDown);
            renderer.domElement.removeEventListener('pointerup', onUp);
            renderer.domElement.removeEventListener('pointerleave', onLeave);
            disposables.forEach((item) => item.dispose());
            renderer.dispose();
            container.replaceChildren();
        };
    }, [items, dark]);

    useEffect(() => {
        for (const mesh of meshesRef.current) {
            const material = mesh.material as THREE.MeshStandardMaterial;
            material.emissiveIntensity =
                mesh.userData.id === selectedId ? 0.25 : 0;
        }
        renderRef.current();
    }, [selectedId]);

    if (failed) {
        return (
            <div className="flex h-full items-center justify-center p-6 text-center text-sm text-muted-foreground">
                Peramban ini tidak mendukung WebGL, jadi tampilan 3D tidak bisa
                ditampilkan. Gunakan tabel di bawah.
            </div>
        );
    }

    return (
        <div
            ref={containerRef}
            className="relative h-full w-full touch-none"
            role="img"
            aria-label="Peta 3D kelas per jurusan. Tinggi gedung menunjukkan jumlah siswa; rincian lengkap ada di tabel di bawah."
        />
    );
}
