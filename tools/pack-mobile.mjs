// Group original WebPs in the build output. A failed group can still use the individual files.
import { readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { join } from 'node:path'

for (const [scene, width] of Object.entries({ leap: 960, speak: 854, counterweight: 1280, sapere: 1280 })) {
  const manifestPath = join('dist', scene, 'manifest.json')
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'))
  const dir = 'frames-' + width
  const packs = []
  const group = 12
  for (let start = 0; start < manifest.n; start += group) {
    const frames = []
    for (let i = start; i < Math.min(start + group, manifest.n); i++) {
      const name = 's_' + String(i + 1).padStart(3, '0') + '.webp'
      frames.push(readFileSync(join('dist', scene, dir, name)))
    }
    const data = Buffer.concat(frames)
    const file = createHash('sha256').update(data).digest('hex').slice(0, 16) + '.bin'
    writeFileSync(join('dist', scene, dir, file), data)
    packs.push({ file, start, sizes: frames.map(frame => frame.length) })
  }
  manifest.mobile = { dir: scene + '/' + dir, packs }
  writeFileSync(manifestPath, JSON.stringify(manifest))
}
