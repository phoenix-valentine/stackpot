// enc <frames dir> <count> <w> <h> <fps> <audio.wav> <out.mp4> <bitrate>
import AVFoundation
import CoreGraphics
import ImageIO
let a = CommandLine.arguments, n = Int(a[2])!, w = Int(a[3])!, h = Int(a[4])!, fps = Int32(a[5])!, out = URL(fileURLWithPath: a[7])
try? FileManager.default.removeItem(at: out)
let wr = try! AVAssetWriter(outputURL: out, fileType: .mp4); wr.shouldOptimizeForNetworkUse = true
let v = AVAssetWriterInput(mediaType: .video, outputSettings: [AVVideoCodecKey: AVVideoCodecType.h264, AVVideoWidthKey: w, AVVideoHeightKey: h,
  AVVideoColorPropertiesKey: [AVVideoColorPrimariesKey: AVVideoColorPrimaries_ITU_R_709_2, AVVideoTransferFunctionKey: AVVideoTransferFunction_ITU_R_709_2, AVVideoYCbCrMatrixKey: AVVideoYCbCrMatrix_ITU_R_709_2],
  AVVideoCompressionPropertiesKey: [AVVideoAverageBitRateKey: Int(a[8])!, AVVideoProfileLevelKey: AVVideoProfileLevelH264HighAutoLevel, AVVideoMaxKeyFrameIntervalKey: 60]])
let ad = AVAssetWriterInputPixelBufferAdaptor(assetWriterInput: v, sourcePixelBufferAttributes: [kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32BGRA, kCVPixelBufferWidthKey as String: w, kCVPixelBufferHeightKey as String: h])
let au = AVAssetWriterInput(mediaType: .audio, outputSettings: [AVFormatIDKey: kAudioFormatMPEG4AAC, AVSampleRateKey: 48000, AVNumberOfChannelsKey: 2, AVEncoderBitRateKey: 256000])
wr.add(v); wr.add(au); wr.startWriting(); wr.startSession(atSourceTime: .zero)
let asset = AVURLAsset(url: URL(fileURLWithPath: a[6])), rd = try! AVAssetReader(asset: asset)
let tr = asset.tracks(withMediaType: .audio)[0], ro = AVAssetReaderTrackOutput(track: tr, outputSettings: [AVFormatIDKey: kAudioFormatLinearPCM, AVSampleRateKey: 48000, AVNumberOfChannelsKey: 2, AVLinearPCMBitDepthKey: 16, AVLinearPCMIsFloatKey: false, AVLinearPCMIsBigEndianKey: false, AVLinearPCMIsNonInterleaved: false])
rd.add(ro); rd.startReading()
let g = DispatchGroup(); let cs = CGColorSpace(name: CGColorSpace.itur_709)!
g.enter(); var i = 0
v.requestMediaDataWhenReady(on: DispatchQueue(label: "v")) {
  while v.isReadyForMoreMediaData { if i >= n { v.markAsFinished(); g.leave(); return }
    autoreleasepool {
      let u = URL(fileURLWithPath: a[1] + String(format: "/%05d.jpg", i)), src = CGImageSourceCreateWithURL(u as CFURL, nil)!, img = CGImageSourceCreateImageAtIndex(src, 0, nil)!
      var pb: CVPixelBuffer?; CVPixelBufferPoolCreatePixelBuffer(nil, ad.pixelBufferPool!, &pb); CVPixelBufferLockBaseAddress(pb!, [])
      let c = CGContext(data: CVPixelBufferGetBaseAddress(pb!), width: w, height: h, bitsPerComponent: 8, bytesPerRow: CVPixelBufferGetBytesPerRow(pb!), space: img.colorSpace ?? cs, bitmapInfo: CGImageAlphaInfo.noneSkipFirst.rawValue | CGBitmapInfo.byteOrder32Little.rawValue)!
      c.draw(img, in: CGRect(x: 0, y: 0, width: w, height: h)); CVPixelBufferUnlockBaseAddress(pb!, [])
      if !ad.append(pb!, withPresentationTime: CMTime(value: CMTimeValue(i), timescale: fps)) { print("append failed", wr.error as Any); exit(1) }
    }; i += 1 } }
g.enter()
au.requestMediaDataWhenReady(on: DispatchQueue(label: "a")) { while au.isReadyForMoreMediaData { if let b = ro.copyNextSampleBuffer() { au.append(b) } else { au.markAsFinished(); g.leave(); return } } }
g.wait(); let s = DispatchSemaphore(value: 0); wr.finishWriting { s.signal() }; s.wait()
print(wr.status == .completed ? "ok \(n) frames" : "FAILED \(String(describing: wr.error))")
