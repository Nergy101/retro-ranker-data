// deno-lint-ignore-file no-console no-explicit-any
import { load } from "@std/dotenv";
import { createSuperUserPocketBaseService } from "../../pocketbase/pocketbase.service.ts";

// @deno-types="https://deno.land/x/chalk_deno@v4.1.1-deno/index.d.ts"
import chalk from "https://deno.land/x/chalk_deno@v4.1.1-deno/source/index.js";

interface DevicePatch {
  deviceId: string;
  values: {
    archived?: boolean;
    [key: string]: any;
  };
}

// Load environment variables
let env: Record<string, string> = {};

try {
  env = await load({
    envPath: "../../.env",
    export: true,
  });
} catch (_error) {
  console.warn(
    chalk.yellow(
      "Warning: Could not load .env file. Using environment variables from system.",
    ),
  );
  env = {
    POCKETBASE_SUPERUSER_EMAIL: Deno.env.get("POCKETBASE_SUPERUSER_EMAIL") ||
      "",
    POCKETBASE_SUPERUSER_PASSWORD:
      Deno.env.get("POCKETBASE_SUPERUSER_PASSWORD") || "",
    POCKETBASE_URL: Deno.env.get("POCKETBASE_URL") || "",
  };
}

if (
  !env.POCKETBASE_SUPERUSER_EMAIL ||
  !env.POCKETBASE_SUPERUSER_PASSWORD ||
  !env.POCKETBASE_URL ||
  env.POCKETBASE_SUPERUSER_EMAIL === "" ||
  env.POCKETBASE_SUPERUSER_PASSWORD === "" ||
  env.POCKETBASE_URL === ""
) {
  console.error(chalk.red("❌ PocketBase environment variables are not set"));
  Deno.exit(1);
}

// Initialize Pocketbase service
const pb = await createSuperUserPocketBaseService(
  env.POCKETBASE_SUPERUSER_EMAIL,
  env.POCKETBASE_SUPERUSER_PASSWORD,
  env.POCKETBASE_URL,
);
const pocketbaseClient = pb.getPocketBaseClient();

console.info(chalk.cyan("🔍 Finding devices without images..."));

// Get all devices
const allDevices = await pocketbaseClient.collection("devices").getFullList();

// Filter devices without deviceMainImage
const devicesWithoutImages = allDevices.filter(
  (device) => !device.deviceMainImage || device.deviceMainImage === "",
);

console.info(
  chalk.blue(
    `Found ${devicesWithoutImages.length} devices without images out of ${allDevices.length} total devices`,
  ),
);

// Generate patches
const patches: DevicePatch[] = devicesWithoutImages.map((device) => ({
  deviceId: device.id,
  values: {
    archived: true,
  },
}));

// Output patches as JSON
console.log(chalk.green("\n📋 Generated patches:"));
console.log(JSON.stringify(patches, null, 2));

// Optionally write to file
const patchesFilePath = "./device-patches-archived.json";
await Deno.writeTextFile(
  patchesFilePath,
  JSON.stringify(patches, null, 2) + "\n",
);

console.info(
  chalk.green(`\n✓ Patches written to ${patchesFilePath}`),
);
console.info(
  chalk.yellow(
    "\n⚠️  Review the patches and merge them into device-patches.json if needed.",
  ),
);
