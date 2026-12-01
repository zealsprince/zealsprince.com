import { BufferAttribute, BufferGeometry, Color, Euler, InstancedBufferAttribute, InstancedBufferGeometry, Matrix4, Quaternion, Vector3 } from 'three'

// What the build worker posts is copied on the way over, and a copy of a
// three.js object arrives as a bare record with none of its methods. So the
// worker packs every geometry, matrix and vector into a tagged record first,
// and this side builds the real thing back from it. Geometry buffers are
// handed over, not copied.

const TAG = '$three'

type Packed = Record<string, unknown> & { [TAG]: string }

function packGeometry(geometry: BufferGeometry, transfer: Set<ArrayBuffer>): Packed {
  const attribute = (attr: BufferAttribute | InstancedBufferAttribute) => {
    transfer.add(attr.array.buffer as ArrayBuffer)

    return {
      array: attr.array,
      itemSize: attr.itemSize,
      normalized: attr.normalized,
      perInstance: (attr as InstancedBufferAttribute).isInstancedBufferAttribute ? (attr as InstancedBufferAttribute).meshPerAttribute : 0,
    }
  }

  const instanced = (geometry as InstancedBufferGeometry).isInstancedBufferGeometry === true

  return {
    [TAG]: 'geometry',
    attributes: Object.fromEntries(Object.entries(geometry.attributes).map(([name, attr]) => [name, attribute(attr as BufferAttribute)])),
    index: geometry.index ? attribute(geometry.index) : null,
    groups: geometry.groups,
    instanceCount: instanced ? (geometry as InstancedBufferGeometry).instanceCount : null,
  }
}

/** Turn a build result into something that survives being posted. Fills `transfer` with the buffers to hand over. */
export function pack(value: unknown, transfer: Set<ArrayBuffer>): unknown {
  if (value === null || typeof value !== 'object')
    return typeof value === 'function' ? undefined : value

  if (ArrayBuffer.isView(value))
    return value

  if (Array.isArray(value))
    return value.map(item => pack(item, transfer))

  if (value instanceof Map)
    return { [TAG]: 'map', entries: [...value].map(([key, item]) => [key, pack(item, transfer)]) }

  if (value instanceof BufferGeometry)
    return packGeometry(value, transfer)

  if (value instanceof Matrix4)
    return { [TAG]: 'matrix', elements: value.elements }

  if (value instanceof Vector3)
    return { [TAG]: 'vector', xyz: value.toArray() }

  if (value instanceof Quaternion)
    return { [TAG]: 'quaternion', xyzw: value.toArray() }

  if (value instanceof Euler)
    return { [TAG]: 'euler', xyz: [value.x, value.y, value.z], order: value.order }

  if (value instanceof Color)
    return { [TAG]: 'colour', rgb: value.toArray() }

  const proto = Object.getPrototypeOf(value)

  // Anything else with a class behind it would arrive broken, so it stops
  // here, where the fix is to pack it above or leave it out of the result
  if (proto !== Object.prototype && proto !== null)
    throw new Error(`The build result holds a ${value.constructor?.name ?? 'thing'} that can't be posted`)

  return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, pack(item, transfer)]))
}

function unpackGeometry(packed: any): BufferGeometry {
  const attribute = (attr: any) => attr.perInstance
    ? new InstancedBufferAttribute(attr.array, attr.itemSize, attr.normalized, attr.perInstance)
    : new BufferAttribute(attr.array, attr.itemSize, attr.normalized)

  const geometry = packed.instanceCount === null ? new BufferGeometry() : new InstancedBufferGeometry()

  for (const [name, attr] of Object.entries(packed.attributes))
    geometry.setAttribute(name, attribute(attr))

  if (packed.index)
    geometry.setIndex(attribute(packed.index))

  for (const group of packed.groups)
    geometry.addGroup(group.start, group.count, group.materialIndex)

  if (packed.instanceCount !== null)
    (geometry as InstancedBufferGeometry).instanceCount = packed.instanceCount

  return geometry
}

/** The other half of `pack`, on the page's side */
export function unpack(value: any): any {
  if (value === null || typeof value !== 'object' || ArrayBuffer.isView(value))
    return value

  if (Array.isArray(value))
    return value.map(unpack)

  switch (value[TAG]) {
    case 'map':
      return new Map(value.entries.map(([key, item]: [unknown, unknown]) => [key, unpack(item)]))

    case 'geometry':
      return unpackGeometry(value)

    case 'matrix':
      return new Matrix4().fromArray(value.elements)

    case 'vector':
      return new Vector3().fromArray(value.xyz)

    case 'quaternion':
      return new Quaternion().fromArray(value.xyzw)

    case 'euler':
      return new Euler(value.xyz[0], value.xyz[1], value.xyz[2], value.order)

    case 'colour':
      return new Color().fromArray(value.rgb)
  }

  return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, unpack(item)]))
}
