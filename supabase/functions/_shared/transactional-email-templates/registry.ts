/// <reference types="npm:@types/react@18.3.1" />
import * as React from 'npm:react@18.3.1'

export interface TemplateEntry {
  component: React.ComponentType<any>
  subject: string | ((data: Record<string, any>) => string)
  to?: string
  displayName?: string
  previewData?: Record<string, any>
}

import { template as paymentRequestCreated } from './payment-request-created.tsx'
import { template as newChatMessage } from './new-chat-message.tsx'
import { template as availabilityEventAdded } from './availability-event-added.tsx'
import { template as teamSelectionPublished } from './team-selection-published.tsx'
import { template as adminBroadcast } from './admin-broadcast.tsx'
import { template as shopOrderNotification } from './shop-order-notification.tsx'
import { template as meetingInvite } from './meeting-invite.tsx'
import { template as teamInvite } from './team-invite.tsx'
import { template as presentationSeatsAllocated } from './presentation-seats-allocated.tsx'
import { template as photoClaimLink } from './photo-claim-link.tsx'
import { template as registrationConfirmation } from './registration-confirmation.tsx'
import { template as tournamentParkingReminder } from './tournament-parking-reminder.tsx'
import { template as shopOrderConfirmation } from './shop-order-confirmation.tsx'
import { template as homeworkAssigned } from './homework-assigned.tsx'
import { template as tournamentTeamSheetMessage } from './tournament-team-sheet-message.tsx'

export const TEMPLATES: Record<string, TemplateEntry> = {
  'payment-request-created': paymentRequestCreated,
  'new-chat-message': newChatMessage,
  'availability-event-added': availabilityEventAdded,
  'team-selection-published': teamSelectionPublished,
  'admin-broadcast': adminBroadcast,
  'shop-order-notification': shopOrderNotification,
  'meeting-invite': meetingInvite,
  'team-invite': teamInvite,
  'presentation-seats-allocated': presentationSeatsAllocated,
  'photo-claim-link': photoClaimLink,
  'registration-confirmation': registrationConfirmation,
  'tournament-parking-reminder': tournamentParkingReminder,
  'shop-order-confirmation': shopOrderConfirmation,
  'homework-assigned': homeworkAssigned,
  'tournament-team-sheet-message': tournamentTeamSheetMessage,
}
