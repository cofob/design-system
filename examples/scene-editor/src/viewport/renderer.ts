import { placeObjects, type Placed } from "../scene/animation";
import {
  add,
  axisOf,
  cross,
  length,
  linearColor,
  lookAt,
  multiply,
  normalize,
  orthographic,
  scaleBy,
  translationOf,
  type Mat4,
} from "../scene/math";
import { isLight, isMesh, MAX_LIGHTS, type Material, type Scene, type Vec3 } from "../scene/types";
import type { Shading } from "../store/store";
import type { View } from "./camera";
import { geometryKey, geometryOf } from "./geometry";
import {
  flatFragment,
  flatVertex,
  gridFragment,
  gridVertex,
  meshFragment,
  meshVertex,
  outlineFragment,
  outlineVertex,
} from "./shaders";

/** Colors from the design system as RGB from 0 to 1, not linear. */
export interface ViewportColors {
  background: Vec3;
  line: Vec3;
  wire: Vec3;
  accent: Vec3;
  selected: Vec3;
  x: Vec3;
  y: Vec3;
  z: Vec3;
}

export interface Frame {
  scene: Scene;
  frame: number;
  views: readonly View[];
  shading: Shading;
  wireOverlay: boolean;
  grid: boolean;
  /** Selected objects with everything inside them. */
  selected: ReadonlySet<string>;
  /** The active object with everything inside it. */
  active: ReadonlySet<string>;
  colors: ViewportColors;
}

export interface FrameStats {
  drawCalls: number;
  triangles: number;
}

interface Program {
  program: WebGLProgram;
  uniform: (name: string) => WebGLUniformLocation | null;
}

interface Mesh {
  array: WebGLVertexArrayObject;
  triangles: number;
  lines: number;
}

const SHADOW_SIZE = 2048;
const clay: Material = { id: "", name: "", color: "#c9c5bf", roughness: 0.8, metalness: 0, emission: 0 };

export class Renderer {
  private readonly gl: WebGL2RenderingContext;
  private readonly mesh: Program;
  private readonly flat: Program;
  private readonly grid: Program;
  private readonly outline: Program;
  private readonly meshes = new Map<string, Mesh>();
  private readonly empty: WebGLVertexArrayObject;
  private readonly shadowTexture: WebGLTexture;
  private readonly shadowBuffer: WebGLFramebuffer;
  private readonly maskTexture: WebGLTexture;
  private readonly maskBuffer: WebGLFramebuffer;
  private stats: FrameStats = { drawCalls: 0, triangles: 0 };

