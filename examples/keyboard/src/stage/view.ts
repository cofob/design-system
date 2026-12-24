import type { Configuration } from "../config/options";
import type { Key } from "../layout/layout";
import { getHalves } from "../layout/layout";
import {
  createGeometry,
  createProgram,
  createShadowMap,
  createTexture,
  INSTANCE_FLOATS,
  type Geometry,
} from "./gl";
import {
  lookAt,
  multiply,
  normalize,
  orthographic,
  perspective,
  rotate,
  transform,
  type Mat4,
  type Vec3,
} from "./math";
import { createCache } from "./cache";
import type { Mesh } from "./meshes";
import {
  createScene,
  layers,
  type LayerId,
  type Motion,
  type Part,
  type Scene,
  type TargetName,
} from "./scene";
import {
  groundFragment,
  groundVertex,
  materialIds,
  objectFragment,
  objectVertex,
  shadowFragment,
} from "./shaders";
import { ATLAS_CELLS, drawContactShadow, TEXTURE_SPAN } from "./textures";

/** Where the camera looks. Angles are in degrees. */
export interface Pose {
  yaw: number;
  /** 0 is the height of the table, 90 is from above. */
  pitch: number;
  /** 1 shows the whole keyboard. */
  zoom: number;
  /** Center of the picture: millimeters from the center of the keyboard, or the name of a part. */
  target: Vec3 | TargetName;
  explode: number;
  /** Parts of the canvas that other content covers, from 0 to 1. */
  inset: { left: number; right: number; top: number; bottom: number };
}

export type LabelPositions = Record<LayerId, { x: number; y: number }>;

interface Drawable extends Part {
  geometry: Geometry;
  map?: WebGLTexture;
}

const FIELD_OF_VIEW = (26 * Math.PI) / 180;
const SUN: Vec3 = normalize([-0.42, 0.8, -0.38]);
const SHADOW_SIZE = 2048;

/** Sharp on all screens, but not more than 9 million pixels, which is a bit more than a 4K screen. */
const getPixelRatio = (area: number) =>
  Math.min(2, devicePixelRatio, Math.max(1, Math.sqrt(9_000_000 / area)));

/** Draws the keyboard. It draws only while something changes and the canvas is in the viewport. */
export class KeyboardView {
  onFrame?: (labels: LabelPositions, explode: number) => void;
  reducedMotion = false;

  private gl: WebGL2RenderingContext;
  private objects;
  private shadows;
  private ground;
  private groundArray;
  private shadowMap;
  private contactMap?: WebGLTexture;
  private scene?: Scene;
  private drawables: Drawable[] = [];
  private cache = createCache();
  private geometries = new Map<Mesh, Geometry>();
  private textures = new Map<HTMLCanvasElement, WebGLTexture>();
  private lights = { dark: 0, goal: 0 };
  private values?: number[];
  private pose?: Pose;
  private turned = { yaw: 0, pitch: 0 };
  private depths = new Map<string, { value: number; goal: number }>();
  private frame = 0;
  private lastTime = 0;
  private visible = true;
  private camera: Mat4 = [];
  private eye: Vec3 = [0, 0, 0];
  private configuration?: Configuration;

