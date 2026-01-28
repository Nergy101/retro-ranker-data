const command = new Deno.Command("deno", {
  args: ["run", "--allow-all", "device.patcher.ts"],
  cwd: "./patcher",
});

const process = command.spawn();
await process.status;
