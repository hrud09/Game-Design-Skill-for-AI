#!/usr/bin/env python3
"""Install the verified Codex game-design bundle into user configuration."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import shutil
import sys
import tempfile

BASE = Path(__file__).resolve().parent
START = "<!-- game-design-skills:begin -->"
END = "<!-- game-design-skills:end -->"

def fail(message):
    raise SystemExit(message)

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Validate and show planned changes without writing")
    parser.add_argument("--home", type=Path, help="Alternate home directory for testing")
    args = parser.parse_args()
    home = (args.home or Path.home()).expanduser().resolve()
    codex = (home / ".codex" if args.home else Path(os.environ.get("CODEX_HOME", home / ".codex")).expanduser()).absolute()
    manifest = json.loads((BASE / "manifest.json").read_text())
    for name, digest in manifest.items():
        source = BASE / name
        if not source.is_file() or hashlib.sha256(source.read_bytes()).hexdigest() != digest:
            fail(f"Bundle verification failed: {name}")
    jobs = []
    for name in manifest:
        rel = Path(name)
        if rel.parts[0] == "skills":
            target = home / ".agents" / "skills" / Path(*rel.parts[1:])
        elif rel.parts[0] == "prompts":
            target = codex / "prompts" / rel.name
        else:
            continue
        jobs.append((BASE / rel, target))

    override = codex / "AGENTS.override.md"
    instructions = override if override.is_file() and override.read_text().strip() else codex / "AGENTS.md"
    for _, target in jobs:
        if any(p.is_symlink() for p in [target, *target.parents]):
            fail(f"Refusing symlink destination: {target}")
    if any(p.is_symlink() for p in [instructions, *instructions.parents]):
        fail(f"Refusing symlink destination: {instructions}")
    for source, target in jobs:
        if target.exists() and (not target.is_file() or target.read_bytes() != source.read_bytes()):
            fail(f"Conflict: {target} already exists with different content. Nothing installed.")
    old = instructions.read_text() if instructions.exists() else ""
    fragment = (BASE / "AGENTS.fragment.md").read_text().strip()
    block = START + "\n" + fragment + "\n" + END
    if START in old or END in old:
        if old.count(START) != 1 or old.count(END) != 1 or old.index(START) > old.index(END):
            fail(f"Malformed managed block in {instructions}. Nothing installed.")
        before, rest = old.split(START, 1)
        existing, after = rest.split(END, 1)
        if START + existing + END != block:
            fail(f"Managed block differs in {instructions}. Review it before updating. Nothing installed.")
        new = old
    else:
        new = old.rstrip() + ("\n\n" if old.strip() else "") + block + "\n"
    for source, target in jobs:
        print(("KEEP " if target.exists() else "COPY ") + str(target))
    print(("KEEP " if new == old else "UPDATE ") + str(instructions))
    if args.check:
        return
    for source, target in jobs:
        if not target.exists():
            target.parent.mkdir(parents=True, exist_ok=True)
            with target.open("xb") as dest:
                dest.write(source.read_bytes())
    if new != old:
        instructions.parent.mkdir(parents=True, exist_ok=True)
        if instructions.exists():
            fd, backup = tempfile.mkstemp(prefix=instructions.name + ".backup-", dir=instructions.parent)
            os.close(fd)
            shutil.copy2(instructions, backup)
            print(f"Backup: {backup}")
        fd, temporary = tempfile.mkstemp(prefix=".agents-install-", dir=instructions.parent)
        try:
            with os.fdopen(fd, "w") as handle:
                handle.write(new)
            if instructions.exists():
                shutil.copymode(instructions, temporary)
            os.replace(temporary, instructions)
        finally:
            if os.path.exists(temporary):
                os.unlink(temporary)
    print("Installed. Restart Codex or open a new session to refresh instructions.")

if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, KeyError) as error:
        sys.exit(f"Installation failed: {error}")
