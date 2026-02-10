const cron = require('node-cron');
const NotificationService = require('./NotificationService');

class SchedulerService {
  static init() {
    console.log('Initializing scheduler service...');

    // Check for reminders at 8:00 AM every day
    cron.schedule('0 8 * * *', async () => {
      console.log('Running 8:00 AM reminder check...');
      await NotificationService.checkAndSendReminders();
    }, {
      timezone: 'Asia/Ho_Chi_Minh'
    });

    // Check for reminders at 11:00 AM every day
    cron.schedule('0 11 * * *', async () => {
      console.log('Running 11:00 AM reminder check...');
      await NotificationService.checkAndSendReminders();
    }, {
      timezone: 'Asia/Ho_Chi_Minh'
    });

    // Check for emergency situations at 9:00 PM every day
    cron.schedule('0 21 * * *', async () => {
      console.log('Running emergency situation check...');
      await NotificationService.checkEmergencySituations();
    }, {
      timezone: 'Asia/Ho_Chi_Minh'
    });

    // Also check emergency situations at noon
    cron.schedule('0 12 * * *', async () => {
      console.log('Running noon emergency situation check...');
      await NotificationService.checkEmergencySituations();
    }, {
      timezone: 'Asia/Ho_Chi_Minh'
    });

    console.log('Scheduler service initialized with the following jobs:');
    console.log('- 8:00 AM: Send reminders to users who haven\'t checked in');
    console.log('- 11:00 AM: Send reminders to users who haven\'t checked in');
    console.log('- 12:00 PM: Check for emergency situations');
    console.log('- 9:00 PM: Check for emergency situations');
  }

  // Manual trigger for testing
  static async triggerReminderCheck() {
    console.log('Manually triggering reminder check...');
    await NotificationService.checkAndSendReminders();
  }

  static async triggerEmergencyCheck() {
    console.log('Manually triggering emergency check...');
    await NotificationService.checkEmergencySituations();
  }
}

module.exports = SchedulerService;
