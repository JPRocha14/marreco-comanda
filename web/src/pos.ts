import { MarrecoPOS } from '../../sdk/src';

export * from '../../sdk/src';
// mesmo endereço do site em produção; em desenvolvimento aponte EXPO_PUBLIC_API_URL para a API
export const pos = new MarrecoPOS({ baseUrl: process.env.EXPO_PUBLIC_API_URL ?? '' });
