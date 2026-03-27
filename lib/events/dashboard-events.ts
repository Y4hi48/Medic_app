import { EventEmitter } from 'events';

// Types for different dashboard events
export interface DashboardUpdateEvent {
  type: 'survey_status_changed' | 'survey_created' | 'user_created' | 'payment_updated' | 'email_status_changed' | 'heartbeat' | 'connected';
  data?: {
    surveyId?: string;
    userId?: string;
    oldStatus?: string;
    newStatus?: string;
    emailType?: string;
    timestamp: Date;
  };
  timestamp?: Date;
}

// Global event emitter for dashboard updates
class DashboardEventEmitter extends EventEmitter {
  private static instance: DashboardEventEmitter;

  static getInstance(): DashboardEventEmitter {
    if (!DashboardEventEmitter.instance) {
      DashboardEventEmitter.instance = new DashboardEventEmitter();
    }
    return DashboardEventEmitter.instance;
  }

  emitDashboardUpdate(event: DashboardUpdateEvent) {
    this.emit('dashboard-update', event);
    console.log('Dashboard event emitted:', event);
  }
}

export const dashboardEvents = DashboardEventEmitter.getInstance(); 