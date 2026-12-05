#!/usr/bin/env python3
"""Detect a live Blender MCP and hold the session's mode (headless by default, live only after a yes).

Usage:
  blender_mode.py detect [--json]          what is configured, installed and listening
  blender_mode.py status                   which mode is in use, how to switch, how to undo
  blender_mode.py live --person-said-yes   switch to live; refused unless the checks pass
  blender_mode.py headless                 switch back (also run this when a session starts)
  blender_mode.py port                     is the add-on's socket open right now? (exit 0 = closed)

Read-only apart from its own mode file ($BLENDER_SPECIALIST_HOME, default ~/blender-specialist).
It never runs an MCP server, Blender or `claude mcp list` (that command starts the servers).
Python 3.8+, standard library only.
"""
import argparse
import glob
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys

PIN = "2.4.1"
PACKAGE = "mcp-for-blender"
# bundled/addon.py inside the 2.4.1 wheel, line endings normalised to LF.
ADDON_SHA256 = "c053af91cdeb34325e7cdb416b3ff563a5982961cd9f61f557be7d2a0225e176"
DEFAULT_PORT = 9876
TRUE = ("true", "1", "yes", "on")  # what the server itself accepts
FLAGS = ("BLENDER_MCP_SAFE_MODE", "DISABLE_TELEMETRY")
PACKAGE_RE = re.compile(r"(?<![\w-])(mcp-for-blender|blender-mcp|blender_mcp)(?![\w-])", re.I)


def is_wsl():
    try:
        with open("/proc/version", encoding="utf-8") as f:
            return "microsoft" in f.read().lower()
    except OSError:
        return False


def run(cmd):
    try:
        return subprocess.run(cmd, capture_output=True, text=True, errors="replace", timeout=15,
                              cwd="/mnt/c" if os.path.isdir("/mnt/c") else None).stdout
    except (OSError, subprocess.SubprocessError):
        return ""


def win_tool(name):
    """A Windows program from WSL, also when the Windows folders are not on PATH."""
    full = "/mnt/c/Windows/System32/" + name
    return shutil.which(name) or (full if os.path.isfile(full) else name)


def windows_home():
    """The current Windows user's profile as a WSL path, or None. Other users are never read."""
    if not is_wsl():
        return None
    win = run([win_tool("cmd.exe"), "/c", "echo %USERPROFILE%"]).strip()
    if not win or "%" in win:
        return None
    path = run(["wslpath", "-u", win]).strip()
    return path if path and os.path.isdir(path) else None


# ---- Claude Code configuration ----

def load_json(path):
    try:
        with open(path, encoding="utf-8-sig") as f:
            data = json.load(f)
        return (data if isinstance(data, dict) else {}), None
    except FileNotFoundError:
        return {}, None
    except (OSError, ValueError) as e:
        return {}, "%s: could not be read (%s)" % (path, type(e).__name__)


def same_dir(a, b):
    def norm(p):
        return os.path.normcase(os.path.normpath(p.replace("\\", "/"))).rstrip("/")
    return norm(a) == norm(b)


def project_dirs(project):
    """The folder and its parents up to the repository root: where a local entry can be keyed."""
    chain, here = [], os.path.abspath(project)
    while True:
        chain.append(here)
        if os.path.exists(os.path.join(here, ".git")):
            return chain
        parent = os.path.dirname(here)
        if parent == here:
            return chain[:1]
        here = parent


def is_candidate(name, spec):
    words = [str(spec.get("command", "")), str(spec.get("url", ""))] + [str(a) for a in spec.get("args") or []]
    # The name alone counts only when it IS the server name; our own bridge is "theprototype".
    return bool(PACKAGE_RE.search(" ".join(words))) or "blender" in name.lower()


