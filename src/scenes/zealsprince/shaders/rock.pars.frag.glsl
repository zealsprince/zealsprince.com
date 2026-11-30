uniform sampler2D uRock;
uniform sampler2D uMoss;
uniform float uTextured;
uniform float uScale;
uniform float uCover;
uniform vec2 uCrown;
uniform vec2 uSpill;
uniform vec2 uTurf;
uniform vec4 uNotchAngles;
uniform float uNotchSpill;
uniform vec3 uStrata;
uniform vec4 uFoot;
uniform vec2 uTip;
uniform float uUnder;
uniform float uBounce;
uniform vec3 uBounceColour;
varying vec3 vRockAt;
varying vec3 vRockNormal;

vec3 boxed(sampler2D map, vec3 at, vec3 weight) {
  return texture2D(map, at.yz).rgb * weight.x + texture2D(map, at.xz).rgb * weight.y + texture2D(map, at.xy).rgb * weight.z;
}

#include ./chunks/patches.glsl;
#include ./chunks/bayer.glsl;
