import '@testing-library/jest-dom/vitest'

// jsdom doesn't implement DOMMatrix, but pdf.js's canvas module constructs
// one at module-evaluation time (a top-level `const SCALE_MATRIX = new
// DOMMatrix()`), so simply importing pdfjs-dist throws in tests without
// this stub — even though nothing here actually renders to a canvas.
if (typeof globalThis.DOMMatrix === 'undefined') {
  class DOMMatrixStub {
    a = 1
    b = 0
    c = 0
    d = 1
    e = 0
    f = 0
    constructor() {}
    multiplySelf() {
      return this
    }
    preMultiplySelf() {
      return this
    }
    invertSelf() {
      return this
    }
    translate() {
      return this
    }
    scale() {
      return this
    }
    addPath() {
      return this
    }
  }
  // @ts-expect-error -- minimal test-only stub, not a spec-complete DOMMatrix
  globalThis.DOMMatrix = DOMMatrixStub
}
