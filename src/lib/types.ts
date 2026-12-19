export type MessageClaim = 'receive_money' | 'pay_money' | 'none';

export type MessageTopic = 'kyc' | 'refund' | 'prize' | 'parcel' | 'other';

export interface MessageAnalysis {
  claim: MessageClaim;
  amount: string;
  screen_name?: string;
  asks_pin_to_receive: boolean;
  asks_to_share_secret: boolean;
  asks_to_install_app: boolean;
  asks_to_pay_to_get_money: boolean;
  threatens_user: boolean;
  wants_payment_call_or_click: boolean;
  has_link: boolean;
  topic: MessageTopic;
  says_sent_by_mistake: boolean;
  says_already_paid: boolean;
  asks_advance_before_seeing: boolean;
  mandate_request: boolean;
  readable: boolean;
  evidence: string[];
}

export type QrKind = 'upi_pay' | 'upi_mandate' | 'website_link' | 'other_upi' | 'other';

export interface ParsedQr {
  raw: string;
  kind: QrKind;
  typeDescription: string;
  startsWithUpiPay: boolean;
  payee: string;
  name: string;
  amount: string;
  currency: string;
  note: string;
  merchantCode: string;
  isPersonNotShop: boolean;
  orderRef: string;
  hasSignature: boolean;
  mandateName: string;
  recur: string;
  amrule: string;
}

export type VerdictCode =
  | 'STOP'
  | 'BE CAREFUL'
  | 'COULD NOT CHECK THIS'
  | 'NO WARNING SIGNS FOUND';

export interface RuleResult {
  ruleId: string;
  ruleNumber: number | null;
  verdict: VerdictCode;
  headline: string;
  guidance: string;
  warningReasons: string[];
  evidence: string[];
}

export interface CheckApiResponse {
  ok: true;
  analysis: MessageAnalysis;
  model: string;
  durationMs: number;
  fallbackUsed: boolean;
}

export interface CheckApiError {
  ok: false;
  error: string;
  durationMs: number;
}

export interface ExplainApiResponse {
  ok: true;
  explanation: string;
  model: string;
  durationMs: number;
  fallbackUsed: boolean;
}

export interface ExplainApiError {
  ok: false;
  error: string;
  durationMs: number;
}

