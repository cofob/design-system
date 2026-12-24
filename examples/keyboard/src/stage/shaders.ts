export const materialIds = {
  keycap: 0,
  metal: 1,
  wood: 2,
  nylon: 3,
  plate: 4,
  board: 5,
  matte: 6,
  fabric: 7,
} as const;
export type MaterialName = keyof typeof materialIds;

const shadow = /* glsl */ `
uniform highp sampler2DShadow u_shadow;
float random(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
float getLight(vec4 position, float softness) {
  vec3 p = position.xyz / position.w * .5 + .5;
  if (p.x < 0. || p.y < 0. || p.x > 1. || p.y > 1.) return 1.;
  float turn = random(gl_FragCoord.xy) * 6.2832;
  float light = 0.;
  for (int i = 0; i < 12; i++) {
    float r = sqrt((float(i) + .5) / 12.) * softness;
    float a = float(i) * 2.39996 + turn;
    light += texture(u_shadow, vec3(p.xy + vec2(cos(a), sin(a)) * r, p.z));
  }
  return light / 12.;
}`;

export const objectVertex = /* glsl */ `#version 300 es
layout(location = 0) in vec3 a_position;
layout(location = 1) in vec3 a_normal;
layout(location = 2) in vec4 i_row0;
layout(location = 3) in vec4 i_row1;
layout(location = 4) in vec4 i_row2;
layout(location = 5) in vec4 i_color;
layout(location = 6) in vec4 i_legend;
uniform mat4 u_camera;
uniform mat4 u_lightCamera;
out vec3 v_local, v_localNormal, v_world, v_normal;
out vec4 v_light;
flat out vec4 v_color, v_legend;
void main() {
  vec4 p = vec4(a_position, 1.);
  vec4 world = vec4(dot(i_row0, p), dot(i_row1, p), dot(i_row2, p), 1.);
  v_local = a_position;
  v_localNormal = a_normal;
  v_world = world.xyz;
  v_normal = vec3(dot(i_row0.xyz, a_normal), dot(i_row1.xyz, a_normal), dot(i_row2.xyz, a_normal));
  v_light = u_lightCamera * world;
  v_color = i_color;
  v_legend = i_legend;
  gl_Position = u_camera * world;
}`;

/** The keycaps of the shadow pass need no color. */
export const shadowFragment = /* glsl */ `#version 300 es
precision highp float;
void main() {}`;

