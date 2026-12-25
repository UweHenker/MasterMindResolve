import AppKit

// Zeichnet das App-Icon in allen Größen: swift make-icon.swift <ziel.iconset>
// Fünf Farbfelder wie im Vorschlag der App, nach macOS-Raster mit Rand.

let target = URL(fileURLWithPath: CommandLine.arguments[1])
try FileManager.default.createDirectory(at: target, withIntermediateDirectories: true)

func color(_ hex: Int) -> NSColor {
  NSColor(
    srgbRed: CGFloat(hex >> 16 & 0xFF) / 255,
    green: CGFloat(hex >> 8 & 0xFF) / 255,
    blue: CGFloat(hex & 0xFF) / 255,
    alpha: 1
  )
}

func draw(pixels: Int) -> Data {
  let bitmap = NSBitmapImageRep(
    bitmapDataPlanes: nil, pixelsWide: pixels, pixelsHigh: pixels,
    bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true, isPlanar: false,
    colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0
  )!
  NSGraphicsContext.saveGraphicsState()
  NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: bitmap)
  let scale = NSAffineTransform()
  scale.scale(by: CGFloat(pixels) / 1024)
  scale.concat()

  color(0x1B2430).setFill()
  NSBezierPath(roundedRect: NSRect(x: 100, y: 100, width: 824, height: 824), xRadius: 185, yRadius: 185).fill()
  // Unterschiedliche Höhen: Die Suche grenzt den Code von links nach rechts ein.
  let bars: [(Int, CGFloat)] = [
    (0xC4122F, 520), (0xF28C28, 430), (0xF7D000, 340), (0x5FD0C5, 250), (0xF8BCD4, 160),
  ]
  for (index, bar) in bars.enumerated() {
    color(bar.0).setFill()
    let rect = NSRect(x: 202 + CGFloat(index) * 128, y: 512 - bar.1 / 2, width: 108, height: bar.1)
    NSBezierPath(roundedRect: rect, xRadius: 30, yRadius: 30).fill()
  }
  NSGraphicsContext.restoreGraphicsState()
  return bitmap.representation(using: .png, properties: [:])!
}

for size in [16, 32, 128, 256, 512] {
  try draw(pixels: size).write(to: target.appendingPathComponent("icon_\(size)x\(size).png"))
  try draw(pixels: size * 2).write(to: target.appendingPathComponent("icon_\(size)x\(size)@2x.png"))
}
