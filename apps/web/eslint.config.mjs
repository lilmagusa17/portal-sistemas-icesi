import { dirname } from 'path';
import { fileURLToPath } from 'url';
import { FlatCompat } from '@eslint/eslintrc';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const compat = new FlatCompat({
  baseDirectory: __dirname,
});

const eslintConfig = [
  ...compat.extends('next/core-web-vitals', 'next/typescript'),
  {
    // `.next*` y no `.next`: las pruebas de extremo a extremo compilan en
    // `.next-e2e` y eso tambien es salida del compilador, no codigo nuestro.
    ignores: ['node_modules/**', '.next*/**', 'out/**', 'build/**', 'next-env.d.ts'],
  },
];

export default eslintConfig;
