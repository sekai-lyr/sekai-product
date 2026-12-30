# Summon background — 2026-12-08

Generated with the built-in image_gen tool; no reference video frame was used as a source image.

Runtime asset: `SekaiGame/src/main/resources/static/assets/summon/moonlit-clearing-v1.webp`. The original generated PNG is retained in the Codex generated_images directory. The PNG was converted to WebP without compositional changes.

## Exact generation prompt

Use case: photorealistic-natural. Asset type: wide cinematic environment matte background for a browser game's moonlit card-summoning landing scene, landscape 16:9. Generate an ORIGINAL photorealistic empty environment, not an illustration or low-poly scene: a natural rocky grass clearing at night on a remote highland plateau, damp dense short grass, irregular real dark slate rocks, exposed brown earth, subtle low ground mist, deep blue cloudy sky, softly luminous moon in upper right. Camera low, about 1.7 meters above the ground, looking slightly downward across the clearing, 28mm cinema lens. The horizon is around 55 percent of image height; foreground ground fills bottom 45 percent with convincing close grass and wet rock microtexture. Leave the middle and middle-right foreground OPEN and level for compositing upright glowing game cards; do NOT include cards, portals, magic circles, objects, people, buildings, text, logos, borders, or watermark. Lighting: believable moonlight from upper right, dark teal ambient light, dim pale cyan spill gently illuminating an empty patch at x=60 percent y=73 percent, but NO bright light source or visible magic. Distant mountain silhouettes and sparse rocky outcrops at left and right edges. Atmospheric perspective and photographic realism, natural rough surfaces, realistic shadows, controlled highlights, dramatic but readable terrain. This is a background plate only, not a screenshot or UI.

## Runtime motion

The bitmap is an environment plate, not a prerecorded animation. The existing scene timeline drives sky crop tracking, ground-camera projection and zoom, two cloud/mist layers moving at different speeds, projected contact shadows and energy spill at each card base. Card lower edges now land at ground height. Before the image loads, the procedural scene remains a fallback. Image callbacks are cleared on cancellation.
