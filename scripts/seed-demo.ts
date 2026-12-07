import { symmetricDecrypt } from "better-auth/crypto";
import { auth } from "../src/lib/auth";
import { prisma } from "../src/lib/prisma";
import { TEST_ACCOUNTS } from "../src/lib/test-accounts";

const emails = TEST_ACCOUNTS.map(account => account.email);

async function readDemoAccounts() {
  return prisma.user.findMany({
    where: { email: { in: emails } },
    include: { twofactors: true },
  });
}

async function canReadDemoFactors(users: Awaited<ReturnType<typeof readDemoAccounts>>) {
  const { secretConfig } = await auth.$context;
  for (const account of TEST_ACCOUNTS) {
    if (!account.app && !account.email2fa) continue;
    const user = users.find(value => value.email === account.email);
    const factor = user?.twofactors[0];
    if (!user || !factor || !user.twoFactorEnabled) return false;
    try {
      const secret = await symmetricDecrypt({ key: secretConfig, data: factor.secret });
      if (!secret) return false;
      const recovery = await auth.api.viewBackupCodes({ body: { userId: user.id } });
      if (!Array.isArray(recovery?.backupCodes)) return false;
    } catch {
      return false;
    }
  }
  return true;
}

try {
  const users = await readDemoAccounts();
  if (users.length === 0) {
    console.log("Initializing the four exercise accounts.");
    await import("../prisma/seed");
  } else if (users.length !== TEST_ACCOUNTS.length) {
    throw new Error("Partial demo account setup; inspect the database before resetting it.");
  } else if (!(await canReadDemoFactors(users))) {
    // The test-only credentials and MFA material can be regenerated when the
    // authentication key changes. The seed operates on exactly four emails.
    // Never reset the entire database or any separately registered account.
    console.log("Demo MFA material cannot be read with the current authentication key; regenerating the four exercise accounts.");
    await import("../prisma/seed");
  } else {
    console.log("Demo accounts and MFA material already match the current key; keeping them unchanged.");
  }

  const verified = await readDemoAccounts();
  if (verified.length !== TEST_ACCOUNTS.length || !(await canReadDemoFactors(verified))) {
    throw new Error("Demo account or MFA verification failed after initialization.");
  }
  console.log("PASS: all four exercise accounts present; MFA secrets and recovery codes readable with the current key.");
} finally {
  await prisma.$disconnect();
}
