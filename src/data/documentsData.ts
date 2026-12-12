import { DocumentCategory, LegalDocument } from '../types';

export const INITIAL_FRONT_DOCUMENTS: LegalDocument[] = [
  // 0. Used Phone, Laptop and Gadgets Sales Agreement (Always Topmost)
  {
    id: 'used-electronics-gadget-sales-purchase',
    title: 'Used Phone, Laptop and Gadgets Sales Agreement',
    category: 'Phone, Laptop and Vehicle Deals',
    description: 'Pre-owned phone, laptop, tablet, camera, gaming console, or electronics sale agreement capturing IMEI/serial, condition, lock removal, payment, and warranty.',
    standardHours: 24,
    basePrice: 329,
    requiredFields: ['Seller Name', 'Buyer Name', 'Device Category, Brand & Model', 'IMEI / Serial Number & Price'],
    stampDutyRecommended: '₹100'
  },

  // 1. Rent & Property (3)
  {
    id: 'rent-11-month',
    title: '11th Month Rent Agreement',
    category: 'Rent & Property',
    description: 'Standard 11-month residential or commercial tenancy agreement validated with state e-stamp.',
    standardHours: 24,
    basePrice: 349,
    requiredFields: ['Tenant Full Name', 'Owner Full Name', 'Rented Property Address', 'Monthly Rent & Security Deposit'],
    stampDutyRecommended: '₹100'
  },
  {
    id: 'landlord-noc-business',
    title: 'Landlord NOC for Business',
    category: 'Rent & Property',
    description: 'No Objection Certificate from property owner for company registration and trade licensing.',
    standardHours: 24,
    basePrice: 299,
    requiredFields: ['Landlord Name', 'Business Entity Name', 'Premises Address'],
    stampDutyRecommended: '₹100'
  },
  {
    id: 'landlord-noc-gst',
    title: 'Landlord NOC for GST',
    category: 'Rent & Property',
    description: 'Owner consent declaration required by GST department for business address registration.',
    standardHours: 24,
    basePrice: 299,
    requiredFields: ['Owner Full Name', 'Proprietor/Director Name', 'Firm Name'],
    stampDutyRecommended: '₹100'
  },

  // 2. Creators and Freelancers (7)
  {
    id: 'brand-sponsorship-promo',
    title: 'Brand Sponsorship & Promotion Agreement',
    category: 'Creators and Freelancers',
    description: 'Deliverables contract defining compensation, deliverables, media rights, and exclusivity.',
    standardHours: 24,
    basePrice: 399,
    requiredFields: ['Brand / Agency Name', 'Creator Legal Name', 'Deliverables List'],
    stampDutyRecommended: '₹100'
  },
  {
    id: 'influencer-collab-agreement',
    title: 'Influencer Collaboration Agreement',
    category: 'Creators and Freelancers',
    description: 'Social media influencer contract protecting copyright, timelines, and compliance.',
    standardHours: 24,
    basePrice: 369,
    requiredFields: ['Handle & Platform', 'Brand Representative', 'Deliverables'],
    stampDutyRecommended: '₹100'
  },
  {
    id: 'content-rights-agreement',
    title: 'Content Rights Agreement',
    category: 'Creators and Freelancers',
    description: 'Licensing and usage rights agreement defining digital media distribution, exclusivity, and creator attribution.',
    standardHours: 24,
    basePrice: 369,
    requiredFields: ['Creator / Licensor Name', 'Brand / Licensee Name', 'Content Scope', 'Usage Territory'],
    stampDutyRecommended: '₹100'
  },
  {
    id: 'copyright-transfer-agreement',
    title: 'Copyright Transfer Agreement',
    category: 'Creators and Freelancers',
    description: 'Deed permanently assigning intellectual property, video, music, code, or written work ownership with moral covenants.',
    standardHours: 24,
    basePrice: 399,
    requiredFields: ['Assignor / Creator Name', 'Assignee / Purchaser Name', 'Work Description', 'Royalty Terms'],
    stampDutyRecommended: '₹100'
  },
  {
    id: 'freelancer-client-contract',
    title: 'Freelancer & Client Service Contract',
    category: 'Creators and Freelancers',
    description: 'Work-for-hire agreement securing milestone payouts, revision limits, and IP ownership.',
    standardHours: 24,
    basePrice: 349,
    requiredFields: ['Freelancer Name', 'Client Name', 'Scope of Work', 'Milestones'],
    stampDutyRecommended: '₹100'
  },
  {
    id: 'nda-agreement',
    title: 'Non-Disclosure Agreement (NDA)',
    category: 'Creators and Freelancers',
    description: 'Confidentiality deed protecting proprietary trade secrets, codes, ideas, and customer records.',
    standardHours: 24,
    basePrice: 349,
    requiredFields: ['Disclosing Party', 'Receiving Party', 'Confidential Information Definition', 'Tenure'],
    stampDutyRecommended: '₹100'
  },
  {
    id: 'video-audio-release-form',
    title: 'Video/Audio Release Form',
    category: 'Creators and Freelancers',
    description: 'Model and artist likeness release granting commercial distribution rights.',
    standardHours: 24,
    basePrice: 299,
    requiredFields: ['Artist Name', 'Production Company', 'Shooting Date'],
    stampDutyRecommended: '₹100'
  },

  // 3. Business and Partnerships (3)
  {
    id: 'proprietorship-declaration-deed',
    title: 'Proprietorship Declaration Deed',
    category: 'Business and Partnerships',
    description: 'Sole proprietorship declaration needed for bank current account and statutory licenses.',
    standardHours: 24,
    basePrice: 294,
    requiredFields: ['Sole Proprietor Name', 'Trade Name', 'Business Address'],
    stampDutyRecommended: '₹100'
  },
  {
    id: 'founder-co-founder-agreement',
    title: 'Founder and Co-Founder Agreement',
    category: 'Business and Partnerships',
    description: 'Vesting schedule, equity split, IP assignment, roles, and exit covenants for startup founders.',
    standardHours: 24,
    basePrice: 549,
    requiredFields: ['Founders Names', 'Startup Name', 'Equity Split', 'Vesting Cliff'],
    stampDutyRecommended: '₹100'
  },
  {
    id: 'equipments-machinery-lease',
    title: 'Equipment & Machinery Lease Agreement',
    category: 'Business and Partnerships',
    description: 'Industrial machinery rental contract stating maintenance, operating hours, and insurance.',
    standardHours: 24,
    basePrice: 399,
    requiredFields: ['Lessor Name', 'Lessee Name', 'Machine Make & Serial No.'],
    stampDutyRecommended: '₹100'
  },

  // 4. Vendor, Supplier & IT (1)
  {
    id: 'vendor-supplier-agreement',
    title: 'Vendor & Supplier Agreement',
    category: 'Vendor, Supplier & IT',
    description: 'Commercial supply agreement defining goods specifications, SLAs, credit cycle, and returns.',
    standardHours: 24,
    basePrice: 399,
    requiredFields: ['Buyer Company', 'Supplier Firm', 'Goods Specifications'],
    stampDutyRecommended: '₹100'
  },

  // 5. Personal Affidavits (4)
  {
    id: 'name-change-affidavit',
    title: 'Name Change Affidavit',
    category: 'Personal Affidavits',
    description: 'Sworn affidavit for official gazette notification, passport correction, and bank record changes.',
    standardHours: 24,
    basePrice: 184,
    requiredFields: ['Old Name', 'New Name', 'Father/Husband Name', 'Address'],
    stampDutyRecommended: '₹10'
  },
  {
    id: 'address-proof-affidavit',
    title: 'Address Proof Correction Affidavit',
    category: 'Personal Affidavits',
    description: 'Notarized undertaking certifying correct local residence for bank accounts, passport, or utility meters.',
    standardHours: 24,
    basePrice: 184,
    requiredFields: ['Deponent Name', 'Current Residing Address', 'Previous Address', 'Proof Document'],
    stampDutyRecommended: '₹10'
  },
  {
    id: 'dob-correction-affidavit',
    title: 'Date of Birth Correction Affidavit',
    category: 'Personal Affidavits',
    description: 'Affidavit for resolving birth date discrepancies across educational marksheet, Aadhaar, and PAN.',
    standardHours: 24,
    basePrice: 184,
    requiredFields: ['Deponent Name', 'Recorded DOB', 'Correct Actual DOB'],
    stampDutyRecommended: '₹10'
  },
  {
    id: 'loss-of-document-affidavit',
    title: 'Loss of Document Affidavit',
    category: 'Personal Affidavits',
    description: 'Affidavit for lost marksheet, registry deeds, RC book, or passport with Police NCR reference.',
    standardHours: 24,
    basePrice: 184,
    requiredFields: ['Deponent Name', 'Lost Document Name', 'Police NCR / GD No.'],
    stampDutyRecommended: '₹10'
  },

  // 6. Education, Job & Government (6)
  {
    id: 'anti-ragging-affidavit',
    title: 'Anti-Ragging Affidavit',
    category: 'Education, Job & Government',
    description: 'UGC prescribed anti-ragging undertaking by student sworn before notary for college admission.',
    standardHours: 24,
    basePrice: 164,
    requiredFields: ['Student Name', 'Parent Name', 'College Name', 'Course Details'],
    stampDutyRecommended: '₹10'
  },
  {
    id: 'gap-year-affidavit',
    title: 'Gap Year Affidavit',
    category: 'Education, Job & Government',
    description: 'Sworn academic gap year justification affidavit explaining study break before college or university admission.',
    standardHours: 24,
    basePrice: 164,
    requiredFields: ['Student Name', 'Last Passed Exam', 'Gap Duration', 'Reason for Gap'],
    stampDutyRecommended: '₹10'
  },
  {
    id: 'income-affidavit',
    title: 'Income Affidavit',
    category: 'Education, Job & Government',
    description: 'Sworn statement verifying gross annual family earnings for scholarships, EWS, or government schemes.',
    standardHours: 24,
    basePrice: 184,
    requiredFields: ['Deponent Name', 'Annual Family Income', 'Occupation', 'Purpose'],
    stampDutyRecommended: '₹10'
  },
  {
    id: 'unemployment-affidavit',
    title: 'Unemployment Affidavit',
    category: 'Education, Job & Government',
    description: 'Sworn undertaking certifying current unemployment status for government job relaxation, stipend, or loan subsidies.',
    standardHours: 24,
    basePrice: 184,
    requiredFields: ['Deponent Name', 'Qualification', 'Unemployed Since', 'Purpose'],
    stampDutyRecommended: '₹10'
  },
  {
    id: 'first-child-affidavit',
    title: 'First Child Affidavit',
    category: 'Education, Job & Government',
    description: 'Statutory birth order affidavit confirming first child status for school admission quota or government benefits.',
    standardHours: 24,
    basePrice: 184,
    requiredFields: ['Parent Name', 'Child Name', 'Date of Birth', 'Hospital / Birth Place'],
    stampDutyRecommended: '₹10'
  },
  {
    id: 'single-girl-child-affidavit',
    title: 'Single Girl Child Affidavit',
    category: 'Education, Job & Government',
    description: 'Statutory Single Girl Child affidavit for CBSE/KVS school fee waiver, admission quota, and government scholarships.',
    standardHours: 24,
    basePrice: 184,
    requiredFields: ['Parent Name', 'Daughter Name', 'Date of Birth', 'School / Board'],
    stampDutyRecommended: '₹10'
  },

  // 7. Finance, HR & Vehicle (2)
  {
    id: 'declaration-letter',
    title: 'Declaration Letter',
    category: 'Finance, HR & Vehicle',
    description: 'Formal unilateral legal declaration letter affirming key facts and identity details.',
    standardHours: 24,
    basePrice: 184,
    requiredFields: ['Declarant Name', 'Statement of Facts', 'Purpose'],
    stampDutyRecommended: '₹10'
  },
  {
    id: 'old-vehicle-sales-declaration',
    title: 'Old Bike Sales and Purchase Declaration',
    category: 'Phone, Laptop and Vehicle Deals',
    description: 'Pre-owned bike & vehicle sale & delivery declaration protecting seller and buyer on RTO handover date and time.',
    standardHours: 24,
    basePrice: 319,
    requiredFields: ['Seller Name', 'Buyer Name', 'Vehicle Reg. No.', 'Handover Date & Time'],
    stampDutyRecommended: '₹100'
  }
];