export const objectFragment = /* glsl */ `#version 300 es
precision highp float;
in vec3 v_local, v_localNormal, v_world, v_normal;
in vec4 v_light;
flat in vec4 v_color, v_legend;
uniform vec3 u_eye, u_sun;
uniform int u_material;
uniform float u_dark, u_explode, u_frontLegends, u_span, u_cells;
uniform sampler2D u_texture;
out vec4 result;
${shadow}

float hash(vec3 p) { p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise(vec3 x) {
  vec3 i = floor(x), f = fract(x);
  f = f * f * (3. - 2. * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
}

// A rectangular lamp around the scene, as a reflection sees it. Rough surfaces blur its edges.
float lamp(vec3 d, vec3 center, vec3 side, vec2 size, float roughness) {
  float facing = dot(d, center);
  if (facing <= 0.) return 0.;
  vec2 p = abs(vec2(dot(d, side), dot(d, cross(center, side)))) / facing;
  float blur = mix(.03, .9, roughness);
  vec2 edge = 1. - smoothstep(size - blur, size + blur, p);
  return edge.x * edge.y;
}
vec3 getRoom(vec3 d, float roughness) {
  float height = d.y * .5 + .5;
  vec3 room = mix(mix(vec3(.3, .29, .28), vec3(.72, .75, .8), smoothstep(.2, 1., height)),
                  mix(vec3(.05, .052, .06), vec3(.17, .18, .21), smoothstep(.3, 1., height)), u_dark);
  room += lamp(d, normalize(vec3(-.25, .75, -.62)), normalize(vec3(1., 0., -.4)), vec2(.75, .22), roughness) * mix(1.5, 2.2, u_dark);
  room += lamp(d, normalize(vec3(-.2, .12, 1.)), normalize(vec3(1., 0., .2)), vec2(1.1, .16), roughness) * mix(.55, .22, u_dark);
  room += lamp(d, normalize(vec3(.92, .35, .1)), normalize(vec3(0., 0., 1.)), vec2(.5, .3), roughness) * mix(.5, .9, u_dark);
  return room;
}

void main() {
  vec3 n = normalize(gl_FrontFacing ? v_normal : -v_normal);
  vec3 localNormal = normalize(v_localNormal);
  vec3 view = normalize(u_eye - v_world);
  vec3 color = v_color.rgb;
  float roughness = .55, metal = 0., occlusion = 1., specular = .04;

  if (u_material == 0) {
    float grain = noise(v_local * 9.);
    roughness = .5 + grain * .08;
    n = normalize(n + (vec3(noise(v_local * 14.), noise(v_local * 14. + 7.), noise(v_local * 14. + 13.)) - .5) * .035);
    occlusion = mix(mix(.35, 1., smoothstep(0., 7., v_local.y)), 1., u_explode * .6);
    vec2 p = u_frontLegends > .5 ? vec2(v_local.x, 3.6 - v_local.y) * 1.25 : v_local.xz;
    float facing = u_frontLegends > .5 ? localNormal.z : localNormal.y;
    vec2 uv = p / 18. + .5;
    // The derivative must not depend on the cell, or the edges of the cells show.
    vec2 dx = dFdx(uv) / u_cells, dy = dFdy(uv) / u_cells;
    if (facing > .55 && uv.x > .02 && uv.y > .02 && uv.x < .98 && uv.y < .98) {
      vec2 cell = vec2(mod(v_legend.w, u_cells), floor(v_legend.w / u_cells));
      color = mix(color, v_legend.rgb, textureGrad(u_texture, (cell + uv) / u_cells, dx, dy).a);
    }
  } else if (u_material == 1) {
    metal = 1.;
    roughness = v_color.a;
    n = normalize(n + (vec3(noise(v_local * 6.), noise(v_local * 6. + 7.), noise(v_local * 6. + 13.)) - .5) * .05);
  } else if (u_material == 2) {
    // Rings of a trunk that lies along x, cut by the board. Slow noise bends them.
    vec3 p = v_local * vec3(.012, .1, .1);
    float bend = noise(p * vec3(1., .5, .5) + 3.) * 9. + noise(p * vec3(2.5, 2., 2.)) * 1.6;
    float ring = fract(length(vec2(p.y * .8 + 2., p.z * .55 + 1.)) * 3.1 + bend);
    float late = smoothstep(.25, .95, ring) * (1. - smoothstep(.95, 1., ring));
    float pores = smoothstep(.62, .9, noise(v_local * vec3(.3, 5., 5.)));
    color = mix(color * 1.32, color * .62, late) * (1. - pores * .4);
    roughness = mix(.5, .62, late);
  } else if (u_material == 3) {
    n = normalize(n + (vec3(noise(v_local * 5.), noise(v_local * 5. + 7.), noise(v_local * 5. + 13.)) - .5) * .28);
    color *= .93 + .1 * noise(v_local * 8.);
    roughness = .85;
  } else if (u_material == 4) {
    vec2 uv = (v_local.xz - v_legend.xy) / u_span + .5;
    vec4 plate = texture(u_texture, uv);
    if (plate.a < .5) discard;
    float cut = plate.r / plate.a;
    metal = v_legend.z;
    roughness = mix(v_color.a, .8, cut);
    color *= mix(1., v_legend.w, cut);
    // The cut has a light and a dark edge.
    vec2 slope = vec2(textureOffset(u_texture, uv, ivec2(1, 0)).r - textureOffset(u_texture, uv, ivec2(-1, 0)).r,
                      textureOffset(u_texture, uv, ivec2(0, 1)).r - textureOffset(u_texture, uv, ivec2(0, -1)).r);
    if (localNormal.y > .5) n = normalize(n + vec3(slope.x, 0., slope.y) * .9);
    occlusion = mix(1. - plate.g * .72, 1., smoothstep(.1, .7, u_explode));
  } else if (u_material == 5) {
    vec4 board = texture(u_texture, (v_local.xz - v_legend.xy) / u_span + .5);
    if (localNormal.y > .5) color = pow(board.rgb, vec3(2.2));
    roughness = .35;
    if (board.r > .6 && board.b < .5) { metal = 1.; }
  } else if (u_material == 6) {
    roughness = v_color.a;
  } else {
    // The threads of the fabric go around the cable in two directions.
    vec3 p = v_world * 2.2;
    float threads = sin(p.x + p.y * 1.7 + p.z) * sin(p.x - p.y * 1.7 - p.z);
    color *= .82 + .3 * threads;
    roughness = .9;
  }

  float facing = max(dot(n, view), .001);
  vec3 half_ = normalize(view + u_sun);
  float light = getLight(v_light, .0035) * smoothstep(-.05, .15, dot(normalize(v_normal), u_sun));
  float a2 = pow(max(roughness, .08), 4.);
  float nh = max(dot(n, half_), 0.), nl = max(dot(n, u_sun), 0.);
  float d = a2 / (3.1416 * pow(nh * nh * (a2 - 1.) + 1., 2.));
  float k = pow(roughness + 1., 2.) / 8.;
  float g = 1. / ((facing * (1. - k) + k) * (nl * (1. - k) + k) * 4.);
  vec3 f0 = mix(vec3(specular), color, metal);
  vec3 fresnel = f0 + (max(vec3(1. - roughness), f0) - f0) * pow(1. - facing, 5.);
  vec3 sun = vec3(1., .965, .92) * mix(2.5, 2.3, u_dark);

  vec3 diffuse = color * (1. - metal) * (getRoom(n, 1.) * occlusion * .8 + sun * nl * light * .42);
  vec3 gloss = fresnel * (getRoom(reflect(-view, n), roughness) * occlusion * mix(.75, 1., metal) + sun * d * g * nl * light);
  vec3 c = diffuse + gloss;
  c = c * (2.51 * c + .03) / (c * (2.43 * c + .59) + .14);
  result = vec4(pow(clamp(c, 0., 1.), vec3(1. / 2.2)) + (random(gl_FragCoord.xy) - .5) / 255., 1.);
}`;

