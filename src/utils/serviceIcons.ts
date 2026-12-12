import React from 'react';
import {
  AlertTriangle,
  Award,
  BellRing,
  Bike,
  Building2,
  Car,
  Code2,
  FileBadge,
  FileSpreadsheet,
  FileWarning,
  FolderCheck,
  Globe2,
  Handshake,
  Image,
  Landmark,
  Palette,
  Receipt,
  Server,
  Shield,
  Truck,
  Utensils,
  Wallet
} from 'lucide-react';
import { CraneMachineryIcon } from '../components/CategoryIcons';

export type ServiceIconComponent = React.ComponentType<{ className?: string }>;

const SERVICE_ICON_MAP: Record<string, ServiceIconComponent> = {
  // Registrations
  'GST Registration': FileBadge,
  'MSME Udyam Registration': Building2,
  'Private Limited Company Registration': Landmark,
  'Limited Liability Partnership (LLP) Registration': Handshake,
  'Trademark Certificate': Award,
  'FSSAI Food License': Utensils,

  // Insurance
  'Car Insurance': Car,
  'Bike Insurance': Bike,
  'Truck Insurance': Truck,
  'Miscellaneous Vehicle Insurance': CraneMachineryIcon,
  'Other Vehicle Insurance': Shield,

  // Filings
  'GST Filing': FileSpreadsheet,
  'Income Tax Return Filing': Receipt,
  'Other Filing': FolderCheck,

  // Notices
  'Income Tax Notice Handling': FileWarning,
  'GST Notice Handling': AlertTriangle,
  'Any Other Notice': BellRing,

  // Website
  'Website Development': Code2,
  'Logo Making': Palette,
  'Purchase Domain': Globe2,
  Hosting: Server,
  'Banner Making': Image,

  // Bank Loans
  'Current Account File Making': Wallet,
  'Mudra Loan File Making': FileSpreadsheet,
  'Mudra Loan Online Request': Landmark
};

export function getServiceItemIcon(
  serviceName: string,
  fallback: ServiceIconComponent
): ServiceIconComponent {
  return SERVICE_ICON_MAP[serviceName] || fallback;
}
