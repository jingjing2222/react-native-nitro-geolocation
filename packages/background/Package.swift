// swift-tools-version: 6.0

import PackageDescription

let package = Package(
    name: "NitroGeolocationBackgroundSPM",
    platforms: [.iOS(.v15)],
    products: [
        .library(
            name: "NitroGeolocationBackgroundSPM",
            targets: ["NitroGeolocationBackgroundSPMLinker"]
        ),
    ],
    dependencies: [
        .package(path: "../../nitro-runtime-0.37.1"),
    ],
    targets: [
        .binaryTarget(
            name: "NitroGeolocationBackgroundBinary",
            path: "prebuilds/spm/NitroGeolocationBackground.xcframework"
        ),
        .target(
            name: "NitroGeolocationBackgroundSPMLinker",
            dependencies: [
                .product(name: "NitroModulesRuntime", package: "nitro-runtime-0.37.1"),
                "NitroGeolocationBackgroundBinary",
            ],
            path: "spm/Sources/NitroGeolocationBackgroundSPMLinker",
            linkerSettings: [
                .unsafeFlags(["-ObjC"]),
            ]
        ),
    ]
)
