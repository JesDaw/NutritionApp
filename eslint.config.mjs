import eslint from '@eslint/js';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['dist*/', 'node_modules/', 'public/wasm/', 'test-results/', 'playwright-report/'] },
  eslint.configs.recommended,
  tseslint.configs.recommended,
);
