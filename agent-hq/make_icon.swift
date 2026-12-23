import AppKit
let size = 1024
let img = NSImage(size: NSSize(width: size, height: size))
img.lockFocus()
NSColor(calibratedRed: 0.98, green: 0.94, blue: 0.85, alpha: 1).setFill()
NSRect(x: 0, y: 0, width: size, height: size).fill()
// robe
NSColor(calibratedRed: 0.72, green: 0.12, blue: 0.12, alpha: 1).setFill()
let robe = NSBezierPath()
robe.move(to: NSPoint(x: 512, y: 620)); robe.line(to: NSPoint(x: 820, y: 80)); robe.line(to: NSPoint(x: 204, y: 80)); robe.close(); robe.fill()
NSColor(calibratedRed: 0.95, green: 0.76, blue: 0.25, alpha: 1).setFill()
NSBezierPath(ovalIn: NSRect(x: 442, y: 250, width: 140, height: 190)).fill()
// crow head
NSColor(calibratedRed: 0.10, green: 0.10, blue: 0.14, alpha: 1).setFill()
NSBezierPath(ovalIn: NSRect(x: 352, y: 590, width: 320, height: 300)).fill()
// beak
NSColor(calibratedRed: 0.95, green: 0.70, blue: 0.18, alpha: 1).setFill()
let beak = NSBezierPath()
beak.move(to: NSPoint(x: 640, y: 740)); beak.line(to: NSPoint(x: 850, y: 690)); beak.line(to: NSPoint(x: 640, y: 650)); beak.close(); beak.fill()
// eye + hat
NSColor.white.setFill(); NSBezierPath(ovalIn: NSRect(x: 560, y: 760, width: 52, height: 52)).fill()
NSColor.black.setFill(); NSBezierPath(ovalIn: NSRect(x: 580, y: 775, width: 24, height: 24)).fill()
NSColor(calibratedRed: 0.72, green: 0.12, blue: 0.12, alpha: 1).setFill()
NSRect(x: 372, y: 862, width: 280, height: 62).fill()
img.unlockFocus()
let rep = NSBitmapImageRep(data: img.tiffRepresentation!)!
let png = rep.representation(using: .png, properties: [:])!
try! png.write(to: URL(fileURLWithPath: "agent-hq/icon-1024.png"))
