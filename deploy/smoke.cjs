// Local service checks only. Never submit forms or call payment endpoints.
async function probe(port, path, verify) {
  try {
    const response = await fetch(`http://127.0.0.1:${port}${path}`, {
      redirect: 'manual', signal: AbortSignal.timeout(15000)
    });
    if (response.status !== 200 || !await verify(response)) throw Error();
    console.log('Passed', path);
  } catch {
    console.error('Failed', path);
    process.exitCode = 1;
  }
}
async function main() {
  const local = process.argv[2] === '--local';
  if (local) console.log('Development check only. SQLite is allowed.');
  await probe(8000, '/api/health', async response => {
    const data = await response.json();
    console.log('Floor-plan database', data.database_mode);
    return (data.database_mode === 'mysql' || (local && data.database_mode === 'sqlite')) && data.database_connected === true && data.model_available === true;
  });
  for (const path of ['/', '/contact', '/vastu-consultation']) {
    await probe(3000, path, async response => response.headers.get('content-type')?.includes('text/html') &&
      (await response.text()).toLowerCase().includes('lhasa'));
  }
  await probe(3000, '/api/vastu-bookings', async response => Array.isArray((await response.json()).slots));
}
main();