  /** Throws if the browser has no WebGL2. */
  constructor(private readonly canvas: HTMLCanvasElement) {
    const gl = canvas.getContext("webgl2", { antialias: true, alpha: false });
    if (!gl) throw new Error("WebGL2 is not available.");
    this.gl = gl;
    this.mesh = this.compile(meshVertex, meshFragment);
    this.flat = this.compile(flatVertex, flatFragment);
    this.grid = this.compile(gridVertex, gridFragment);
    this.outline = this.compile(outlineVertex, outlineFragment);
    this.empty = gl.createVertexArray();

    this.shadowTexture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.shadowTexture);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SHADOW_SIZE, SHADOW_SIZE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
    this.setSampling(gl.LINEAR);
    this.shadowBuffer = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.shadowBuffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.shadowTexture, 0);

    this.maskTexture = gl.createTexture();
    this.maskBuffer = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  resize(width: number, height: number): void {
    const { gl, canvas } = this;
    if (canvas.width === width && canvas.height === height) return;
    canvas.width = width;
    canvas.height = height;
    gl.bindTexture(gl.TEXTURE_2D, this.maskTexture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    this.setSampling(gl.LINEAR);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.maskBuffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.maskTexture, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  render(input: Frame): FrameStats {
    const { gl, canvas } = this;
    const placed = [...placeObjects(input.scene, input.frame).values()].filter(({ visible }) => visible);
    const meshes = placed.filter(({ object }) => isMesh(object.kind));
    const lights = placed.filter(({ object }) => isLight(object.kind)).slice(0, MAX_LIGHTS);
    const sun = lights.findIndex(({ object }) => object.kind === "directional");
    this.stats = { drawCalls: 0, triangles: 0 };
    gl.enable(gl.DEPTH_TEST);

    const shaded = input.shading !== "wireframe";
    const shadowMatrix = sun >= 0 && shaded ? this.drawShadows(meshes, lights[sun]!) : undefined;

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.enable(gl.SCISSOR_TEST);
    for (const view of input.views) {
      this.useRect(view);
      gl.clearColor(...input.colors.background, 1);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      if (shaded) {
        this.prepareLights(input, view, lights, shadowMatrix ? sun : -1, shadowMatrix);
        const materials = new Map(input.scene.materials.map((material) => [material.id, material]));
        gl.enable(gl.POLYGON_OFFSET_FILL);
        gl.polygonOffset(1, 1);
        for (const item of meshes)
          this.drawMesh(item, input.shading === "clay" ? clay : materials.get(item.object.material!)!);
        gl.disable(gl.POLYGON_OFFSET_FILL);
      }
      if (!shaded || input.wireOverlay) this.drawWires(meshes, view, input.colors.wire, shaded ? 0.35 : 0.8);
      if (input.grid) this.drawGrid(view, input.colors);
    }
    if (input.selected.size > 0) this.drawOutlines(input, meshes);
    gl.disable(gl.SCISSOR_TEST);
    gl.viewport(0, 0, canvas.width, canvas.height);
    return this.stats;
  }

  destroy(): void {
    const { gl } = this;
    for (const { array } of this.meshes.values()) gl.deleteVertexArray(array);
    for (const { program } of [this.mesh, this.flat, this.grid, this.outline]) gl.deleteProgram(program);
    for (const texture of [this.shadowTexture, this.maskTexture]) gl.deleteTexture(texture);
    for (const buffer of [this.shadowBuffer, this.maskBuffer]) gl.deleteFramebuffer(buffer);
  }

  private compile(vertex: string, fragment: string): Program {
    const { gl } = this;
    const program = gl.createProgram();
    for (const [type, source] of [
      [gl.VERTEX_SHADER, vertex],
      [gl.FRAGMENT_SHADER, fragment],
    ] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS) && !gl.isContextLost())
        throw new Error(gl.getShaderInfoLog(shader) ?? "The shader did not compile.");
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    const locations = new Map<string, WebGLUniformLocation | null>();
    return {
      program,
      uniform(name) {
        if (!locations.has(name)) locations.set(name, gl.getUniformLocation(program, name));
        return locations.get(name)!;
      },
    };
  }

  private setSampling(filter: number): void {
    const { gl } = this;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }

  /** The vertex array for triangles. The lines use the same vertices with the second half of the indices. */
  private meshOf({ object }: Placed): Mesh {
    const key = geometryKey(object);
    const known = this.meshes.get(key);
    if (known) return known;
    const { gl } = this;
    const { vertices, triangles, lines } = geometryOf(object);
    const array = gl.createVertexArray();
    gl.bindVertexArray(array);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
    const indices = new Uint32Array(triangles.length + lines.length);
    indices.set(triangles);
    indices.set(lines, triangles.length);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
    const mesh = { array, triangles: triangles.length, lines: lines.length };
    this.meshes.set(key, mesh);
    return mesh;
  }

  private useRect({ rect }: View): void {
    const { gl, canvas } = this;
    const scale = canvas.width / canvas.clientWidth;
    const box = [
      Math.round(rect.x * scale),
      Math.round(canvas.height - (rect.y + rect.height) * scale),
      Math.round(rect.width * scale),
      Math.round(rect.height * scale),
    ] as const;
    gl.viewport(...box);
    gl.scissor(...box);
  }

  private drawTriangles(item: Placed): void {
    const { gl } = this;
    const { array, triangles } = this.meshOf(item);
    gl.bindVertexArray(array);
    gl.drawElements(gl.TRIANGLES, triangles, gl.UNSIGNED_INT, 0);
    this.stats.drawCalls += 1;
    this.stats.triangles += triangles / 3;
  }

  private drawShadows(meshes: readonly Placed[], light: Placed): Mat4 {
    const { gl } = this;
    const { uniform, program } = this.flat;
    const boxes = meshes.map(({ world }) => ({
      center: translationOf(world),
      radius: length([0, 1, 2].map((axis) => length(axisOf(world, axis)) / 2) as unknown as Vec3),
    }));
    const center = scaleBy(
      boxes.reduce<Vec3>((sum, box) => add(sum, box.center), [0, 0, 0]),
      1 / Math.max(1, boxes.length),
    );
    const radius = Math.min(
      60,
      Math.max(1, ...boxes.map((box) => box.radius + length(add(box.center, scaleBy(center, -1))))),
    );
    const direction = lightDirection(light);
    const up: Vec3 = Math.abs(direction[1]) > 0.99 ? [0, 0, 1] : [0, 1, 0];
    const matrix = multiply(
      orthographic(radius, radius, 0, radius * 4),
      lookAt(add(center, scaleBy(direction, radius * 2)), center, up),
    );
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.shadowBuffer);
    gl.viewport(0, 0, SHADOW_SIZE, SHADOW_SIZE);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.useProgram(program);
    gl.uniformMatrix4fv(uniform("viewProjection"), false, matrix);
    for (const item of meshes) {
      gl.uniformMatrix4fv(uniform("world"), false, item.world);
      this.drawTriangles(item);
    }
    return matrix;
  }

  private prepareLights(
    { scene, shading }: Frame,
    view: View,
    lights: readonly Placed[],
    shadowLight: number,
    shadowMatrix: Mat4 | undefined,
  ): void {
    const { gl } = this;
    const { program, uniform } = this.mesh;
    gl.useProgram(program);
    gl.uniformMatrix4fv(uniform("viewProjection"), false, view.matrix);
    if (shadowMatrix) gl.uniformMatrix4fv(uniform("shadowMatrix"), false, shadowMatrix);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.shadowTexture);
    gl.uniform1i(uniform("shadowMap"), 0);
    gl.uniform1i(uniform("shadowLight"), shadowLight);
    const { eye, forward, camera } = view;
    if (camera.orthographic) gl.uniform4f(uniform("eye"), -forward[0], -forward[1], -forward[2], 0);
    else gl.uniform4f(uniform("eye"), ...eye, 1);
    const clayLight = shading === "clay" && lights.length === 0;
    gl.uniform3f(
      uniform("ambient"),
      ...scaleBy(linearColor(scene.ambient.color), clayLight ? 1.5 : scene.ambient.intensity),
    );
    gl.uniform1i(uniform("lightCount"), lights.length);
    if (lights.length === 0) return;
    gl.uniform4fv(
      uniform("lightPosition"),
      lights.flatMap((item) =>
        item.object.kind === "point"
          ? [...translationOf(item.world), Math.max(0.01, item.object.light!.range)]
          : [...lightDirection(item), 0],
      ),
    );
    gl.uniform3fv(
      uniform("lightColor"),
      lights.flatMap(({ object }) => scaleBy(linearColor(object.light!.color), object.light!.intensity)),
    );
  }

  private drawMesh(item: Placed, material: Material): void {
    const { gl } = this;
    const { uniform } = this.mesh;
    const [x, y, z] = [axisOf(item.world, 0), axisOf(item.world, 1), axisOf(item.world, 2)];
    gl.uniformMatrix4fv(uniform("world"), false, item.world);
    // Cross products of the axes are the inverse transpose, except for a factor that normalizing removes.
    gl.uniformMatrix3fv(uniform("normalMatrix"), false, [...cross(y, z), ...cross(z, x), ...cross(x, y)]);
    gl.uniform3f(uniform("color"), ...linearColor(material.color));
    gl.uniform1f(uniform("roughness"), material.roughness);
    gl.uniform1f(uniform("metalness"), material.metalness);
    gl.uniform1f(uniform("emission"), material.emission);
    this.drawTriangles(item);
  }

  private drawWires(meshes: readonly Placed[], view: View, color: Vec3, opacity: number): void {
    const { gl } = this;
    const { program, uniform } = this.flat;
    gl.useProgram(program);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.uniformMatrix4fv(uniform("viewProjection"), false, view.matrix);
    gl.uniform4f(uniform("color"), ...color, opacity);
    for (const item of meshes) {
      const { array, triangles, lines } = this.meshOf(item);
      gl.uniformMatrix4fv(uniform("world"), false, item.world);
      gl.bindVertexArray(array);
      gl.drawElements(gl.LINES, lines, gl.UNSIGNED_INT, triangles * 4);
      this.stats.drawCalls += 1;
    }
    gl.disable(gl.BLEND);
  }

  private drawGrid(view: View, colors: ViewportColors): void {
    const { gl } = this;
    const { program, uniform } = this.grid;
    const { camera, forward } = view;
    // Front and side views of an orthographic camera see the ground from the side, so they get their own plane.
    const side = camera.orthographic && Math.abs(forward[1]) < 0.02;
    const fromFront = side && Math.abs(forward[2]) > 0.999;
    const fromRight = side && Math.abs(forward[0]) > 0.999;
    gl.useProgram(program);
    gl.bindVertexArray(this.empty);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    gl.uniformMatrix4fv(uniform("viewProjection"), false, view.matrix);
    gl.uniform3f(uniform("center"), ...camera.target);
    const axisU: Vec3 = fromRight ? [0, 0, 1] : [1, 0, 0];
    const axisV: Vec3 = fromFront || fromRight ? [0, 1, 0] : [0, 0, 1];
    gl.uniform3f(uniform("axisU"), ...axisU);
    gl.uniform3f(uniform("axisV"), ...axisV);
    gl.uniform1f(uniform("extent"), camera.distance * (camera.orthographic ? 3 : 5) + 8);
    gl.uniform3f(uniform("lineColor"), ...colors.line);
    gl.uniform3f(uniform("colorU"), ...(fromRight ? colors.z : colors.x));
    gl.uniform3f(uniform("colorV"), ...(fromFront || fromRight ? colors.y : colors.z));
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    this.stats.drawCalls += 1;
  }

  private drawOutlines({ views, selected, active, colors }: Frame, meshes: readonly Placed[]): void {
    const { gl, canvas } = this;
    const { program, uniform } = this.flat;
    const marked = meshes.filter(({ object }) => selected.has(object.id));
    if (marked.length === 0) return;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.maskBuffer);
    gl.disable(gl.DEPTH_TEST);
    gl.useProgram(program);
    for (const view of views) {
      this.useRect(view);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniformMatrix4fv(uniform("viewProjection"), false, view.matrix);
      // The active object comes last, because its color is on top.
      for (const isActive of [false, true]) {
        gl.uniform4f(uniform("color"), 1, isActive ? 1 : 0, 0, 1);
        for (const item of marked) {
          if (active.has(item.object.id) !== isActive) continue;
          gl.uniformMatrix4fv(uniform("world"), false, item.world);
          this.drawTriangles(item);
        }
      }
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.scissor(0, 0, canvas.width, canvas.height);
    gl.useProgram(this.outline.program);
    gl.bindVertexArray(this.empty);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.maskTexture);
    gl.uniform1i(this.outline.uniform("mask"), 0);
    const width = 1.5 * (canvas.width / canvas.clientWidth);
    gl.uniform2f(this.outline.uniform("radius"), width / canvas.width, width / canvas.height);
    gl.uniform3f(this.outline.uniform("activeColor"), ...colors.accent);
    gl.uniform3f(this.outline.uniform("selectedColor"), ...colors.selected);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.disable(gl.BLEND);
    this.stats.drawCalls += 1;
  }
}

/** From the scene to the light. A directional light shines along its own -Z axis. */
export const lightDirection = ({ world }: Placed): Vec3 => normalize(axisOf(world, 2));
