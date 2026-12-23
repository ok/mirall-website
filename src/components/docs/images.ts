// Responsive sources for the documentation screenshots.
//
// The docs content lives in i18n JSON, which can't import assets, so it refers to
// each screenshot by a stable "/docs-<name>.webp" key and we resolve that here.
// Routing them through vite-imagetools (rather than serving one fixed file from
// public/) means a phone fetches the 672px variant instead of the full 1344px one,
// which is what keeps Lighthouse's "properly size images" audit clean.

import activityLog from '../../assets/docs/activity-log.webp?w=672;1008;1344&format=webp&as=srcset'
import addFolder from '../../assets/docs/add-folder.webp?w=672;1008;1344&format=webp&as=srcset'
import approvalReview from '../../assets/docs/approval-review.webp?w=672;1008;1344&format=webp&as=srcset'
import batchSelection from '../../assets/docs/batch-selection.webp?w=672;1008;1344&format=webp&as=srcset'
import downloadToMenu from '../../assets/docs/download-to-menu.webp?w=672;1008;1344&format=webp&as=srcset'
import editFolderMirror from '../../assets/docs/edit-folder-mirror.webp?w=672;1008;1344&format=webp&as=srcset'
import editFolder from '../../assets/docs/edit-folder.webp?w=672;1008;1344&format=webp&as=srcset'
import fileMissing from '../../assets/docs/file-missing.webp?w=672;1008;1344&format=webp&as=srcset'
import fileRecipients from '../../assets/docs/file-recipients.webp?w=672;1008;1344&format=webp&as=srcset'
import folderBrowse from '../../assets/docs/folder-browse.webp?w=672;1008;1344&format=webp&as=srcset'
import folderFilter from '../../assets/docs/folder-filter.webp?w=672;1008;1344&format=webp&as=srcset'
import folderIndexPaused from '../../assets/docs/folder-index-paused.webp?w=672;1008;1344&format=webp&as=srcset'
import folderIndexing from '../../assets/docs/folder-indexing.webp?w=672;1008;1344&format=webp&as=srcset'
import folderMirror from '../../assets/docs/folder-mirror.webp?w=672;1008;1344&format=webp&as=srcset'
import folderMirrored from '../../assets/docs/folder-mirrored.webp?w=672;1008;1344&format=webp&as=srcset'
import folderPeople from '../../assets/docs/folder-people.webp?w=672;1008;1344&format=webp&as=srcset'
import inviteToSpace from '../../assets/docs/invite-to-space.webp?w=672;1008;1344&format=webp&as=srcset'
import joinApproval from '../../assets/docs/join-approval.webp?w=672;1008;1344&format=webp&as=srcset'
import joinWaiting from '../../assets/docs/join-waiting.webp?w=672;1008;1344&format=webp&as=srcset'
import networkStatus from '../../assets/docs/network-status.webp?w=672;1008;1344&format=webp&as=srcset'
import onboarding from '../../assets/docs/onboarding.webp?w=672;1008;1344&format=webp&as=srcset'
import peerDownloads from '../../assets/docs/peer-downloads.webp?w=672;1008;1344&format=webp&as=srcset'
import transfers from '../../assets/docs/transfers.webp?w=672;1008;1344&format=webp&as=srcset'
import settingsAppearance from '../../assets/docs/settings-appearance.webp?w=672;1008;1344&format=webp&as=srcset'
import settingsBackup from '../../assets/docs/settings-backup.webp?w=672;1008;1344&format=webp&as=srcset'
import settingsNetwork from '../../assets/docs/settings-network.webp?w=672;1008;1344&format=webp&as=srcset'
import settingsNotifications from '../../assets/docs/settings-notifications.webp?w=672;1008;1344&format=webp&as=srcset'
import settingsStorage from '../../assets/docs/settings-storage.webp?w=672;1008;1344&format=webp&as=srcset'
import sidebarCollapsible from '../../assets/docs/sidebar-collapsible.webp?w=672;1008;1344&format=webp&as=srcset'
import spaceDownloadFolder from '../../assets/docs/space-download-folder.webp?w=672;1008;1344&format=webp&as=srcset'
import spaceFolder from '../../assets/docs/space-folder.webp?w=672;1008;1344&format=webp&as=srcset'
import spaceView from '../../assets/docs/space-view.webp?w=672;1008;1344&format=webp&as=srcset'
import addFolderPreview from '../../assets/docs/add-folder-preview.webp?w=672;1008;1344&format=webp&as=srcset'
import checkAFile from '../../assets/docs/check-a-file.webp?w=672;1008;1344&format=webp&as=srcset'
import memberActions from '../../assets/docs/member-actions.webp?w=672;1008;1344&format=webp&as=srcset'
import removeMember from '../../assets/docs/remove-member.webp?w=672;1008;1344&format=webp&as=srcset'
import transferDetails from '../../assets/docs/transfer-details.webp?w=672;1008;1344&format=webp&as=srcset'
import { STUDIOS_DOC_IMAGES } from './studios-images'

