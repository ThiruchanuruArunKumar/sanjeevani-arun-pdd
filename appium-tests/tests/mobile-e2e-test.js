const { runAppiumSuite } = require('../runners/parallelRunner');

const validateOnly = process.argv.includes('--validate');

runAppiumSuite({ validateOnly })
  .then(() => {
    process.exit(0);
  })
  .catch((err) => {
    console.error('Appium E2E Execution Failed:', err.message);
    process.exit(1);
  });
