# TEX 3D

A browser-based 3D scene editor prototype built with React, Vite and Three.js.

## Run locally

1. Install Node.js 20+.
2. In this folder run `npm install`.
3. Run `npm run dev` and open the local URL shown by Vite.
4. For a production build run `npm run build`.

## Included

- Live Three.js viewport with perspective camera, orbit/pan/zoom, grid, lighting and shadows.
- Add primitives, select objects, move/rotate/scale with transform gizmos, duplicate and delete.
- Scene outliner with visibility toggles.
- Object transforms and material color/metalness/roughness controls.
- Timeline frame control, transform keyframes and playback interpolation.
- Save to browser local storage, import/export `.tex3d.json`, and PNG viewport capture.
- Solid, material and wireframe viewport modes.

## Notes

This is a functional starter application, not a full Blender replacement. Advanced sculpting, mesh editing, UV tools, physically based texture maps, production rendering, undo history, and multi-track animation are not implemented yet. The Text quick-add currently creates a placeholder primitive and should be replaced with a text geometry workflow before production use.
