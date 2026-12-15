// Leitura tardia das variáveis de ambiente: o build não precisa de segredos, só o runtime.

function read(name: string): string | undefined {
  const value = process.env[name]?.trim();
  return value ? value : undefined;
}

function required(name: string): string {
  const value = read(name);
  if (!value) throw new Error("Variável de ambiente em falta: " + name);
  return value;
}

export const env = {
  isProduction: process.env.NODE_ENV === "production",
  appUrl: () => (read("APP_URL") ?? "http://localhost:3000").replace(/\/+$/, ""),
  databaseUrl: () => required("DATABASE_URL"),
  databaseUrlUnpooled: () => required("DATABASE_URL_UNPOOLED"),
  ipHashSecret: () => {
    const value = required("IP_HASH_SECRET");
    if (value.length < 32) throw new Error("IP_HASH_SECRET precisa de pelo menos 32 caracteres.");
    return value;
  },
  setupToken: () => read("SETUP_TOKEN"),
  cronSecret: () => read("CRON_SECRET"),
  interwebApiKey: () => read("INTERWEB_API_KEY"),
  interwebApiMode: () => read("INTERWEB_API_MODE") === "production" ? "production" : "sandbox",
  adminPrivatePath: () => {
    const value = read("ADMIN_PRIVATE_PATH");
    if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("..") || value.includes("?") || value.includes("#")) return undefined;
    return value.replace(/\/+$/, "");
  },
  adminPrivateHost: () => {
    const value = read("ADMIN_PRIVATE_HOST")?.toLowerCase();
    return value && /^[a-z0-9.-]+$/.test(value) ? value : undefined;
  },
  adminPrivateUrl: () => {
    const value = read("ADMIN_PRIVATE_HOST")?.toLowerCase();
    return value && /^[a-z0-9.-]+$/.test(value) ? "https://" + value : undefined;
  },
};
