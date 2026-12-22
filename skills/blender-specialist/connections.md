# Blender connections compared (checked 2026-12-04)

| | A. Headless `--background --python` (default) | B. MCP for Blender (community) | C. Blender Lab MCP server (official) |
|---|---|---|---|
| Licence | Blender: GPL | 2.4.1: GPL-3.0-or-later | GPL-3.0-or-later (secondary sources) |
| Maintenance | Part of Blender itself, LTS releases | Active, one lead author; `blender-mcp` is now `mcp-for-blender` | Blender project, young; Blender 5.1+ (secondary sources) |
| Extra to install | Nothing | Add-on + Python server (`uvx`) | Add-on + server |
| Listening port | None | Socket on localhost:9876, no authentication or encryption (its README) | Add-on bridge; port and authentication not checked |
| Runs arbitrary Python | Only scripts this session writes, kept on disk | Yes by default; optional safe mode in the server, off by default | Yes; Blender warns it runs model-written code without guards (search excerpt) |
| Known issues | None specific | CVE-2026-10688 (code injection, `execute_blender_code`) | None looked up |
| Live view / hand edits | No (preview renders instead) | Yes | Yes |

**Why A is the default:** this role takes requests from messages, runs unattended and only has to hand back a file. A needs no
install, opens no port, starts from factory settings with a throwaway profile (so the live add-on is not even loaded), and leaves
a script that repeats the result. B earns its risk when a person sits at Blender and watches: this skill offers it then, and asks
first. C is not offered: `blender_mode.py` treats it as unrecognised.

**What A does not give:** it is not a sandbox. The script runs with this user's rights; `--offline-mode` asks Blender and
add-ons to stay offline but does not stop Python from using the network or the disk. The protection is that only this session
writes the scripts, and Claude Code's permission prompts. Do not switch those off for this role.

## blender-mcp live: the pinned version
Read from the published `mcp-for-blender` **2.4.1** wheel on 2026-12-04 (sha256
`3b59120c38bdf7114fd215e3995dee2a8f34974a71e49eda5c2727cd879ea265`). Not run against a live Blender yet.

- **Pin:** `mcp-for-blender@2.4.1`, started as plain `uvx` with nothing else (live mode is refused otherwise). Its own dependencies are not pinned. The add-on is the copy inside the same package
  (it says version 2.1); the project's `main` branch copy is not pinned.
- **`BLENDER_MCP_SAFE_MODE=1`:** the server checks the code the model sends. The add-on does not: any local process that reaches
  the socket runs what it likes. So the add-on stays disconnected whenever no request is running.
- **`DISABLE_TELEMETRY=true`:** turns off the server's telemetry. In the add-on, leave **Allow Telemetry** unticked (the default).
- **Auto-connect:** the add-on starts its socket when Blender starts, and its panel has no switch for that. Press **Disconnect**.
- **Update check:** at startup the add-on asks GitHub for a newer copy. Do not press **Update addon**. Starting Blender with
  `BLENDERMCP_NO_UPDATE_CHECK=1` skips the check.
- Do not use the package's `setup` or `update` commands: they change client settings and leave the pin.

## Installing it (the person runs or OKs each step)
1. Install `uv` if `uvx` is missing: <https://docs.astral.sh/uv/getting-started/installation/>.
2. Add the server for the specialist's folder only. Take the line that matches where Claude Code and Blender run:
```bash
cd ~/blender-specialist
# Claude Code and Blender on the same Linux or macOS machine
claude mcp add blender -s local -e BLENDER_MCP_SAFE_MODE=1 -e DISABLE_TELEMETRY=true -- uvx mcp-for-blender@2.4.1
# Claude Code in WSL, Blender on Windows (uv installed on Windows). WSLENV carries the two flags to the Windows program;
# without it they are silently lost.
claude mcp add blender -s local -e BLENDER_MCP_SAFE_MODE=1 -e DISABLE_TELEMETRY=true \
  -e WSLENV=BLENDER_MCP_SAFE_MODE:DISABLE_TELEMETRY -- uvx.exe mcp-for-blender@2.4.1
```
   An older or unpinned entry with the same name in that folder: remove it first (`claude mcp remove blender -s local`), only
   if the person agrees. An entry in another folder or another Claude Code install is theirs: report it, leave it.
3. With Blender closed, install the matching add-on (run on the machine Blender is on; on Windows in PowerShell). It writes
   into Blender's add-on folder and replaces an older MCP for Blender add-on there, keeping a backup:
```bash
uvx mcp-for-blender@2.4.1 install-addon --addons-dir "<Blender user folder>/5.2/scripts/addons"
```
4. In Blender: Edit > Preferences > Add-ons, enable **MCP for Blender**. Leave **Allow Telemetry** and
   **Allow Remote Connections** unticked. In the 3D View sidebar (`N`), MCP for Blender tab, press **Disconnect**.
5. Restart this Claude Code session so the tools load, then `blender_mode.py detect`.

