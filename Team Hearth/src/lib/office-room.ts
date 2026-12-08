import * as THREE from "three";

interface RoomElement {
  name: string;
  mesh: THREE.Mesh;
  position: THREE.Vector3;
  rotation: THREE.Euler;
  scale: THREE.Vector3;
}

export function createRoomElements(): RoomElement[] {
  const elements: RoomElement[] = [];

  // Floor
  const floorGeometry = new THREE.PlaneGeometry(20, 20);
  const floorMaterial = new THREE.MeshStandardMaterial({ color: 0x8b7355, roughness: 0.8, metalness: 0.1 });
  const floor = new THREE.Mesh(floorGeometry, floorMaterial);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = 0;
  floor.receiveShadow = true;
  floor.userData.asset = "floor";
  elements.push({ name: "floor", mesh: floor, position: new THREE.Vector3(0, 0, 0), rotation: new THREE.Euler(-Math.PI / 2, 0, 0), scale: new THREE.Vector3(1, 1, 1) });

  // Walls
  const wallGeometry = new THREE.BoxGeometry(20, 10, 0.2);
  const wallMaterial = new THREE.MeshStandardMaterial({ color: 0x1a1a2e, roughness: 0.9, metalness: 0.05 });

  const walls = [
    { position: new THREE.Vector3(0, 5, -10), rotation: new THREE.Euler(0, 0, 0) },
    { position: new THREE.Vector3(0, 5, 10), rotation: new THREE.Euler(0, Math.PI, 0) },
    { position: new THREE.Vector3(-10, 5, 0), rotation: new THREE.Euler(0, Math.PI / 2, 0) },
    { position: new THREE.Vector3(10, 5, 0), rotation: new THREE.Euler(0, -Math.PI / 2, 0) },
  ];

  walls.forEach((w, i) => {
    const wall = new THREE.Mesh(wallGeometry, wallMaterial);
    wall.position.copy(w.position);
    wall.rotation.copy(w.rotation);
    wall.receiveShadow = true;
    wall.castShadow = true;
    wall.userData.asset = `wall-${i}`;
    elements.push({ name: `wall-${i}`, mesh: wall, position: w.position, rotation: w.rotation, scale: new THREE.Vector3(1, 1, 1) });
  });

  // Neon sign
  const signGeometry = new THREE.BoxGeometry(6, 1, 0.1);
  const signMaterial = new THREE.MeshBasicMaterial({ color: 0x00ffff, transparent: true, opacity: 0.8 });
  const sign = new THREE.Mesh(signGeometry, signMaterial);
  sign.position.set(0, 8, -9.9);
  sign.userData.asset = "neon-sign";
  elements.push({ name: "neon-sign", mesh: sign, position: new THREE.Vector3(0, 8, -9.9), rotation: new THREE.Euler(0, 0, 0), scale: new THREE.Vector3(1, 1, 1) });

  // Whiteboard
  const wbGeometry = new THREE.BoxGeometry(4, 3, 0.05);
  const wbMaterial = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.1, metalness: 0 });
  const whiteboard = new THREE.Mesh(wbGeometry, wbMaterial);
  whiteboard.position.set(0, 4, 9.9);
  whiteboard.rotation.y = Math.PI;
  whiteboard.userData.asset = "whiteboard";
  elements.push({ name: "whiteboard", mesh: whiteboard, position: new THREE.Vector3(0, 4, 9.9), rotation: new THREE.Euler(0, Math.PI, 0), scale: new THREE.Vector3(1, 1, 1) });

  // Rug
  const rugGeometry = new THREE.CylinderGeometry(4, 4, 0.05, 32);
  const rugMaterial = new THREE.MeshStandardMaterial({ color: 0x4a4a6a, roughness: 0.9 });
  const rug = new THREE.Mesh(rugGeometry, rugMaterial);
  rug.position.set(0, 0.03, 0);
  rug.userData.asset = "rug";
  elements.push({ name: "rug", mesh: rug, position: new THREE.Vector3(0, 0.03, 0), rotation: new THREE.Euler(0, 0, 0), scale: new THREE.Vector3(1, 1, 1) });

  // Sofa
  const sofaGeometry = new THREE.BoxGeometry(3, 1.5, 1.5);
  const sofaMaterial = new THREE.MeshStandardMaterial({ color: 0x2d2d44, roughness: 0.8 });
  const sofa = new THREE.Mesh(sofaGeometry, sofaMaterial);
  sofa.position.set(-6, 0.75, 6);
  sofa.rotation.y = Math.PI / 2;
  sofa.castShadow = true;
  sofa.receiveShadow = true;
  sofa.userData.asset = "sofa";
  elements.push({ name: "sofa", mesh: sofa, position: new THREE.Vector3(-6, 0.75, 6), rotation: new THREE.Euler(0, Math.PI / 2, 0), scale: new THREE.Vector3(1, 1, 1) });

  // Coffee table
  const tableGeometry = new THREE.CylinderGeometry(1, 1, 0.3, 32);
  const tableMaterial = new THREE.MeshStandardMaterial({ color: 0x3d3d5c, roughness: 0.7 });
  const coffeeTable = new THREE.Mesh(tableGeometry, tableMaterial);
  coffeeTable.position.set(-6, 0.15, 3);
  coffeeTable.castShadow = true;
  coffeeTable.receiveShadow = true;
  coffeeTable.userData.asset = "coffee-table";
  elements.push({ name: "coffee-table", mesh: coffeeTable, position: new THREE.Vector3(-6, 0.15, 3), rotation: new THREE.Euler(0, 0, 0), scale: new THREE.Vector3(1, 1, 1) });

  // Bookshelf
  const shelfGeometry = new THREE.BoxGeometry(2, 6, 0.5);
  const shelfMaterial = new THREE.MeshStandardMaterial({ color: 0x3d2b1f, roughness: 0.8 });
  const bookshelf = new THREE.Mesh(shelfGeometry, shelfMaterial);
  bookshelf.position.set(9.75, 3, -6);
  bookshelf.rotation.y = -Math.PI / 2;
  bookshelf.castShadow = true;
  bookshelf.receiveShadow = true;
  bookshelf.userData.asset = "bookshelf";
  elements.push({ name: "bookshelf", mesh: bookshelf, position: new THREE.Vector3(9.75, 3, -6), rotation: new THREE.Euler(0, -Math.PI / 2, 0), scale: new THREE.Vector3(1, 1, 1) });

  // Plant
  const plantGeometry = new THREE.ConeGeometry(0.5, 2, 8);
  const plantMaterial = new THREE.MeshStandardMaterial({ color: 0x2d5a2d, roughness: 0.9 });
  const plant = new THREE.Mesh(plantGeometry, plantMaterial);
  plant.position.set(8, 1, -8);
  plant.castShadow = true;
  plant.userData.asset = "plant";
  elements.push({ name: "plant", mesh: plant, position: new THREE.Vector3(8, 1, -8), rotation: new THREE.Euler(0, 0, 0), scale: new THREE.Vector3(1, 1, 1) });

  // Workstations (3 desks with monitors)
  const deskPositions = [
    { x: -6, z: -6, color: 0x00ff88, name: "Aviral" },
    { x: 0, z: -6, color: 0x0088ff, name: "Arjun" },
    { x: 6, z: -6, color: 0xaa00ff, name: "Pradhuman" },
  ];

  deskPositions.forEach((desk, i) => {
    // Desk
    const deskGeometry = new THREE.BoxGeometry(3, 0.8, 1.5);
    const deskMaterial = new THREE.MeshStandardMaterial({ color: 0x3d2b1f, roughness: 0.8 });
    const desk = new THREE.Mesh(deskGeometry, deskMaterial);
    desk.position.set(desk.x, 0.4, desk.z);
    desk.castShadow = true;
    desk.receiveShadow = true;
    desk.userData.asset = `desk-${i}`;
    elements.push({ name: `desk-${i}`, mesh: desk, position: new THREE.Vector3(desk.x, 0.4, desk.z), rotation: new THREE.Euler(0, 0, 0), scale: new THREE.Vector3(1, 1, 1) });

    // Monitor
    const monitorGeometry = new THREE.BoxGeometry(1.5, 1, 0.1);
    const monitorMaterial = new THREE.MeshStandardMaterial({ color: 0x1a1a2e, roughness: 0.1, metalness: 0.8, emissive: desk.color, emissiveIntensity: 0.5 });
    const monitor = new THREE.Mesh(monitorGeometry, monitorMaterial);
    monitor.position.set(desk.x, 1.5, desk.z - 0.5);
    monitor.userData.asset = `monitor-${i}`;
    elements.push({ name: `monitor-${i}`, mesh: monitor, position: new THREE.Vector3(desk.x, 1.5, desk.z - 0.5), rotation: new THREE.Euler(0, 0, 0), scale: new THREE.Vector3(1, 1, 1) });

    // Monitor stand
    const standGeometry = new THREE.BoxGeometry(0.3, 0.5, 0.3);
    const standMaterial = new THREE.MeshStandardMaterial({ color: 0x333333 });
    const stand = new THREE.Mesh(standGeometry, standMaterial);
    stand.position.set(desk.x, 0.9, desk.z - 0.5);
    stand.userData.asset = `stand-${i}`;
    elements.push({ name: `stand-${i}`, mesh: stand, position: new THREE.Vector3(desk.x, 0.9, desk.z - 0.5), rotation: new THREE.Euler(0, 0, 0), scale: new THREE.Vector3(1, 1, 1) });

    // Chair
    const chairGeometry = new THREE.BoxGeometry(0.8, 1.2, 0.8);
    const chairMaterial = new THREE.MeshStandardMaterial({ color: 0x2d2d2d, roughness: 0.8 });
    const chair = new THREE.Mesh(chairGeometry, chairMaterial);
    chair.position.set(desk.x, 0.6, desk.z + 1.2);
    chair.castShadow = true;
    chair.userData.asset = `chair-${i}`;
    elements.push({ name: `chair-${i}`, mesh: chair, position: new THREE.Vector3(desk.x, 0.6, desk.z + 1.2), rotation: new THREE.Euler(0, 0, 0), scale: new THREE.Vector3(1, 1, 1) });
  });

  return elements;
}
