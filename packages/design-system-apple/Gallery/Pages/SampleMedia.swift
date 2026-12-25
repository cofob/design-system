import AVFoundation
import CofobDesign
import SwiftUI

/// The audio and the video of the examples. The gallery makes the files, because AVFoundation does not play the WebM files
/// of the stickers.
@MainActor enum SampleMedia {
  /// Two seconds of a tone.
  static let tone = file("tone.wav") { url in
    let rate = 8000
    var data = Data("RIFF".utf8)
    func append(_ value: UInt32) { withUnsafeBytes(of: value.littleEndian) { data.append(contentsOf: $0) } }
    func append(_ value: UInt16) { withUnsafeBytes(of: value.littleEndian) { data.append(contentsOf: $0) } }
    let count = rate * 2
    append(UInt32(36 + count * 2))
    data.append(contentsOf: "WAVEfmt ".utf8)
    append(UInt32(16))
    // One channel of numbers with 16 bits.
    append(UInt16(1))
    append(UInt16(1))
    append(UInt32(rate))
    append(UInt32(rate * 2))
    append(UInt16(2))
    append(UInt16(16))
    data.append(contentsOf: "data".utf8)
    append(UInt32(count * 2))
    for index in 0..<count {
      let time = Double(index) / Double(rate)
      let level = min(1, min(time, 2 - time) * 20) * 0.2
      append(UInt16(bitPattern: Int16(sin(time * 440 * 2 * .pi) * level * 32767)))
    }
    try? data.write(to: url)
  }

  /// Two seconds of a circle that moves, without sound.
  static let video = file("video.mp4") { url in
    let size = CGSize(width: 640, height: 360)
    guard let writer = try? AVAssetWriter(outputURL: url, fileType: .mp4) else { return }
    let input = AVAssetWriterInput(
      mediaType: .video,
      outputSettings: [
        AVVideoCodecKey: AVVideoCodecType.h264, AVVideoWidthKey: size.width, AVVideoHeightKey: size.height,
      ])
    let frames = AVAssetWriterInputPixelBufferAdaptor(
      assetWriterInput: input,
      sourcePixelBufferAttributes: [kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32BGRA])
    writer.add(input)
    writer.startWriting()
    writer.startSession(atSourceTime: .zero)
    for index in 0..<40 {
      while !input.isReadyForMoreMediaData { usleep(1000) }
      guard let pool = frames.pixelBufferPool else { return }
      var buffer: CVPixelBuffer?
      CVPixelBufferPoolCreatePixelBuffer(nil, pool, &buffer)
      guard let buffer else { return }
      draw(Double(index) / 40, in: buffer, size: size)
      frames.append(buffer, withPresentationTime: CMTime(value: CMTimeValue(index), timescale: 20))
    }
    input.markAsFinished()
    let isDone = DispatchSemaphore(value: 0)
    writer.finishWriting { isDone.signal() }
    isDone.wait()
  }

  private static func draw(_ part: Double, in buffer: CVPixelBuffer, size: CGSize) {
    CVPixelBufferLockBaseAddress(buffer, [])
    defer { CVPixelBufferUnlockBaseAddress(buffer, []) }
    guard
      let context = CGContext(
        data: CVPixelBufferGetBaseAddress(buffer), width: Int(size.width), height: Int(size.height),
        bitsPerComponent: 8, bytesPerRow: CVPixelBufferGetBytesPerRow(buffer),
        space: CGColorSpaceCreateDeviceRGB(),
        bitmapInfo: CGImageAlphaInfo.premultipliedFirst.rawValue | CGBitmapInfo.byteOrder32Little.rawValue)
    else { return }
    context.setFillColor(CGColor(red: 0.12, green: 0.16, blue: 0.23, alpha: 1))
    context.fill(CGRect(origin: .zero, size: size))
    context.setFillColor(CGColor(red: 0.49, green: 0.83, blue: 0.99, alpha: 1))
    let height = abs(sin(part * 2 * .pi)) * 160
    context.fillEllipse(in: CGRect(x: 60 + part * 420, y: 60 + height, width: 100, height: 100))
  }

  private static func file(_ name: String, write: (URL) -> Void) -> URL {
    let folder = FileManager.default.temporaryDirectory.appending(path: "cofob-gallery-\(getpid())")
    try? FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
    let url = folder.appending(path: name)
    write(url)
    return url
  }
}
