function withNitroGeolocationBackgroundSwiftPM(config = {}) {
  const dependencies = config.dependencies ?? {};
  const nitroModules = dependencies["react-native-nitro-modules"] ?? {};
  const platforms = nitroModules.platforms ?? {};

  return {
    ...config,
    dependencies: {
      ...dependencies,
      "react-native-nitro-modules": {
        ...nitroModules,
        platforms: {
          ...platforms,
          ios: null
        }
      }
    }
  };
}

const swiftPMReactNativeConfigSource = `const {
  withNitroGeolocationBackgroundSwiftPM
} = require("@react-native-nitro-geolocation/background/spm");

module.exports = withNitroGeolocationBackgroundSwiftPM({});
`;

module.exports = {
  swiftPMReactNativeConfigSource,
  withNitroGeolocationBackgroundSwiftPM
};
