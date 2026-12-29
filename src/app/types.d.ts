// Component styles (imported for their side effect, bundled by the app).
declare module '*.css';

declare module '*.bin' {
  const content: string;
  export default content;
}

declare module '*.glb' {
  const content: string;
  export default content;
}

declare module '*.png' {
  const content: string;
  export default content;
}

declare module '*.stl' {
  const content: string;
  export default content;
}
