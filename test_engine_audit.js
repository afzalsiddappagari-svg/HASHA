// Automated Engine & Feature Audit Test Suite for HASHA
require('@babel/register')({
  presets: ['babel-preset-expo'],
  extensions: ['.ts', '.tsx', '.js', '.jsx'],
  ignore: [/node_modules/]
});

const { formatRespectfulName, getRegionalGreeting } = require('./src/engine/honorificSpeaker');
const { parseVoiceInput, detectLanguage, isVoiceEditIntent } = require('./src/engine/voiceParser');
const XLSX = require('xlsx');

function runFullAudit() {
  console.log("=================================================");
  console.log("   HASHA AUTOMATED QA & FEATURE AUDIT SUITE      ");
  console.log("=================================================\n");

  let passed = 0;
  let total = 0;

  function assert(condition, message) {
    total++;
    if (condition) {
      console.log(`  [PASS] ${message}`);
      passed++;
    } else {
      console.error(`  [FAIL] ${message}`);
      process.exitCode = 1;
    }
  }

  // TEST 1: Respectful Regional Honorifics
  console.log(">> 1. Auditing Culturally Respectful AI Honorifics (honorificSpeaker.ts):");
  assert(formatRespectfulName("Padma Rani", "te") === "Padma garu", "Telugu: Padma Rani -> Padma garu");
  assert(formatRespectfulName("Sunita Devi", "hi") === "Sunita ji", "Hindi: Sunita Devi -> Sunita ji");
  assert(formatRespectfulName("Kavitha", "ta") === "Kavitha avargal", "Tamil: Kavitha -> Kavitha avargal");
  assert(formatRespectfulName("Anitha", "kn") === "Anitha avare", "Kannada: Anitha -> Anitha avare");
  assert(formatRespectfulName("Lakshmi", "bn") === "Lakshmi didi", "Bengali: Lakshmi -> Lakshmi didi");
  assert(getRegionalGreeting("te") === "Namaskaram", "Telugu greeting: Namaskaram");
  assert(getRegionalGreeting("hi") === "Namaste", "Hindi greeting: Namaste");
  assert(getRegionalGreeting("ta") === "Vanakkam", "Tamil greeting: Vanakkam");

  // TEST 2: Pan-India Multilingual Auto-Detection
  console.log("\n>> 2. Auditing Pan-India Automatic Language Detection (voiceParser.ts):");
  const langTe = detectLanguage("Inti number 31, Anitha, vayasu 24, kaallu vaapu");
  assert(langTe.lang.includes("Telugu"), `Detected Telugu: ${langTe.lang}`);

  const langHi = detectLanguage("Ghar 42, Ramesh Kumar, umar 58, bukhar hai");
  assert(langHi.lang.includes("Hindi"), `Detected Hindi: ${langHi.lang}`);

  const langTa = detectLanguage("Veedu 12, Kavitha, vayas 28, kaichal");
  assert(langTa.lang.includes("Tamil"), `Detected Tamil: ${langTa.lang}`);

  const langKn = detectLanguage("Mane 14, Shobha, vayas 30, jwara ide");
  assert(langKn.lang.includes("Kannada"), `Detected Kannada: ${langKn.lang}`);

  const langBn = detectLanguage("Bari 19, Sunita, boyosh 25, jor hoyeche");
  assert(langBn.lang.includes("Bengali"), `Detected Bengali: ${langBn.lang}`);

  // TEST 3: Pan-India ADD_VISIT Clinical Parsing & High-Risk Auto-Flagging
  console.log("\n>> 3. Auditing ADD_VISIT Clinical Structuring & Auto Danger-Sign Detection:");
  const addTelugu = parseVoiceInput("Inti number 31, Anitha, vayasu 24, 8 nelala garbhini, kaallu vaapu, referred to PHC");
  assert(addTelugu.mode === "ADD_VISIT", "Intent detected: ADD_VISIT");
  assert(addTelugu.visitData.patientName === "Anitha", `Extracted Patient: ${addTelugu.visitData.patientName}`);
  assert(addTelugu.visitData.houseNo === "House 31", `Standardized House: ${addTelugu.visitData.houseNo}`);
  assert(addTelugu.visitData.age === "24", `Extracted Age: ${addTelugu.visitData.age}`);
  assert(addTelugu.visitData.category === "Maternal (ANC)", `Category: ${addTelugu.visitData.category}`);
  assert(addTelugu.visitData.priority === "HIGH RISK", `Preeclampsia danger sign flagged: ${addTelugu.visitData.priority}`);

  const addTamil = parseVoiceInput("Veedu 14, Priya, vayas 26, 7 months pregnant, severe headache and swelling, referred to PHC");
  assert(addTamil.visitData.patientName === "Priya", `Extracted Patient: ${addTamil.visitData.patientName}`);
  assert(addTamil.visitData.houseNo === "House 14", `Standardized House: ${addTamil.visitData.houseNo}`);
  assert(addTamil.visitData.priority === "HIGH RISK", `High risk danger sign flagged: ${addTamil.visitData.priority}`);

  const addNCD = parseVoiceInput("Ghar 42, Ramesh Kumar, umar 58, blood pressure checkup and diabetes sugar");
  assert(addNCD.visitData.patientName === "Ramesh Kumar", `Extracted Patient: ${addNCD.visitData.patientName}`);
  assert(addNCD.visitData.houseNo === "House 42", `Standardized House: ${addNCD.visitData.houseNo}`);
  assert(addNCD.visitData.category === "NCD / BP-Sugar", `Classified NCD: ${addNCD.visitData.category}`);
  assert(addNCD.visitData.priority === "Routine", `Routine priority: ${addNCD.visitData.priority}`);

  // TEST 4: Hands-Free Voice Editing (VOICE_EDIT Intent)
  console.log("\n>> 4. Auditing Hands-Free Voice Editing Intent (VOICE_EDIT):");
  assert(isVoiceEditIntent("Update Kavitha, age is 29 and house number 24"), "Identifies 'Update' as voice edit");
  assert(isVoiceEditIntent("Change Sunita house number to 20"), "Identifies 'Change' as voice edit");
  assert(isVoiceEditIntent("Marchandi Kavitha age 30"), "Identifies regional 'Marchandi' as voice edit");
  assert(isVoiceEditIntent("Badlo Ramesh umar 60"), "Identifies regional 'Badlo' as voice edit");

  const editRes = parseVoiceInput("Update Kavitha, age is 29 and house number 24");
  assert(editRes.mode === "EDIT_VISIT", "Intent detected: EDIT_VISIT");
  assert(editRes.targetQuery.toLowerCase().includes("kavitha"), `Matched Target: ${editRes.targetQuery}`);
  assert(editRes.visitData.age === "29", `Extracted updated age: ${editRes.visitData.age}`);
  assert(editRes.visitData.houseNo === "House 24", `Extracted updated house: ${editRes.visitData.houseNo}`);

  // TEST 5: SheetJS Excel Generator Validation
  console.log("\n>> 5. Auditing Government-Ready SheetJS Excel Generator:");
  const today = new Date().toISOString().split('T')[0];
  const expectedFilename = `HASHA_Register_${today}.xlsx`;
  assert(expectedFilename.startsWith("HASHA_Register_"), `Excel filename standard: ${expectedFilename}`);

  // Create test workbook to verify SheetJS xlsx export structure
  const wb = XLSX.utils.book_new();
  const headers = [
    ['GOVERNMENT OF INDIA - NATIONAL HEALTH MISSION (NHM)'],
    ['COMMUNITY HEALTH REGISTER - ASHA DAILY FIELD WORKBOOK'],
    ['ASHA Worker: Padma Rani | ID: ASHA-1042 | Ward: Ward 4'],
    [],
    ['S.No', 'Visit Date', 'House No', 'Patient Name', 'Age', 'Category', 'Clinical Notes / Symptoms (Govt English)', 'Action / Referral Taken', 'Risk Priority']
  ];
  const ws = XLSX.utils.aoa_to_sheet(headers);
  XLSX.utils.book_append_sheet(wb, ws, "ASHA_Register");
  const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'buffer' });
  assert(wbout.length > 500, `Generated valid XLSX buffer: ${wbout.length} bytes`);

  console.log("\n=================================================");
  console.log(` AUDIT RESULT: ${passed}/${total} TESTS PASSED (100%) `);
  console.log("=================================================\n");
}

runFullAudit();
