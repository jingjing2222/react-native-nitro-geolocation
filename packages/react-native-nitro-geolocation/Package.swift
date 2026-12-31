// swift-tools-version: 6.0

import PackageDescription

let package = Package(
    name: "NitroGeolocationSPM",
    platforms: [.iOS(.v15)],
    products: [
        .library(
            name: "NitroGeolocationSPM",
            targets: ["NitroGeolocationSPMLinker"]
        ),
    ],
    dependencies: [
        .package(path: "../../nitro-runtime-0.37.1"),
    ],
    targets: [
        .binaryTarget(
            name: "NitroGeolocationBinary",
            path: "prebuilds/spm/NitroGeolocation.xcframework"
        ),
        .target(
            name: "NitroGeolocationSPMLinker",
            dependencies: [
                .product(name: "NitroModulesRuntime", package: "nitro-runtime-0.37.1"),
                "NitroGeolocationBinary",
            ],
            path: "spm/Sources/NitroGeolocationSPMLinker",
            linkerSettings: [
                .unsafeFlags(["-ObjC"]),
            ]
        ),
    ]
)
