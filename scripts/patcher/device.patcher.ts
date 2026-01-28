// deno-lint-ignore-file no-console no-explicit-any
import { load } from "@std/dotenv";
import { Device } from "../../models/device.model.ts";
import { createSuperUserPocketBaseService } from "../../pocketbase/pocketbase.service.ts";

// @deno-types="https://deno.land/x/chalk_deno@v4.1.1-deno/index.d.ts"
import chalk from "https://deno.land/x/chalk_deno@v4.1.1-deno/source/index.js";

interface DevicePatch {
  deviceId: string;
  values: Partial<Device>;
}

/**
 * Deep merge utility to merge a partial device into a full device object
 */
function deepMerge<T extends Record<string, any>>(
  target: T,
  source: Partial<T>,
): T {
  const result = { ...target };

  for (const key in source) {
    if (source[key] === null || source[key] === undefined) {
      continue;
    }

    const sourceValue: any = source[key];
    const targetValue: any = target[key];

    // Handle Date objects - replace directly
    if (sourceValue instanceof Date) {
      result[key] = sourceValue as T[Extract<keyof T, string>];
      continue;
    }

    // Handle arrays - replace directly (not merging arrays)
    if (Array.isArray(sourceValue)) {
      result[key] = sourceValue as T[Extract<keyof T, string>];
      continue;
    }

    // Handle nested objects - deep merge
    if (
      typeof sourceValue === "object" &&
      typeof targetValue === "object" &&
      !Array.isArray(targetValue) &&
      !(targetValue instanceof Date) &&
      targetValue !== null
    ) {
      result[key] = deepMerge(
        targetValue || {},
        sourceValue || {},
      ) as T[Extract<keyof T, string>];
    } else {
      result[key] = sourceValue as T[Extract<keyof T, string>];
    }
  }

  return result;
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
  // Fall back to system environment variables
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
  console.error(
    chalk.yellow("Please set the following environment variables:"),
  );
  console.error(chalk.cyan("  - POCKETBASE_URL"));
  console.error(chalk.cyan("  - POCKETBASE_SUPERUSER_EMAIL"));
  console.error(chalk.cyan("  - POCKETBASE_SUPERUSER_PASSWORD"));
  console.error(chalk.dim("\nYou can either:"));
  console.error(chalk.dim("1. Create a .env file in the project root"));
  console.error(chalk.dim("2. Set them as system environment variables"));
  Deno.exit(1);
}

// Initialize Pocketbase service
const pb = await createSuperUserPocketBaseService(
  env.POCKETBASE_SUPERUSER_EMAIL,
  env.POCKETBASE_SUPERUSER_PASSWORD,
  env.POCKETBASE_URL,
);
const pocketbaseClient = pb.getPocketBaseClient();

// Read patches from device-patches.json
const patchesFilePath = "./device-patches.json";
let patches: DevicePatch[] = [];

try {
  const patchesContent = await Deno.readFile(patchesFilePath);
  patches = JSON.parse(
    new TextDecoder().decode(patchesContent),
  ) as DevicePatch[];

  if (!Array.isArray(patches)) {
    throw new Error("Patches file must contain an array of patch objects");
  }
} catch (error) {
  console.error(
    chalk.red(`❌ Failed to read patches file: ${patchesFilePath}`),
  );
  console.error(
    chalk.red(error instanceof Error ? error.message : String(error)),
  );
  Deno.exit(1);
}

console.info(
  chalk.cyan(`📋 Loaded ${patches.length} patch(es) from device-patches.json`),
);

if (patches.length === 0) {
  console.warn(chalk.yellow("⚠️  No patches to apply. Exiting."));
  Deno.exit(0);
}

// Process each patch
let successCount = 0;
let errorCount = 0;

for (const patch of patches) {
  const { deviceId, values } = patch;

  // Validate patch structure
  if (!deviceId || typeof deviceId !== "string") {
    console.error(
      chalk.red(`❌ Invalid patch: missing or invalid deviceId`),
    );
    errorCount++;
    continue;
  }

  if (!values || typeof values !== "object") {
    console.error(
      chalk.red(`❌ Invalid patch for ${deviceId}: missing or invalid values`),
    );
    errorCount++;
    continue;
  }

  try {
    // Fetch existing device from Pocketbase
    const existingDevice = await pocketbaseClient.collection("devices").getOne(
      deviceId,
    );

    // Parse the deviceData JSON string
    let deviceData: Device;
    try {
      const deviceDataStr = typeof existingDevice.deviceData === "string"
        ? existingDevice.deviceData
        : JSON.stringify(existingDevice.deviceData);

      deviceData = JSON.parse(deviceDataStr) as Device;
    } catch (parseError) {
      console.error(
        chalk.red(
          `❌ Failed to parse deviceData for ${deviceId}: ${
            parseError instanceof Error
              ? parseError.message
              : String(parseError)
          }`,
        ),
      );
      errorCount++;
      continue;
    }

    // Deep merge patch values into device data
    const updatedDevice = deepMerge(deviceData, values);

    // Prepare update data
    const updateData: Record<string, any> = {
      deviceData: JSON.stringify(updatedDevice),
    };

    // Update top-level fields if they were patched
    if (values.released?.mentionedDate) {
      // Convert date string to Date object if needed
      const mentionedDate = values.released.mentionedDate instanceof Date
        ? values.released.mentionedDate
        : typeof values.released.mentionedDate === "string"
        ? new Date(values.released.mentionedDate)
        : values.released.mentionedDate;
      updateData.released = mentionedDate;
    }

    if (values.name?.raw) {
      updateData.nameRaw = values.name.raw;
    }

    if (values.name?.sanitized) {
      updateData.nameSanitized = values.name.sanitized;
    }

    if (values.brand?.raw) {
      updateData.brandRaw = values.brand.raw;
    }

    if (values.brand?.sanitized) {
      updateData.brandSanitized = values.brand.sanitized;
    }

    if (values.totalRating !== undefined) {
      updateData.totalRating = values.totalRating;
    }

    if (values.archived !== undefined) {
      updateData.archived = values.archived;
    }

    // Update device in Pocketbase
    await pocketbaseClient.collection("devices").update(
      deviceId,
      updateData,
    );

    console.info(
      chalk.green(`✓ Updated device: ${chalk.bold(deviceId)}`),
    );
    successCount++;
  } catch (error) {
    if (error instanceof Error && error.message.includes("404")) {
      console.warn(
        chalk.yellow(`⚠️  Device not found: ${chalk.bold(deviceId)}`),
      );
    } else {
      console.error(
        chalk.red(
          `❌ Failed to update device ${chalk.bold(deviceId)}: ${
            error instanceof Error ? error.message : String(error)
          }`,
        ),
      );
    }
    errorCount++;
  }
}

// Summary
console.log(chalk.dim("\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"));
console.log(chalk.cyan.bold("📊 Patch Summary"));
console.log(chalk.dim("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"));
console.log(chalk.green(`✓ Successfully updated: ${successCount}`));
if (errorCount > 0) {
  console.log(chalk.red(`✕ Errors: ${errorCount}`));
}
console.log(chalk.dim("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n"));

if (errorCount > 0) {
  Deno.exit(1);
}

console.info(chalk.magenta.bold("✨ All patches applied successfully!"));