// A srcset reads "<url> 672w, <url> 1008w, <url> 1344w". Reuse its widest entry as
// the plain `src` fallback rather than importing the same asset a second time —
// a separate `?w=1344` import emits a byte-identical file under a second hash and
// ships it to no one.
function widest(srcSet: string): string {
  const last = srcSet.split(',').pop()
  return (last ?? '').trim().split(/\s+/)[0] ?? ''
}

const SRCSETS: Record<string, string> = {
  '/docs-activity-log.webp': activityLog,
  '/docs-add-folder-preview.webp': addFolderPreview,
  '/docs-check-a-file.webp': checkAFile,
  '/docs-file-missing.webp': fileMissing,
  '/docs-settings-appearance.webp': settingsAppearance,
  '/docs-member-actions.webp': memberActions,
  '/docs-remove-member.webp': removeMember,
  '/docs-transfer-details.webp': transferDetails,
  '/docs-add-folder.webp': addFolder,
  '/docs-approval-review.webp': approvalReview,
  '/docs-batch-selection.webp': batchSelection,
  '/docs-download-to-menu.webp': downloadToMenu,
  '/docs-edit-folder-mirror.webp': editFolderMirror,
  '/docs-edit-folder.webp': editFolder,
  '/docs-file-recipients.webp': fileRecipients,
  '/docs-folder-browse.webp': folderBrowse,
  '/docs-folder-filter.webp': folderFilter,
  '/docs-folder-index-paused.webp': folderIndexPaused,
  '/docs-folder-indexing.webp': folderIndexing,
  '/docs-folder-mirror.webp': folderMirror,
  '/docs-folder-mirrored.webp': folderMirrored,
  '/docs-folder-people.webp': folderPeople,
  '/docs-invite-to-space.webp': inviteToSpace,
  '/docs-join-approval.webp': joinApproval,
  '/docs-join-waiting.webp': joinWaiting,
  '/docs-network-status.webp': networkStatus,
  '/docs-onboarding.webp': onboarding,
  '/docs-peer-downloads.webp': peerDownloads,
  '/docs-transfers.webp': transfers,
  '/docs-settings-backup.webp': settingsBackup,
  '/docs-settings-network.webp': settingsNetwork,
  '/docs-settings-notifications.webp': settingsNotifications,
  '/docs-settings-storage.webp': settingsStorage,
  '/docs-sidebar-collapsible.webp': sidebarCollapsible,
  '/docs-space-download-folder.webp': spaceDownloadFolder,
  '/docs-space-folder.webp': spaceFolder,
  '/docs-space-view.webp': spaceView,
}

export const DOC_IMAGES: Record<string, { src: string; srcSet: string; sizes?: string }> = {
  ...Object.fromEntries(Object.entries(SRCSETS).map(([key, srcSet]) => [key, { src: widest(srcSet), srcSet }])),
  ...Object.fromEntries(
    Object.entries(STUDIOS_DOC_IMAGES).map(([key, image]) => [key, { src: widest(image.srcSet), ...image }])
  ),
}

// The docs column caps at max-w-2xl (672px); below that the image is full-bleed.
export const DOC_IMAGE_SIZES = '(max-width: 768px) 100vw, 672px'