  constructor(private canvas: HTMLCanvasElement | OffscreenCanvas) {
    const gl = canvas.getContext("webgl2", {
      antialias: true,
      premultipliedAlpha: true,
    }) as WebGL2RenderingContext | null;
    if (!gl) throw new Error("WebGL 2 is not available.");
    this.gl = gl;
    this.objects = createProgram(gl, objectVertex, objectFragment);
    this.shadows = createProgram(gl, objectVertex, shadowFragment);
    this.ground = createProgram(gl, groundVertex, groundFragment);
    this.shadowMap = createShadowMap(gl, SHADOW_SIZE);
    this.groundArray = gl.createVertexArray();
    gl.bindVertexArray(this.groundArray);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    const size = 1400;
    const corners = [-size, 0, -size, size, 0, -size, -size, 0, size, size, 0, size];
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(corners), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);
    gl.enable(gl.DEPTH_TEST);
  }

  configure(configuration: Configuration) {
    const { gl } = this;
    const layoutChanged = this.configuration?.layout !== configuration.layout;
    this.configuration = configuration;
    this.scene = createScene(configuration, this.cache);
    this.drawables = this.scene.parts.map((part) => ({
      ...part,
      geometry: this.getGeometry(part.mesh),
      map: part.texture && this.getTexture(part.texture),
    }));
    this.deleteUnused();
    if (layoutChanged) {
      if (this.contactMap) gl.deleteTexture(this.contactMap);
      this.contactMap = createTexture(gl, drawContactShadow(getHalves(configuration.layout)[0]));
    }
    this.request();
  }

  setDark(dark: boolean) {
    this.lights.goal = dark ? 1 : 0;
    if (!this.values) this.lights.dark = this.lights.goal;
    this.request();
  }

  setPose(pose: Pose) {
    this.pose = pose;
    this.request();
  }

  /** Turns the keyboard in addition to the pose. */
  turn(yaw: number, pitch: number) {
    this.turned.yaw += yaw;
    this.turned.pitch += pitch;
    this.request();
  }

  resetTurn() {
    this.turned = { yaw: 0, pitch: 0 };
    this.request();
  }

  press(code: string, down: boolean) {
    const depth = this.depths.get(code) ?? { value: 0, goal: 0 };
    depth.goal = down ? 1 : 0;
    this.depths.set(code, depth);
    this.request();
  }

  releaseAll() {
    for (const depth of this.depths.values()) depth.goal = 0;
    this.request();
  }

  setVisible(visible: boolean) {
    this.visible = visible;
    this.request();
  }

  request() {
    if (this.frame || !this.visible) return;
    this.lastTime = 0;
    this.frame = requestAnimationFrame(this.tick);
  }

  destroy() {
    cancelAnimationFrame(this.frame);
    this.visible = false;
    this.drawables = [];
    this.deleteUnused();
  }

  /** For a view that is used one time. A browser allows only a few contexts. */
  loseContext() {
    this.gl.getExtension("WEBGL_lose_context")?.loseContext();
  }

  /** The key at a point of the canvas in CSS pixels. */
  findKey(x: number, y: number): string | undefined {
    if (!this.scene || !this.values) return;
    const { width, height } = this.getSize();
    const point = [(x / width) * 2 - 1, 1 - (y / height) * 2];
    let result: { code: string; distance: number } | undefined;
    for (const key of this.scene.halves.flatMap((half) => half.keys)) {
      const matrix = this.scene.getKeyMatrix(key, this.getMotion());
      const corners = [
        [-8.4, -8.4],
        [8.4, -8.4],
        [8.4, 8.4],
        [-8.4, 8.4],
      ].map(([dx, dz]) => {
        const [wx, wy, wz] = transform(matrix, [dx, 6, dz]);
        const [cx, cy, , w] = transform(this.camera, [wx, wy, wz]);
        return { x: cx / w, y: cy / w, w };
      });
      const sides = corners.map((corner, index) => {
        const next = corners[(index + 1) % 4];
        return (next.x - corner.x) * (point[1] - corner.y) - (next.y - corner.y) * (point[0] - corner.x) > 0;
      });
      const inside = sides.every((side) => side === sides[0]);
      if (inside && corners[0].w < (result?.distance ?? Infinity))
        result = { code: key.code, distance: corners[0].w };
    }
    return result?.code;
  }

  /** Draws one picture of a pose, for example for a file. */
  drawPicture(pose: Pose) {
    this.pose = pose;
    this.values = undefined;
    this.update(0);
    this.draw();
  }

  /** CSS pixels. */
  private getSize() {
    const { canvas } = this;
    if (canvas instanceof OffscreenCanvas) return { width: canvas.width, height: canvas.height };
    return { width: canvas.clientWidth, height: canvas.clientHeight };
  }

  private getGeometry(mesh: Mesh) {
    let geometry = this.geometries.get(mesh);
    if (!geometry) {
      geometry = createGeometry(this.gl, mesh);
      this.geometries.set(mesh, geometry);
    }
    return geometry;
  }

  private deleteUnused() {
    const meshes = new Set(this.drawables.map(({ mesh }) => mesh));
    for (const [mesh, geometry] of this.geometries)
      if (!meshes.has(mesh)) {
        geometry.destroy();
        this.geometries.delete(mesh);
      }
    const sources = new Set(this.drawables.map(({ texture }) => texture));
    for (const [source, texture] of this.textures)
      if (!sources.has(source)) {
        this.gl.deleteTexture(texture);
        this.textures.delete(source);
      }
  }

  private getTexture(source: HTMLCanvasElement) {
    let texture = this.textures.get(source);
    if (!texture) {
      texture = createTexture(this.gl, source);
      this.textures.set(source, texture);
    }
    return texture;
  }

  private getMotion(): Motion {
    return { explode: this.values![6], getDepth: (code: Key["code"]) => this.depths.get(code)?.value ?? 0 };
  }

  private tick = (time: number) => {
    this.frame = 0;
    if (!this.scene || !this.pose) return;
    const elapsed = this.lastTime ? Math.min(0.05, (time - this.lastTime) / 1000) : 1 / 60;
    this.lastTime = time;
    const moving = this.update(elapsed);
    this.draw();
    if (moving && this.visible) this.frame = requestAnimationFrame(this.tick);
  };

  /** Moves all values to their goals. Returns false when they are there. */
  private update(elapsed: number) {
    const { yaw, pitch, zoom, target, explode, inset } = this.pose!;
    const goals = [
      yaw + this.turned.yaw,
      Math.min(89, Math.max(4, pitch + this.turned.pitch)),
      Math.log(zoom),
      ...(typeof target === "string" ? this.scene!.getTarget(target, explode) : target),
      explode,
      inset.left,
      inset.right,
      inset.top,
      inset.bottom,
    ];
    this.turned.pitch = goals[1] - pitch;
    const instant = !this.values || this.reducedMotion;
    const ease = (speed: number) => (instant ? 1 : 1 - Math.exp(-elapsed * speed));
    let moving = false;
    this.values = goals.map((goal, index) => {
      const value = instant ? goal : this.values![index];
      const next = value + (goal - value) * ease(index === 6 ? 14 : 7);
      if (Math.abs(goal - next) < 0.0004 * Math.max(1, Math.abs(goal))) return goal;
      moving = true;
      return next;
    });
    this.lights.dark += (this.lights.goal - this.lights.dark) * ease(12);
    if (Math.abs(this.lights.goal - this.lights.dark) > 0.002) moving = true;
    else this.lights.dark = this.lights.goal;
    for (const [code, depth] of this.depths) {
      depth.value += (depth.goal - depth.value) * ease(depth.goal ? 48 : 26);
      if (Math.abs(depth.goal - depth.value) > 0.004) moving = true;
      else depth.value = depth.goal;
      if (!depth.value && !depth.goal) this.depths.delete(code);
    }
    return moving;
  }

  private updateCamera(aspect: number) {
    const [yaw, pitch, zoom, tx, ty, tz, , left, right, top, bottom] = this.values!;
    const { width, depth } = this.scene!;
    const [y, p] = [(yaw * Math.PI) / 180, (pitch * Math.PI) / 180];
    const tangent = Math.tan(FIELD_OF_VIEW / 2);
    const freeWidth = 1 - left - right;
    const freeHeight = 1 - top - bottom;
    const seenWidth = width * Math.abs(Math.cos(y)) + depth * Math.abs(Math.sin(y));
    const seenDepth = depth * Math.abs(Math.cos(y)) + width * Math.abs(Math.sin(y));
    const seenHeight = seenDepth * Math.sin(p) + 40 * Math.cos(p);
    const distance =
      (Math.max(seenWidth / (aspect * freeWidth), seenHeight / freeHeight) * 0.53) /
        tangent /
        Math.exp(zoom) +
      seenDepth * 0.35 * Math.cos(p);
    const direction: Vec3 = [Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p)];
    const target: Vec3 = [tx, ty, tz];
    this.eye = target.map((value, axis) => value + direction[axis] * distance) as Vec3;
    const projection = perspective(FIELD_OF_VIEW, aspect, distance * 0.08, distance * 4 + 900);
    // Moves the center of the picture into the part that is not covered.
    projection[8] = right - left;
    projection[9] = top - bottom;
    this.camera = multiply(projection, lookAt(this.eye, target));
  }

  private draw() {
    const { gl, canvas, scene } = this;
    const size = this.getSize();
    const ratio = canvas instanceof OffscreenCanvas ? 1 : getPixelRatio(size.width * size.height);
    const width = Math.max(1, Math.round(size.width * ratio));
    const height = Math.max(1, Math.round(size.height * ratio));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    this.updateCamera(width / height);
    const motion = this.getMotion();
    const counts = this.drawables.map((drawable) => {
      const instances = drawable.getInstances(motion);
      const data = new Float32Array(instances.length * INSTANCE_FLOATS);
      instances.forEach(({ matrix: m, color, roughness, extra }, index) => {
        const rows = [0, 1, 2].flatMap((row) => [m[row], m[row + 4], m[row + 8], m[row + 12]]);
        data.set([...rows, ...color, roughness, ...extra], index * INSTANCE_FLOATS);
      });
      drawable.geometry.update(data);
      return instances.length;
    });

    const reach = Math.max(scene!.width * 0.62, 190) + motion.explode * 60;
    const lightTarget: Vec3 = [motion.explode * -60, motion.explode * 50, 0];
    const lightEye = lightTarget.map((value, axis) => value + SUN[axis] * 600) as Vec3;
    const lightCamera = multiply(orthographic(reach, 100, 1100), lookAt(lightEye, lightTarget));

    gl.bindFramebuffer(gl.FRAMEBUFFER, this.shadowMap.framebuffer);
    gl.viewport(0, 0, SHADOW_SIZE, SHADOW_SIZE);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.POLYGON_OFFSET_FILL);
    gl.polygonOffset(2.2, 5);
    gl.useProgram(this.shadows.program);
    gl.uniformMatrix4fv(this.shadows.uniform("u_camera"), false, lightCamera);
    this.drawables.forEach(({ geometry }, index) => geometry.draw(counts[index]));
    gl.disable(gl.POLYGON_OFFSET_FILL);

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, width, height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.shadowMap.texture);
    gl.activeTexture(gl.TEXTURE0);

    const { uniform, program } = this.objects;
    gl.useProgram(program);
    gl.uniformMatrix4fv(uniform("u_camera"), false, this.camera);
    gl.uniformMatrix4fv(uniform("u_lightCamera"), false, lightCamera);
    gl.uniform3fv(uniform("u_eye"), this.eye);
    gl.uniform3fv(uniform("u_sun"), SUN);
    gl.uniform1f(uniform("u_dark"), this.lights.dark);
    gl.uniform1f(uniform("u_explode"), motion.explode);
    gl.uniform1f(uniform("u_frontLegends"), this.configuration!.legends === "front" ? 1 : 0);
    gl.uniform1f(uniform("u_span"), TEXTURE_SPAN);
    gl.uniform1f(uniform("u_cells"), ATLAS_CELLS);
    gl.uniform1i(uniform("u_shadow"), 1);
    this.drawables.forEach(({ geometry, material, map }, index) => {
      gl.uniform1i(uniform("u_material"), materialIds[material]);
      if (map) gl.bindTexture(gl.TEXTURE_2D, map);
      geometry.draw(counts[index]);
    });
    this.drawGround(lightCamera, motion.explode);

    this.onFrame?.(this.getLabelPositions(motion.explode), motion.explode);
  }

  private drawGround(lightCamera: Mat4, explode: number) {
    const { gl, scene } = this;
    const { uniform, program } = this.ground;
    gl.useProgram(program);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.bindTexture(gl.TEXTURE_2D, this.contactMap!);
    gl.uniformMatrix4fv(uniform("u_camera"), false, this.camera);
    gl.uniformMatrix4fv(uniform("u_lightCamera"), false, lightCamera);
    gl.uniform1i(uniform("u_shadow"), 1);
    gl.uniform1f(uniform("u_dark"), this.lights.dark);
    gl.uniform1f(uniform("u_span"), TEXTURE_SPAN);
    gl.uniform1f(uniform("u_radius"), scene!.width * 1.05);
    const places = (["left", "right"] as const).flatMap((side) => {
      const matrix = scene!.getHalfMatrix(side, explode);
      const { center } = scene!.halves[side === "left" ? 0 : 1];
      const [x, , z] = transform(matrix, [center.x, 0, center.z]);
      const [dx, , dz] = normalize(rotate(matrix, [1, 0, 0]));
      const length = Math.hypot(dx, dz);
      return [x, z, dx / length, -dz / length];
    });
    gl.uniform4fv(uniform("u_contact"), places);
    gl.uniform2f(uniform("u_contactStrength"), 1 - explode * 0.8, 1);
    gl.bindVertexArray(this.groundArray);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.disable(gl.BLEND);
  }

  private getLabelPositions(explode: number): LabelPositions {
    const [left] = this.scene!.halves;
    const matrix = this.scene!.getHalfMatrix("left", explode);
    const { width, height } = this.getSize();
    const x = left.center.x - left.width / 2 + 4;
    return Object.fromEntries(
      layers.map(({ id, lift, y }) => {
        const [wx, wy, wz] = transform(matrix, [x, y + lift * explode, left.center.z]);
        const [cx, cy, , w] = transform(this.camera, [wx, wy, wz]);
        return [id, { x: ((cx / w + 1) / 2) * width, y: ((1 - cy / w) / 2) * height }];
      }),
    ) as LabelPositions;
  }
}
