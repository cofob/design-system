import SwiftUI

/// The address of an animated picture: WebP, PNG, or GIF.
public struct CfStickerFile: Hashable, Sendable {
  public let url: URL?
  public let firstFrame: URL?

  /// - Parameter firstFrame: A small file for the time until the animation is there, and for people who turned it off.
  public init(_ url: URL?, firstFrame: URL? = nil) {
    self.url = url
    self.firstFrame = firstFrame
  }
}

/// Loads the files of stickers and emoji. An app can use its own HTTP client:
///
/// ```swift
/// ContentView().environment(\.cfStickerLoader, CfStickerLoader { url in try await client.data(url) })
/// ```
public struct CfStickerLoader: Sendable {
  let load: @Sendable (URL) async throws -> Data

  public init(load: @escaping @Sendable (URL) async throws -> Data) { self.load = load }

  /// Loads the files over HTTPS. The files never change, so a file in the cache is always correct.
  public static let web = CfStickerLoader { url in
    guard url.scheme == "https" else { throw URLError(.unsupportedURL) }
    let (data, response) = try await session.data(from: url)
    guard (response as? HTTPURLResponse)?.statusCode == 200, data.count <= maxSize else {
      throw URLError(.badServerResponse)
    }
    return data
  }

  private static let maxSize = 8 << 20

  private static let session: URLSession = {
    let configuration = URLSessionConfiguration.default
    configuration.requestCachePolicy = .returnCacheDataElseLoad
    configuration.urlCache = URLCache(memoryCapacity: 32 << 20, diskCapacity: 256 << 20)
    configuration.httpShouldSetCookies = false
    configuration.timeoutIntervalForRequest = 15
    return URLSession(configuration: configuration)
  }()
}

extension EnvironmentValues {
  @Entry public var cfStickerLoader = CfStickerLoader.web
}
