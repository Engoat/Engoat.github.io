import * as THREE from "three";
import type { PlanetLook } from "../projects/types";
import { GLSL_NOISE } from "./noise.glsl";

/** direction initiale du soleil dans les shaders (recalculée à chaque image pour chaque planète) */
export const SUN_DIR = new THREE.Vector3(-0.95, 0.35, 0.12).normalize();

/* Les planètes, comme sur une photo prise en orbite. L'identité du projet reste la
   géographie ; s'y ajoutent ce qu'on voit sur une vraie planète :
   - des variations de teinte, tirées d'un bruit 3D sur la sphère (pas de couture) ;
   - un terminateur doux et une lueur de crépuscule ;
   - la face de nuit, où l'encre colorée (sommets du graphe, cellules en défaut) luit
     comme des villes ;
   - une atmosphère : voile sur le limbe côté jour et couronne autour du disque.
   Tout est calculé dans le shader : aucune texture de plus à télécharger. */
export const surfaceMaterial = (map: THREE.Texture, look: PlanetLook) =>
  new THREE.ShaderMaterial({
    uniforms: {
      map: { value: map },
      sunDir: { value: SUN_DIR.clone() },
      atmo: { value: new THREE.Color(look.atmo) },
      lights: { value: new THREE.Color(look.lights) },
      seed: { value: look.seed },
    },
    vertexShader: /* glsl */ `
    varying vec2 vUv; varying vec3 vN; varying vec3 vW; varying vec3 vP;
    void main(){
      vUv = uv;
      vP = position;
      vec4 wp = modelMatrix * vec4(position, 1.0);
      vW = wp.xyz;
      vN = normalize(mat3(modelMatrix) * normal);
      gl_Position = projectionMatrix * viewMatrix * wp;
    }`,
    fragmentShader: /* glsl */ `
    uniform sampler2D map; uniform vec3 sunDir;
    uniform vec3 atmo; uniform vec3 lights; uniform float seed;
    varying vec2 vUv; varying vec3 vN; varying vec3 vW; varying vec3 vP;
    ${GLSL_NOISE}
    void main(){
      vec3 p = normalize(vP);
      vec3 ng = normalize(vN);
      vec3 v = normalize(cameraPosition - vW);
      vec4 tex = texture2D(map, vUv);
      // la nuit, seule l'encre colorée luit, floutée ; le seuil écarte les fines lignes de la grille
      vec3 blur = texture2D(map, vUv, 5.0).rgb;
      float inkSoft = smoothstep(0.28, 0.55, max(max(blur.r, blur.g), blur.b) - min(min(blur.r, blur.g), blur.b));

      // teinte : le papier n'est plus imprimé à plat, il varie comme un sol
      float mottle = fbm(p * 2.5 + seed * 3.0);
      vec3 albedo = tex.rgb * (0.86 + 0.16 * mottle);
      albedo = mix(albedo, vec3(dot(albedo, vec3(0.333))), 0.12);

      float ndl = dot(ng, sunDir);
      // Lambert adouci au terminateur (la diffusion atmosphérique éclaire un peu au-delà)
      float diffuse = smoothstep(-0.18, 0.85, ndl);
      vec3 col = albedo * diffuse * 2.1;

      // face de nuit : l'encre colorée luit faiblement, comme des villes vues de loin
      float night = smoothstep(0.02, -0.3, ndl);
      col += lights * inkSoft * night * 0.16;

      // atmosphère : voile vers le limbe côté jour, et liseré de crépuscule au terminateur
      float fres = pow(1.0 - max(dot(ng, v), 0.0), 2.2);
      col = mix(col, atmo * smoothstep(-0.25, 0.5, ndl), fres * 0.35);
      col += vec3(1.0, 0.48, 0.2) * exp(-pow(ndl * 5.0, 2.0)) * fres * 0.35;

      gl_FragColor = vec4(col, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  });

// couronne d'atmosphère autour du disque : coque un peu plus grande, vue par l'intérieur
export const atmosphereMaterial = (look: PlanetLook) =>
  new THREE.ShaderMaterial({
    uniforms: { sunDir: { value: SUN_DIR.clone() }, atmo: { value: new THREE.Color(look.atmo) } },
    side: THREE.BackSide,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
    varying vec3 vN; varying vec3 vW;
    void main(){
      vec4 wp = modelMatrix * vec4(position, 1.0);
      vW = wp.xyz;
      vN = normalize(mat3(modelMatrix) * normal);
      gl_Position = projectionMatrix * viewMatrix * wp;
    }`,
    fragmentShader: /* glsl */ `
    uniform vec3 sunDir; uniform vec3 atmo;
    varying vec3 vN; varying vec3 vW;
    void main(){
      vec3 n = normalize(vN);
      vec3 v = normalize(cameraPosition - vW);
      // 0 au bord extérieur de la coque, environ 0,25 au ras de la planète
      float k = smoothstep(0.0, 0.24, max(dot(n, -v), 0.0));
      k = k * k;
      float lit = smoothstep(-0.35, 0.45, dot(n, sunDir));
      float dusk = exp(-pow(dot(n, sunDir) * 4.0, 2.0));
      gl_FragColor = vec4((atmo * lit + vec3(1.0, 0.5, 0.25) * dusk * 0.35) * k * 1.3, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  });
