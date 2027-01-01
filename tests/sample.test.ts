import { describe, expect, it } from 'vitest';
import { readSample, sampleFile } from '../src/feasibility/sample';

describe('synthetic transfer sample', () => {
  it('round trips through a JSON file', async () => {
    expect(readSample(await sampleFile(42).text())).toEqual({
      format: 'nutrition-feasibility', count: 42,
    });
  });

  it.each([null, {}, { format: 'nutrition-feasibility', count: -1 },
    { format: 'nutrition-feasibility', count: 1.5 },
    { format: 'nutrition-feasibility', count: '1' },
    { format: 'nutrition-feasibility', count: Number.MAX_SAFE_INTEGER + 1 }])(
    'rejects invalid input %j', (input) => {
      expect(() => readSample(JSON.stringify(input))).toThrow('Choose a valid feasibility sample.');
    },
  );
});
