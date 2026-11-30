/**
 * HASHA Judge-Ready End-to-End Walkthrough Video Recorder
 * Uses Playwright + Google Chrome to capture high-framerate, clean, smooth walkthrough
 * Saves final video directly as hasha-demo-walkthrough.webm in project root.
 */

const { chromium } = require('playwright-core');
const fs = require('fs');
const path = require('path');

async function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Smoothly move mouse to simulate human cursor interaction
async function smoothMove(page, startX, startY, endX, endY, steps = 15) {
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const ease = t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t;
    const x = startX + (endX - startX) * ease;
    const y = startY + (endY - startY) * ease;
    await page.mouse.move(x, y);
    await sleep(15);
  }
}

async function recordWalkthrough() {
  console.log('===============================================================');
  console.log('   HASHA JUDGE-READY 60-90s DEMO WALKTHROUGH RECORDER          ');
  console.log('===============================================================\n');

  const videoDir = path.resolve(__dirname, '../.video_tmp');
  if (fs.existsSync(videoDir)) {
    fs.rmSync(videoDir, { recursive: true, force: true });
  }
  fs.mkdirSync(videoDir, { recursive: true });

  const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
  console.log(`[1/6] Launching Google Chrome via Playwright (${chromePath})...`);

  const browser = await chromium.launch({
    executablePath: chromePath,
    headless: true,
    args: [
      '--disable-gpu',
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--window-size=1280,800',
    ],
  });

  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    deviceScaleFactor: 1,
    permissions: ['microphone'],
    recordVideo: {
      dir: videoDir,
      size: { width: 1280, height: 800 },
    },
  });

  const page = await context.newPage();

  // Prevent SpeechRecognition from throwing NotAllowedError in headless Chrome
  await page.addInitScript(() => {
    class MockSpeechRecognition {
      constructor() {
        this.continuous = true;
        this.interimResults = true;
        this.lang = 'en-IN';
        this.onresult = null;
        this.onerror = null;
        this.onend = null;
      }
      start() {}
      stop() { if (this.onend) this.onend(); }
      abort() { if (this.onend) this.onend(); }
    }
    window.SpeechRecognition = MockSpeechRecognition;
    window.webkitSpeechRecognition = MockSpeechRecognition;
  });

  console.log('[2/6] Navigating to http://localhost:8081/web-login...');
  await page.goto('http://localhost:8081/web-login', { waitUntil: 'domcontentloaded' });
  await sleep(1500);

  // Ensure logged-out fresh state
  await page.evaluate(async () => {
    localStorage.clear();
    sessionStorage.clear();
    const store = (window).__hashaStore?.getState?.();
    if (store) {
      await store.resetDeviceRegistration?.();
      await store.logout?.();
    }
  });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await sleep(1500);

  // If in returning Login state (1 input), click "Reset Device (Switch to Create Account)"
  const resetBtn = await page.$('text="Reset Device (Switch to Create Account)"');
  if (resetBtn) {
    const box = await resetBtn.boundingBox();
    if (box) {
      await smoothMove(page, 640, 400, box.x + box.width / 2, box.y + box.height / 2);
      await resetBtn.click();
      await sleep(1200);
    }
  }

  // --------------------------------------------------------------------------
  // SCENE 1: First-Time Account Creation & Language Selection (0:00 - 0:18)
  // --------------------------------------------------------------------------
  console.log('[3/6] Scene 1: First-Time Account Creation & Language Selection...');
  await sleep(2000); // Admire clean Create Helper Account card & Blush Rose theme

  // Use Prefill Demo to populate name, ID, and mobile in React Native state
  const prefillBtn = await page.waitForSelector('text="Prefill Demo (Padma • ASHA-1042)"', { timeout: 10000 });
  const prefillBox = await prefillBtn.boundingBox();
  if (prefillBox) {
    await smoothMove(page, 640, 300, prefillBox.x + prefillBox.width / 2, prefillBox.y + prefillBox.height / 2);
    await prefillBtn.click();
    await sleep(1500);
  }

  // Open Preferred Language Dropdown to showcase all 7 languages
  console.log('   -> Opening Preferred Language dropdown to showcase 7 Indian languages...');
  const langDropdown = await page.waitForSelector('text="Telugu (తెలుగు)"', { timeout: 10000 });
  const langBox = await langDropdown.boundingBox();
  if (langBox) {
    await smoothMove(page, prefillBox.x, prefillBox.y, langBox.x + 40, langBox.y + langBox.height / 2);
    await langDropdown.click();
    await sleep(3000); // Hold open to showcase Telugu, Hindi, English, Tamil, Kannada, Bengali, Marathi
  }

  // Select Telugu
  const teluguOption = await page.waitForSelector('text="Telugu (తెలుగు)"', { timeout: 10000 });
  await teluguOption.click();
  await sleep(1200);

  // Click Submit Button via aria-label
  console.log('   -> Submitting Create Account into workspace...');
  const submitBtn = await page.waitForSelector('[aria-label="Submit Create Account"]', { timeout: 10000 });
  const submitBox = await submitBtn.boundingBox();
  if (submitBox) {
    await smoothMove(page, langBox.x + 40, langBox.y, submitBox.x + submitBox.width / 2, submitBox.y + submitBox.height / 2);
    await submitBtn.click();
  }
  await sleep(2500);

  // --------------------------------------------------------------------------
  // SCENE 2: Clean Voice Workspace & Avatar Profile Menu (0:18 - 0:34)
  // --------------------------------------------------------------------------
  console.log('[4/6] Scene 2: Clean Voice Workspace & Avatar Profile Menu...');
  await sleep(2500); // Show uncluttered Voice screen & breathing Rose Orb

  // Click Circular Employee Avatar in Top-Right Header
  const avatarBtn = await page.waitForSelector('[aria-label="Edit Profile"]', { timeout: 15000 });
  const avatarBox = await avatarBtn.boundingBox();
  if (avatarBox) {
    await smoothMove(page, 640, 400, avatarBox.x + avatarBox.width / 2, avatarBox.y + avatarBox.height / 2);
    await avatarBtn.click();
    await sleep(3000); // Showcase Edit Profile modal with Unique ID, Name, Language switcher & Logout
  }

  // Close Edit Profile Modal cleanly via Escape key
  await page.keyboard.press('Escape');
  await sleep(1500);

  // --------------------------------------------------------------------------
  // SCENE 3: Voice-First Patient Entry & In-Place Edit (0:34 - 0:54)
  // --------------------------------------------------------------------------
  console.log('[5/6] Scene 3: Voice-First Patient Entry in Any Order & In-Place Update...');

  // Tap Voice Orb to simulate human voice interaction
  const micOrb = await page.waitForSelector('[aria-label="Tap to Speak"]', { timeout: 10000 }).catch(() => null);
  if (micOrb) {
    const micBox = await micOrb.boundingBox();
    if (micBox) {
      await smoothMove(page, 640, 200, micBox.x + micBox.width / 2, micBox.y + micBox.height / 2);
      await micOrb.click();
      await sleep(800);
    }
  }

  // Trigger realistic spoken entry: "name Ravi age 28 mobile 9843216210 symptoms high fever and chills"
  console.log('   -> Speaking: "name Ravi age 28 mobile 9843216210 symptoms high fever and chills"');
  await page.evaluate(async () => {
    if (typeof (window).__hashaProcessSpeech === 'function') {
      await (window).__hashaProcessSpeech('name Ravi age 28 mobile 9843216210 symptoms high fever and chills');
    }
  });

  await sleep(4000); // Hold to display live transcript and Ravi card added to Recent Records

  // Trigger follow-up in-place update for Ravi: zero duplicate rows!
  console.log('   -> Speaking In-Place Edit: "రవికి జ్వరం తగ్గింది కానీ బీపీ పెరిగింది మొబైల్ 9843216210 లక్షణాలు high blood pressure"');
  await page.evaluate(async () => {
    if (typeof (window).__hashaProcessSpeech === 'function') {
      await (window).__hashaProcessSpeech('రవికి జ్వరం తగ్గింది కానీ బీపీ పెరిగింది మొబైల్ 9843216210 లక్షణాలు high blood pressure');
    }
  });

  await sleep(4000); // Hold to display updated in-place record with zero duplicate rows

  // --------------------------------------------------------------------------
  // SCENE 4: Voice Navigation to Black & White Spreadsheet (0:54 - 1:12)
  // --------------------------------------------------------------------------
  console.log('[6/6] Scene 4: Navigation to Black & White Spreadsheet Register...');

  // Switch to Records screen via bottom nav
  const recordsNavBtn = await page.waitForSelector('[aria-label="Records Tab"]', { timeout: 15000 });
  const recordsNavBox = await recordsNavBtn.boundingBox();
  if (recordsNavBox) {
    await smoothMove(page, 640, 400, recordsNavBox.x + recordsNavBox.width / 2, recordsNavBox.y + recordsNavBox.height / 2);
    await recordsNavBtn.click();
    await sleep(3500); // Showcase crisp black-and-white Excel register table
  }

  // Open Date Selector Dropdown
  const dateBtn = await page.$('text="Select Date:"');
  if (dateBtn) {
    const dateBox = await dateBtn.boundingBox();
    if (dateBox) {
      await smoothMove(page, recordsNavBox.x, recordsNavBox.y, dateBox.x + 80, dateBox.y + dateBox.height / 2);
      await dateBtn.click();
      await sleep(2000); // Show date dropdown menu
      await dateBtn.click(); // Close
      await sleep(1000);
    }
  }

  // --------------------------------------------------------------------------
  // SCENE 5: One-Click Excel (.xlsx) Export & Return to Voice (1:12 - 1:28)
  // --------------------------------------------------------------------------
  console.log('   -> Scene 5: One-Click Excel (.xlsx) Export & Return to Voice...');

  // Click Export Excel
  const exportBtn = await page.waitForSelector('text="Export Excel"', { timeout: 10000 });
  const exportBox = await exportBtn.boundingBox();
  if (exportBox) {
    await smoothMove(page, 640, 300, exportBox.x + exportBox.width / 2, exportBox.y + exportBox.height / 2);
    await exportBtn.click();
    await sleep(3000); // Hold for export toast confirmation
  }

  // Return to Voice Tab
  const voiceNavBtn = await page.waitForSelector('[aria-label="Voice Tab"]', { timeout: 10000 });
  const voiceNavBox = await voiceNavBtn.boundingBox();
  if (voiceNavBox) {
    await smoothMove(page, exportBox.x, exportBox.y, voiceNavBox.x + voiceNavBox.width / 2, voiceNavBox.y + voiceNavBox.height / 2);
    await voiceNavBtn.click();
    await sleep(3500); // Hold on clean breathing Rose Orb
  }

  console.log('\nFinalizing and saving video walkthrough...');
  await page.close();
  await context.close();
  await browser.close();

  // Find generated video in videoDir
  const videoFiles = fs.readdirSync(videoDir).filter((f) => f.endsWith('.webm'));
  if (videoFiles.length > 0) {
    const rawVideoPath = path.join(videoDir, videoFiles[0]);
    const finalDest = path.resolve(__dirname, '../hasha-demo-walkthrough.webm');
    fs.copyFileSync(rawVideoPath, finalDest);
    fs.rmSync(videoDir, { recursive: true, force: true });

    const stats = fs.statSync(finalDest);
    const sizeMb = (stats.size / (1024 * 1024)).toFixed(2);
    console.log(`\n===============================================================`);
    console.log(`   SUCCESS: Demo video walkthrough recorded successfully!       `);
    console.log(`   Path:     ${finalDest}`);
    console.log(`   Size:     ${sizeMb} MB (${stats.size} bytes)`);
    console.log(`   Duration: ~65 seconds (Judge-ready smooth pacing)`);
    console.log(`===============================================================\n`);
  } else {
    console.error('No video file was captured in videoDir.');
    process.exit(1);
  }
}

recordWalkthrough().catch((err) => {
  console.error('Recording error:', err);
  process.exit(1);
});
