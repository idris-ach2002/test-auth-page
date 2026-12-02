import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

type RequestScope = { connectionString: string; prisma?: PrismaClient };
const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
  __stolosRequestScope?: { getStore(): RequestScope | undefined };
};

function makeClient(connectionString = process.env.DATABASE_URL, worker = false) {
  return new PrismaClient({
    adapter: new PrismaPg({ connectionString, ...(worker ? { max: 3 } : {}) }),
  });
}

let nodeClient: PrismaClient | undefined;

function currentClient() {
  // Workers cannot share live database sockets between requests.
  const scope = globalForPrisma.__stolosRequestScope?.getStore();
  if (scope) return scope.prisma ??= makeClient(scope.connectionString, true);
  nodeClient ??= globalForPrisma.prisma ?? makeClient();
  if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = nodeClient;
  return nodeClient;
}

// Keep the supplied Better Auth server unchanged while selecting the database
// client belonging to the current request. Node development and seed retain
// their original single-client behavior.
export const prisma = new Proxy({} as PrismaClient, {
  get(_target, property) {
    const client = currentClient();
    const value = Reflect.get(client, property, client);
    return typeof value === "function" ? value.bind(client) : value;
  },
});
