#!/usr/bin/env python3
"""Transfer a built bundle to the InstaBox machine (chunked base64 over
instabox exec). Replaces the lost /tmp/transfer-sim.py with the same method
and quirks documented in adoption-baseline-2026-12-06.md:

- Remote <name>.b64 is REMOVED first: the old script appended to it and
  the first transfer decoded to old+new bundle (duplicate declarations).
- Chunks are appended with printf '%s' (base64 alphabet is quote-safe).
- After decode, the remote sha256 must match the local sha256 exactly.
- The remote parse check uses `bun build --target=bun` (plain `bun build`
  fails on the bun:sqlite import — known quirk, not a defect).

Usage:
  python3 scripts/transfer.py --bundle /tmp/sim-bundle.mjs --remote sim-bundle.mjs
  python3 scripts/transfer.py --bundle /tmp/mcp-bundle.mjs --remote mcp-bundle.mjs
"""
import argparse
import base64
import hashlib
import subprocess
import sys

MACHINE_ID = "m_agre4ddp6cqdm52nz7ligzjs6q"
WORKDIR = "/data/home/imphnen-sim"
CHUNK = 8192
HELPER = "/home/hatch/workspace/custom-connectors/custom.instabox/bin/instabox.py"


def instabox_exec(cmd: str, timeout: int = 120, machine_id: str | None = None) -> str:
    r = subprocess.run(
        [sys.executable, HELPER, "exec", "--id", machine_id or MACHINE_ID, "--cmd", cmd, "--timeout", str(timeout)],
        capture_output=True, text=True, timeout=timeout + 60,
    )
    if r.returncode != 0:
        raise SystemExit(f"instabox exec failed ({r.returncode}): {r.stdout} {r.stderr}")
    import json
    out = json.loads(r.stdout)
    if out.get("exitCode") != 0:
        raise SystemExit(f"remote command failed: {cmd[:120]} -> {out}")
    return out.get("stdout", "")


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--bundle", required=True, help="local bundle file")
    ap.add_argument("--remote", required=True, help="remote file name in WORKDIR")
    ap.add_argument("--machine-id", default=MACHINE_ID)
    ap.add_argument("--workdir", default=WORKDIR)
    args = ap.parse_args()

    data = open(args.bundle, "rb").read()
    digest = hashlib.sha256(data).hexdigest()
    b64 = base64.b64encode(data).decode()
    print(f"local: {args.bundle} {len(data)} bytes sha256={digest} chunks={(len(b64) + CHUNK - 1) // CHUNK}")

    instabox_exec(f"rm -f {args.workdir}/{args.remote}.b64", machine_id=args.machine_id)
    for i in range(0, len(b64), CHUNK):
        chunk = b64[i:i + CHUNK]
        instabox_exec(f"printf '%s' '{chunk}' >> {args.workdir}/{args.remote}.b64", machine_id=args.machine_id)
    print("chunks transferred")

    out = instabox_exec(
        f"base64 -d {args.workdir}/{args.remote}.b64 > {args.workdir}/{args.remote} && sha256sum {args.workdir}/{args.remote}",
        machine_id=args.machine_id,
    )
    remote_digest = out.strip().split()[0]
    print(f"remote sha256={remote_digest}")
    if remote_digest != digest:
        raise SystemExit("FAIL: remote sha256 does not match local")

    out = instabox_exec(f"cd {args.workdir} && bun build --target=bun ./{args.remote} --outfile=/dev/null && echo BUN_TARGET_OK", machine_id=args.machine_id)
    if "BUN_TARGET_OK" not in out:
        raise SystemExit(f"FAIL: remote bun build check failed: {out}")
    print(f"OK: {args.remote} transferred and verified (BUN_TARGET_OK)")


if __name__ == "__main__":
    main()
