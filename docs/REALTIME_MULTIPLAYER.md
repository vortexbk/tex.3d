# TEX 3D real-time collaboration architecture

## Target experience

One project room supports three simultaneous participants: one host and up to two invited editors. Each participant sees remote presence, selections, object transforms, material changes, world assets and timeline edits.

## Recommended architecture

- **Frontend:** React + Three.js (the existing editor and new Game Engine mode).
- **Shared document:** Yjs `Y.Doc`, with maps for scene objects, project settings, timeline tracks and room metadata.
- **Transport:** `y-websocket` over WSS. Deploy this separately from GitHub Pages (for example, a small Node service on a WebSocket-capable host).
- **Identity and room access:** Supabase Auth + database tables for projects, room membership, invite tokens and roles.
- **Persistence:** Supabase Postgres for project metadata and snapshots; periodically store Yjs document updates/snapshots in object storage or a database table.
- **Presence:** Yjs Awareness for participant name, color, active selection, cursor ray and current editor mode.

## Shared document shape

```js
// Conceptual Yjs schema
const scene = ydoc.getMap('sceneObjects'); // objectId -> serializable object record
const settings = ydoc.getMap('projectSettings');
const timeline = ydoc.getMap('timelineTracks');
const awareness = provider.awareness; // ephemeral user presence, not persisted
```

Each object record should contain only serializable data: `id`, `name`, `kind`, `parentId`, `position`, `rotation`, `scale`, material parameters and asset references. Do not sync Three.js class instances, geometries, materials or WebGL resources.

## Synchronization rules

1. On room join, connect to the room's Yjs document and hydrate the Three.js scene from the shared object map.
2. When a local user creates, deletes, renames or transforms an object, write a small record update to the Yjs map.
3. Observe remote Yjs map changes and apply them to the matching Three.js objects without writing the same change back (use an `applyingRemoteChange` guard).
4. Use Awareness for cursors, selections and user colors. Presence should expire automatically when a client disconnects.
5. Use object-level edit leases or short-lived locks for high-conflict operations such as simultaneous mesh editing. Simple transforms can use last-write-wins initially.
6. Persist periodic snapshots and reconnect from the latest snapshot plus subsequent Yjs updates.
7. Enforce room membership and editor/viewer permissions on the server. Never trust a room ID or role sent only by the browser.

## Multiplayer game preview

For the first version, synchronize the editor scene and the game preview's authored world. Do not stream high-frequency character movement through the durable scene map. If users later need to play together, add a separate authoritative game-session channel with server-validated player transforms, input throttling and physics ownership. Keep editor collaboration and live gameplay networking as separate systems.

## Suggested implementation milestones

1. Add Supabase sign-in, project records and room membership (`host`, `editor`, `viewer`).
2. Add a WebSocket/Yjs service with authenticated room authorization and persistence.
3. Replace local-only scene mutations with commands that update both Three.js and the Yjs scene map.
4. Add Awareness cursors, participant list, selection outlines and presence indicators.
5. Add reconnect handling, snapshot persistence, conflict tests and a three-browser test suite.
6. Add a separate multiplayer play-session service only if simultaneous in-game character play is required.

## Deployment note

GitHub Pages is static hosting. Keep the frontend on GitHub Pages, but deploy the WebSocket service and database separately. Configure the frontend with public service URLs through Vite environment variables (for example `VITE_COLLAB_WS_URL` and `VITE_SUPABASE_URL`). Keep service-role keys and server secrets out of frontend code.
