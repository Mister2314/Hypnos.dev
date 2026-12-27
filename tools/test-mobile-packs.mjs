import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

let total = 0
let bytes = 0
let requests = 0
for (const scene of ['leap', 'speak', 'counterweight', 'sapere']) {
  const { n, mobile } = JSON.parse(readFileSync(join('dist', scene, 'manifest.json'), 'utf8'))
  let index = 0
  for (const { start, sizes, file } of mobile.packs) {
    const data = readFileSync(join('dist', mobile.dir, file))
    assert.equal(start, index)
    let offset = 0
    for (const size of sizes) {
      const name = 's_' + String(++index).padStart(3, '0') + '.webp'
      const original = readFileSync(join('public', mobile.dir, name))
      assert.ok(original.equals(data.subarray(offset, offset + size)), scene + '/' + name)
      offset += size
    }
    assert.equal(offset, data.length)
    bytes += data.length
    requests++
  }
  assert.equal(index, n)
  total += n
}
console.log({ total, bytes, requests })