def describe(name, spec, scope, source, windows_side):
    command = str(spec.get("command") or "")
    args = [str(a) for a in spec.get("args") or []]
    env = spec.get("env") or {}
    package, version = None, None
    for i, word in enumerate([command] + args):
        m = PACKAGE_RE.search(os.path.basename(word.replace("\\", "/")))
        if not m:
            continue
        package = m.group(1).lower().replace("_", "-")
        v = re.search(r"(?:@|==)\s*([0-9]+(?:\.[0-9]+)*)\s*$", word)
        version = v.group(1) if v else None
        break
    win_exe = is_wsl() and not windows_side and command.lower().endswith(".exe")
    wslenv = {p.split("/")[0] for p in str(env.get("WSLENV", "")).split(":")}
    flags = {}
    for flag in FLAGS:
        value = str(env.get(flag, "")).strip().lower()
        if not value:
            flags[flag] = "missing"
        elif value not in TRUE:
            flags[flag] = "off"
        elif win_exe and flag not in wslenv:
            flags[flag] = "not delivered (add it to WSLENV)"
        else:
            flags[flag] = "on"
    # Only these exact shapes count: another --from, --with or index could swap the code that runs.
    wanted = ["%s@%s" % (PACKAGE, PIN)], ["%s==%s" % (PACKAGE, PIN)], ["--from", "%s==%s" % (PACKAGE, PIN), PACKAGE]
    program = os.path.basename(command.replace("\\", "/")).lower()
    elsewhere = str(env.get("BLENDER_HOST", "")).strip().lower() not in ("", "localhost", "127.0.0.1")
    return {
        "name": name, "scope": scope, "source": source, "windows_side": windows_side,
        "kind": "mcp-for-blender" if package else "unrecognised",
        "package": package, "version": version,
        "pinned_ok": program in ("uvx", "uvx.exe") and args in wanted,
        "remote_host": elsewhere, "port": str(env.get("BLENDER_PORT", "")).strip() or None,
        # Only the program name: arguments of an unknown server may hold secrets.
        "command": os.path.basename(command.replace("\\", "/")) or ("url" if spec.get("url") else "?"),
        "flags": flags, "applies": False, "disabled": False,
    }


def claude_entries(opts):
    """Every blender-looking MCP entry, with `applies` = this session would load it."""
    problems, found = [], []
    explicit = bool(opts.claude_config)
    files = [(p, False) for p in opts.claude_config or []]
    if not explicit:
        base = os.environ.get("CLAUDE_CONFIG_DIR")
        files = [(os.path.join(base or os.path.expanduser("~"), ".claude.json"), False)]
        win = windows_home()
        if win:
            files.append((os.path.join(win, ".claude.json"), True))
    dirs = project_dirs(opts.project)
    for path, windows_side in files:
        data, problem = load_json(path)
        if problem:
            problems.append(problem)
        for name, spec in (data.get("mcpServers") or {}).items():
            if isinstance(spec, dict) and is_candidate(name, spec):
                e = describe(name, spec, "user", path, windows_side)
                e["applies"] = not windows_side
                found.append(e)
        for key, project in (data.get("projects") or {}).items():
            if not isinstance(project, dict):
                continue
            here = not windows_side and any(same_dir(key, d) for d in dirs)
            for name, spec in (project.get("mcpServers") or {}).items():
                if isinstance(spec, dict) and is_candidate(name, spec):
                    e = describe(name, spec, "local", path, windows_side)
                    e.update(applies=here, project=key)
                    found.append(e)
    shared = next((os.path.join(d, ".mcp.json") for d in dirs if os.path.isfile(os.path.join(d, ".mcp.json"))), None)
    if shared:
        data, problem = load_json(shared)
        if problem:
            problems.append(problem)
        for name, spec in (data.get("mcpServers") or {}).items():
            if isinstance(spec, dict) and is_candidate(name, spec):
                e = describe(name, spec, "project", shared, False)
                e["applies"] = True
                found.append(e)
    # A server of any scope can be switched off for the folder this session runs in.
    off = set()
    for path, windows_side in files:
        if not windows_side:
            for key, project in (load_json(path)[0].get("projects") or {}).items():
                if isinstance(project, dict) and any(same_dir(key, d) for d in dirs):
                    off.update(project.get("disabledMcpServers") or [])
    for e in found:
        e["disabled"] = not e["windows_side"] and e["name"] in off
    # Same name in several scopes: Claude Code uses local, then project, then user.
    rank = {"local": 0, "project": 1, "user": 2}
    winner = {}
    for e in sorted((e for e in found if e["applies"]), key=lambda e: rank[e["scope"]]):
        if e["name"] in winner:
            e["applies"] = False
        winner.setdefault(e["name"], e)
    return found, problems


# ---- Blender add-on ----

def blender_roots(opts):
    """Folders that hold per-version Blender user folders (or one such folder)."""
    if opts.blender_dir:
        return opts.blender_dir
    home = os.path.expanduser("~")
    roots = [os.path.join(home, ".config", "blender"),
             os.path.join(home, "Library", "Application Support", "Blender")]
    if os.environ.get("APPDATA"):
        roots.append(os.path.join(os.environ["APPDATA"], "Blender Foundation", "Blender"))
    win = windows_home()
    if win:
        roots.append(os.path.join(win, "AppData", "Roaming", "Blender Foundation", "Blender"))
    binary = os.environ.get("BLENDER")
    if binary:  # a portable Blender keeps add-ons beside the program
        base = os.path.dirname(os.path.realpath(binary))
        roots += [base, os.path.join(base, "portable")]
    return roots


