"""Report only allow-listed runtime error categories; never print raw tail events."""
import json
import re
import sys
from pathlib import Path

raw = Path(sys.argv[1]).read_text(errors="replace")
patterns = {
    "cpu-limit": r"exceededCpu|exceeded CPU|CPU time limit",
    "memory-limit": r"exceededMemory|memory limit",
    "request-scope": r"different request|outside.{0,30}request|I/O objects|AsyncLocalStorage",
    "database-connectivity": r"P1001|ECONNREFUSED|ETIMEDOUT|ENOTFOUND|can't reach database|connect timeout",
    "database-authentication": r"P1000|password authentication failed",
    "database-tls": r"certificate|SSL|TLS|channel.binding",
    "prisma-runtime": r"PrismaClientInitializationError|PrismaClientKnownRequestError|WebAssembly|query engine|driver adapter",
    "database-schema": r"P2021|P2022|relation.{0,80}does not exist",
    "password-crypto": r"scrypt|Invalid key length|crypto.{0,50}not implemented",
    "environment": r"BETTER_AUTH_SECRET|Missing secret|DATABASE_URL",
    "tail-permission": r"not authorized|authentication error|permission denied|code: 10000",
    "type-error": r"TypeError",
}
found = [key for key, pattern in patterns.items() if re.search(pattern, raw, re.IGNORECASE)]
print("Worker runtime categories:", json.dumps(found))
for match in re.finditer(r'"outcome"\s*:\s*"([a-zA-Z]+)"', raw):
    outcome = match.group(1)
    if outcome in ("ok", "exception", "exceededCpu", "exceededMemory", "canceled", "unknown", "scriptNotFound"):
        print("Worker outcome:", outcome)
if not found and not raw.strip():
    print("No runtime tail events captured.")
