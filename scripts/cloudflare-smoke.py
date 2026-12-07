"""Check the real deployed URL without printing credentials or mailbox content."""
import base64
import http.cookiejar
from html.parser import HTMLParser
import json
import os
import time
import urllib.error
import urllib.request
import urllib.parse

base = os.environ["BETTER_AUTH_URL"].rstrip("/")
password = os.environ["DEMO_ACCESS_PASSWORD"]
basic = "Basic " + base64.b64encode(("reviewer:" + password).encode()).decode()
class SameOriginRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        if urllib.parse.urlsplit(newurl)[:2] != urllib.parse.urlsplit(base)[:2]:
            raise RuntimeError("Unexpected cross-origin redirect; refusing to forward credentials.")
        return super().redirect_request(req, fp, code, msg, headers, newurl)

opener = urllib.request.build_opener(SameOriginRedirect(), urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))

class RefreshParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.targets = []

    def handle_starttag(self, tag, attrs):
        values = dict(attrs)
        if tag == "meta" and (values.get("http-equiv") or "").lower() == "refresh":
            content = values.get("content") or ""
            delay, sep, target = content.partition(";")
            if sep and delay.strip() in ("0", "1") and target.strip().lower().startswith("url="):
                self.targets.append(target.strip()[4:].strip("'\""))

def path_of(url):
    return urllib.parse.urlsplit(url).path

def is_expected_redirect(body, current_url, target):
    parser = RefreshParser()
    parser.feed(body.decode("utf-8", "replace"))
    return any(urllib.parse.urljoin(current_url, value) == base + target for value in parser.targets)

def call(path, body=None, protected=True):
    headers = {"Accept": "application/json, text/html", "Origin": base, "User-Agent": "Stolos-Smoke/1.0 (GitHub Actions deployment verification)"}
    if protected:
        headers["Authorization"] = basic
    data = None
    if body is not None:
        headers["Content-Type"] = "application/json"
        data = json.dumps(body).encode()
    try:
        with opener.open(urllib.request.Request(base + path, data=data, headers=headers), timeout=45) as res:
            return res.status, res.read(), res.geturl()
    except urllib.error.HTTPError as error:
        # Diagnostics intentionally exclude response content, cookies, credentials,
        # and complete redirect URLs. Never log the development mailbox.
        if path == "/login":
            sample = error.read(8192).decode("utf-8", "ignore").lower()
            indicators = {
                "cloudflare_challenge": error.headers.get("cf-mitigated") == "challenge" or "just a moment" in sample,
                "cloudflare_access": "cloudflare access" in sample or "cloudflareaccess.com" in error.geturl(),
                "cloudflare_error_1010": "error 1010" in sample or "error code: 1010" in sample,
                "cloudflare_error_1020": "error 1020" in sample or "error code: 1020" in sample,
                "cloudflare_error_1101": "error 1101" in sample or "error code: 1101" in sample,
                "demo_gateway": "private stolos demonstration" in sample,
                "demo_configuration_missing": "demonstration is not configured" in sample,
                "basic_challenge": error.headers.get("WWW-Authenticate", "").lower().startswith("basic"),
            }
            print("Login diagnostic:", "authorized" if protected else "anonymous", "HTTP", error.code, json.dumps(indicators), flush=True)
        return error.code, error.read(8192) if path == "/api/demo-health" else b"", error.geturl()

def check(condition, label):
    if not condition:
        raise RuntimeError("Smoke check failed: " + label)
    print("PASS:", label)

# A new workers.dev deployment may take a short time to become reachable.
for attempt in range(12):
    try:
        status, _, _ = call("/login", protected=False)
    except (OSError, urllib.error.URLError):
        status = 0
    if status in (401, 403, 200):
        break
    print("Deployment readiness HTTP status:", status, flush=True)
    time.sleep(3)
if status == 403:
    # A legitimate outer access policy may reject the CI runner before our
    # Worker receives the request. Probe the authorized request without
    # weakening any Cloudflare access control.
    authorized_status, _, _ = call("/login")
    print("Authorized login HTTP status:", authorized_status, flush=True)
for path in ("/login", "/code", "/api/companies"):
    status, _, _ = call(path, protected=False)
    check(status == 401, "anonymous access blocked: " + path + " (HTTP " + str(status) + ")")
for path in ("/fr/login", "/en/login", "/email"):
    status, _, _ = call(path)
    check(status == 200, "page responds: " + path + " (HTTP " + str(status) + ")")
status, body, _ = call("/api/companies")
check(status == 200 and isinstance(json.loads(body), list) and len(json.loads(body)) > 0, "server company data")
status, body, _ = call("/api/auth/get-session")
check(status == 200 and json.loads(body) is None, "no application session before sign-in")
for locale in ("fr", "en"):
    target = "/" + locale + "/login"
    status, body, url = call("/" + locale + "/dashboard")
    print("Anonymous dashboard:", locale, "HTTP", status, "path", path_of(url), flush=True)
    # Next.js may emit a meta refresh after streaming has begun. urllib follows
    # HTTP redirects, but does not execute browser redirects in HTML.
    if status == 200 and path_of(url) == "/" + locale + "/dashboard":
        check(is_expected_redirect(body, url, target), "streamed redirect to " + target)
        status, _, url = call(target)
    check(status == 200 and path_of(url) == target, "unauthenticated dashboard redirect: " + locale)
status, probe, _ = call("/api/demo-health")
result = {}
try:
    result = json.loads(probe)
    print("Worker database diagnostic:", {key: result.get(key) for key in ("database", "seededAccount", "category")}, flush=True)
except (ValueError, TypeError):
    print("Worker database diagnostic: non-JSON response", flush=True)
check(status == 200 and result.get("database") is True and result.get("seededAccount") is True, "Worker can read seeded database (HTTP " + str(status) + ")")
status, _, _ = call("/api/auth/sign-in/email", {"email": "none@example.com", "password": "Stolos-Test-2026"})
check(status == 200, "seeded account sign-in (HTTP " + str(status) + ")")
status, body, _ = call("/api/auth/get-session")
check(status == 200 and json.loads(body).get("user", {}).get("email") == "none@example.com", "real authenticated session")
status, body, url = call("/fr/dashboard")
check(status == 200 and path_of(url) == "/fr/dashboard" and b"none@example.com" in body, "authenticated dashboard renders account (HTTP " + str(status) + ")")
status, mailbox, _ = call("/code")
check(status == 200 and all(email.encode() in mailbox for email in (
    "none@example.com", "app@example.com", "both@example.com", "email@example.com"
)), "protected test mailbox renders all four exercise accounts")
check(b"Recovery codes" in mailbox, "MFA recovery material renders in the test mailbox")
check(call("/api/auth/sign-out", {})[0] == 200, "sign out")
