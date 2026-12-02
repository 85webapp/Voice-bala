import { prefetchWizardNetworking } from '../services/encryptionService';

export const loadDocumentWizardModule = () => import('../components/DocumentWizardView');
export const loadRentLeaseWizardModule = () => import('../components/RentLeaseWizardView');
export const loadCommercialNocWizardModule = () => import('../components/CommercialNocWizardView');
export const loadGstNocWizardModule = () => import('../components/GstNocWizardView');

export function preloadDocumentWizard(title?: string): void {
  prefetchWizardNetworking();
  const lower = (title || '').toLowerCase();
  if (!lower) {
    void loadDocumentWizardModule();
    return;
  }
  if (lower.includes('gst') || lower.includes('reg-01')) {
    void loadGstNocWizardModule();
    return;
  }
  if (
    lower.includes('noc for business') ||
    (lower.includes('noc') && lower.includes('business')) ||
    lower.includes('commercial no-objection')
  ) {
    void loadCommercialNocWizardModule();
    return;
  }
  const isEquipmentOrMachinery = lower.includes('equipment') || lower.includes('machinery');
  if (
    !isEquipmentOrMachinery &&
    (/\brent\b/.test(lower) || /\b(sub-?lease|lease)\b/.test(lower) || /\btenancy\b/.test(lower))
  ) {
    void loadRentLeaseWizardModule();
    return;
  }
  void loadDocumentWizardModule();
}

export function preloadAllWizardChunks(): void {
  void loadDocumentWizardModule();
  void loadRentLeaseWizardModule();
  void loadCommercialNocWizardModule();
  void loadGstNocWizardModule();
}
