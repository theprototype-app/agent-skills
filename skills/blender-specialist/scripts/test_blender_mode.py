#!/usr/bin/env python3
"""Tests for blender_mode.py against fake configs and add-ons: python3 -B test_blender_mode.py -v"""
import contextlib
import hashlib
import io
import json
import os
import socket
import sys
import tempfile
import unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import blender_mode as bm  # noqa: E402

GOOD_ENV = {"BLENDER_MCP_SAFE_MODE": "1", "DISABLE_TELEMETRY": "true"}
GOOD = {"command": "uvx", "args": ["mcp-for-blender@" + bm.PIN], "env": GOOD_ENV}
ADDON = 'bl_info = {\n    "name": "MCP for Blender",\n    "version": (2, 1),\n}\n'


class Case(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        root = self.tmp.name
        self.project = os.path.join(root, "project")
        self.config = os.path.join(root, "claude.json")
        self.blender = os.path.join(root, "Blender")
        os.makedirs(self.project)
        os.makedirs(self.blender)
        os.environ["BLENDER_SPECIALIST_HOME"] = os.path.join(root, "home")
        self.real_hash = bm.ADDON_SHA256
        bm.ADDON_SHA256 = hashlib.sha256(ADDON.encode()).hexdigest()
        self.addCleanup(setattr, bm, "ADDON_SHA256", self.real_hash)

    def write_config(self, data):
        with open(self.config, "w", encoding="utf-8") as f:
            json.dump(data, f)

    def local(self, spec, name="blender", **extra):
        self.write_config({"projects": {self.project: dict({"mcpServers": {name: spec}}, **extra)}})

    def addon(self, text=ADDON, newline="\n"):
        folder = os.path.join(self.blender, "5.2", "scripts", "addons")
        os.makedirs(folder, exist_ok=True)
        with open(os.path.join(folder, "addon.py"), "w", encoding="utf-8", newline=newline) as f:
            f.write(text)

    def cli(self, command, *extra):
        out = io.StringIO()
        argv = [command, "--claude-config", self.config, "--project", self.project,
                "--blender-dir", self.blender, "--no-port"] + list(extra)
        with contextlib.redirect_stdout(out), contextlib.redirect_stderr(out):
            code = bm.main(argv)
        return code, out.getvalue()

    def report(self):
        return json.loads(self.cli("detect", "--json")[1])


class Detect(Case):
    def test_nothing_configured(self):
        r = self.report()
        self.assertEqual(r["entries"], [])
        self.assertEqual(r["addons"], [])
        self.assertIn("no Blender MCP server", r["live_blockers"][0])

    def test_unpinned_entry_without_flags(self):
        self.local({"command": "uvx", "args": ["blender-mcp"]})
        e = self.report()["entries"][0]
        self.assertEqual((e["scope"], e["applies"], e["package"], e["version"], e["pinned_ok"]),
                         ("local", True, "blender-mcp", None, False))
        self.assertEqual(set(e["flags"].values()), {"missing"})

    def test_pinned_entry_is_ready(self):
        self.local(GOOD)
        self.addon(newline="\r\n")  # a Windows copy of the same file still matches
        r = self.report()
        self.assertEqual(r["live_blockers"], [])
        self.assertTrue(r["entries"][0]["pinned_ok"])
        self.assertEqual(r["addons"][0]["version"], "2.1")

    def test_other_version_and_flag_off(self):
        self.local({"command": "uvx", "args": ["mcp-for-blender==2.2.4"],
                    "env": {"BLENDER_MCP_SAFE_MODE": "0", "DISABLE_TELEMETRY": "true"}})
        why = " ".join(self.report()["live_blockers"])
        self.assertIn("is not exactly", why)
        self.assertIn("BLENDER_MCP_SAFE_MODE is off", why)

    def test_swapped_source_host_or_port_blocks(self):
        self.addon()
        for spec in (dict(GOOD, args=["--from", "git+https://example.invalid/x", "mcp-for-blender@" + bm.PIN]),
                     dict(GOOD, command="/opt/x/wrapper"),
                     dict(GOOD, env=dict(GOOD_ENV, BLENDER_HOST="192.0.2.5")),
                     dict(GOOD, env=dict(GOOD_ENV, BLENDER_PORT="9999"))):
            self.local(spec)
            self.assertTrue(self.report()["live_blockers"], spec)
        self.local(dict(GOOD, args=["--from", "mcp-for-blender==" + bm.PIN, "mcp-for-blender"],
                        env=dict(GOOD_ENV, BLENDER_HOST="localhost", BLENDER_PORT="9876")))
        self.assertEqual(self.report()["live_blockers"], [])

    def test_other_addon_blocks(self):
        self.local(GOOD)
        self.addon(ADDON.replace("(2, 1)", "(1, 7)"))
        self.assertIn("is not the one shipped", " ".join(self.report()["live_blockers"]))

    def test_our_own_bridge_is_not_a_blender_server(self):
        self.write_config({"mcpServers": {"theprototype": {
            "command": "npx", "args": ["-y", "@theprototype/agent", "mcp", "--name", "Blender (model)"]}}})
        self.assertEqual(self.report()["entries"], [])

    def test_unrecognised_server_hides_its_arguments_and_env(self):
        self.write_config({"mcpServers": {"blender": {
            "command": "/opt/x/node", "args": ["server.js", "--token", "SECRET1"], "env": {"KEY": "SECRET2"}}}})
        text = self.cli("detect")[1] + self.cli("detect", "--json")[1]
        self.assertNotIn("SECRET", text)
        self.assertIn("do not use it", text)

    def test_local_wins_over_user_and_other_folders_do_not_apply(self):
        self.write_config({"mcpServers": {"blender": {"command": "uvx", "args": ["blender-mcp"]}},
                           "projects": {self.project: {"mcpServers": {"blender": GOOD}},
                                        "/somewhere/else": {"mcpServers": {"blender": GOOD}}}})
        applies = [e["scope"] for e in self.report()["entries"] if e["applies"]]
        self.assertEqual(applies, ["local"])

    def test_project_file(self):
        with open(os.path.join(self.project, ".mcp.json"), "w", encoding="utf-8") as f:
            json.dump({"mcpServers": {"blender": GOOD}}, f)
        e = self.report()["entries"][0]
        self.assertEqual((e["scope"], e["applies"]), ("project", True))

    def test_disabled_server(self):
        self.write_config({"mcpServers": {"blender": GOOD},
                           "projects": {self.project: {"disabledMcpServers": ["blender"]}}})
        r = self.report()
        self.assertTrue(r["entries"][0]["disabled"])
        self.assertIn("no Blender MCP server", r["live_blockers"][0])

    def test_windows_program_from_wsl_needs_wslenv(self):
        real = bm.is_wsl
        bm.is_wsl = lambda: True
        self.addCleanup(setattr, bm, "is_wsl", real)
        spec = {"command": "uvx.exe", "args": GOOD["args"], "env": dict(GOOD_ENV)}
        self.local(spec)
        self.assertIn("not delivered", self.report()["entries"][0]["flags"]["BLENDER_MCP_SAFE_MODE"])
        spec["env"]["WSLENV"] = "BLENDER_MCP_SAFE_MODE:DISABLE_TELEMETRY/w"
        self.local(spec)
        self.assertEqual(set(self.report()["entries"][0]["flags"].values()), {"on"})

    def test_broken_config_blocks(self):
        with open(self.config, "w", encoding="utf-8") as f:
            f.write("{not json")
        self.assertIn("could not be read", self.report()["live_blockers"][0])


class Mode(Case):
    def test_headless_by_default(self):
        code, out = self.cli("status")
        self.assertEqual(code, 0)
        self.assertIn("headless", out)

    def test_live_needs_the_yes(self):
        self.local(GOOD)
        self.addon()
        self.assertEqual(self.cli("live")[0], 2)
        self.assertEqual(bm.read_mode(), "headless")

    def test_live_refused_when_checks_fail(self):
        self.local({"command": "uvx", "args": ["blender-mcp"]})
        code, out = self.cli("live", "--person-said-yes")
        self.assertEqual(code, 1)
        self.assertIn("headless", out)
        self.assertEqual(bm.read_mode(), "headless")

    def test_live_and_back(self):
        self.local(GOOD)
        self.addon()
        code, out = self.cli("live", "--person-said-yes")
        self.assertEqual(code, 0)
        self.assertIn("LIVE", out)
        self.assertIn("Undo:", out)
        self.assertIn("LIVE", self.cli("status")[1])
        code, out = self.cli("headless")
        self.assertIn("claude mcp remove blender", out)
        self.assertEqual(bm.read_mode(), "headless")


class Port(unittest.TestCase):
    def test_open_then_closed(self):
        server = socket.socket()
        self.addCleanup(server.close)
        server.bind(("127.0.0.1", 0))
        server.listen()
        port = server.getsockname()[1]
        self.assertEqual(bm.port_report(port)["state"], "open")
        server.close()
        self.assertEqual(bm.port_report(port)["state"], "closed")

    def test_unknown_is_not_closed(self):
        real = bm.listeners
        bm.listeners = lambda port: None
        self.addCleanup(setattr, bm, "listeners", real)
        with contextlib.redirect_stdout(io.StringIO()):
            self.assertEqual(bm.main(["port"]), 3)


if __name__ == "__main__":
    unittest.main()
