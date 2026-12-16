# Unreal Engine 5.9 <-> Claude bridge

UE 5.9's built-in Unreal MCP (http://127.0.0.1:8000/mcp) requires `params._meta` {protocolVersion, clientCapabilities}
on every message; `mcp-remote` only sends it on initialize, so it fails. `ue_mcp_bridge.js` adds it to every message.

PC copy: `C:\Users\user\Documents\NiZ_tools\ue_mcp_bridge.js`. Claude desktop config:

    "unreal": { "command": "node", "args": ["C:\\Users\\user\\Documents\\NiZ_tools\\ue_mcp_bridge.js", "http://127.0.0.1:8000/mcp"] }

Unreal must be open with a project (server starts with the editor). Test project: Documents\Unreal Projects\NiZ_Lab.
