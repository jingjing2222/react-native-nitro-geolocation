import { NitroModules } from "react-native-nitro-modules";
import type { NitroGeolocationCompat } from "./NitroGeolocationCompat.nitro";

export const NitroGeolocationHybridCompatObject =
  NitroModules.createHybridObject<NitroGeolocationCompat>(
    "NitroGeolocationCompat"
  );
