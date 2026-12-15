const { BasePage } = require('./BasePage');

class RegisterPatientPage extends BasePage {
  async isLoaded() {
    return this.isTextVisible('Patient Registration', 10000);
  }

  async fillBasicDetails({ fullName, phone, email, password }) {
    await this.typeInEditText(0, fullName);
    await this.typeInEditText(1, phone);
    await this.typeInEditText(2, email);
    await this.typeInEditText(3, password);
  }

  async submit() {
    await this.scrollDown();
    await this.tapText('Register');
  }
}

class RegisterDoctorPage extends BasePage {
  async isLoaded() {
    return this.isTextVisible('Doctor Registration', 10000);
  }

  async fillBasicDetails({ fullName, phone, email, password, qualification, specialization, experience }) {
    await this.typeInEditText(0, fullName);
    await this.typeInEditText(1, phone);
    await this.typeInEditText(2, email);
    await this.typeInEditText(3, password);
    if (qualification) await this.typeInEditText(4, qualification);
    if (specialization) await this.typeInEditText(5, specialization);
    if (experience !== undefined) await this.typeInEditText(6, String(experience));
  }

  async submit() {
    await this.scrollDown();
    await this.tapText('Register');
  }
}

module.exports = { RegisterPatientPage, RegisterDoctorPage };
