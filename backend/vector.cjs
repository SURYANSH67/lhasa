const {vectorize} = require('./vector-build/vectorize')
const [width,height] = process.argv.slice(2).map(Number)
const pixels = new Uint8Array(require('fs').readFileSync(0))
const size = width * height
const gray = pixels.length === 2 * size ? pixels.subarray(size) : undefined
process.stdout.write(JSON.stringify(vectorize(pixels.subarray(0,size),width,height,{},[width,height],gray)))
