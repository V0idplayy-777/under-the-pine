# under the pine

## run it
1. `npm install`
2. `npx convex dev` (log in, makes a project, leave it running)
3. copy CONVEX_URL from `.env.local` into `config.js`
4. `npx serve .`

## ship it
1. `npx convex deploy`, put the PRODUCTION url in `config.js`
2. push to GitHub, then Settings > Pages > deploy from branch (main, root)

## real 3d models (optional)
Get Kenney's Holiday Kit (CC0): https://kenney.nl/assets/holiday-kit
Copy GLB files into `models/` as tree1.glb, tree2.glb, present1.glb, present2.glb, present3.glb.
Copy the kit's `Textures` folder into `models/` too.
