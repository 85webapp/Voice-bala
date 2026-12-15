export const DEFAULT_FINAL_LEGAL_DECLARATIONS: boolean[] = [
  false,
  false,
  false,
  false,
  false
];

export const IMPORTANT_LEGAL_NOTICE_TITLE = 'IMPORTANT LEGAL NOTICE & USER INDEMNITY';

export const IMPORTANT_LEGAL_NOTICE_INTRO =
  'Cotrix Tax & Compliance Group (operating this website/application) acts strictly as an automated self-service document drafting software and technology intermediary under Section 79 of the Information Technology Act, 2000.';

export const IMPORTANT_LEGAL_NOTICE_POINTS: Array<{ heading: string; body: string }> = [
  {
    heading: '1. No Legal Advice & Section 79 Intermediary Immunity:',
    body: 'Cotrix Tax & Compliance Group (alongside its Proprietor, Owners, Officers, Staff, and Affiliates — "Protected Entities") is strictly an automated self-service drafting tool and technology intermediary under Section 79 of the IT Act, 2000 — NOT a law firm, advocate, notary, or government body. Neither voice/AI hints nor executive calls constitute legal advice. All templates are provided strictly "as-is".'
  },
  {
    heading: '2. User-Entered Data Only & Device Attribution:',
    body: 'Every name, address, Aadhaar/PAN, amount, jurisdiction, witness detail, and clause has been voluntarily entered by the User and is conclusively attributed to the submitting device/SIM/account holder. Any third-party unauthorized submission or forgery claim rests 100% on the User, never on the Platform.'
  },
  {
    heading: '3. Mandatory Pre-Use Review, Stamp Duty & Registration Responsibility:',
    body: 'The User MUST read and verify the complete draft before paying, signing, stamping, or submitting it. Calculating and paying sufficient State Stamp Duty (Section 35 Indian Stamp Act), notarization, Aadhaar e-Sign limits, and Sub-Registrar registration (Section 17 Registration Act) is 100% the User’s own risk. Platform stamp presets are non-binding estimates only.'
  },
  {
    heading: '4. Binding Pay-After-Delivery & Strict Non-Refund Policy:',
    body: 'Once drafting, e-Stamp procurement, e-Sign initiation, or delivery begins, Pay-After-Delivery charges become an irrevocable legal debt payable immediately. Blocking calls, withholding payment, or raising false chargebacks triggers blacklist, late interest (18% p.a.), Summary Suits (Order XXXVII CPC), and BNS/IPC fraud/recovery action with all legal costs on the User. Zero refunds apply once processing starts or payment completes.'
  },
  {
    heading: '5. Absolute Indemnity & Personal Proprietor Immunity:',
    body: 'The User fully indemnifies and holds harmless Cotrix Tax & Compliance Group, its Proprietor personally, Owners, Employees, and App/Website from all civil suits, criminal/police FIRs, consumer CPA 2019 claims, stamp penalties, tax scrutiny, or party disputes. Users covenant never to name the Proprietor or staff personally, and any abusive review/chargeback extortion triggers defamation & cost recovery claims.'
  },
  {
    heading: '6. Electronic Audit Vault, Pre-Suit Notice & Exclusive Jurisdiction:',
    body: 'Consent logs (notice version, UTC/IST timestamps, User-Agent, and Network IP) are preserved under Section 65B Evidence Act / Section 63 BSA, 2023. Any legal claim requires a mandatory 30-day pre-suit written notice, expires permanently after 90 days, is individual-only (no class action), caps maximum liability to net service fee paid, and lies exclusively before competent courts in Uttar Pradesh, India.'
  }
];

export const IMPORTANT_LEGAL_NOTICE_TEXT = [
  IMPORTANT_LEGAL_NOTICE_TITLE,
  IMPORTANT_LEGAL_NOTICE_INTRO,
  ...IMPORTANT_LEGAL_NOTICE_POINTS.map((p) => `${p.heading} ${p.body}`)
].join('\n\n');

export const FINAL_LEGAL_DECLARATION_CHECKBOXES: {
  id: number;
  key: 'checkbox1' | 'checkbox2' | 'checkbox3' | 'checkbox4' | 'checkbox5';
  title?: string;
  body: string;
  fullText: string;
}[] = [
  {
    id: 1,
    key: 'checkbox1',
    body: 'I have read, scrolled through, and fully agree to the Important Legal Notice & User Indemnity stated in the box above.',
    fullText:
      'I have read, scrolled through, and fully agree to the Important Legal Notice & User Indemnity stated in the box above.'
  },
  {
    id: 2,
    key: 'checkbox2',
    title: 'Free Will & True Data:',
    body: 'I confirm that all personal details (Name, Father/Husband Name, Age, Address, PAN, Contact), witness details, and terms entered by me are 100% true and correct, and I am executing this document out of my own free will without any pressure or fraud.',
    fullText:
      'Free Will & True Data: I confirm that all personal details (Name, Father/Husband Name, Age, Address, PAN, Contact), witness details, and terms entered by me are 100% true and correct, and I am executing this document out of my own free will without any pressure or fraud.'
  },
  {
    id: 3,
    key: 'checkbox3',
    title: 'Sole Responsibility for Stamp Duty & Legal Compliance:',
    body: 'I accept that paying the correct State Stamp Duty, notarization, e-Signing, and complying with applicable laws is strictly my own responsibility, and any stamp duty shown on this platform is only an estimate.',
    fullText:
      'Sole Responsibility for Stamp Duty & Legal Compliance: I accept that paying the correct State Stamp Duty, notarization, e-Signing, and complying with applicable laws is strictly my own responsibility, and any stamp duty shown on this platform is only an estimate.'
  },
  {
    id: 4,
    key: 'checkbox4',
    title: 'Cotrix Tax & Compliance Group Immunity:',
    body: 'I expressly agree that Cotrix Tax & Compliance Group acts strictly as an automated technical tool/intermediary under the IT Act, 2000, has not given any legal advice, and has zero role or liability regarding this document.',
    fullText:
      'Cotrix Tax & Compliance Group Immunity: I expressly agree that Cotrix Tax & Compliance Group acts strictly as an automated technical tool/intermediary under the IT Act, 2000, has not given any legal advice, and has zero role or liability regarding this document.'
  },
  {
    id: 5,
    key: 'checkbox5',
    title: 'Full Indemnity:',
    body: 'In case of any future dispute, financial loss, penalty, or police/court case arising from this document, Cotrix Tax & Compliance Group and its app/website shall not be involved or held liable, and I take 100% legal and financial responsibility.',
    fullText:
      'Full Indemnity: In case of any future dispute, financial loss, penalty, or police/court case arising from this document, Cotrix Tax & Compliance Group and its app/website shall not be involved or held liable, and I take 100% legal and financial responsibility.'
  }
];
