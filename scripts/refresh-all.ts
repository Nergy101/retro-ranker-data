// deno-lint-ignore-file no-console
// @deno-types="https://deno.land/x/chalk_deno@v4.1.1-deno/index.d.ts"
import chalk from "https://deno.land/x/chalk_deno@v4.1.1-deno/source/index.js";

console.info(chalk.blue(" --- Refreshing all data --- "));

// Check if required source files already exist
const filesPath = "../data/files";
const requiredFiles = [
  "Handhelds.html",
  "OEM.html",
];

async function checkRequiredFilesExist(): Promise<boolean> {
  try {
    // Check if files directory exists
    try {
      await Deno.stat(filesPath);
    } catch {
      return false;
    }

    // Check if required files exist
    for (const file of requiredFiles) {
      try {
        const filePath = `${filesPath}/${file}`;
        const stat = await Deno.stat(filePath);
        if (!stat.isFile) {
          return false;
        }
      } catch {
        return false;
      }
    }

    return true;
  } catch {
    return false;
  }
}

const filesExist = await checkRequiredFilesExist();

if (filesExist) {
  console.info(
    chalk.green(
      "✓ Required source files found in data/files, skipping download",
    ),
  );
} else {
  console.info(
    chalk.blue("Required source files not found, downloading sources..."),
  );
  const getNewSourcesCommand = new Deno.Command(Deno.execPath(), {
    args: ["run", "--allow-all", `get-new-sources.ts`],
    cwd: ".",
  });

  const getNewSourcesProcess = getNewSourcesCommand.spawn();
  const getNewSourcesStatus = await getNewSourcesProcess.status;
  if (!getNewSourcesStatus.success) {
    Deno.exit(1);
  }
}

console.info("");
const generateDevicesCommand = new Deno.Command("deno", {
  args: ["run", "--allow-all", "generate-devices-core.ts"],
  cwd: ".",
});

const generateDevicesProcess = generateDevicesCommand.spawn();
const generateDevicesStatus = await generateDevicesProcess.status;
if (!generateDevicesStatus.success) {
  Deno.exit(1);
}

console.info("");
try {
  console.info("");
  console.info(chalk.blue("--- Optimizing images ---"));
  const optimizeImagesCommand = new Deno.Command("optimizt", {
    args: ["--webp", "../data/images"],
    cwd: ".",
  });

  const optimizeImagesProcess = optimizeImagesCommand.spawn();
  const optimizeImagesStatus = await optimizeImagesProcess.status;
  if (!optimizeImagesStatus.success) {
    Deno.exit(1);
  }

  console.info(chalk.green("Optimized images"));

  // Remove all .jpg files from data/images folder
  console.info(chalk.blue("--- Removing .jpg files ---"));
  try {
    const imagesPath = "../data/images";
    let jpgCount = 0;

    for await (const dirEntry of Deno.readDir(imagesPath)) {
      if (dirEntry.isFile && dirEntry.name.endsWith(".jpg")) {
        await Deno.remove(`${imagesPath}/${dirEntry.name}`);
        jpgCount++;
      }
    }

    console.info(chalk.green(`Removed ${jpgCount} .jpg files`));
  } catch (error) {
    console.error(chalk.red("Error removing .jpg files:"));
    console.error(error);
  }
} catch (error) {
  console.error(chalk.red("Error optimizing images, is optimizt installed?"));
  console.error(error);
}

console.info("");
console.info(chalk.blue("--- Refreshing pocketbase ---"));

const refreshPocketbaseCommand = new Deno.Command(Deno.execPath(), {
  args: ["run", "--allow-all", "sync-pocketbase.ts"],
  cwd: ".",
});
const refreshPocketbaseProcess = refreshPocketbaseCommand.spawn();
const refreshPocketbaseStatus = await refreshPocketbaseProcess.status;
if (!refreshPocketbaseStatus.success) {
  Deno.exit(1);
}

console.info(chalk.green("✅Refreshed pocketbase"));

console.info("");
console.info(chalk.blue("--- Analyzing for duplicate devices ---"));

const analyzeDuplicatesCommand = new Deno.Command(Deno.execPath(), {
  args: ["run", "--allow-all", "analyze-duplicates.ts"],
  cwd: "./duplicates",
});

const analyzeDuplicatesProcess = analyzeDuplicatesCommand.spawn();
const analyzeDuplicatesStatus = await analyzeDuplicatesProcess.status;
if (!analyzeDuplicatesStatus.success) {
  console.warn(
    chalk.yellow("⚠️  Duplicate analysis failed, but continuing..."),
  );
} else {
  console.info(chalk.green("✅ Duplicate analysis complete"));
}
