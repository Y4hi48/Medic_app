import { NextRequest } from 'next/server';
import { dashboardEvents } from '@/lib/events/dashboard-events';

export async function GET(request: NextRequest) {
  // Create a readable stream for Server-Sent Events
  const stream = new ReadableStream({
    start(controller) {
      // Send initial connection message
      const encoder = new TextEncoder();
      controller.enqueue(
        encoder.encode(`data: ${JSON.stringify({ type: 'connected', timestamp: new Date() })}\n\n`)
      );

      // Listen for dashboard updates
      const handleDashboardUpdate = (event: import('@/lib/events/dashboard-events').DashboardUpdateEvent) => {
        const data = `data: ${JSON.stringify(event)}\n\n`;
        try {
          controller.enqueue(encoder.encode(data));
        } catch (error) {
          console.error('Error sending SSE data:', error);
        }
      };

      dashboardEvents.on('dashboard-update', handleDashboardUpdate);

      // Send heartbeat every 30 seconds to keep connection alive
      const heartbeatInterval = setInterval(() => {
        try {
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify({ type: 'heartbeat', timestamp: new Date() })}\n\n`)
          );
        } catch (error) {
          console.error('Error sending heartbeat:', error);
          clearInterval(heartbeatInterval);
        }
      }, 30000);

      // Cleanup function
      request.signal.addEventListener('abort', () => {
        dashboardEvents.off('dashboard-update', handleDashboardUpdate);
        clearInterval(heartbeatInterval);
        try {
          controller.close();
        } catch (error) {
          console.error('Error closing controller:', error);
        }
      });
    },
  });

  // Base headers for SSE
  const headers: Record<string, string> = {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    'Connection': 'keep-alive',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET',
    'Access-Control-Allow-Headers': 'Cache-Control',
  };

  // Add Nginx-specific header only in production
  if (process.env.NODE_ENV === 'production') {
    headers['X-Accel-Buffering'] = 'no';
  }

  return new Response(stream, { headers });
} 