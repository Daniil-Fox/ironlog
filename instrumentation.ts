export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs" && process.env.NODE_ENV === "production") {
    const { assertProductionConfig } = await import("./src/server/lib/startup");
    assertProductionConfig();
  }
}
