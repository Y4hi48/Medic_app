import { dashboardEvents } from './dashboard-events';

export function emitSurveyStatusChange(
  surveyId: string,
  userId: string,
  oldStatus: string,
  newStatus: string
) {
  dashboardEvents.emitDashboardUpdate({
    type: 'survey_status_changed',
    data: {
      surveyId,
      userId,
      oldStatus,
      newStatus,
      timestamp: new Date(),
    },
  });
}

export function emitSurveyCreated(surveyId: string, userId: string) {
  dashboardEvents.emitDashboardUpdate({
    type: 'survey_created',
    data: {
      surveyId,
      userId,
      timestamp: new Date(),
    },
  });
}

export function emitPaymentUpdated(surveyId: string, userId: string, paymentStatus: string) {
  dashboardEvents.emitDashboardUpdate({
    type: 'payment_updated',
    data: {
      surveyId,
      userId,
      newStatus: paymentStatus,
      timestamp: new Date(),
    },
  });
}

export function emitEmailStatusChange(
  surveyId: string,
  userId: string,
  emailType: string,
  oldStatus: string,
  newStatus: string
) {
  dashboardEvents.emitDashboardUpdate({
    type: 'email_status_changed',
    data: {
      surveyId,
      userId,
      emailType,
      oldStatus,
      newStatus,
      timestamp: new Date(),
    },
  });
} 