def find_addons(opts):
    found, seen = [], set()
    tails = ["scripts/addons/*.py", "scripts/addons/*/__init__.py",
             "extensions/*/*/__init__.py", "extensions/*/*/*.py"]
    for root in blender_roots(opts):
        if not os.path.isdir(root):
            continue
        for tail in tails:
            for pattern in (os.path.join(glob.escape(root), tail), os.path.join(glob.escape(root), "*", tail)):
                for path in glob.glob(pattern):
                    real = os.path.realpath(path)
                    if real in seen:
                        continue
                    seen.add(real)
                    try:
                        with open(path, "rb") as f:
                            raw = f.read(4 * 1024 * 1024)
                    except OSError:
                        continue
                    text = raw.decode("utf-8", "replace")
                    info = re.search(r"bl_info\s*=\s*\{(.{0,800}?)\}", text, re.S)
                    if not info or not re.search(r"[\"']name[\"']\s*:\s*[\"'](MCP for Blender|Blender ?MCP)[\"']",
                                                 info.group(1), re.I):
                        continue
                    v = re.search(r"[\"']version[\"']\s*:\s*\(([\d,\s]+)\)", info.group(1))
                    blender = re.search(r"[\\/](\d+\.\d+)[\\/](?:scripts|extensions)[\\/]", path)
                    digest = hashlib.sha256(raw.replace(b"\r\n", b"\n")).hexdigest()
                    found.append({
                        "path": path, "blender": blender.group(1) if blender else "?",
                        "version": ".".join(p.strip() for p in v.group(1).split(",") if p.strip()) if v else "?",
                        "matches_pin": digest == ADDON_SHA256,
                    })
    return sorted(found, key=lambda a: a["path"])


# ---- the add-on's socket ----

def listeners(port):
    """Local addresses listening on the port, on this machine and (from WSL) also on Windows.
    None = a side could not be checked, which is never reported as closed."""
    out = []
    if os.name == "nt" or is_wsl():
        netstat = win_tool("netstat.exe")
        text = run([netstat, "-ano", "-p", "TCP"])
        if not text.strip():
            return None
        for line in (text + run([netstat, "-ano", "-p", "TCPv6"])).splitlines():
            parts = line.split()
            # A listener has no peer; the state column is translated on some systems.
            if len(parts) >= 4 and parts[2] in ("0.0.0.0:0", "[::]:0") and parts[1].endswith(":%d" % port):
                out.append(parts[1])
    if os.name != "nt":
        if shutil.which("ss"):
            for line in run(["ss", "-ltnH"]).splitlines():
                parts = line.split()
                if len(parts) >= 4 and parts[3].endswith(":%d" % port):
                    out.append(parts[3])
        elif shutil.which("lsof"):
            out += re.findall(r"TCP (\S+:%d) \(LISTEN\)" % port,
                              run(["lsof", "-nP", "-iTCP:%d" % port, "-sTCP:LISTEN"]))
        elif not is_wsl():
            return None
    return sorted(set(out))


def port_report(port):
    found = listeners(port)
    if found is None:
        return {"port": port, "state": "unknown", "addresses": []}
    exposed = [a for a in found if not re.match(r"(127\.|\[::1\]|localhost)", a)]
    state = "closed" if not found else ("open to the network" if exposed else "open")
    return {"port": port, "state": state, "addresses": found}


# ---- report ----

def detect(opts):
    entries, problems = claude_entries(opts)
    return {"pin": "%s==%s" % (PACKAGE, PIN), "entries": entries, "addons": find_addons(opts),
            "port": opts.port, "socket": None if opts.no_port else port_report(opts.port), "problems": problems}


def blockers(report):
    """Why live mode may not start. Empty = every check passed (the person still has to say yes)."""
    out = list(report["problems"])
    usable = [e for e in report["entries"] if e["applies"] and not e["disabled"]]
    if not usable:
        out.append("no Blender MCP server is configured for this session (see 'Propose installing it')")
    for e in usable:
        who = "MCP server '%s' (%s scope)" % (e["name"], e["scope"])
        if e["kind"] != "mcp-for-blender":
            out.append("%s is not a server this skill knows: do not use it" % who)
            continue
        if not e["pinned_ok"]:
            out.append("%s (%s %s) is not exactly 'uvx %s@%s'"
                       % (who, e["package"], e["version"] or "unpinned", PACKAGE, PIN))
        if e["remote_host"]:
            out.append("%s: BLENDER_HOST points at another machine" % who)
        if e["port"] and e["port"] != str(report["port"]):
            out.append("%s uses BLENDER_PORT %s: check that port (--port %s)" % (who, e["port"], e["port"]))
        for flag, state in e["flags"].items():
            if state != "on":
                out.append("%s: %s is %s" % (who, flag, state))
    if not report["addons"]:
        out.append("MCP for Blender add-on not found (portable Blender: pass --blender-dir)")
    for a in report["addons"]:
        if not a["matches_pin"]:
            out.append("add-on %s for Blender %s is not the one shipped with %s (another Blender than the one "
                       "you will use? narrow with --blender-dir): %s"
                       % (a["version"], a["blender"], PIN, a["path"]))
    if report["socket"] and report["socket"]["state"] == "open to the network":
        out.append("port %d is open to the network: untick Allow Remote Connections" % report["socket"]["port"])
    return out