// Exact 14 Featured Documents on Home (Ordered 1 to 14)
export const FEATURED_11_AGREEMENTS_ORDER = [
  'Used Phone, Laptop and Gadgets Sales Agreement',
  'Loss of Document Affidavit',
  'Name Change Affidavit',
  'Address Proof Correction Affidavit',
  'Date of Birth Correction Affidavit',
  'Gap Year Affidavit',
  'Anti-Ragging Affidavit',
  'Income Affidavit',
  'First Child Affidavit',
  'Single Girl Child Affidavit',
  'Unemployment Affidavit',
  'Landlord NOC for GST',
  'Influencer Collaboration Agreement',
  'Declaration Letter'
];

export const MASTER_CATEGORIES: DocumentCategory[] = [
  {
    id: 'phone-laptop-vehicle-deals',
    name: 'Phone, Laptop and Vehicle Deals',
    iconName: 'PhoneLaptopBike',
    description: 'Used phone, laptop, gadgets, and old bike/vehicle sale & purchase contracts.',
    items: [
      'Used Phone, Laptop and Gadgets Sales Agreement',
      'Old Bike Sales and Purchase Declaration'
    ]
  },
  {
    id: 'id-name-loss-affidavit',
    name: 'ID, Name and Loss Document Affidavit',
    iconName: 'BadgeCheck',
    description: 'Sworn declarations for identity corrections, lost documents, and formal declaration letters.',
    items: [
      'Name Change Affidavit',
      'Address Proof Correction Affidavit',
      'Date of Birth Correction Affidavit',
      'Loss of Document Affidavit',
      'Declaration Letter'
    ]
  },
  {
    id: 'student-job-family-affidavit',
    name: 'Student, Job and Family Affidavit',
    iconName: 'GraduationCap',
    description: 'Academic undertakings, income & unemployment affidavits, and family status declarations.',
    items: [
      'Gap Year Affidavit',
      'Anti-Ragging Affidavit',
      'Income Affidavit',
      'Unemployment Affidavit',
      'First Child Affidavit',
      'Single Girl Child Affidavit'
    ]
  },
  {
    id: 'creators-media-freelance',
    name: 'Creators, Media and Freelance',
    iconName: 'Sparkles',
    description: 'Digital creator contracts, influencer marketing, copyright transfer, and service contracts.',
    items: [
      'Brand Sponsorship & Promotion Agreement',
      'Influencer Collaboration Agreement',
      'Content Rights Agreement',
      'Copyright Transfer Agreement',
      'Freelancer & Client Service Contract',
      'Non-Disclosure Agreement (NDA)',
      'Video/Audio Release Form'
    ]
  },
  {
    id: 'business-gst-rent',
    name: 'Business, GST and Rent',
    iconName: 'AshokaStambh',
    description: 'GST & business landlord NOCs, 11-month tenancy deeds, proprietorship & founder agreements.',
    items: [
      'Landlord NOC for GST',
      'Landlord NOC for Business',
      '11th Month Rent Agreement',
      'Proprietorship Declaration Deed',
      'Founder and Co-Founder Agreement'
    ]
  },
  {
    id: 'vendor-machinery',
    name: 'Vendor and Machinery',
    iconName: 'CraneMachinery',
    description: 'Commercial supplier contracts and heavy machinery/equipment lease deeds.',
    items: [
      'Vendor & Supplier Agreement',
      'Equipment & Machinery Lease Agreement'
    ]
  }
];

export const STAMP_PAPER_VALUES = [
  { value: '₹10', label: '₹10 e-Stamp (Basic Affidavit / Undertaking)' },
  { value: '₹20', label: '₹20 e-Stamp (Standard Affidavit)' },
  { value: '₹50', label: '₹50 e-Stamp (State-mandated Affidavit)' },
  { value: '₹100', label: '₹100 e-Stamp (Rent, NOC, Vendor, Freelance standard)' },
  { value: '₹500', label: '₹500 e-Stamp (Partnership, High Value Commercial)' }
];
