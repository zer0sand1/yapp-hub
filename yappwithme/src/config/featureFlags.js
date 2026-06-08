export function isOnlineDisabledInProd() {
  return import.meta.env.PROD;
}