**Undo:** press **Disconnect**; `blender_mode.py headless`; `claude mcp remove blender -s local` in `~/blender-specialist/`;
disable or remove the add-on in Blender's preferences.

## For a team demo: headless
Recommended for the first team session, also on a machine with a strong GPU: the person is talking to the voice assistant and
looking at the scene, not at Blender, so live mode adds an open socket and buys nothing. Offer live only when they ask to watch
or to edit by hand.

## After a Blender MCP was removed from Claude Code
Removing the server entry does not remove the add-on. `detect` then reports "no Blender MCP server configured" and still lists
the add-on (often an older one that does not match the pin). An enabled add-on opens its socket every time Blender starts, with
nothing on the other side that checks what is sent. Tell the person, and propose (they do it): Edit > Preferences > Add-ons,
untick or remove **MCP for Blender**. Headless mode is not affected either way: factory startup does not load it.

## What detection reads
`blender_mode.py detect` reads `.claude.json` (this install's, and from WSL the current Windows user's), the folder's
`.mcp.json`, Blender's add-on folders and the list of listening ports. It prints no other servers' settings. It cannot tell
whether an add-on is enabled, and does not look at other MCP clients. For a portable Blender or another add-on folder, set
`BLENDER` or pass `--blender-dir <folder>`.

## A live export that passes safe mode
```python
import bpy

job = r"<job folder as Blender sees it>"   # WSL driving Windows: the output of wslpath -w
made = bpy.data.collections.new("blender-specialist-crystal")
bpy.context.scene.collection.children.link(made)
mesh = bpy.data.meshes.new("shard")
mesh.from_pydata([(0.06, 0, 0), (0, 0.06, 0), (-0.06, 0, 0), (0, -0.06, 0), (0, 0, 0.35)], [],
                 [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4), (3, 2, 1, 0)])
shard = bpy.data.objects.new("shard", mesh)
made.objects.link(shard)
for o in bpy.context.selected_objects:
    o.select_set(False)
shard.select_set(True)
bpy.ops.export_scene.gltf(filepath=job + "/crystal.glb", export_format="GLB", use_selection=True)
```
The headless scripts are not written for it: safe mode refuses imports such as `argparse`.

Column C comes from search results (blender.org refused automated reading; tried again on 2026-12-22, same refusal). Read
the official page yourself before relying on that column.

## Another live option: rust-blender-mcp 0.6.0 (a separate project)
<https://github.com/EL4CTEO/rust-blender-mcp> (Apache-2.0, first public 2026-12-03), pinned at tag `v0.6.0` (commit
`5eea211`). It is newer than mcp-for-blender and has had less outside review. This repository has **not** finished a security
review of it, so it is an option the person may choose, not a recommendation over column B. `blender_mode.py` does not
detect or manage it, so the specialist's gateway does not use it.

**What was checked (2026-12-22, parts of the source plus a trial on Linux with Blender 5.2.6, factory settings, a separate
profile and no network):**
- With `--exec off` the server refused a script. A GLB export, import and export round trip worked with the typed tools.
- A search of the source found no telemetry and no self-update. It was a search, not a full read.
- Network use found in the source: the `assets` tool (Poly Haven, Sketchfab, Poly Pizza, only when called; the last two need
  the person's own key), and a fetch of the bridge library from the GitHub release, checked against a SHA-256, when it is not
  beside the server. The release archive ships it beside the server.

**Know before choosing it:**
- The default is `--exec guarded`. Always set **`--exec off`**. `guarded` is the person's own choice, `full` is never set by an
  agent. Its authors say guarded mode "is not a sandbox", and it does not stop scripts writing files.
- `exec` mode is chosen by the client that connects, not by the Blender extension. It limits this agent's server, not another
  program of the same user that connects with its own settings.
- With `exec` off the typed tools still change the scene and open, save, import and export files at paths they are given.
  `--read-only` refuses all of those.
- It listens on a local socket with a token. Never set `BMCP_TCP_LISTEN` (the token travels unencrypted).

**Install (the person does it, not the agent):** download the v0.6.0 archive for your system and `SHA256SUMS` from the
[release page](https://github.com/EL4CTEO/rust-blender-mcp/releases/tag/v0.6.0), check it (`sha256sum -c --ignore-missing
SHA256SUMS`), unpack, then:
```bash
./rust-blender-mcp install --blender <path to blender>     # adds the "Blender MCP (Rust)" extension
claude mcp add blender-rust -s local -- <full path>/rust-blender-mcp --exec off
```
Do not install it unpinned. Undo: `claude mcp remove blender-rust -s local`, then `rust-blender-mcp uninstall`.

Sources: <https://github.com/ahujasid/mcp-for-blender>, <https://pypi.org/project/mcp-for-blender/2.4.1/>,
<https://www.blender.org/lab/mcp-server/>, <https://www.sentinelone.com/vulnerability-database/cve-2026-10688/>
