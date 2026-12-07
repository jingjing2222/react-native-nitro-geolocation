import {
  checkPermission,
  getCurrentPosition
} from "@react-native-nitro-geolocation/nitro-ui";
import { expect, it } from "nitro-ui-harness";

it("rejects location requests without permission", async () => {
  expect(["denied", "undetermined", "restricted"]).toContain(
    await checkPermission()
  );
  let rejection: unknown;
  try {
    await getCurrentPosition({ timeout: 5000 });
  } catch (error) {
    rejection = error;
  }
  expect(rejection).toMatchObject({ code: "permissionDenied" });
});
