// Renders the résumé PDF to the image shown in the site's viewer (macOS).
// Run `npm run resume` after replacing public/Alan_Anbu_Kulandainathan_Resume.pdf.
import AppKit
import PDFKit
let doc = PDFDocument(url: URL(fileURLWithPath: "public/Alan_Anbu_Kulandainathan_Resume.pdf"))!
if doc.pageCount != 1 { print("Warning: \(doc.pageCount) pages, but the viewer shows only the first.") }
let page = doc.page(at: 0)!, box = page.bounds(for: .mediaBox), w = 1800, s = CGFloat(w) / box.width
let rep = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: w, pixelsHigh: Int((box.height * s).rounded()), bitsPerSample: 8, samplesPerPixel: 1, hasAlpha: false, isPlanar: false, colorSpaceName: .deviceWhite, bytesPerRow: 0, bitsPerPixel: 0)!
let c = NSGraphicsContext(bitmapImageRep: rep)!.cgContext
c.setFillColor(.white); c.fill(CGRect(x: 0, y: 0, width: w, height: rep.pixelsHigh)); c.scaleBy(x: s, y: s); page.draw(with: .mediaBox, to: c)
try! rep.representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: "public/assets/resume.png"))
print("public/assets/resume.png", w, rep.pixelsHigh)
