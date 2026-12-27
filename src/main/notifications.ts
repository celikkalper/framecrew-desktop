import { Notification } from 'electron';
import type { ApprovalChange } from './officeEvents';
import { mac } from './platform';
import { resource } from './resources';

/** One notification per waiting approval; it goes away when the approval is settled. */
export class ApprovalNotifications {
  // Kept here, otherwise a notification is garbage collected and its click is lost.
  private shown = new Map<string, { folder: string; notification: Notification }>();

  constructor(private onClick: (folder: string, jobId: string) => void) {}

  /** `office` is named only when there are several. */
  update(folder: string, { added, removed }: ApprovalChange, title: string, office?: string) {
    for (const id of removed) this.close(id);
    for (const { id, jobId, jobTitle, title: card } of added) {
      const notification = new Notification({ title, body: [jobTitle, card, office].filter(Boolean).join('\n'), ...(!mac && { icon: resource('icon.png') }) });
      notification.on('click', () => this.onClick(folder, jobId));
      notification.show();
      this.shown.set(id, { folder, notification });
    }
  }

  clear(folder: string) { for (const [id, entry] of [...this.shown]) if (entry.folder === folder) this.close(id); }

  private close(id: string) {
    this.shown.get(id)?.notification.close();
    this.shown.delete(id);
  }
}
