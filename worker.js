const onboardingWorker = require('./workers/onboardingWorker');

async function startWorker() {
  try {
    console.log('Starting User Onboarding Worker Service...');
    
    await onboardingWorker.start();
    
    console.log('Worker service started successfully');
    
    // Keep the process running
    process.on('SIGINT', async () => {
      console.log('Received SIGINT, gracefully shutting down worker...');
      await onboardingWorker.stop();
      process.exit(0);
    });
    
    process.on('SIGTERM', async () => {
      console.log('Received SIGTERM, gracefully shutting down worker...');
      await onboardingWorker.stop();
      process.exit(0);
    });
    
  } catch (error) {
    console.error('Failed to start worker service:', error);
    process.exit(1);
  }
}

startWorker();