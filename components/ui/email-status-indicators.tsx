"use client"

import { EmailTaskType, EmailTaskStatus } from "@prisma/client"
import { Check, Clock, X } from "lucide-react"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { Dictionary } from "@/types/dictionary"

interface EmailTask {
  type: EmailTaskType | string
  status: EmailTaskStatus | string
  sentAt?: Date | null
  scheduledFor: Date
}

interface EmailStatusIndicatorsProps {
  emailTasks: EmailTask[]
  dict: Dictionary
  className?: string
  surveyId?: string // Add surveyId for debugging
}

const getEmailLabels = (dict: Dictionary) => ({
  [EmailTaskType.SURVEY_COMMANDE]: dict.emails.labels.confirm,
  [EmailTaskType.SURVEY_DOWNLOAD]: dict.emails.labels.result,
  [EmailTaskType.SURVEY_REMINDER]: dict.emails.labels.reminder,
  [EmailTaskType.SURVEY_FEEDBACK]: dict.emails.labels.feedback,
})

const STATUS_CONFIG = {
  [EmailTaskStatus.SENT]: {
    icon: Check,
    className: "bg-green-100 text-green-700 border-green-200",
    iconColor: "text-green-600"
  },
  [EmailTaskStatus.PENDING]: {
    icon: Clock,
    className: "bg-yellow-100 text-yellow-700 border-yellow-200 animate-pulse",
    iconColor: "text-yellow-600"
  },
  [EmailTaskStatus.FAILED]: {
    icon: X,
    className: "bg-red-100 text-red-700 border-red-200",
    iconColor: "text-red-600"
  },
  [EmailTaskStatus.CANCELLED]: {
    icon: X,
    className: "bg-gray-100 text-gray-600 border-gray-200",
    iconColor: "text-gray-500"
  },
}

