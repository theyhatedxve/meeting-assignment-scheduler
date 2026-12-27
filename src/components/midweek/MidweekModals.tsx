import React from 'react';
import type { DatedAssignmentRef } from '../../domain/conflicts/sameDayConflicts';
import type { MidweekMeeting, MidweekPart } from '../../domain/midweek/types';
import type { Publisher } from '../../domain/publishers/types';
import {
  resolveMidweekPartRole,
  type StageRoleKey,
} from '../../domain/roles/roleEligibility';
import { StagePublisherPickerModal } from '../common/StagePublisherPickerModal';
import type { MidweekHeaderPickerField } from './MidweekHeaderCard';
import { MidweekPartEditorModal } from './MidweekPartEditorModal';

interface MidweekModalsProps {
  readonly meeting: MidweekMeeting;
  readonly editingPart: MidweekPart | null;
  readonly partPickRole: 'primary' | 'assistant' | null;
  readonly headerPickField: MidweekHeaderPickerField | null;
  readonly publishers: readonly Publisher[];
  readonly publisherById: ReadonlyMap<string, Publisher>;
  readonly lastAssigned: ReadonlyMap<string, string>;
  readonly techRefs: readonly DatedAssignmentRef[];
  readonly onChangeMeeting: (next: MidweekMeeting) => void;
  readonly onSetPartPickRole: (role: 'primary' | 'assistant' | null) => void;
  readonly onClosePartEditor: () => void;
  readonly onClosePicker: () => void;
}

export function MidweekModals({
  meeting,
  editingPart,
  partPickRole,
  headerPickField,
  publishers,
  publisherById,
  lastAssigned,
  techRefs,
  onChangeMeeting,
  onSetPartPickRole,
  onClosePartEditor,
  onClosePicker,
}: MidweekModalsProps) {
  const roleKey: StageRoleKey =
    partPickRole && editingPart
      ? resolveMidweekPartRole(editingPart, partPickRole)
      : headerPickField === 'chairman'
        ? 'midweek-chairman'
        : headerPickField === 'auxCounselor'
          ? 'midweek-aux-counselor'
          : 'midweek-prayer';

  const selectedId =
    partPickRole && editingPart
      ? partPickRole === 'primary'
        ? editingPart.primaryPublisherId
        : editingPart.assistantPublisherId
      : headerPickField === 'chairman'
        ? meeting.chairmanPublisherId
        : headerPickField === 'auxCounselor'
          ? meeting.auxCounselorPublisherId
          : headerPickField === 'openingPrayer'
            ? meeting.openingPrayerPublisherId
            : meeting.closingPrayerPublisherId;

  return (
    <>
      <MidweekPartEditorModal
        visible={editingPart !== null && partPickRole === null}
        part={editingPart}
        publisherById={publisherById}
        onPickPublisher={onSetPartPickRole}
        onSave={(updated) =>
          onChangeMeeting({
            ...meeting,
            parts: meeting.parts.map((p) => (p.id === updated.id ? updated : p)),
          })
        }
        onDelete={(id) =>
          onChangeMeeting({
            ...meeting,
            parts: meeting.parts.filter((p) => p.id !== id),
          })
        }
        onClose={onClosePartEditor}
      />

      <StagePublisherPickerModal
        visible={headerPickField !== null || partPickRole !== null}
        title={partPickRole ? 'Select Publisher for Part' : 'Select Publisher'}
        meetingDate={meeting.meetingDate}
        currentSource="midweek"
        roleKey={roleKey}
        selectedPublisherId={selectedId}
        publishers={publishers}
        lastAssignedById={lastAssigned}
        otherDayRefs={techRefs}
        onSelect={(pubId) => {
          if (partPickRole && editingPart) {
            const updated: MidweekPart =
              partPickRole === 'primary'
                ? { ...editingPart, primaryPublisherId: pubId }
                : { ...editingPart, assistantPublisherId: pubId };
            onChangeMeeting({
              ...meeting,
              parts: meeting.parts.map((p) => (p.id === updated.id ? updated : p)),
            });
            onSetPartPickRole(null);
            return;
          }
          if (headerPickField === 'chairman') onChangeMeeting({ ...meeting, chairmanPublisherId: pubId });
          if (headerPickField === 'auxCounselor') onChangeMeeting({ ...meeting, auxCounselorPublisherId: pubId });
          if (headerPickField === 'openingPrayer') onChangeMeeting({ ...meeting, openingPrayerPublisherId: pubId });
          if (headerPickField === 'closingPrayer') onChangeMeeting({ ...meeting, closingPrayerPublisherId: pubId });
          onClosePicker();
        }}
        onClose={onClosePicker}
      />
    </>
  );
}
