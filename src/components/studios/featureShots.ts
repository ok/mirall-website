// Screenshots for the Studios feature pages: the same captures the docs use (light theme,
// 1344×1165), one from the Console and one from the computer it manages. Each is
// shown at most half the content width, so three widths cover it.

import profileEditor from '../../assets/studios-docs/profile-editor.webp?w=672;1008;1344&format=webp&as=srcset'
import profileEditorSrc from '../../assets/studios-docs/profile-editor.webp?w=1008&format=webp'
import managedOrganization from '../../assets/studios-docs/managed-organization.webp?w=672;1008;1344&format=webp&as=srcset'
import managedOrganizationSrc from '../../assets/studios-docs/managed-organization.webp?w=1008&format=webp'
import instances from '../../assets/studios-docs/instances.webp?w=672;1008;1344&format=webp&as=srcset'
import instancesSrc from '../../assets/studios-docs/instances.webp?w=1008&format=webp'
import settingsBackup from '../../assets/docs/settings-backup.webp?w=672;1008;1344&format=webp&as=srcset'
import settingsBackupSrc from '../../assets/docs/settings-backup.webp?w=1008&format=webp'
import managedActivityLog from '../../assets/studios-docs/managed-activity-log.webp?w=672;1008;1344&format=webp&as=srcset'
import managedActivityLogSrc from '../../assets/studios-docs/managed-activity-log.webp?w=1008&format=webp'
import networkStatus from '../../assets/docs/network-status.webp?w=672;1008;1344&format=webp&as=srcset'
import networkStatusSrc from '../../assets/docs/network-status.webp?w=1008&format=webp'
import auditLog from '../../assets/studios-docs/audit-log.webp?w=672;1008;1344&format=webp&as=srcset'
import auditLogSrc from '../../assets/studios-docs/audit-log.webp?w=1008&format=webp'
import licenses from '../../assets/studios-docs/licenses.webp?w=672;1008;1344&format=webp&as=srcset'
import licensesSrc from '../../assets/studios-docs/licenses.webp?w=1008&format=webp'
import managedConnect from '../../assets/studios-docs/managed-connect.webp?w=672;1008;1344&format=webp&as=srcset'
import managedConnectSrc from '../../assets/studios-docs/managed-connect.webp?w=1008&format=webp'

export interface FeatureShot {
  srcSet: string
  src: string
}

/** The feature pages, in the order the Studios page lists them; "Next" on each leads to the one after. */
export const FEATURES = ['configuration', 'backup', 'activity-log', 'relay', 'audit-log', 'console'] as const
export type FeatureSlug = (typeof FEATURES)[number]

const shot = (srcSet: string, src: string): FeatureShot => ({ srcSet, src })

/** The Console side, then the computer side. The audit log has no computer side. */
export const FEATURE_SHOTS: Record<FeatureSlug, [FeatureShot, FeatureShot | null]> = {
  configuration: [shot(profileEditor, profileEditorSrc), shot(managedOrganization, managedOrganizationSrc)],
  backup: [shot(instances, instancesSrc), shot(settingsBackup, settingsBackupSrc)],
  'activity-log': [shot(profileEditor, profileEditorSrc), shot(managedActivityLog, managedActivityLogSrc)],
  relay: [shot(profileEditor, profileEditorSrc), shot(networkStatus, networkStatusSrc)],
  'audit-log': [shot(auditLog, auditLogSrc), null],
  console: [shot(licenses, licensesSrc), shot(managedConnect, managedConnectSrc)],
}
