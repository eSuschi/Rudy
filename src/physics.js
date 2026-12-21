// Świat fizyki (Rapier) i pomocnicze stałe.
import RAPIER from '@dimforge/rapier3d-compat';
export { RAPIER };

// Grupy kolizji: (przynależność << 16) | z_czym_koliduje
export const G_WORLD = 0x0001;
export const G_PROP = 0x0002;
export const G_CAT = 0x0004;
export const cg = (member, filter) => (((member & 0xffff) << 16) | (filter & 0xffff)) >>> 0;

export const SIM_DT = 1 / 60;

export async function createPhysics() {
  await RAPIER.init();
  const world = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
  world.timestep = SIM_DT;
  return world;
}

// Flagi zapytań (wartości z definicji Rapier 0.21)
export const QF = {
  NO_FIXED: 1,
  NO_KINEMATIC: 2,
  NO_DYNAMIC: 4,
  NO_SENSORS: 8,
  ONLY_DYNAMIC: 3,
};

const _ray = { origin: { x: 0, y: 0, z: 0 }, dir: { x: 0, y: -1, z: 0 } };

/** Wysokość podłoża pod punktem (tylko stały świat). Zwraca y albo null. */
export function groundY(world, x, y, z, maxDist, exclude) {
  const ray = new RAPIER.Ray({ x, y, z }, { x: 0, y: -1, z: 0 });
  const hit = world.castRay(ray, maxDist, true, QF.NO_DYNAMIC | QF.NO_SENSORS, undefined, exclude);
  return hit ? y - hit.timeOfImpact : null;
}