export const groundVertex = /* glsl */ `#version 300 es
layout(location = 0) in vec3 a_position;
uniform mat4 u_camera, u_lightCamera;
out vec3 v_world;
out vec4 v_light;
void main() {
  v_world = a_position;
  v_light = u_lightCamera * vec4(a_position, 1.);
  gl_Position = u_camera * vec4(a_position, 1.);
}`;

/** The page is the table: the ground adds only shadows, and in the dark theme also the light of the lamp. */
export const groundFragment = /* glsl */ `#version 300 es
precision highp float;
in vec3 v_world;
in vec4 v_light;
uniform float u_dark, u_span, u_radius;
uniform vec4 u_contact[2];
uniform vec2 u_contactStrength;
uniform sampler2D u_texture;
out vec4 result;
${shadow}
float getContact(vec4 place, float mirror) {
  vec2 p = v_world.xz - place.xy;
  p = vec2(p.x * place.z - p.y * place.w, p.x * place.w + p.y * place.z) * vec2(mirror, 1.);
  vec2 uv = p / u_span + .5;
  return all(greaterThan(uv, vec2(0.))) && all(lessThan(uv, vec2(1.))) ? texture(u_texture, uv).a : 0.;
}
void main() {
  float distance_ = length(v_world.xz * vec2(1., 1.25)) / u_radius;
  float fade = 1. - smoothstep(.35, 1., distance_);
  float contact = max(getContact(u_contact[0], 1.), getContact(u_contact[1], -1.)) * u_contactStrength.x;
  float light = mix(1., getLight(v_light, .02), fade) * (1. - contact * .75);
  float noise = (random(gl_FragCoord.xy) - .5) / 255.;
  vec4 day = vec4(vec3(0.), (1. - light) * .3 * u_contactStrength.y);
  float pool = pow(1. - smoothstep(0., 1., distance_), 2.4) * .36 * light;
  vec4 night = vec4(vec3(.62, .66, .74) * pool, pool);
  result = mix(day, night, u_dark) + noise * vec4(1., 1., 1., 0.) * u_dark;
}`;
