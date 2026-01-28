const command = new Deno.Command("deno", {
  args: ["run", "--allow-all", "generate-devices-core.ts"],
  cwd: ".",
});

const process = command.spawn();
await process.status;
