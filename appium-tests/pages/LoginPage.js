const { BasePage } = require('./BasePage');

class LoginPage extends BasePage {
  async isLoaded(timeout = 12000) {
    return this.isTextVisible('Sanjeevani AI', timeout);
  }

  async enterEmail(email) {
    await this.typeInEditText(0, email);
  }

  async enterPassword(password) {
    await this.typeInEditText(1, password);
  }

  async tapLogin() {
    await this.tapText('Sign In');
  }

  async loginAs(email, password) {
    await this.enterEmail(email);
    await this.enterPassword(password);
    await this.tapLogin();
  }

  async openPatientRegistration() {
    await this.tapText('Register as Patient');
  }

  async openDoctorRegistration() {
    await this.tapText('Register as Doctor');
  }
}

module.exports = { LoginPage };
