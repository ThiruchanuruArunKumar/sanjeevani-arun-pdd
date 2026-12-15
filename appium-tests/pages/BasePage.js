class BasePage {
  constructor(driver) {
    this.driver = driver;
  }

  async findByText(text, timeout = 10000) {
    const escaped = text.replace(/'/g, "\\'");
    const xpath = `//*[contains(@content-desc, '${escaped}') or contains(@text, '${escaped}')]`;
    const el = await this.driver.$(xpath);
    await el.waitForExist({ timeout });
    return el;
  }

  async findByDesc(desc, timeout = 10000) {
    const el = await this.driver.$(`~${desc}`);
    await el.waitForExist({ timeout });
    return el;
  }

  async findEditText(index = 0, timeout = 10000) {
    const first = await this.driver.$('android.widget.EditText');
    await first.waitForExist({ timeout });
    const all = await this.driver.$$('android.widget.EditText');
    if (!all[index]) throw new Error(`EditText at index ${index} not found (found ${all.length})`);
    return all[index];
  }

  async tapText(text, timeout = 10000) {
    const el = await this.findByText(text, timeout);
    await el.click();
  }

  async tapDesc(desc, timeout = 10000) {
    const el = await this.findByDesc(desc, timeout);
    await el.click();
  }

  async typeInEditText(index, value, timeout = 10000) {
    const el = await this.findEditText(index, timeout);
    await el.click();
    await el.clearValue();
    if (value) await el.setValue(value);
    await this.driver.hideKeyboard().catch(() => {});
  }

  async isTextVisible(text, timeout = 5000) {
    try {
      await this.findByText(text, timeout);
      return true;
    } catch {
      return false;
    }
  }

  async getPageSource() {
    return this.driver.getPageSource();
  }

  async scrollDown() {
    await this.driver.execute('mobile: scrollGesture', {
      left: 100, top: 400, width: 600, height: 900,
      direction: 'down', percent: 0.75
    });
  }

  async getWindowSize() {
    return this.driver.getWindowSize();
  }
}

module.exports = { BasePage };
