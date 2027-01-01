export interface Sample {
  format: 'nutrition-feasibility';
  count: number;
}

export function readSample(text: string): Sample {
  const data: unknown = JSON.parse(text);
  if (
    !data || typeof data !== 'object' || !('format' in data) ||
    data.format !== 'nutrition-feasibility' || !('count' in data) ||
    typeof data.count !== 'number' || !Number.isSafeInteger(data.count) || data.count < 0
  ) {
    throw new Error('Choose a valid feasibility sample.');
  }
  return { format: 'nutrition-feasibility', count: data.count };
}

export function sampleFile(count: number): File {
  const sample: Sample = { format: 'nutrition-feasibility', count };
  return new File([JSON.stringify(sample, null, 2) + '\n'], 'nutrition-feasibility.json', {
    type: 'application/json',
  });
}
