# Images and scene textures · v0.0.13b

The client generates its 3D images locally. The lamp uses one 712-byte SVG data URL inside the production CSS. Neither the lamp nor the scene textures require a separate image download.

## Sharing the passage artwork

The six passage planes in the reusable library scene now share one material and one canvas. Aleph keeps six different numerals. Each scene shares one plane geometry across its six doors. The meshes retain independent positions, labels, visibility and picking IDs. A future door-specific tint would require a separate material.

| Generated resource | v0.0.12b | With sharing |
|---|---:|---:|
| Aleph maps (sky, paving, water, six doors) | 9 | 9 |
| Library maps (paving and passages) | 7 | 2 |
| Total RGBA bytes at 128 × 128 × 4 per map | 1,048,576 | 720,896 |
| Door materials | 12 | 7 |
| Door geometries | 12 | 2 |
| Door attribute and index bytes | 1,680 | 280 |

The five removed maps save 320 KiB of pixel data per complete set (31.25%). This is a calculation from canvas dimensions. WebGL uploads visible resources on demand. Driver padding, browser backing stores and physical GPU memory were outside this count. Nearest filtering and disabled mipmaps remain unchanged. Sharing leaves the draw count unchanged.

In isolated Vite 8.4.4 production builds with only this change, the JS bundle grew from 147,042 to 147,055 bytes using Node 26.7.0 `gzipSync` at level 6. The 13 extra compressed bytes buy the reduction in generated resources.

## Regression check

Headless Chromium 155.0.8059.79 matched all twelve door canvases byte for byte against the previous version using `getImageData(0, 0, 128, 128)`. A separate Node comparison matched the drawing commands, transforms, IDs and labels. These checks cover source images and scene objects before rendering.

To repeat the resource check, run `npm run dev` in `client/`, pause in `src/main.ts` just after both scenes are created and run this in the debugger console.

```js
for (const scene of [lobby, room]) {
  const doors = scene.children.filter(o => o.userData.door !== undefined)
  const maps = new Set()
  if (scene.background?.isTexture) maps.add(scene.background)
  scene.traverse(o => { if (o.material?.map) maps.add(o.material.map) })
  console.assert(maps.size === (scene === lobby ? 9 : 2))
  console.assert(doors.length === 6 && new Set(doors.map(o => o.geometry)).size === 1)
  console.assert(new Set(doors.map(o => o.material)).size === (scene === lobby ? 6 : 1))
  console.log([...maps].reduce((n, m) => n + m.image.width * m.image.height * 4, 0))
}
```

Expect 589,824 and 131,072 bytes with no assertion failures.
