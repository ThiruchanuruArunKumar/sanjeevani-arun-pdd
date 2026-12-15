const { Builder, By, until } = require('selenium-webdriver');
const chrome = require('selenium-webdriver/chrome');

const FRONTEND_URL = process.env.FRONTEND_URL || 'http://127.0.0.1:5173';

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

async function loginInCurrentTab(driver, portal, email, password, expectedPath) {
  await driver.get(`${FRONTEND_URL}/login?portal=${portal}`);
  await driver.wait(until.elementLocated(By.css('input[type="email"]')), 10000);
  const emailEl = await driver.findElement(By.css('input[type="email"]'));
  const passEl = await driver.findElement(By.css('input[placeholder="••••••••"]'));
  await emailEl.clear();
  await emailEl.sendKeys(email);
  await passEl.clear();
  await passEl.sendKeys(password);
  const submitBtn = await driver.findElement(By.css('button[type="submit"]'));
  await driver.executeScript('arguments[0].scrollIntoView({block:"center"}); arguments[0].click();', submitBtn);
  await driver.wait(until.urlContains(expectedPath), 20000);
}

async function runMultiTabTest() {
  const options = new chrome.Options();
  options.addArguments(
    '--headless=new',
    '--no-sandbox',
    '--disable-dev-shm-usage',
    '--disable-gpu',
    '--window-size=1440,900'
  );

  const driver = await new Builder().forBrowser('chrome').setChromeOptions(options).build();

  try {
    console.log(`Running Multi-Tab Chrome Session Isolation Test against ${FRONTEND_URL}`);

    // 1. Tab 1: Login as Hospital Admin
    const tab1 = await driver.getWindowHandle();
    await loginInCurrentTab(driver, 'admin', 'admin@sanjeevani.com', 'password123', '/admin');
    const tab1BodyInit = await driver.findElement(By.tagName('body')).getText();
    assert(tab1BodyInit.includes('Hospital Admin'), 'Tab 1 should display Hospital Admin');
    console.log('✓ Tab 1 logged in as Admin (/admin)');

    // 2. Tab 2: Open new tab -> Login as Doctor
    await driver.switchTo().newWindow('tab');
    const tab2 = await driver.getWindowHandle();
    await loginInCurrentTab(driver, 'doctor', 'd1@sanjeevani.com', 'password123', '/doctor');
    const tab2BodyInit = await driver.findElement(By.tagName('body')).getText();
    assert(tab2BodyInit.includes('Arjun Kumar') || tab2BodyInit.includes('DOCTOR'), 'Tab 2 should display Doctor dashboard');
    console.log('✓ Tab 2 logged in as Doctor (/doctor)');

    // 3. Tab 3: Open new tab -> Login as Patient
    await driver.switchTo().newWindow('tab');
    const tab3 = await driver.getWindowHandle();
    await loginInCurrentTab(driver, 'patient', 'p1@sanjeevani.com', 'password123', '/patient');
    const tab3BodyInit = await driver.findElement(By.tagName('body')).getText();
    assert(tab3BodyInit.includes('Rohan Gupta') || tab3BodyInit.includes('PATIENT'), 'Tab 3 should display Patient dashboard');
    console.log('✓ Tab 3 logged in as Patient (/patient)');

    // 4. Verify shared localStorage has NO sanjeevani_token
    const legacyToken = await driver.executeScript('return localStorage.getItem("sanjeevani_token");');
    assert(!legacyToken, `Legacy localStorage sanjeevani_token must not exist, got: ${legacyToken}`);
    console.log('✓ Legacy shared localStorage token is absent');

    // 5. Return to Tab 1 (Admin) & refresh -> MUST remain Admin
    await driver.switchTo().window(tab1);
    await driver.navigate().refresh();
    await driver.wait(until.urlContains('/admin'), 12000);
    await driver.wait(async () => (await driver.findElement(By.tagName('body')).getText()).includes('Hospital Admin'), 10000);
    assert((await driver.getCurrentUrl()).includes('/admin'), 'Tab 1 lost /admin after refresh!');
    console.log('✓ Tab 1 refreshed -> remained Admin Dashboard (/admin)');

    // 6. Switch to Tab 2 (Doctor) & refresh -> MUST remain Doctor
    await driver.switchTo().window(tab2);
    await driver.navigate().refresh();
    await driver.wait(until.urlContains('/doctor'), 12000);
    await driver.wait(async () => (await driver.findElement(By.tagName('body')).getText()).includes('Arjun Kumar'), 10000);
    assert((await driver.getCurrentUrl()).includes('/doctor'), 'Tab 2 lost /doctor after refresh!');
    console.log('✓ Tab 2 refreshed -> remained Doctor Dashboard (/doctor)');

    // 7. Switch to Tab 3 (Patient) & refresh -> MUST remain Patient
    await driver.switchTo().window(tab3);
    await driver.navigate().refresh();
    await driver.wait(until.urlContains('/patient'), 12000);
    await driver.wait(async () => (await driver.findElement(By.tagName('body')).getText()).includes('Rohan Gupta'), 10000);
    assert((await driver.getCurrentUrl()).includes('/patient'), 'Tab 3 lost /patient after refresh!');
    console.log('✓ Tab 3 refreshed -> remained Patient Dashboard (/patient)');

    // 8. Role isolation check: Doctor in Tab 2 directly navigates to /admin -> redirected to /doctor
    await driver.switchTo().window(tab2);
    await driver.get(`${FRONTEND_URL}/admin`);
    await driver.wait(until.urlContains('/doctor'), 10000);
    assert(!(await driver.getCurrentUrl()).includes('/admin'), 'Doctor must not access /admin!');
    console.log('✓ Doctor directly visiting /admin in Tab 2 redirected to /doctor');

    // 9. Cross-portal login rejection check in new Tab 4 (Patient trying Admin portal)
    await driver.switchTo().newWindow('tab');
    const tab4 = await driver.getWindowHandle();
    await driver.get(`${FRONTEND_URL}/login?portal=admin`);
    await driver.wait(until.elementLocated(By.css('input[type="email"]')), 10000);
    await driver.findElement(By.css('input[type="email"]')).sendKeys('p1@sanjeevani.com');
    await driver.findElement(By.css('input[placeholder="••••••••"]')).sendKeys('password123');
    const btn4 = await driver.findElement(By.css('button[type="submit"]'));
    await driver.executeScript('arguments[0].click();', btn4);
    await driver.wait(async () => (await driver.findElement(By.tagName('body')).getText()).includes('Invalid credentials for the ADMIN portal.'), 15000);
    const tab4Token = await driver.executeScript('return sessionStorage.getItem("sanjeevani_tab_token");');
    assert(!tab4Token, 'Tab 4 should not store token on cross-portal rejection');
    console.log('✓ Tab 4 cross-portal login rejected without storing token or redirecting');
    await driver.close();

    // 10. Logout in Tab 2 (Doctor) -> Tab 1 (Admin) and Tab 3 (Patient) stay authenticated!
    await driver.switchTo().window(tab2);
    const logoutBtn = await driver.findElement(By.css('header button[title="Logout"]'));
    await driver.executeScript('arguments[0].click();', logoutBtn);
    await driver.wait(async () => !(await driver.executeScript('return sessionStorage.getItem("sanjeevani_tab_token");')), 5000);
    console.log('✓ Tab 2 (Doctor) logged out cleanly');

    await driver.switchTo().window(tab1);
    await driver.navigate().refresh();
    await driver.wait(until.urlContains('/admin'), 12000);
    await driver.wait(async () => (await driver.findElement(By.tagName('body')).getText()).includes('Hospital Admin'), 12000);
    console.log('✓ Tab 1 (Admin) remained logged in after Tab 2 logout + refresh');

    await driver.switchTo().window(tab3);
    await driver.navigate().refresh();
    await driver.wait(until.urlContains('/patient'), 12000);
    await driver.wait(async () => (await driver.findElement(By.tagName('body')).getText()).includes('Rohan Gupta'), 12000);
    console.log('✓ Tab 3 (Patient) remained logged in after Tab 2 logout + refresh');

    console.log('\nALL MULTI-TAB SESSION & ROLE ISOLATION CHECKS PASSED!');
  } finally {
    await driver.quit();
  }
}

runMultiTabTest().catch((err) => {
  console.error('Multi-tab test FAILED:', err);
  process.exit(1);
});
