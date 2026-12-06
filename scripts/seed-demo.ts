import { prisma } from "../src/lib/prisma";
import { TEST_ACCOUNTS } from "../src/lib/test-accounts";

const count = await prisma.user.count({
  where: { email: { in: TEST_ACCOUNTS.map(account => account.email) } },
});
await prisma.$disconnect();

if (count === 0) {
  // Only initialize an empty set of demo accounts. The original seed resets
  // accounts, so it must not be executed automatically on every deployment.
  await import("../prisma/seed");
} else if (count === TEST_ACCOUNTS.length) {
  console.log("Demo accounts already exist; keeping them unchanged.");
} else {
  throw new Error("Partial demo account setup; inspect the database before resetting it.");
}
