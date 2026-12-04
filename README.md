# TEX 3D

A browser-based 3D scene editor with an experimental playable Game Engine mode.

## Run locally

1. Install Node.js 20+.
2. In this folder run `npm install`.
3. Run `npm run dev` and open the local URL shown by Vite.
4. For a production build run `npm run build`.

## Existing 3D editor

- Three.js viewport with perspective camera, orbit/pan/zoom, grid, lighting and shadows.
- Add primitives, select objects, move/rotate/scale with transform gizmos, duplicate and delete.
- Scene outliner with visibility toggles.
- Object transforms and material color/metalness/roughness controls.
- Timeline frame control, transform keyframes and playback interpolation.
- Save to browser local storage, import/export `.tex3d.json`, and PNG viewport capture.

## New Game Engine mode (prototype)

- Switch between Modeling and Game Engine workspace modes.
- Create a basic controllable capsule character in the scene.
- Third-person follow camera and first-person camera modes.
- WASD / arrow-key movement, Shift sprint and Space jump.
- World Builder quick-add assets: terrain, trees, rocks, buildings and a simple vehicle.
- World assets are Three.js scene objects and can be selected/transformed in the editor.

## Important scope notes

This is an early game-engine prototype, not a replacement for Unreal Engine. The character controller currently has basic ground clamping rather than a full collision/physics solver. There is no terrain sculpting, skeletal rig editor, navmesh, visual scripting, packaging/export pipeline, or production-grade renderer yet.

The earlier starter project did **not** contain a multiplayer backend. Real-time three-person collaboration is therefore not active in this build. See `docs/REALTIME_MULTIPLAYER.md` for the recommended architecture and implementation sequence. GitHub Pages can host the frontend, but a separate WebSocket service and authenticated project storage are required for live collaboration.
