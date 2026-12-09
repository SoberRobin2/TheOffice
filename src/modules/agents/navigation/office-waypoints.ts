export type Vec3Tuple = readonly [number, number, number];

export type WaypointNodeId =
  | 'boss_desk'
  | 'mission_wall'
  | 'coffee_lounge'
  | 'corridor_north'
  | 'corridor_center'
  | 'corridor_west'
  | 'corridor_east'
  | 'aisle_left'
  | 'aisle_right'
  | 'desk_0'
  | 'desk_1'
  | 'desk_2'
  | 'desk_3'
  | 'desk_4'
  | 'desk_5';

export interface WaypointNode {
  readonly id: WaypointNodeId;
  readonly position: Vec3Tuple;
  readonly neighbors: readonly WaypointNodeId[];
}

export interface DeskBayLayout {
  readonly slotIndex: number;
  readonly waypointId: WaypointNodeId;
  readonly deskPosition: Vec3Tuple;
  readonly seatPosition: Vec3Tuple;
  readonly facingRotationY: number;
}

/**
 * Unica fuente de verdad espacial para la oficina boutique 3D (14x10 unidades).
 * Tanto el pathfinder como la escena 3D consumen estas coordenadas para evitar
 * cualquier desalineacion o colision con muebles.
 */
export const DESK_BAY_LAYOUTS: readonly DeskBayLayout[] = [
  {
    slotIndex: 0,
    waypointId: 'desk_0',
    deskPosition: [-3.8, 0, 1.1],
    seatPosition: [-3.8, 0, 1.95],
    facingRotationY: Math.PI,
  },
  {
    slotIndex: 1,
    waypointId: 'desk_1',
    deskPosition: [-1.4, 0, 1.1],
    seatPosition: [-1.4, 0, 1.95],
    facingRotationY: Math.PI,
  },
  {
    slotIndex: 2,
    waypointId: 'desk_2',
    deskPosition: [-3.8, 0, 3.3],
    seatPosition: [-3.8, 0, 4.15],
    facingRotationY: Math.PI,
  },
  {
    slotIndex: 3,
    waypointId: 'desk_3',
    deskPosition: [1.4, 0, 1.1],
    seatPosition: [1.4, 0, 1.95],
    facingRotationY: Math.PI,
  },
  {
    slotIndex: 4,
    waypointId: 'desk_4',
    deskPosition: [3.8, 0, 1.1],
    seatPosition: [3.8, 0, 1.95],
    facingRotationY: Math.PI,
  },
  {
    slotIndex: 5,
    waypointId: 'desk_5',
    deskPosition: [3.8, 0, 3.3],
    seatPosition: [3.8, 0, 4.15],
    facingRotationY: Math.PI,
  },
] as const;

export const OFFICE_WAYPOINT_GRAPH: Readonly<Record<WaypointNodeId, WaypointNode>> = {
  boss_desk: {
    id: 'boss_desk',
    position: [0, 0, -2.5],
    neighbors: ['corridor_north'],
  },
  mission_wall: {
    id: 'mission_wall',
    position: [-5.1, 0, -0.8],
    neighbors: ['corridor_west'],
  },
  coffee_lounge: {
    id: 'coffee_lounge',
    position: [4.9, 0, -1.0],
    neighbors: ['corridor_east'],
  },
  corridor_north: {
    id: 'corridor_north',
    position: [0, 0, -1.2],
    neighbors: ['boss_desk', 'corridor_center', 'corridor_west', 'corridor_east'],
  },
  corridor_center: {
    id: 'corridor_center',
    position: [0, 0, 0.2],
    neighbors: ['corridor_north', 'corridor_west', 'corridor_east', 'aisle_left', 'aisle_right'],
  },
  corridor_west: {
    id: 'corridor_west',
    position: [-3.2, 0, -0.5],
    neighbors: ['mission_wall', 'corridor_north', 'corridor_center', 'aisle_left'],
  },
  corridor_east: {
    id: 'corridor_east',
    position: [3.2, 0, -0.5],
    neighbors: ['coffee_lounge', 'corridor_north', 'corridor_center', 'aisle_right'],
  },
  aisle_left: {
    id: 'aisle_left',
    position: [-2.6, 0, 2.55],
    neighbors: ['corridor_center', 'corridor_west', 'desk_0', 'desk_1', 'desk_2'],
  },
  aisle_right: {
    id: 'aisle_right',
    position: [2.6, 0, 2.55],
    neighbors: ['corridor_center', 'corridor_east', 'desk_3', 'desk_4', 'desk_5'],
  },
  desk_0: {
    id: 'desk_0',
    position: DESK_BAY_LAYOUTS[0]!.seatPosition,
    neighbors: ['aisle_left'],
  },
  desk_1: {
    id: 'desk_1',
    position: DESK_BAY_LAYOUTS[1]!.seatPosition,
    neighbors: ['aisle_left'],
  },
  desk_2: {
    id: 'desk_2',
    position: DESK_BAY_LAYOUTS[2]!.seatPosition,
    neighbors: ['aisle_left'],
  },
  desk_3: {
    id: 'desk_3',
    position: DESK_BAY_LAYOUTS[3]!.seatPosition,
    neighbors: ['aisle_right'],
  },
  desk_4: {
    id: 'desk_4',
    position: DESK_BAY_LAYOUTS[4]!.seatPosition,
    neighbors: ['aisle_right'],
  },
  desk_5: {
    id: 'desk_5',
    position: DESK_BAY_LAYOUTS[5]!.seatPosition,
    neighbors: ['aisle_right'],
  },
};

export function getCoffeeLoungePositionForSlot(slotIndex: number): Vec3Tuple {
  // Distribuye ligeramente a los agentes en la zona de cafe para que no se encimen
  const offsets: readonly Vec3Tuple[] = [
    [4.6, 0, -1.4],
    [5.3, 0, -0.9],
    [4.4, 0, -0.4],
    [5.2, 0, -1.9],
    [4.1, 0, -1.9],
    [5.4, 0, -0.2],
  ];
  return offsets[slotIndex % offsets.length] ?? [4.9, 0, -1.0];
}

export function getMissionWallPositionForSlot(slotIndex: number): Vec3Tuple {
  const offsets: readonly Vec3Tuple[] = [
    [-5.0, 0, -1.3],
    [-5.0, 0, -0.4],
    [-5.0, 0, 0.3],
    [-4.3, 0, -1.1],
    [-4.3, 0, -0.2],
    [-4.3, 0, 0.5],
  ];
  return offsets[slotIndex % offsets.length] ?? [-5.1, 0, -0.8];
}
