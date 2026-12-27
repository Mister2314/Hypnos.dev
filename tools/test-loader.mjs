import assert from 'node:assert/strict'
import { registerSequence, setSequenceFraction, setLoaderFontsReady, markAssetReady,
  onLoaderProgress, isLoaderDone, markLoaderDone, displayProgress } from '../src/lib/loader.ts'

let progress = 0
onLoaderProgress(value => { progress = value })
const frames = registerSequence()
setLoaderFontsReady()
markAssetReady('summer-orchard')
setSequenceFraction(frames, 1)
assert.ok(progress < 1, 'music still loading')
markAssetReady('music')
assert.ok(progress < 1, 'hands still loading')
markAssetReady('summer-hands')
assert.equal(progress, 1)
assert.equal(isLoaderDone(), false, 'curtain still visible')
markLoaderDone()
assert.equal(isLoaderDone(), true)
assert.ok(displayProgress(.5, 2000) > .5)
assert.ok(displayProgress(.5, 19000) <= .56)
assert.ok(displayProgress(.99, 19000) < .995)
assert.equal(displayProgress(1, 0), 1)
console.log('PASS loader')
