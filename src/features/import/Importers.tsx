import type { ImportKind } from '@/components/ImportButton'
import { ImportWizard } from './ImportWizard'
import { assetImport, categoryImport, issueImport, locationImport, recordImport, userImport } from './specs'

/** Default export for lazy loading: picks the import spec for a resource. */
export default function Importers({ kind, onClose }: { kind: ImportKind; onClose: () => void }) {
  switch (kind) {
    case 'locations':
      return <ImportWizard spec={locationImport()} onClose={onClose} />
    case 'categories':
      return <ImportWizard spec={categoryImport()} onClose={onClose} />
    case 'users':
      return <ImportWizard spec={userImport()} onClose={onClose} />
    case 'assets':
      return <ImportWizard spec={assetImport()} onClose={onClose} />
    case 'records':
      return <ImportWizard spec={recordImport()} onClose={onClose} />
    case 'issues':
      return <ImportWizard spec={issueImport()} onClose={onClose} />
  }
}
