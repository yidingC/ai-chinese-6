const fs = require('fs');
const path = require('path');
const { chromium } = require('C:/Users/DELLI/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');

const projectRoot = path.resolve(__dirname, '..');
const outputDir = path.join(projectRoot, 'outputs');
const tempDir = path.join(outputDir, 'review-recording-temp');
const segment = process.argv[2] || 'review';
const videoOut = path.join(outputDir, `${segment}-sample-video.webm`);
const audioOut = path.join(outputDir, `${segment}-sample-audio.webm`);
const url = `http://127.0.0.1:5190/review/teacher-density-lang-lab-classmate-video-test.html?frame=0&deskmate=1&record=${encodeURIComponent(segment)}&v=20261103${encodeURIComponent(segment)}`;

fs.mkdirSync(tempDir, { recursive: true });

(async () => {
  const browser = await chromium.launch({
    headless: true,
    executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    args: ['--autoplay-policy=no-user-gesture-required']
  });
  const context = await browser.newContext({
    viewport: { width: 1688, height: 780 },
    recordVideo: { dir: tempDir, size: { width: 1688, height: 780 } }
  });
  const page = await context.newPage();
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => document.documentElement.dataset.recordingComplete === 'true', null, { timeout: 180000 });
  const audioBase64 = await page.evaluate(async () => {
    const blob = window.__reviewAudioBlob;
    if (!blob) return '';
    const bytes = new Uint8Array(await blob.arrayBuffer());
    let binary = '';
    const chunkSize = 0x8000;
    for (let index = 0; index < bytes.length; index += chunkSize) {
      binary += String.fromCharCode(...bytes.subarray(index, index + chunkSize));
    }
    return btoa(binary);
  });
  if (!audioBase64) throw new Error('Review audio capture was empty.');
  fs.writeFileSync(audioOut, Buffer.from(audioBase64, 'base64'));
  const recordedVideo = await page.video().path();
  await context.close();
  await browser.close();
  fs.copyFileSync(recordedVideo, videoOut);
  process.stdout.write(JSON.stringify({ videoOut, audioOut }));
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
