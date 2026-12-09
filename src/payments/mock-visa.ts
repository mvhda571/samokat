export const MOCK_VISA_NUMBER = '4242424242424242';
export const MOCK_VISA_PIN = '1234';

export function isMockVisaValid(cardNumber: string, pin: string): boolean {
  return cardNumber === MOCK_VISA_NUMBER && pin === MOCK_VISA_PIN;
}