export function EmailStatusIndicators({ emailTasks, dict, className = "", surveyId }: EmailStatusIndicatorsProps) {
  const emailLabels = getEmailLabels(dict)

  // Debug logging - more detailed
  console.log(`🔍 EmailStatusIndicators [${surveyId}] - Raw emailTasks:`, emailTasks)
  console.log(`🔍 EmailStatusIndicators [${surveyId}] - emailTasks length:`, emailTasks?.length)
  console.log(`🔍 EmailStatusIndicators [${surveyId}] - emailTasks details:`, emailTasks?.map((task, i) => `${i}: ${task.type} - ${task.status}`))

  if (!emailTasks || emailTasks.length === 0) {
    return (
      <div className={`flex items-center gap-1 ${className}`}>
        <span className="text-xs text-gray-400">{dict.emails.messages.noEmails}</span>
      </div>
    )
  }

  // Group tasks by type
  const tasksByType = emailTasks.reduce((acc, task) => {
    const type = task.type as EmailTaskType
    if (!acc[type]) {
      acc[type] = []
    }
    acc[type].push(task)
    return acc
  }, {} as Record<EmailTaskType, EmailTask[]>)

  console.log(`🔍 EmailStatusIndicators [${surveyId}] - Grouped tasksByType:`, tasksByType)

  return (
    <TooltipProvider>
      <div className={`flex items-center gap-1 flex-wrap ${className}`}>
        {Object.entries(tasksByType).map(([type, tasks]) => {
          const emailType = type as EmailTaskType
          const label = emailLabels[emailType]

          const allTasks = tasks
          const sentTasks = tasks.filter(task => task.status === EmailTaskStatus.SENT)
          const pendingTasks = tasks.filter(task => task.status === EmailTaskStatus.PENDING)
          const failedTasks = tasks.filter(task => task.status === EmailTaskStatus.FAILED)

          // Show the most relevant status
          const displayTasks = sentTasks.length > 0 ? sentTasks :
            pendingTasks.length > 0 ? pendingTasks : failedTasks

          if (allTasks.length === 0) return null

          const config = STATUS_CONFIG[displayTasks[0]?.status as EmailTaskStatus] || STATUS_CONFIG[EmailTaskStatus.SENT]
          const Icon = config.icon
          const totalCount = allTasks.length

          // Only show count for SURVEY_DOWNLOAD (Result emails)
          const showCount = emailType === EmailTaskType.SURVEY_DOWNLOAD

          console.log(`🔍 ${emailType} [${surveyId}]:`, {
            total: allTasks.length,
            sent: sentTasks.length,
            pending: pendingTasks.length,
            failed: failedTasks.length,
            showCount,
            allTasks: allTasks
          })

          return (
            <Tooltip key={type}>
              <TooltipTrigger asChild>
                <div className={`
                  inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium border cursor-help
                  transition-all duration-200 hover:scale-105
                  ${config.className}
                `}>
                  <Icon className={`w-3 h-3 ${config.iconColor}`} />
                  <span>{label}{showCount ? `: ${totalCount}` : ''}</span>
                </div>
              </TooltipTrigger>
              <TooltipContent side="top" className="max-w-xs">
                <div className="text-sm">
                  <div className="font-medium">{getTooltipTitle(emailType, dict)}</div>
                  <div className="text-xs text-muted-foreground mt-1">
                    {totalCount > 1 ? `${totalCount} emails` : '1 email'}
                  </div>
                  {/* Show ALL emails with their dates */}
                  {allTasks.map((task, index) => (
                    <div key={index} className="text-xs text-muted-foreground mt-1 border-l-2 border-gray-200 pl-2">
                      <div className="font-medium capitalize">{task.status}</div>
                      {task.sentAt && (
                        <div>
                          {dict.emails.tooltips.sentAt}: {new Date(task.sentAt).toLocaleDateString()} {dict.emails.tooltips.at} {new Date(task.sentAt).toLocaleTimeString()}
                        </div>
                      )}
                      {task.status === EmailTaskStatus.PENDING && (
                        <div>
                          {dict.emails.tooltips.scheduledFor}: {new Date(task.scheduledFor).toLocaleDateString()} {dict.emails.tooltips.at} {new Date(task.scheduledFor).toLocaleTimeString()}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </TooltipContent>
            </Tooltip>
          )
        })}
      </div>
    </TooltipProvider>
  )
}

// Helper function to get tooltip titles
function getTooltipTitle(type: EmailTaskType, dict: Dictionary): string {
  switch (type) {
    case EmailTaskType.SURVEY_COMMANDE:
      return dict.emails.tooltips.confirmEmail
    case EmailTaskType.SURVEY_DOWNLOAD:
      return dict.emails.tooltips.resultEmail
    case EmailTaskType.SURVEY_REMINDER:
      return dict.emails.tooltips.reminderEmail
    case EmailTaskType.SURVEY_FEEDBACK:
      return dict.emails.tooltips.feedbackEmail
    default:
      return String(type)
  }
}

// Compact version for tables - shows simple text badges
export function EmailStatusIndicatorsCompact({ emailTasks, dict, className = "", surveyId }: EmailStatusIndicatorsProps) {
  const emailLabels = getEmailLabels(dict)

  // Debug logging for compact version too
  console.log(`🔍 EmailStatusIndicatorsCompact [${surveyId}] - Raw emailTasks:`, emailTasks)

  if (!emailTasks || emailTasks.length === 0) {
    return (
      <div className={`text-center ${className}`}>
        <span className="text-xs text-gray-400">—</span>
      </div>
    )
  }

  // Group tasks by type for easier display
  const tasksByType = emailTasks.reduce((acc, task) => {
    const type = task.type as EmailTaskType
    if (!acc[type]) {
      acc[type] = []
    }
    acc[type].push(task)
    return acc
  }, {} as Record<EmailTaskType, EmailTask[]>)

  console.log(`🔍 EmailStatusIndicatorsCompact [${surveyId}] - Grouped tasksByType:`, tasksByType)

  return (
    <TooltipProvider>
      <div className={`flex flex-col gap-0.5 text-xs ${className}`}>
        {Object.entries(emailLabels).map(([type, label]) => {
          const emailType = type as EmailTaskType
          const tasks = tasksByType[emailType]

          if (!tasks || tasks.length === 0) return null

          const allTasks = tasks
          const sentTasks = tasks.filter(task => task.status === EmailTaskStatus.SENT)
          const pendingTasks = tasks.filter(task => task.status === EmailTaskStatus.PENDING)
          const failedTasks = tasks.filter(task => task.status === EmailTaskStatus.FAILED)

          // Show the most relevant status
          const displayTasks = sentTasks.length > 0 ? sentTasks :
            pendingTasks.length > 0 ? pendingTasks : failedTasks

          if (allTasks.length === 0) return null

          const config = STATUS_CONFIG[displayTasks[0]?.status as EmailTaskStatus] || STATUS_CONFIG[EmailTaskStatus.SENT]
          const Icon = config.icon
          const totalCount = allTasks.length

          // Only show count for SURVEY_DOWNLOAD (Result emails)
          const showCount = emailType === EmailTaskType.SURVEY_DOWNLOAD

          return (
            <Tooltip key={type}>
              <TooltipTrigger asChild>
                <div className="flex items-center gap-1 cursor-help">
                  <span className="text-gray-600 min-w-0">{label}{showCount ? `: ${totalCount}` : ''}</span>
                  <div className="flex items-center gap-0.5">
                    <Icon className={`w-3 h-3 ${config.iconColor}`} />
                  </div>
                </div>
              </TooltipTrigger>
              <TooltipContent side="top">
                <div className="text-sm">
                  <div className="font-medium">{getTooltipTitle(emailType, dict)}</div>
                  <div className="text-xs text-muted-foreground mt-1">
                    {totalCount > 1 ? `${totalCount} emails` : '1 email'}
                  </div>
                  {/* Show ALL emails with their dates */}
                  {allTasks.map((task, index) => (
                    <div key={index} className="text-xs text-muted-foreground mt-1 border-l-2 border-gray-200 pl-2">
                      <div className="font-medium capitalize">{task.status}</div>
                      {task.sentAt && (
                        <div>
                          {dict.emails.tooltips.sentAt}: {new Date(task.sentAt).toLocaleDateString()} {dict.emails.tooltips.at} {new Date(task.sentAt).toLocaleTimeString()}
                        </div>
                      )}
                      {task.status === EmailTaskStatus.PENDING && (
                        <div>
                          {dict.emails.tooltips.scheduledFor}: {new Date(task.scheduledFor).toLocaleDateString()} {dict.emails.tooltips.at} {new Date(task.scheduledFor).toLocaleTimeString()}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </TooltipContent>
            </Tooltip>
          )
        })}
      </div>
    </TooltipProvider>
  )
} 