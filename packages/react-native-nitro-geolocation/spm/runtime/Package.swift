// swift-tools-version: 6.0
import PackageDescription

let package = Package(
    name: "NitroModulesRuntime",
    platforms: [.iOS(.v15)],
    products: [.library(name: "NitroModulesRuntime", targets: ["NitroModulesBinary"])],
    targets: [.binaryTarget(name: "NitroModulesBinary", path: "NitroModules.xcframework")]
)