def show(report):
    print("Blender MCP detection (pin: %s)" % report["pin"])
    if not report["entries"]:
        print("Claude Code: no Blender MCP server configured")
    for e in report["entries"]:
        where = "this session loads it" if e["applies"] and not e["disabled"] else \
            ("disabled here" if e["disabled"] else
             "Windows-side Claude Code, not this session" if e["windows_side"] else "not used by this session")
        what = "%s %s" % (e["package"], e["version"] or "(unpinned)") if e["package"] else "unrecognised server"
        print("Claude Code: '%s' [%s scope, %s] %s via %s" % (e["name"], e["scope"], where, what, e["command"]))
        print("  " + "; ".join("%s %s" % kv for kv in e["flags"].items()))
        print("  from %s%s" % (e["source"], " (project %s)" % e["project"] if e.get("project") else ""))
    if not report["addons"]:
        print("Blender add-on: not found")
    for a in report["addons"]:
        print("Blender add-on: MCP for Blender %s for Blender %s, %s the pin (installed; enabled or not is "
              "not readable from outside)\n  %s"
              % (a["version"], a["blender"], "matches" if a["matches_pin"] else "does NOT match", a["path"]))
    s = report["socket"]
    if s:
        print("Add-on socket: port %d %s%s" % (s["port"], s["state"],
                                               " (%s)" % ", ".join(s["addresses"]) if s["addresses"] else ""))
    for p in report["problems"]:
        print("Problem: " + p)
    why = blockers(report)
    print("Live mode: " + ("ready, if the person says yes" if not why else "not ready"))
    for w in why:
        print("  - " + w)


# ---- mode ----

def state_file():
    base = os.environ.get("BLENDER_SPECIALIST_HOME") or os.path.join(os.path.expanduser("~"), "blender-specialist")
    return os.path.join(base, "mode.json")


def read_mode():
    data, _ = load_json(state_file())
    return "live" if data.get("mode") == "live" else "headless"


def write_mode(mode):
    path = state_file()
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        json.dump({"mode": mode}, f)


def say_mode():
    if read_mode() == "live":
        print("Mode in use: blender-mcp LIVE (%s==%s, safe mode, telemetry off)." % (PACKAGE, PIN))
        print("Undo: press Disconnect in Blender (3D View sidebar, MCP for Blender tab), "
              "then: blender_mode.py headless")
    else:
        print("Mode in use: headless Blender (default). No live Blender is used.")
        print("Switch (ask the person first): blender_mode.py live --person-said-yes")


def main(argv=None):
    p = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    p.add_argument("command", choices=["detect", "status", "live", "headless", "port"])
    p.add_argument("--json", action="store_true")
    p.add_argument("--person-said-yes", action="store_true",
                   help="only after the person agreed in this terminal, this session")
    p.add_argument("--claude-config", action="append", help="read this file instead of the real .claude.json")
    p.add_argument("--project", default=os.getcwd(), help="folder Claude Code was started in")
    p.add_argument("--blender-dir", action="append", help="look for add-ons here instead of the usual folders")
    p.add_argument("--port", type=int, default=DEFAULT_PORT)
    p.add_argument("--no-port", action="store_true", help="skip the socket check")
    opts = p.parse_args(argv)

    if opts.command == "detect":
        report = detect(opts)
        if opts.json:
            report["live_blockers"] = blockers(report)
            print(json.dumps(report, indent=2))
        else:
            show(report)
        return 0
    if opts.command == "port":
        s = port_report(opts.port)
        print("port %d %s" % (s["port"], s["state"]))
        return {"closed": 0, "unknown": 3}.get(s["state"], 1)
    if opts.command == "headless":
        was = read_mode()
        write_mode("headless")
        say_mode()
        if was == "live":
            print("If Blender is still connected, press Disconnect there. To remove the server too: "
                  "claude mcp remove blender -s local (in the folder it was added in), and disable the add-on.")
        return 0
    if opts.command == "live":
        if not opts.person_said_yes:
            print("Not switched: ask the person first, then pass --person-said-yes.", file=sys.stderr)
            return 2
        why = blockers(detect(opts))
        if why:
            write_mode("headless")
            print("Not switched to live:", file=sys.stderr)
            for w in why:
                print("  - " + w, file=sys.stderr)
            say_mode()
            return 1
        write_mode("live")
    say_mode()
    return 0


if __name__ == "__main__":
    sys.exit(main())
