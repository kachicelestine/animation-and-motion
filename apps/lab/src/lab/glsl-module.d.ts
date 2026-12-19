/**
 * Type of a GLSL import such as `import snoise from 'lygia/generative/snoise.glsl'`.
 * tsconfig maps `lygia/*` here, because LYGIA's package.json "exports" points TypeScript at its WESL bundles.
 * At runtime glslIncludes() in vite.config.ts returns the GLSL source with #include lines inlined.
 */
declare const source: string;
export default source;
