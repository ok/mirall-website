import { useLocation } from 'react-router-dom'
import FeaturePage from '../components/studios/FeaturePage'
import type { FeatureSlug } from '../components/studios/featureShots'

/** /studios/configuration, /studios/backup and the others: one page per Studios feature, named by its path. */
export default function StudiosFeature() {
  const slug = useLocation().pathname.replace(/^\/studios\//, '').replace(/\/$/, '') as FeatureSlug
  return <FeaturePage slug={slug} />
}
