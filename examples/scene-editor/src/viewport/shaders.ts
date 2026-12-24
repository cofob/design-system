import { MAX_LIGHTS } from "../scene/types";

const header = "#version 300 es\nprecision highp float;\n";

export const meshVertex = `${header}
layout(location = 0) in vec3 position;
layout(location = 1) in vec3 normal;
uniform mat4 viewProjection, world, shadowMatrix;
uniform mat3 normalMatrix;
out vec3 worldPosition, worldNormal, shadowPosition;
void main() {
  vec4 point = world * vec4(position, 1.0);
  worldPosition = point.xyz;
  worldNormal = normalMatrix * normal;
  shadowPosition = (shadowMatrix * point).xyz * 0.5 + 0.5;
  gl_Position = viewProjection * point;
}`;

/** Diffuse and GGX specular light. Two ambient colors stand for the reflections of the surroundings. */
export const meshFragment = `${header}
precision highp sampler2DShadow;
in vec3 worldPosition, worldNormal, shadowPosition;
uniform vec4 eye; // w = 0: direction of an orthographic camera
uniform vec3 color, ambient;
uniform float roughness, metalness, emission;
uniform int lightCount, shadowLight;
uniform vec4 lightPosition[${MAX_LIGHTS}]; // w = range, or 0 for a directional light
uniform vec3 lightColor[${MAX_LIGHTS}];
uniform sampler2DShadow shadowMap;
out vec4 result;

float shadow(vec3 normal, vec3 direction) {
  if (any(lessThan(shadowPosition, vec3(0.0))) || any(greaterThan(shadowPosition, vec3(1.0)))) return 1.0;
  float bias = mix(0.0025, 0.0006, max(dot(normal, direction), 0.0));
  float texel = 1.0 / float(textureSize(shadowMap, 0).x);
  float sum = 0.0;
  for (int x = -1; x <= 1; x++)
    for (int y = -1; y <= 1; y++)
      sum += texture(shadowMap, vec3(shadowPosition.xy + vec2(x, y) * texel, shadowPosition.z - bias));
  return sum / 9.0;
}

void main() {
  vec3 view = eye.w == 0.0 ? eye.xyz : normalize(eye.xyz - worldPosition);
  vec3 normal = normalize(worldNormal);
  if (dot(normal, view) < 0.0) normal = -normal;
  float facing = max(dot(normal, view), 0.001);
  float alpha = max(roughness * roughness, 0.002);
  vec3 base = mix(vec3(0.04), color, metalness);
  vec3 diffuse = color * (1.0 - metalness);
  vec3 light = vec3(0.0);
  for (int index = 0; index < lightCount; index++) {
    vec3 direction = lightPosition[index].xyz;
    float strength = 1.0;
    if (lightPosition[index].w > 0.0) {
      direction -= worldPosition;
      float distance = length(direction);
      float edge = clamp(1.0 - pow(distance / lightPosition[index].w, 4.0), 0.0, 1.0);
      strength = edge * edge / (distance * distance + 0.1);
    }
    direction = normalize(direction);
    float incoming = max(dot(normal, direction), 0.0);
    if (incoming == 0.0 || strength == 0.0) continue;
    if (index == shadowLight) strength *= shadow(normal, direction);
    vec3 halfway = normalize(direction + view);
    float nh = max(dot(normal, halfway), 0.0);
    float a2 = alpha * alpha;
    float d = nh * nh * (a2 - 1.0) + 1.0;
    float visibility = 0.5 / (incoming * sqrt(facing * facing * (1.0 - a2) + a2) + facing * sqrt(incoming * incoming * (1.0 - a2) + a2));
    vec3 fresnel = base + (1.0 - base) * pow(1.0 - max(dot(view, halfway), 0.0), 5.0);
    vec3 specular = fresnel * min(a2 / (3.14159 * d * d) * visibility, 40.0);
    light += lightColor[index] * strength * incoming * (diffuse / 3.14159 * (1.0 - fresnel) + specular);
  }
  vec3 mirrored = reflect(-view, normal);
  float spread = 0.08 + roughness;
  vec3 surroundings = ambient * mix(0.25, 1.35, smoothstep(-spread, spread, mirrored.y));
  vec3 edge = base + (max(vec3(1.0 - roughness), base) - base) * pow(1.0 - facing, 5.0);
  light += ambient * mix(0.45, 1.0, normal.y * 0.5 + 0.5) * diffuse + surroundings * edge;
  light += color * emission * 1.6;
  light = light * (2.51 * light + 0.03) / (light * (2.43 * light + 0.59) + 0.14);
  result = vec4(pow(clamp(light, 0.0, 1.0), vec3(1.0 / 2.2)), 1.0);
}`;

/** One color: wireframes, the shadow map, and the mask of the selection. */
export const flatVertex = `${header}
layout(location = 0) in vec3 position;
uniform mat4 viewProjection, world;
void main() { gl_Position = viewProjection * world * vec4(position, 1.0); }`;

export const flatFragment = `${header}
uniform vec4 color;
out vec4 result;
void main() { result = color; }`;

/** Lines of the plane through the origin that the view looks at. They fade before they become noise. */
export const gridVertex = `${header}
uniform mat4 viewProjection;
uniform vec3 center, axisU, axisV;
uniform float extent;
out vec2 plane;
out vec2 offset;
void main() {
  vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0;
  offset = corner;
  vec2 origin = vec2(dot(center, axisU), dot(center, axisV));
  plane = origin + corner * extent;
  gl_Position = viewProjection * vec4(axisU * plane.x + axisV * plane.y, 1.0);
}`;

export const gridFragment = `${header}
in vec2 plane, offset;
uniform vec3 lineColor, colorU, colorV;
out vec4 result;
float lines(vec2 at, float spacing) {
  vec2 cell = at / spacing;
  vec2 width = fwidth(cell);
  vec2 distance = abs(fract(cell - 0.5) - 0.5) / max(width, 1e-6);
  vec2 line = (1.0 - clamp(distance, 0.0, 1.0)) * (1.0 - smoothstep(0.15, 0.5, width));
  return max(line.x, line.y);
}
void main() {
  float strength = max(lines(plane, 1.0) * 0.28, lines(plane, 10.0) * 0.55);
  vec2 axis = 1.0 - clamp(abs(plane) / fwidth(plane) - 0.5, 0.0, 1.0);
  vec3 color = mix(mix(lineColor, colorU, axis.y), colorV, axis.x);
  strength = max(strength, max(axis.x, axis.y) * 0.9);
  result = vec4(color, strength * (1.0 - smoothstep(0.35, 1.0, length(offset))));
}`;

export const outlineVertex = `${header}
out vec2 at;
void main() {
  at = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0;
  gl_Position = vec4(at * 2.0 - 1.0, 0.0, 1.0);
}`;

/** Red marks selected objects and green the active one. */
export const outlineFragment = `${header}
in vec2 at;
uniform sampler2D mask;
uniform vec2 radius;
uniform vec3 activeColor, selectedColor;
out vec4 result;
void main() {
  vec2 around = vec2(0.0);
  for (int index = 0; index < 12; index++) {
    float angle = float(index) * 0.5236;
    around = max(around, texture(mask, at + vec2(cos(angle), sin(angle)) * radius).rg);
  }
  float inside = texture(mask, at).r;
  result = vec4(mix(selectedColor, activeColor, step(0.5, around.g)), around.r * (1.0 - inside));
}`;
