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
    heading: '1. No Legal Advice or Verification:',
    body: 'Cotrix Tax & Compliance Group is not a law firm, advocate, notary, or government authority. We do not verify the identity of parties, authenticity of facts, property ownership, or legal validity of any transaction. All templates are provided strictly "as-is" for user convenience.'
  },
  {
    heading: '2. User-Entered Data Only:',
    body: 'Every name, address, PAN, amount, clause, and declaration in this document has been voluntarily typed and selected by the User. Cotrix Tax & Compliance Group has zero role in altering or approving these facts.'
  },
  {
    heading: '3. Stamp Duty, E-Sign & Registration Responsibility:',
    body: 'Calculating, purchasing, and paying the exact applicable Stamp Duty (as per the respective State Stamp Act), along with e-Signing, notarization, or registration, is the sole legal responsibility of the User. Any recommendation or calculator shown on this platform is merely indicative. Cotrix Tax & Compliance Group shall not be liable for any under-stamped, unstamped, or defective document.'
  },
  {
    heading: '4. Complete Indemnity (Zero Company Liability):',
    body: 'If any dispute, fraud, forgery, tax penalty, police complaint, or court litigation arises out of this document, the User shall be solely responsible. The User agrees to fully indemnify and hold harmless Cotrix Tax & Compliance Group, its owners, employees, and app/website from all legal claims, losses, or liabilities.'
  },
  {
    heading: '5. Electronic Consent & Audit Proof (IT Act, 2000):',
    body: 'Ticking all declarations and submitting constitutes a legally valid electronic acceptance record (including notice version, timestamp, browser agent, and network IP) retained solely as tamper-evident compliance proof.'
  },
  {
    heading: '6. Governing Law & Jurisdiction:',
    body: 'All disputes, proceedings, or claims relating to use of this platform shall be governed by Indian law and subject to the exclusive jurisdiction of competent courts in India.'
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
