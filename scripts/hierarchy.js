/* eslint-disable @typescript-eslint/explicit-module-boundary-types -- they are typed by comments */

/**
 * What the backend at `API_PROXY` knows about the rooms.
 */

/** @typedef {{ $?: string, $id?: string } & Record<string, unknown>} Node */

/** @returns {node is Node} */
export const isNode = (/** @type {unknown} */ node) =>
  typeof node === 'object' && node !== null && !Array.isArray(node);

/** All there is in a node, at any depth. */
export const getNodes = (/** @type {unknown} */ node) => {
  if (!isNode(node)) return [];

  /** @type {Node[]} */
  const nodes = [
    node,
    ...Object.values(node).flatMap((child) => getNodes(child)),
  ];

  return nodes;
};

/** All rooms, by their names. */
export const fetchRooms = async () => {
  const url = new URL('/api/hierarchy', process.env.API_PROXY);
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url.href}: ${response.status}`);

  const rooms = getNodes(await response.json()).filter(
    ({ devices }) => devices,
  );

  return Object.fromEntries(rooms.map((room) => [String(room.$), room]));
};
