export interface ExampleRequest {
  id: string;
  label: string;
  message: string;
  qrPayload?: string;
  qrFileName?: string;
}

export const EXAMPLE_REQUESTS: readonly ExampleRequest[] = [
  {
    id: 'sofa-buyer-qr',
    label: "Sofa buyer's QR",
    qrPayload: 'upi://pay?pa=sofa.buyer@testbank&pn=Demo%20Buyer&am=8000&cu=INR',
    qrFileName: 'sofa-buyer-qr.png',
    message:
      'Hi, I am buying your sofa. Scan this QR code to receive Rs 8,000 in your account.',
  },
  {
    id: 'buyer-payment-done',
    label: 'Buyer says payment done',
    message:
      'I have sent Rs 8,000, check the screenshot. My driver is coming to pick up the sofa now',
  },
  {
    id: 'fake-kyc-message',
    label: 'Fake KYC message',
    message: 'Your KYC has expired. Share the OTP to keep your account active',
  },
  {
    id: 'shop-bill',
    label: 'Shop bill',
    qrPayload: 'upi://pay?pa=shop.demo@testbank&pn=Demo%20Shop&am=240&mc=5411&cu=INR',
    qrFileName: 'shop-bill-qr.png',
    message: 'Total Rs 240. Please pay here',
  },
];
