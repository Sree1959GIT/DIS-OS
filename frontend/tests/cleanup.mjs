export async function cleanupAll(steps, original) {
  const errors = [];
  for (const step of steps) {
    try {
      await step();
    } catch (error) {
      errors.push(error);
    }
  }
  if (errors.length)
    throw new AggregateError(
      original === undefined ? errors : [original, ...errors],
      'Cleanup failed; original error retained',
      { cause: original },
    );
}
