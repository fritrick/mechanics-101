import * as T from "./three.js";
export function software() {
  let domElement = document.createElement("canvas"),
    ctx = domElement.getContext("2d"),
    w,
    h,
    img,
    zbuf,
    pixels;
  const view = new T.Matrix4(),
    m = new T.Matrix4(),
    v = new T.Vector3(),
    c = new T.Color();
  function setSize(width, height) {
    let k = Math.min(1.6, 1550 / width);
    domElement.style.width = width + "px";
    domElement.style.height = height + "px";
    w = domElement.width = Math.round(width * k);
    h = domElement.height = Math.round(height * k);
    img = ctx.createImageData(w, h);
    pixels = new Uint32Array(img.data.buffer);
    zbuf = new Float32Array(w * h);
  }
  function tri(a, b, d, r, g, blue, metal) {
    let ux = b.x - a.x,
      uy = b.y - a.y,
      uz = b.z - a.z,
      vx = d.x - a.x,
      vy = d.y - a.y,
      vz = d.z - a.z;
    let nz = ux * vy - uy * vx;
    if (Math.abs(nz) < 0.001) return;
    let nx = uy * vz - uz * vy,
      ny = uz * vx - ux * vz,
      inv = Math.sign(nz) / Math.sqrt(nx * nx + ny * ny + nz * nz);
    let dx = -nx / nz,
      dy = -ny / nz;
    nx *= inv;
    ny *= inv;
    nz *= inv;
    let l = 0.65 - 0.24 * nx - 0.34 * ny + 0.28 * nz;
    let shine =
      metal *
      (112 * Math.pow(Math.max(0, 0.87 * nz - 0.48 * ny + 0.11 * nx), 20) +
        64 * Math.pow(1 - nz, 3) +
        33 * Math.cos(14 * ny + 3 * nx));
    let color =
      0xff000000 |
      (Math.min(255, Math.max(0, blue * l + shine)) << 16) |
      (Math.min(255, Math.max(0, g * l + shine)) << 8) |
      Math.min(255, Math.max(0, r * l + shine));
    if (a.y > b.y) {
      let t = a;
      a = b;
      b = t;
    }
    if (b.y > d.y) {
      let t = b;
      b = d;
      d = t;
    }
    if (a.y > b.y) {
      let t = a;
      a = b;
      b = t;
    }
    let end = Math.min(h, Math.ceil(d.y));
    for (let y = Math.max(0, Math.ceil(a.y)); y < end; y++) {
      let x1 = a.x + ((y - a.y) * (d.x - a.x)) / (d.y - a.y),
        x2 =
          y < b.y
            ? a.x + ((y - a.y) * (b.x - a.x)) / (b.y - a.y)
            : b.x + ((y - b.y) * (d.x - b.x)) / (d.y - b.y);
      let left = Math.max(0, Math.ceil(Math.min(x1, x2))),
        right = Math.min(w, Math.ceil(Math.max(x1, x2))),
        z = a.z + (left - a.x) * dx + (y - a.y) * dy;
      for (let j = y * w + left, stop = y * w + right; j < stop; j++, z += dx)
        if (z > zbuf[j]) {
          zbuf[j] = z;
          pixels[j] = color;
        }
    }
  }
  function render(scene, cam) {
    scene.updateMatrixWorld();
    cam.updateMatrixWorld();
    view.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    pixels.fill(0);
    zbuf.fill(-Infinity);
    let scale = (w * cam.zoom) / (cam.right - cam.left);
    scene.traverseVisible((o) => {
      if (!o.isMesh) return;
      let geo = o.geometry,
        pos = geo.attributes.position,
        idx = geo.index.array,
        pts = (geo.userData.points ??= Array.from(
          { length: pos.count },
          () => new T.Vector3(),
        ));
      m.multiplyMatrices(view, o.matrixWorld);
      for (let i = 0; i < pos.count; i++) {
        let t = pts[i].fromBufferAttribute(pos, i).applyMatrix4(m);
        t.x = (t.x + 1) * w * 0.5;
        t.y = (1 - t.y) * h * 0.5;
        t.z *= -50 * scale;
      }
      c.copy(o.material.color).convertLinearToSRGB();
      for (let i = 0; i < idx.length; i += 3)
        tri(
          pts[idx[i]],
          pts[idx[i + 1]],
          pts[idx[i + 2]],
          c.r * 255,
          c.g * 255,
          c.b * 255,
          o.material.metalness || 0,
        );
    });
    ctx.putImageData(img, 0, 0);
  }
  return { domElement, setSize, render, setPixelRatio() {} };
}
