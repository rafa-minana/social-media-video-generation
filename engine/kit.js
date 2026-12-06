// Shared building blocks for scene.js files. Everything here is deterministic.

// seeded RNG (mulberry32): same seed, same world, every render
export function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let x = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

// gradient sky dome, colors are raw output RGB [0..1] (no color management);
// set sky.material.uniforms.top/mid/low.value (Vector3) per frame for time of day
export function sky(THREE, top = [.04, .06, .16], mid = [.16, .2, .36], low = [.85, .45, .3]) {
  const v = c => ({ value: new THREE.Vector3(...c) });
  return new THREE.Mesh(
    new THREE.SphereGeometry(50000, 32, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { top: v(top), mid: v(mid), low: v(low) },
      vertexShader: 'varying float h; void main(){ h = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
      fragmentShader: 'uniform vec3 top, mid, low; varying float h; void main(){ float k=clamp(h,0.,1.); gl_FragColor=vec4(mix(mix(low,mid,smoothstep(0.,.12,k)),top,smoothstep(.12,.6,k)),1.); }',
    }),
  );
}
