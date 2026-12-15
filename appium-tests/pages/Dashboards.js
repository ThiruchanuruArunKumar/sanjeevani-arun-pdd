const { BasePage } = require('./BasePage');

class PatientDashboardPage extends BasePage {
  async isLoaded(timeout = 12000) {
    return this.isTextVisible('Appointments', timeout);
  }
  async openHome() { await this.tapText('Home'); }
  async openAppointments() { await this.tapText('Appointments'); }
  async openPrescriptions() { await this.tapText('Prescriptions'); }
  async openProfile() { await this.tapText('Profile'); }
  async signOut() {
    await this.openProfile();
    await this.scrollDown();
    await this.tapText('Sign Out');
  }
}

class DoctorDashboardPage extends BasePage {
  async isLoaded(timeout = 12000) {
    return this.isTextVisible('Cases', timeout);
  }
  async openDashboard() { await this.tapText('Dashboard'); }
  async openCases() { await this.tapText('Cases'); }
  async openPrescriptions() { await this.tapText('Prescriptions'); }
  async openProfile() { await this.tapText('Profile'); }
  async signOut() {
    await this.openProfile();
    await this.scrollDown();
    await this.tapText('Sign Out');
  }
}

class AdminDashboardPage extends BasePage {
  async isLoaded(timeout = 12000) {
    return this.isTextVisible('Triage', timeout);
  }
  async openDashboard() { await this.tapText('Dashboard'); }
  async openTriage() { await this.tapText('Triage'); }
  async openRxApproval() { await this.tapText('Rx Approval'); }
  async openUsers() { await this.tapText('Users'); }
  async openDepts() { await this.tapText('Depts'); }
}

module.exports = {
  PatientDashboardPage,
  DoctorDashboardPage,
  AdminDashboardPage
};
