// minimal Node typings for tests that read files; @types/node is not installed
declare module 'node:fs' {
  export function readFileSync(path: string | URL, encoding: 'utf8'): string
}
